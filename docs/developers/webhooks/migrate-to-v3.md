---
title: Migrate to Webhooks v3
sidebar_label: Migrate to v3
description: Move an integration built on the old Ottu webhooks (format 2) to v3 - the two renamed values, the steps to switch safely, and where every old field is now.
displayed_sidebar: developerSidebar
hide_table_of_contents: true
---

import Beside, { Visual } from "@site/src/components/Beside";
import AttributeList, { Attribute } from "@site/src/components/AttributeList";
import JsonCard from "@site/src/components/JsonCard";
import paidFull from "@site/src/components/EventObject/examples/payment.paid.json";
import refundPending from "@site/src/components/EventObject/examples/payment.refund_pending.json";

export const brief = (e) => ({
  id: e.id,
  event: e.event,
  created: e.created,
  data: Object.fromEntries(
    ["session_id", "order_no", "amount", "currency", "status", "operation", "result"]
      .filter((k) => e.data && k in e.data)
      .map((k) => [k, e.data[k]]),
  ),
});

export const formatTwoBody = {
  session_id: "9f2c4e7a1b8d43c6a5e0f7b2d1c9e8a4",
  order_no: "INV-10234",
  state: "refund_queued",
  result: "pending",
  amount: "30.000",
  currency_code: "KWD",
  timestamp_utc: "2026-10-22T11:00:00Z",
  reference_number: "PG-20261022-0002",
  signature: "6143b8ad4bd283540721ab000f6de746e722231aaaa90bc38f639081d3ff9f67",
};

# Migrate to Webhooks v3

This page is for an integration built on the old webhooks (format 2). It tells you what to change in your receiver, how to switch without risk, and where every field you read today is in v3.

