// Webhook delivery: one event, a failed first attempt, a retry the receiver de-duplicates.
// Usage in MDX (as AutoPayStory): import WebhookDeliveryStory from "@site/src/diagrams/flow/WebhookDeliveryStory";  <WebhookDeliveryStory />
import React from "react";
import {
  mdiAccount,
  mdiAlertCircleOutline,
  mdiCreditCardOutline,
  mdiCheckDecagramOutline,
  mdiContentCopy,
  mdiDatabasePlusOutline,
  mdiPackageVariantClosed,
  mdiReplay,
  mdiReplyOutline,
  mdiServer,
  mdiShieldCheckOutline,
  mdiShieldKeyOutline,
  mdiWebhook,
} from "@mdi/js";
import {
  StoryDiagram,
  type StoryJourney,
  type StoryLane,
  type StoryLink,
  type StoryStep,
} from "@site/src/components/FlowDiagram";

// The lanes follow the flow (the customer starts it); the chips start with
// the reader's own part: Merchant's part, Ottu's part, Customer's part, as
// on AutoPay's story.
const lanes: StoryLane[] = [
  {
    title: "Customer",
    icon: mdiAccount,
    chip: "Customer's part",
    chipOrder: 2,
    about: {
      does: "Pays the order. That payment is what the event reports.",
      relies: "Ottu's checkout, on Ottu's page or yours.",
    },
  },
  {
    title: "You (merchant)",
    icon: mdiServer,
    chip: "Merchant's part",
    chipOrder: 0,
    about: {
      does: "Your receiver verifies the signature, stores each event id once under a unique key, answers 2xx, and fulfils the order once.",
      relies: "Ottu-Signature and Idempotency-Key on every attempt.",
    },
  },
  {
    title: "Ottu",
    icon: mdiShieldCheckOutline,
    chip: "Ottu's part",
    chipOrder: 1,
    about: {
      does: "Records each event once, signs every attempt, and retries until your receiver answers 2xx or 8 attempts have failed.",
      relies: "A public HTTPS webhook URL that answers quickly.",
    },
  },
];

const steps: StoryStep[] = [
  {
    lane: 0,
    title: "Pays the order",
    sub: "On the checkout",
    icon: mdiCreditCardOutline,
    detail: "Your customer pays. Ottu marks the payment paid, and that is the event your server receives.",
  },
  {
    lane: 2,
    title: "Records the event",
    sub: "Body stored once",
    icon: mdiDatabasePlusOutline,
    tone: "accent",
    detail:
      "Ottu records event evt_X and stores its body bytes once, so every attempt sends exactly the same bytes.",
  },
  {
    lane: 2,
    title: "Sends attempt 1",
    sub: "Signed POST",
    icon: mdiWebhook,
    detail:
      "Ottu posts the body with an Ottu-Signature header and Idempotency-Key: evt_X.",
  },
  {
    lane: 1,
    title: "Verifies the signature",
    sub: "v2 on the raw body",
    icon: mdiShieldKeyOutline,
    detail:
      "Compute the v2 HMAC over the timestamp and the raw body bytes before parsing the JSON. Reject the request if it does not match.",
  },
  {
    lane: 1,
    title: "Stores evt_X",
    sub: "First time",
    icon: mdiDatabasePlusOutline,
    detail:
      "Insert the Idempotency-Key under a unique constraint. The first insert succeeds, so this event is new.",
  },
  {
    lane: 1,
    title: "Fulfils the order",
    sub: "Checks the reference",
    icon: mdiPackageVariantClosed,
    detail:
      "Before fulfilling, check that the order or connector.reference_number has not already been applied. Two events can describe the same outcome.",
  },
  {
    lane: 1,
    title: "Times out or fails",
    sub: "Timeout or 5xx",
    icon: mdiAlertCircleOutline,
    tone: "danger",
    detail:
      "The answer does not reach Ottu in time, or it is not 2xx. Ottu counts the attempt as failed.",
  },
  {
    lane: 2,
    title: "Waits, then retries",
    sub: "1 min ± 10%",
    icon: mdiReplay,
    tone: "accent",
    detail:
      "Retries follow 1m, 5m, 30m, 2h, 5h, 10h and 24h, each ± 10%: 8 attempts over about 42 hours. Each one sends the same bytes and the same key with a fresh signature.",
  },
  {
    lane: 1,
    title: "Finds evt_X already",
    sub: "Duplicate key",
    icon: mdiContentCopy,
    detail:
      "The unique insert fails, so your receiver knows this event was already processed.",
  },
  {
    lane: 1,
    title: "Answers 200, skips work",
    sub: "Nothing reprocessed",
    icon: mdiReplyOutline,
    tone: "info",
    detail:
      "Answer 2xx without fulfilling the order again. Any 2xx tells Ottu the event arrived.",
  },
  {
    lane: 2,
    title: "Marks it delivered",
    sub: "Retries stop",
    icon: mdiCheckDecagramOutline,
    tone: "success",
    detail:
      "Any 2xx stops the retries. If all 8 attempts fail, Ottu marks the delivery failed and sends one failure email.",
  },
];

// [from step, to step, label?, kind?]. Steps are 1-based.
const links: StoryLink[] = [
  [1, 2, "payment.paid"],
  [2, 3],
  [3, 4, "Attempt 1"],
  [4, 5],
  [5, 6, undefined, "reply"],
  [6, 7],
  [7, 8, undefined, "reply"],
  [8, 9, "Attempt 2"],
  [9, 10, undefined, "reply"],
  [10, 11, undefined, "reply"],
];

const journeys: StoryJourney[] = [
  {
    name: "Delivered on the retry",
    stops: [
      { step: 1, text: "Your customer pays; the payment is paid." },
      { step: 2, text: "Ottu records the event and its body once." },
      { step: 3, text: "Attempt 1 arrives, signed, with Idempotency-Key evt_X." },
      { step: 4, text: "Your receiver verifies v2 on the raw body." },
      { step: 5, text: "evt_X is new, so your database stores it." },
      { step: 6, text: "You fulfil the order after checking your own reference." },
      { step: 7, text: "Your answer times out, so Ottu sees a failure." },
      { step: 8, text: "After about a minute Ottu sends the same bytes and key again." },
      { step: 9, text: "Your database already has evt_X." },
      { step: 10, text: "You answer 200 and do not fulfil the order twice." },
      { step: 11, text: "Ottu marks the event delivered and stops retrying." },
    ],
  },
  {
    name: "If every attempt fails",
    stops: [
      { step: 1, text: "Your customer pays; the payment is paid." },
      { step: 3, text: "Ottu sends attempt 1." },
      { step: 7, text: "Your receiver times out, returns 5xx, or any other non-2xx answer." },
      {
        step: 8,
        text: "Ottu retries on the schedule, up to 8 attempts over about 42 hours.",
      },
      {
        step: 11,
        text: "When attempt 8 also fails, the delivery is marked failed and one failure email goes to your webhook recipients.",
      },
    ],
  },
];

export default function WebhookDeliveryStory(): React.JSX.Element {
  return (
    <StoryDiagram
      title="How a webhook is delivered"
      sub="One event, a failed first attempt, a retry you skip · click a side or a step, or walk a journey"
      lanes={lanes}
      steps={steps}
      links={links}
      journeys={journeys}
      controls="side"
      fillWidth
    />
  );
}
