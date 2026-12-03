// The webhook events an AutoPay integration receives, for the Events tab of
// the API Reference shortcut box (docs/developers/payments/autopay/index.mdx).
// Two groups: everything after the first charge is reported as subscription.*
// events, to a webhook endpoint only; the first charge is an ordinary checkout
// payment, so it sends the v3 payment events to its webhook_url.
// Each event is one short line; what to do on it is in its entry: subscription
// events in the page's own "Webhook events" section, payment events on the
// Webhooks Reference page (#161111 R21).
import type { ShortcutEvent } from "@site/src/components/ApiReference/Shortcuts";

const SUBSCRIPTION = "Subscription: to your events endpoint";
const FIRST_CHARGE = "First charge: to your webhook_url";

const subscription: [string, string][] = [
  ["created", "Your checkout call made it."],
  ["activated", "First payment confirmed."],
  ["setup_failed", "Setup did not complete."],
  ["renewed", "A billing cycle was paid."],
  ["payment_failed", "One charge attempt failed."],
  ["past_due", "The last retry failed."],
  ["card_updated", "The customer changed the card."],
  ["cancel_scheduled", "It ends with the period."],
  ["cancel_reverted", "The customer undid it."],
  ["canceled", "Billing stopped."],
  ["expired", "The last cycle was paid."],
];

const firstCharge: [string, string][] = [
  ["created", "Your Create call made the payment."],
  ["pending", "The customer opened the checkout."],
  ["attempted", "One try failed; another is allowed."],
  ["paid", "The customer paid."],
  ["failed", "It failed and allows no other try."],
  ["expired", "The checkout expired unpaid."],
];

export const autopayEvents: ShortcutEvent[] = [
  ...subscription.map(([event, meaning]) => ({
    name: `subscription.${event}`,
    meaning,
    href: `#event-${event.replace(/_/g, "-")}`,
    group: SUBSCRIPTION,
  })),
  ...firstCharge.map(([event, meaning]) => ({
    name: `payment.${event}`,
    meaning,
    href: `/developers/webhooks/reference/#payment-${event}`,
    group: FIRST_CHARGE,
  })),
];