Ottu never switches an account on its own. You keep receiving the old webhooks until **Version** is set to 3 in [Webhook Config](/developers/webhooks#admin-setup).

<Beside>

## Renamed values {#renamed-values}

:::warning Two values have a new name in v3
`refund_queued` is **`refund_pending`**, and `invalided` is **`invalidated`**, in the event name and in `data.status`. If your code compares `state` with either value, change the comparison. There is no `payment.refund_queued` event.
:::

| Format 2 `state` | v3 event | v3 `data.status` |
|---|---|---|
| `refund_queued` | [`payment.refund_pending`](/developers/webhooks/reference#payment-refund-pending) | `refund_pending` |
| `invalided` | [`payment.invalidated`](/developers/webhooks/reference#payment-invalidated) | `invalidated` |

Three more points to get right: a capture is `payment.paid` with `data.operation` equal to `capture`, cash on delivery is `payment.cod`, and the name of the event is in the key `event`.

<Visual>

<JsonCard title="Format 2 · state refund_queued" json={formatTwoBody} keys={["state"]} />

<JsonCard title="v3 · payment.refund_pending" json={brief(refundPending)} full={refundPending} fullSummary="Show the full event" keys={["event", "data.status"]} />

</Visual>

</Beside>

<Beside image="/img/developers/webhooks/admin-setup/3-version.png" alt="The Version field of Webhook Config set to 3">

## How to switch {#how-to-switch}

1. **Update the receiver.** Parse the JSON event, read `data`, branch on `event`, verify `Ottu-Signature` on the raw body, and answer any `2xx`. The [Webhooks guide](/developers/webhooks#step-by-step) has the code. You can build and test the [signature check](/developers/webhooks/verify-signatures#verify-v2) today: the old webhooks carry the same `Ottu-Signature` header.
2. **Test it.** First with the [published test vector](/developers/webhooks/verify-signatures#test-vectors), then with a sandbox payment and a refund, comparing against the [field map](#field-map).
3. **Set Version to 3** in [Webhook Config](/developers/webhooks#admin-setup) and save, or ask [support@ottu.com](mailto:support@ottu.com) to do it. The switch takes effect when you save, so deploy the new receiver first. Your `webhook_url` and operations URL stay the same.

Keep the old receiver deployable until the first live day on v3 has passed.

</Beside>

<Beside>

## What changes {#what-changes}

<AttributeList>
<Attribute name="The body is an event" id="change-body">One [event object](/developers/webhooks#envelope) with `id`, `event`, `created`, `version`, `is_sandbox`, `merchant_id`, `initiator` and `data`. `data` is the payment, flat. There are no separate payment and operation bodies.</Attribute>
<Attribute name="JSON only" id="change-json">If your account receives XML today, you receive JSON after the switch. Update your parser first.</Attribute>
<Attribute name="The signature is in the header only" id="change-signature">The body has no `signature` field. Verify the `Ottu-Signature` header.</Attribute>
<Attribute name="Any 2xx is success" id="change-success">Before, only `200` and `201` were, and `201` held the payer on the Ottu page; now any `2xx` lets the redirect proceed.</Attribute>
<Attribute name="Retries follow a fixed schedule" id="change-retries">8 attempts over about 42 hours, for any failure. Your `retries` and `backoff_factor` settings are no longer used. See the [retry schedule](/developers/webhooks#retry-schedule).</Attribute>
<Attribute name="The event id is in the body" id="change-event-id">`id` in the body, and the same value in the `Idempotency-Key` header.</Attribute>
<Attribute name="Four new events" id="new-moments">`payment.created`, `payment.attempted`, `payment.refund_pending` and `payment.refund_rejected` are new: handle the ones you need and answer `2xx` to the rest.</Attribute>
<Attribute name="Order is not guaranteed" id="change-order">`payment.created` can arrive after a fast `payment.paid`: see [Order and unknown events](/developers/webhooks/reference#ordering).</Attribute>
<Attribute name="A moment with no event sends nothing" id="no-type">A payment moment with no [event](/developers/webhooks/reference#catalogue) sends nothing, and a payer waiting on it moves to the failure state.</Attribute>
</AttributeList>

<Visual>

<JsonCard title="A v3 event · payment.paid" json={paidFull} />

</Visual>

</Beside>

<Beside>

## Field map {#field-map}

Every old field, and where it is now. In v3, refunds, captures and voids use the same keys as payments: `data.status`, `data.operation` and the attempt keys describe the operation, while `data.session_id` stays the original payment's.

<AttributeList>
<Attribute name="The payment body" id="map-payment-body">**Now:** `data`, in `payment.*` events.</Attribute>
<Attribute name="The operation body (refund, capture, void)" id="map-operation-body">**Now:** `data`, the same flat object. A refund is `payment.refunded` with `data.operation` equal to `refund`, a void is `payment.voided`, and a capture is `payment.paid` with `data.operation` equal to `capture`.</Attribute>
<Attribute name="session_id, order_no, payment_type, message, agreement, extra" id="map-same-name">**Now:** the same names, inside `data`. `extra` no longer carries `merchant_id`.</Attribute>
<Attribute name="The autopay block" id="map-autopay">**Now:** not in the event. What happens to a subscription arrives as its own [`subscription.*` events](/developers/webhooks#subscription-events).</Attribute>
<Attribute name="state" id="map-state">**Now:** `data.status`. Renamed values: `refund_queued` is `refund_pending`, and `invalided` is `invalidated`.</Attribute>
<Attribute name="result" id="map-result">**Now:** `data.result`. It is `null` only on `payment.created` and `payment.deleted`.</Attribute>
<Attribute name="timestamp_utc" id="map-timestamp-utc">**Now:** `data.processed_at`, ISO 8601 UTC with `Z`. The time of the event itself is `created`.</Attribute>
<Attribute name="amount, currency_code" id="map-amount">**Now:** `data.amount`, `data.currency`. Money is a string with the currency's decimals.</Attribute>
<Attribute name="amount_details, fee" id="map-amount-details">**Now:** `data.connector`: `currency`, `amount`, `exchange_rate`, `fee`, `total`, in the payment provider's currency.</Attribute>
<Attribute name="paid_amount, settled_amount, refunded_amount, voided_amount, remaining_amount" id="map-totals">**Now:** `data.totals`: `paid`, `settled`, `refunded`, `refund_pending`, `voided`, `remaining`, in the payment's currency, fees excluded.</Attribute>
<Attribute name="customer_*" id="map-customer">**Now:** `data.customer`: `id`, `email`, `first_name`, `last_name`, `phone`, `phone_2` (was `customer_additional_phone`), `birthdate`.</Attribute>
<Attribute name="customer_address_*" id="map-billing-address">**Now:** `data.billing_address`: `line1`, `line2`, `city`, `state`, `country`, `postal_code`.</Attribute>
<Attribute name="customer_shipping_address" id="map-shipping-address">**Now:** `data.shipping_address`, a fixed set of keys that is always present.</Attribute>
<Attribute name="gateway_account, gateway_name, gateway_response, pg_params, reference_number" id="map-connector">**Now:** `data.connector`: `code`, `identifier` and `processor`, `responses`, `params`, `reference_number`. `params` keep their bilingual labels: see [Connector Params](/developers/webhooks/pg-params).</Attribute>
<Attribute name="token" id="map-token">**Now:** `data.card`, the card used in the attempt. `data.card.token` is set when the card is saved.</Attribute>
<Attribute name="customer_wallet_transactions" id="map-wallets">**Now:** `data.wallets`, one entry per wallet leg.</Attribute>
<Attribute name="initiator" id="map-initiator">**Now:** `data.created_by` for who created the payment, and `initiator` in the envelope for who caused the event. Both are an [actor](/developers/webhooks/reference#actor).</Attribute>
<Attribute name="Operation source (input, pg)" id="map-source">**Now:** `initiator.kind`: `user`, `api_key`, `customer`, `system` or `connector`.</Attribute>
<Attribute name="Operation reference_number" id="map-operation-reference">**Now:** `data.connector.reference_number`, the operation's own reference. `data.session_id` is the original payment's.</Attribute>
<Attribute name="signature" id="map-signature">**Now:** the `Ottu-Signature` header. Verify it on the raw body: [Verify signatures](/developers/webhooks/verify-signatures#verify-v2).</Attribute>
<Attribute name="is_sandbox" id="map-is-sandbox">**Now:** `is_sandbox` in the envelope. `data` does not repeat it.</Attribute>
<Attribute name="extra.merchant_id" id="map-merchant-id">**Now:** `merchant_id` in the envelope. It is no longer in `data.extra`.</Attribute>
<Attribute name="Detecting a refund from state" id="map-detect-refund">**Now:** the event `payment.refunded`. The payment's own status stays `paid`.</Attribute>
<Attribute name="Detecting success from result or state" id="map-detect-success">**Now:** `event`: `payment.paid`, `payment.authorized` or `payment.cod`. Branch on `event` first, then read the details.</Attribute>
<Attribute name="Detecting duplicates from session_id or reference_number" id="map-duplicates">**Now:** the event `id`, also sent as `Idempotency-Key`. Keep your check on the reference as well.</Attribute>
<Attribute name="Not carried over" id="map-not-carried">`transactions`, `transaction_log_id`, `capture_delivery_address`, `capture_delivery_location` and `card_acceptance_criteria`.</Attribute>
</AttributeList>

<Visual>

<JsonCard title="data · payment.paid" json={paidFull.data} />

</Visual>

</Beside>

<Beside>

## After the switch {#after-the-switch}

<AttributeList>
<Attribute name="The receiver answers 400 to every event" id="after-400">The parser still expects XML or the old flat body. Parse the JSON event and read `data`.</Attribute>
<Attribute name="Every signature check fails" id="after-signature">The code verifies the body `signature` field, which no longer exists. Verify `Ottu-Signature` on the raw bytes.</Attribute>
<Attribute name="The signature fails on some payments only" id="after-signature-some">The body was parsed and re-serialised before verifying. [Verify before parsing](/developers/webhooks/verify-signatures#verify-v2).</Attribute>
<Attribute name="Payers stay on the Ottu page" id="after-payer-waits">The receiver answered something other than `2xx`. Answer `200` within the timeout.</Attribute>
<Attribute name="Refund logic never runs" id="after-refund">The code waits for `state == "refunded"`. Branch on `event == "payment.refunded"`.</Attribute>
<Attribute name="A refund_queued or invalided comparison never matches" id="after-renamed">Those values are renamed. Compare with `refund_pending` and `invalidated`.</Attribute>
<Attribute name="An order is fulfilled twice" id="after-duplicates">The receiver does not de-duplicate. Use the event `id` and the business reference: [Drop duplicates](/developers/webhooks/reference#drop-duplicates).</Attribute>
</AttributeList>

<Visual>

<JsonCard
  title="What a v3 receiver reads"
  json={refundPending}
  keys={["id", "event", "data.status"]}
  caption="Branch on event, keep the id, compare data.status with the v3 names."
/>

</Visual>

</Beside>

## What's Next?

- [**Webhooks guide**](/developers/webhooks): set up and build the v3 receiver.
- [**Events**](/developers/webhooks#api-reference): the event object and every event.
- [**Verify signatures**](/developers/webhooks/verify-signatures#verify-v2): the signature check.
- [**The old webhook docs**](/developers/webhooks/legacy): the pages for format 2.
