---
title: Connector Params
sidebar_label: Connector Params
description: Unified payment provider response fields — search and browse all pg_params fields that Ottu normalizes across 50+ connectors.
---

import Tabs from "@theme/Tabs";
import TabItem from "@theme/TabItem";
import PGParamsReference from "@site/src/components/PGParamsReference";
import FAQ, { FAQItem } from '@site/src/components/FAQ';

# Connector Params

Every payment provider returns transaction results in its own format — different field names, different nesting structures, even different response shapes for the same provider depending on the transaction type. Ottu sits in front of [50+ connectors](/business/payments/gateways/) and normalizes all of these varied responses into a consistent set of fields called **`pg_params`**.

When your webhook handler reads `pg_params.card_number`, you get the masked card number regardless of whether the transaction was processed by KNET, MPGS, Cybersource, Tap, or any other payment provider. No provider-specific parsing required.

## Why Connector Params Matter {#why-pg-params-matter}

If you parse the raw `gateway_response` directly, your code is tightly coupled to one payment provider's format. The moment you add a second connector or switch providers, your webhook handler breaks and requires new development work.

`pg_params` eliminates this problem. Ottu does the heavy lifting of extracting and normalizing fields from every payment provider's unique response format, so your code stays the same regardless of which provider processed the transaction.

**Without connector params** — parsing raw payment provider responses:

```json title="KNET gateway_response"
{ "auth": "A83921", "tranid": "9201831", "trackid": "TRK001", "ref": "REF001" }
```

```json title="MPGS gateway_response"
{
  "transaction": [{ "transaction": { "authorizationCode": "A83921" } }],
  "order": { "id": "9201831", "reference": "REF001" }
}
```

Two completely different structures. Your code would need separate parsing logic for each.

**With connector params** — same fields, every payment provider:

```json title="pg_params (identical structure regardless of gateway)"
{ "auth_code": "A83921", "transaction_id": "9201831", "ref": "REF001" }
```

:::tip[Switch connectors without code changes]
Always build your webhook handling logic against `pg_params`. When you add a new connector or switch from one connector to another, your code keeps working — Ottu handles the extraction and normalization behind the scenes.
:::

## Where Connector Params Appear {#where-pg-params-appear}

`pg_params` is included in:

- [**Payment webhooks**](/developers/webhooks/payment-events/) — the `pg_params` object in every payment notification
- [**Operation webhooks**](/developers/webhooks/operation-events/) — the `pg_params` object in refund, capture, and void notifications
- [**Payment Status Query**](/developers/payments/psq/) — the response includes the same normalized fields

The raw `gateway_response` is also included in webhook payloads for audit purposes, but you should not rely on it for business logic.

## Field Reference

Search or filter all normalized fields below. Click any field name to get a shareable link.

<PGParamsReference />

