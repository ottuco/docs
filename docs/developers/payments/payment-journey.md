---
title: Payment Journey
sidebar_label: Payment Journey
hide_table_of_contents: true
---

import PaymentJourney from "@site/src/components/PaymentJourney";

# Payment Journey

This interactive guide walks you through a complete payment integration with Ottu. Each step is live — you'll make real API calls to our sandbox, render the actual Checkout SDK, receive real webhook notifications, and query payment status. No real charges are made.

<PaymentJourney />

## What You've Learned

- **Payment Methods API** discovers available connectors dynamically — add or remove connectors in the control panel and they're automatically reflected.
- **Checkout API** creates payment sessions with a single POST call, returning a `session_id` and `checkout_url`.
- **Two payment paths** — redirect customers to Ottu's hosted checkout page, or embed the Checkout SDK directly on your site.
- **Webhooks** deliver payment results to your server in real-time — this is the primary integration mechanism.
- **Connector Params** normalize payment provider responses into consistent fields — switch connectors without changing your webhook handling code.
- **Payment Status Query** is your fallback when webhooks don't arrive — same response structure, same fields.

## Dive Deeper

- [**Checkout API**](./checkout-api.mdx) — Full API reference with all parameters and response fields
- [**Checkout SDK**](/developers/payments/checkout-sdk/) — SDK integration guides for Web, iOS, Android, and Flutter
- [**Payment Methods**](/developers/payments/payment-methods/) — Connector discovery, filtering, and dynamic updates
- [**Webhooks**](/developers/webhooks/payment-events/) — Setup, payload reference, and signature verification
- [**Connector Params**](/developers/webhooks/pg-params/) — Normalized payment provider response fields for consistent webhook handling
- [**Payment Status Query**](/developers/payments/psq/) — Throttling rules, automatic PSQ, and timing guidance
- [**Recurring Payments**](/developers/cards-and-tokens/recurring-payments/) — Tokenization and auto-debit for saved cards
- [**Operations**](/developers/operations/) — Refund, capture, void, cancel, and expire payment transactions
- [**Payment States**](/developers/reference/payment-states/) — Complete state machine reference for payment transactions and attempts
