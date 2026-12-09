// The prompt a merchant developer pastes into their coding agent to add Ottu
// payment operations (Operations v3: refund, capture, void, cancel, expire,
// delete). Every rule here is stated on docs/developers/operations.mdx or is
// marked as our advice; keep it in step. Links are absolute so the agent can
// open them.
const DOCS = "https://docs.ottu.com/developers/operations";
const PSQ = "https://docs.ottu.com/developers/payments/psq";
const ERRORS = "https://docs.ottu.com/errors";

export const OPERATIONS_PROMPT = `You are adding Ottu payment operations to this codebase: refund, capture, void, cancel, expire and delete a payment through Ottu's Operations API (v3). Ottu is a payment platform; our server calls it with a private key. Build it production-ready, following every rule below.

## Before you start
Fill these in, and ask me if they are not clear from the code:
- Language and framework: {for example Python / Django, Node.js / Express, PHP / Laravel}
- Where the Ottu private key is stored: {environment variable or secret manager entry}. Never hard-code it, commit it or log it.
- Our Ottu base URL: {https://sandbox.ottu.net while testing, our own merchant domain in production}
- Our order / payment model that holds Ottu's session_id, and where we keep our refund and capture records: {model or table name}
- Which operations we need: {refund, capture, void, cancel, expire, delete}

Docs to open when in doubt:
- Operations, step by step: ${DOCS}
- Idempotency-Key rules: ${DOCS}#idempotency
- The three refund results: ${DOCS}#refund-results
- After a 502 or 504: ${DOCS}#after-504
- Every endpoint and its fields: ${DOCS}#api-reference
- The payment object (the answer): https://docs.ottu.com/developers/payments/payment-object
- The error format and every code: ${ERRORS}
- Payment Status Query (check a payment, find it by order number): ${PSQ}

## 1. The endpoints
- Base: {base_url}/b/v3/payments/{session_id}/ ; the trailing slash is optional.
- POST .../capture/  body {"amount": "..."}  Idempotency-Key required.
- POST .../refund/   body {"amount": "...", "destination": "pg" | "wallet" (optional, default "pg"), "extra": {} (optional)}  Idempotency-Key required.
- POST .../void/     body {} or {"extra": {}} (no amount: a void is always the full amount)  Idempotency-Key required.
- POST .../cancel/   no body, no key.
- POST .../expire/   no body, no key.
- DELETE .../        no body, no key (the delete).
- Headers: Authorization: Api-Key {private_key} (Basic Authentication works too), Content-Type: application/json where there is a body, Idempotency-Key on capture, refund and void.
- The payment is ONLY the session_id in the path (letters, digits, "-" and "_", at most 128 characters). Never put session_id or order_no in the body: it is ignored. With only an order number, first call GET {base_url}/b/v3/payments/?order_no={order_no} and read data[0].session_id (data is an empty list when no payment matches).
- amount is a decimal string in the payment's currency, up to 3 decimal places, at least 0.001.
- Permissions the private key needs: payment.capture, payment.refund, payment.void, payment.cancel, payment.do_expire, payment.delete (one per operation).

## 2. Idempotency-Key (capture, refund, void)
- Generate a UUID per operation and store it with our own record (the refund row, the capture row) in the same transaction, BEFORE sending the request, so a retry after a crash sends the same key.
- Same key, same path, same body within 24 hours: Ottu replays the stored answer with the header Idempotent-Replayed: true and does not call the payment provider. Treat a replay exactly like the original answer. Bodies are compared as JSON, so key order and spacing do not matter.
- Same key with a different body, or on another payment: 422 idempotency_key_reused. Never change the body when retrying; never reuse a key for a new operation.
- Same key while the first request is still running: 409 request_in_progress. Wait a moment and send the same request again.
- Another capture, refund or void running on the same payment (under any key): 409 operation_in_progress. Nothing is stored; send the same request again once it has finished. Run the operations of one payment one at a time, never in parallel.
- Missing key: 400 idempotency_key_required. Over 255 characters or with a NUL character: 400 idempotency_key_invalid.
- Stored under the key: every 200, 422 operation_declined, 500, 502 and 504. Not stored: 400, 401, 403, 404, 409 (they changed nothing: fix the request and resend with the same key).
- Cancel, expire and delete ignore the header.

## 3. Read the answer
- Every success is HTTP 200 with the "data" of the operation's payment event: the same JSON our webhook receives for that event. Read status and result; never branch on message.
- Capture: status "paid", operation "capture", result "success".
- Void: status "voided", operation "void", result "success".
- Refund, three possible 200s:
  - status "refunded", result "success": the money went back. connector.amount is this refund's amount; totals.refunded is the running total.
  - status "refund_pending", result "pending": the provider accepted it and confirms later. Mark it "refund in progress"; the final payment.refunded or payment.refund_rejected event arrives on our webhook. Do not book it as refunded yet.
  - status "refund_rejected", result "failed": the provider declined it. This is not an error: nothing changed and totals.refunded did not grow. Alert a human, or try again later as a new operation with a new key.
- Cancel: status "canceled". Expire: status "expired". Delete: the payment's last status with result null; an unpaid payment is removed for good, a paid, authorized or cod one is archived and can be restored in the dashboard.
- Capture, refund and void answers describe the operation: status, result, message and connector are the operation's own; session_id and order_no stay the payment's; the payment's own status does not change. Store connector.reference_number of each operation we book.
- Our webhook receives the same events: book an operation once, keyed on connector.reference_number, whichever path delivers it first.

## 4. Errors
- Every error is one JSON body: {"type", "status", "request_id", "errors": [{"code", "detail", "attr", "doc_url"}]}. Branch on errors[].code, never on detail (detail follows our Accept-Language header). Log request_id.
- 422 operation_declined: the provider refused a capture or a void (or the wallet refused a refund to the wallet). detail holds the provider's message; nothing changed. Fix the cause, then a NEW request with a NEW key.
- 400 amount_exceeds_refundable / amount_exceeds_capturable: lower the amount (detail states the limit).
- 409 operation_not_allowed / payment_not_refundable: the payment's state does not allow it. Do not retry blindly; check the payment.
- 404 payment_not_found: an unknown session_id, a deleted payment, or a payment of a unit our key may not use (it answers exactly like an unknown one).
- 403 permission_denied: the permission is missing, or, for payments created by the Payment Request or E-commerce plugin, our server's IP is not on that plugin's allowlist.
- 405 method_not_allowed: wrong method (delete is DELETE, the rest POST). Answered before any permission check.
- 429 throttled: 30 requests per minute per endpoint. Wait Retry-After, then retry the same request with the same key; never retry in a tight loop.
- 502 gateway_error, 504 gateway_timeout, 500 server_error: the outcome is UNKNOWN. Behind Ottu's edge the body may be plain text such as "error code: 504": rely on the status code, not the body. Do not send a new key at once. First check the payment with the Payment Status Query (POST {base_url}/b/v3/payments/{session_id}/sync/): look for an attempt with the operation (refund, capture or void) in attempts and compare totals.refunded, totals.paid or totals.voided. If it happened, store its connector.reference_number and stop. If it did not, send it again with a NEW key. If the connection dropped before any answer arrived, resend the same request with the same key: a replay is harmless.
- Our advice: give capture, refund and void an HTTP timeout of at least 60 seconds.

## 5. Security
- The private key stays on the server: never in a browser, a mobile app, a repository or a log line.
- Log request_id, the HTTP status and errors[].code for every failure, never the Authorization header.

## 6. Tests
- Refund happy path: 200 refunded; our record stores the key, connector.reference_number and the new totals.
- Replay: the same key and body twice means one provider call, the second answer carries Idempotent-Replayed: true, and no duplicate record is made.
- A changed body under a used key: 422 idempotency_key_reused, no second refund.
- refund_pending: the record says "in progress", nothing is booked until the webhook event.
- refund_rejected: nothing is booked, a human is alerted.
- 422 operation_declined on a capture: nothing is booked, the next try uses a new key.
- 504: the Payment Status Query is called before any retry; the retry uses a new key only when the operation is missing from attempts.
- 429: waits Retry-After, retries the same key.
- Cancel, expire and delete send no body and no key; a second cancel answers 409 operation_not_allowed and is handled.
- On the Ottu Sandbox connector, "extra": {"sandbox_result": "failed"} in a refund body answers 200 refund_rejected (on a capture or void: 422 operation_declined), and "timeout" answers 504: use them for the tests above.

When you finish, list the files you changed, how to run the tests, and which permissions our Ottu private key needs.`;
