// The prompt a merchant developer pastes into their coding agent to add
// Ottu's Payment Status Query (v3): the sync of one payment and the lookup
// by order number. Every rule here is stated on docs/developers/payments/psq.mdx
// or is marked as our advice; keep it in step. Links are absolute so the
// agent can open them.
const DOCS = "https://docs.ottu.com/developers/payments/psq";
const OPERATIONS = "https://docs.ottu.com/developers/operations";
const ERRORS = "https://docs.ottu.com/errors";

export const PSQ_PROMPT = `You are adding Ottu's Payment Status Query (PSQ, v3) to this codebase: a server-to-server call that answers a payment as it is now, with every attempt made on it, and a lookup that finds a payment by our order number. Ottu is a payment platform; our server calls it with a private key. Build it production-ready, following every rule below.

## Before you start
Fill these in, and ask me if they are not clear from the code:
- Language and framework: {for example Python / Django, Node.js / Express, PHP / Laravel}
- Where the Ottu private key is stored: {environment variable or secret manager entry}. Never hard-code it, commit it or log it.
- Our Ottu base URL: {https://sandbox.ottu.net while testing, our own merchant domain in production}
- Our order model, and which columns hold Ottu's session_id and our order_no: {model or table name}
- Why we call it: {a missed webhook / a reconciliation run / after a 502 or 504 from an operation / to find the session_id from an order number}

Rule zero: webhooks first. Our order flow reacts to Ottu's webhook events; the PSQ is for catching up when a webhook is missing, for reconciliation, and after a 502 or 504 from Operations. Never call the sync on a timer or in a loop to wait for a payment.

Docs to open when in doubt:
- The Payment Status Query: ${DOCS}
- Find a payment by order number: ${DOCS}#find-by-order-number
- The payment object: https://docs.ottu.com/developers/payments/payment-object
- Payment states: https://docs.ottu.com/developers/reference/payment-states
- The error format and every code: ${ERRORS}
- Operations: ${OPERATIONS}

## 1. The two calls
- Sync a payment: POST {base_url}/b/v3/payments/{session_id}/sync/ with Authorization: Api-Key {private_key} (Basic Authentication works too). The body is optional and only for also notifying a webhook: {"notify_webhook_url": true, "webhook_url": "https://..."}; with it, Ottu also sends the payment's webhook notification to the payment's webhook_url, or to webhook_url if given (a payment with no webhook_url and none given answers 400). Nothing in the body names the payment: a session_id or order_no in the body is ignored.
- Find a payment by order number: GET {base_url}/b/v3/payments/?order_no={order_no}. The answer is {"object": "list", "data": [payment object] or [], "has_more": false}. An order number is unique, so data holds one payment or none; has_more is always false; there are no paging parameters. It reads stored data only and never asks the payment provider. HEAD answers like GET.
- The trailing slash is optional. The session_id is letters, digits, "-" and "_", at most 128 characters. The permission for both calls is payment.inquiry.

## 2. What a sync does
- A payment that is pending, attempted, failed or expired: Ottu asks the payment provider first (on the connectors that support a status check), records what it learns, then answers. A status it discovers is recorded and its event (for example payment.paid) goes to our webhook endpoints as usual; the payment's own webhook_url is called only when notify_webhook_url is true.
- A payment that is paid or authorized: answered from Ottu's records; the provider is not asked.
- A payment with no attempt yet, or in any other state (created, canceled, invalidated, cod, voided): 400 validation_error with code "invalid" and attr null. There is nothing to ask; read the stored payment with the lookup by order number instead.
- The session_id of a refund or a capture answers the payment it belongs to.

## 3. Read the answer: the payment object
- status is the payment's own state; status_changed_at is when it reached it.
- totals: paid, settled, refunded, refund_pending, voided and remaining, in the payment's currency. What we kept is paid minus refunded minus voided; refund_pending is money still on its way back.
- attempts: every attempt oldest first, the customer's tries (failed ones included) and every capture, refund and void run later. Each has operation (purchase or authorize for a customer's try; capture, refund or void for an operation), processed_at, result (pending, success, failed, canceled, error or cod), message, channel, form_of_payment, card and connector (code, reference_number, currency, amount, exchange_rate, fee, total, params, responses).
- There is no single "current" attempt at the root: read status, then walk attempts.
- A pending refund is an attempt with operation refund and result pending, counted in totals.refund_pending; if the provider rejects it, the same attempt becomes result failed and leaves the totals.
- Not listed in attempts: attempts Ottu records for its own bookkeeping where no payment provider ran (a cash on delivery acknowledgement), and the wallet part of a split payment (it is in wallets). An attempt whose connector was later removed is still listed, with an empty connector.
- The old status name invalided is shown as invalidated.
- Every key is always present; empty is null, {} or []. Ignore keys, operation values and result values you do not know: new ones can be added (our advice).
- Match a refund to our record by connector.reference_number; match a payment to our order by order_no or session_id.

## 4. Errors
- Every error is one JSON body: {"type", "status", "request_id", "errors": [{"code", "detail", "attr", "doc_url"}]}. Branch on errors[].code, never on detail. Log request_id.
- 400 validation_error: attr null means the payment is in a state the sync does not apply to (section 2); attr "order_no" on the lookup means it is missing, blank or over 128 characters; attr "webhook_url" or "notify_webhook_url" means a bad body field.
- 401 not_authenticated. 403 permission_denied: payment.inquiry is missing, or the payment was created by the Payment Request or E-commerce plugin and our IP is not on that plugin's allowlist. 404 payment_not_found: an unknown or deleted session_id, or a payment of a unit our key may not use. 405 method_not_allowed: wrong method (the sync is POST, the lookup GET). 500 server_error: retry later.
- The lookup never answers 404 for a payment: an unknown order number, another unit, a deleted payment and an allowlist-refused payment all answer an empty data list.

## 5. After a 502 or 504 from an operation
- Sync the payment, then look in attempts for the operation (refund, capture or void) and compare totals.refunded, totals.paid or totals.voided with what we expected. If it is there, store its connector.reference_number and do not resend the operation. If it is not, resend the operation with a NEW Idempotency-Key. The rules: ${OPERATIONS}#after-504

## 6. Security
- The private key stays on the server; never log the Authorization header. Log request_id and errors[].code for every failure.

## 7. Tests
- Sync a paid payment: status paid, attempts oldest first, totals read correctly.
- Sync answers 400 with attr null for a payment in a state it does not apply to: our code falls back to the lookup and stored data, with no crash.
- Lookup with a known order_no: data[0].session_id is used for the next call. An unknown order_no: the empty list is handled, no exception.
- 404 and 403 are handled and logged with request_id.
- Reconciliation: our refund records add up to totals.refunded; a pending refund is not booked.
- No polling: nothing calls the sync on a timer or in a loop to wait for a payment.
- On the Ottu Sandbox connector: pay with the test card 411111111111111 for a paid payment; create a session with "extra": {"sandbox_inquiry_result": "failed"}, open its pay page and leave it, and the sync asks the Sandbox and answers failed.

When you finish, list the files you changed, how to run the tests, and from which code paths the sync and the lookup are called, and why.`;