:::info[Need a parameter that's not listed?]
If you need a payment provider response field that isn't currently in `pg_params`, contact us at **csd@ottu.com** and we'll add it. New parameters are added regularly as merchants request them.
:::

## pg_params vs gateway_response

Both fields are included in webhook payloads. Here's when to use each:

|                 | `pg_params`                             | `gateway_response`                               |
| --------------- | --------------------------------------- | ------------------------------------------------ |
| **Format**      | Consistent across all connectors        | Varies by payment provider                       |
| **Structure**   | Flat key-value object                   | Nested, provider-specific                        |
| **Stability**   | Field names are fixed                   | Can change when a provider updates their API     |
| **Use for**     | Business logic, display, reconciliation | Audit trails, debugging, provider support tickets |
| **Recommended** | Yes — primary integration field         | Store for audit, don't build logic on it         |

:::warning
The raw `gateway_response` format can change without notice when a payment provider updates their API. Building business logic on raw provider responses means your integration can break at any time. Use `pg_params` for all programmatic decisions.
:::

## Code Examples

Here's how to extract `pg_params` from a webhook payload:

<Tabs groupId="language">
<TabItem value="python" label="Python">

```python title="webhook_handler.py"
import json
from flask import Flask, request

app = Flask(__name__)

@app.route("/webhook", methods=["POST"])
def handle_webhook():
    payload = request.get_json()

    # Use pg_params for normalized gateway fields
    pg_params = payload.get("pg_params", {})

    auth_code = pg_params.get("auth_code", "")
    card_number = pg_params.get("card_number", "")
    rrn = pg_params.get("rrn", "")
    transaction_id = pg_params.get("transaction_id", "")

    # Use the top-level 'state' for payment status
    state = payload.get("state")

    print(f"Payment {state}: card={card_number}, auth={auth_code}, rrn={rrn}")

    # Store the raw gateway_response for audit purposes only
    gateway_response = payload.get("gateway_response", {})
    save_audit_log(gateway_response)

    return "OK", 200
```

</TabItem>
<TabItem value="node" label="Node.js">

```javascript title="webhookHandler.js"
const express = require("express");
const app = express();

app.use(express.json());

app.post("/webhook", (req, res) => {
  const payload = req.body;

  // Use pg_params for normalized gateway fields
  const pgParams = payload.pg_params || {};

  const authCode = pgParams.auth_code || "";
  const cardNumber = pgParams.card_number || "";
  const rrn = pgParams.rrn || "";
  const transactionId = pgParams.transaction_id || "";

  // Use the top-level 'state' for payment status
  const state = payload.state;

  console.log(
    `Payment ${state}: card=${cardNumber}, auth=${authCode}, rrn=${rrn}`
  );

  // Store the raw gateway_response for audit purposes only
  const gatewayResponse = payload.gateway_response || {};
  saveAuditLog(gatewayResponse);

  res.sendStatus(200);
});
```

</TabItem>
<TabItem value="php" label="PHP">

```php title="webhook_handler.php"
<?php

$payload = json_decode(file_get_contents('php://input'), true);

// Use pg_params for normalized gateway fields
$pgParams = $payload['pg_params'] ?? [];

$authCode = $pgParams['auth_code'] ?? '';
$cardNumber = $pgParams['card_number'] ?? '';
$rrn = $pgParams['rrn'] ?? '';
$transactionId = $pgParams['transaction_id'] ?? '';

// Use the top-level 'state' for payment status
$state = $payload['state'];

error_log("Payment {$state}: card={$cardNumber}, auth={$authCode}, rrn={$rrn}");

// Store the raw gateway_response for audit purposes only
$gatewayResponse = $payload['gateway_response'] ?? [];
saveAuditLog($gatewayResponse);

http_response_code(200);
echo 'OK';
```

</TabItem>
</Tabs>

## FAQ

<FAQ>
  <FAQItem question="What if a field I need is not in pg_params?">
    Contact us at **csd@ottu.com** with the field you need and which payment provider returns it. We'll add it to the normalized `pg_params` set. New parameters are added regularly.
  </FAQItem>
  <FAQItem question="Are pg_params available for all connectors?">
    Yes. Ottu normalizes responses from all [50+ supported connectors](/business/payments/gateways/). The same `pg_params` fields are available regardless of which payment provider processed the transaction.
  </FAQItem>
  <FAQItem question="Can pg_params fields be empty?">
    Yes. Not all payment providers return all fields. For example, `dcc_payer_amount` is only present when Dynamic Currency Conversion is active, and `card_holder` depends on whether the payment provider includes cardholder details in its response. Only fields available from the provider's response are populated — empty fields are omitted from the object.
  </FAQItem>
  <FAQItem question="Should I still store the raw gateway_response?">
    Yes — store it for audit and debugging purposes. If you ever need to open a support ticket with a payment provider, they'll want to see their original response. But don't build your processing logic on it.
  </FAQItem>
  <FAQItem question="Do operation webhooks include pg_params too?">
    Yes. [Operation webhooks](/developers/webhooks/operation-events/) (refunds, captures, voids) include `pg_params` with the same normalized fields.
  </FAQItem>
</FAQ>

## What's Next?

- [**Payment Events**](/developers/webhooks/payment-events/) — Full webhook payload reference for payment notifications
- [**Operation Events**](/developers/webhooks/operation-events/) — Webhook notifications for refunds, captures, and voids
- [**Verify Signatures**](/developers/webhooks/verify-signatures/) — Validate webhook authenticity with HMAC-SHA256
- [**Webhooks Overview**](./) — Setup, delivery guarantees, and configuration
