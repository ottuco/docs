---
title: Connector Params
sidebar_label: Connector Params
description: The payment provider fields Ottu normalizes across 50+ connectors - one set of names in connector.params, whatever payment provider processed the payment.
displayed_sidebar: developerSidebar
hide_table_of_contents: true
---

import PGParamsReference from "@site/src/components/PGParamsReference";
import FAQ, { FAQItem } from "@site/src/components/FAQ";
import Beside, { Visual } from "@site/src/components/Beside";

# Connector Params

Every payment provider answers in its own format: other field names, other nesting. Ottu sits in front of [50+ connectors](/business/payments/gateways/) and turns each answer into one set of fields, the **connector params**. `auth_code` is the authorization code whether KNET, MPGS or Cybersource processed the payment, so your code never parses a payment provider's own format.

## Where they are {#where}

<Beside>

#### In a webhook event {#in-events}

`data.connector.params`. Each param is an object with a `value` and a bilingual `label` (`en` and `ar`). Read `value` in your code, and show `label` to people.

#### In the Payment Status Query v3 {#in-psq}

The same object, as `connector.params` on [each attempt](/developers/payments/psq#attempts).

#### In a direct payment answer {#in-direct-payments}

The answers of auto-debit, [native payments](/developers/payments/native-payments), [wallet](/developers/payments/wallet) and cash payments carry a plain object named `pg_params`, with the value only: `pg_params.auth_code`.

A param is present only when the payment provider returned it. `dcc_payer_amount`, for example, exists only when Dynamic Currency Conversion ran.

<Visual>

```json title="connector.params in an event"
{
  "connector": {
    "code": "mpgs",
    "reference_number": "GOLDENATT1",
    "params": {
      "auth_code": {
        "label": {
          "en": "Auth Code",
          "ar": "رمز التفويض"
        },
        "value": "A83921"
      }
    },
    "responses": [
      {
        "step": "pay",
        "at": "2026-10-22T10:00:00Z",
        "body": {
          "result": "SUCCESS"
        }
      }
    ]
  }
}
```

</Visual>

</Beside>

## Params or raw responses? {#params-or-responses}

An event carries both. Build on the params.

#### `connector.params` {#use-params}

The same names for every connector, and the names never change. Use them for business logic, display and [reconciliation](/developers/webhooks#payment-to-settlement).

#### `connector.responses` {#use-responses}

The payment provider's own answers, as JSON, one per call. Their shape differs per payment provider and can change when the payment provider updates its API. Store them for audit and for support tickets with the payment provider. Do not build logic on them.

## Field reference {#field-reference}

Every param, with its own link.

<PGParamsReference />

Need a payment provider field that is not listed? Write to **csd@ottu.com** with the field and the payment provider that returns it. New params are added regularly.

## FAQ

<FAQ>
  <FAQItem question="Are connector params available for every connector?">
    Yes. Ottu normalizes the answers of every [supported connector](/business/payments/gateways/). The names are the same whichever payment provider processed the payment.
  </FAQItem>
  <FAQItem question="Can a param be missing?">
    Yes. A payment provider does not return every field, so only the params it returned are present. `card_holder`, for example, depends on whether the payment provider includes cardholder details.
  </FAQItem>
  <FAQItem question="Should I still store the raw payment provider responses?">
    Yes, for audit and debugging. A payment provider's support team will ask for its original answer. Keep your processing logic on the params.
  </FAQItem>
  <FAQItem question="Do refunds, captures and voids carry params too?">
    Yes. Their events carry `data.connector.params` for the operation's own attempt.
  </FAQItem>
</FAQ>

## What's Next?

- [**The Payment Object**](/developers/payments/payment-object): where `connector` sits in the event object.
- [**Reconciliation**](/developers/webhooks#confirm-a-payment): match a payment to a bank settlement line with its params.
- [**Webhooks**](/developers/webhooks): set up and build the receiver.
