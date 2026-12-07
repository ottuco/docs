// AutoPay, from sign-up to the customer managing their subscription.
// Usage in MDX:  import AutoPayStory from "@site/src/diagrams/flow/AutoPayStory";  <AutoPayStory />
import React from "react";
import {
  mdiAccount,
  mdiAccountCogOutline,
  mdiCalendarSync,
  mdiCheckDecagramOutline,
  mdiCreditCardCheckOutline,
  mdiCreditCardOutline,
  mdiEmailOutline,
  mdiServer,
  mdiShieldCheckOutline,
  mdiShoppingOutline,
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
// the reader's own part: Merchant's part, Ottu's part, Customer's part.
const customer = {
  title: "Customer",
  icon: mdiAccount,
  chip: "Customer's part",
  chipOrder: 2,
};
const merchant = {
  title: "You (merchant)",
  icon: mdiServer,
  chip: "Merchant's part",
  chipOrder: 0,
};
const ottu = {
  title: "Ottu",
  icon: mdiShieldCheckOutline,
  chip: "Ottu's part",
  chipOrder: 1,
};

const autopayLanes: StoryLane[] = [
  {
    ...customer,
    about: {
      does: "Pays the first charge once, in Ottu's checkout: on Ottu's page, or on your page with the Checkout SDK. After that they only act on the emails and their own page.",
      relies:
        "Ottu for the charges and emails, and you for the link to their page.",
    },
  },
  {
    ...merchant,
    about: {
      does: "Makes one Checkout API call, sends the customer to pay, and starts the service once the subscription is active.",
      relies:
        "Ottu for the result of the first charge, and for subscription events (such as renewed and past_due) on the events endpoint Ottu support sets up.",
    },
  },
  {
    ...ottu,
    about: {
      does: "Hosts the checkout, saves the card, charges each cycle, retries failed charges, sends the emails and hosts the customer's page.",
      relies: "The first payment, and a connector that supports auto-debit.",
    },
  },
];
const autopaySteps: StoryStep[] = [
  {
    lane: 0,
    title: "Subscribes on your site",
    sub: "Chooses a subscription",
    icon: mdiShoppingOutline,
    detail: "Your customer chooses a subscription on your website or app.",
  },
  {
    lane: 1,
    title: "Creates the subscription",
    sub: "One Checkout API call",
    icon: mdiServer,
    detail:
      "Send one Checkout API call with the amount and its schedule, and store the subscription ID it returns.",
  },
  {
    lane: 2,
    title: "Shows the checkout",
    sub: "For the first charge",
    icon: mdiCreditCardOutline,
    tone: "accent",
    detail: "Send your customer to the checkout_url, or start the Checkout SDK on your page with the session_id. Both take the same first payment.",
  },
  {
    lane: 0,
    title: "Pays the first charge",
    sub: "Card is saved",
    icon: mdiCreditCardCheckOutline,
    detail:
      "Ottu saves the card, so later charges need no action from them. With a 0.000 first charge, no money moves and the card is only saved.",
  },
  {
    lane: 2,
    title: "Sends you the result",
    sub: "Webhook",
    icon: mdiWebhook,
    tone: "info",
    detail:
      "Ottu sends the result to your webhook URL, if you set one. The subscription can still be pending_setup at this point.",
  },
  {
    lane: 1,
    title: "Starts the service",
    sub: "Once status is active",
    icon: mdiCheckDecagramOutline,
    tone: "success",
    detail:
      "Ottu sends subscription.activated when it confirms the first payment. Start the service on that event.",
  },
  {
    lane: 2,
    title: "Charges every cycle",
    sub: "Retries · reminder emails",
    icon: mdiCalendarSync,
    tone: "accent",
    detail:
      "Ottu generates each billing cycle, emails a reminder, charges the saved card and retries failed charges.",
  },
  {
    lane: 0,
    title: "Gets emails with a link",
    sub: "Upcoming charge · failed",
    icon: mdiEmailOutline,
    detail: "Every email links to their private page.",
  },
  {
    lane: 0,
    title: "Manages it on their page",
    sub: "Cards · history · cancel",
    icon: mdiAccountCogOutline,
    tone: "success",
    detail:
      "They can add or switch a card, see their history, pay an overdue balance, and cancel or undo a pending cancellation.",
  },
];
const autopayJourneys: StoryJourney[] = [
  {
    name: "First charge",
    stops: [
      { step: 1, text: "Your customer chooses a subscription on your site." },
      {
        step: 2,
        text: "You make one Checkout API call and store the subscription ID.",
      },
      { step: 3, text: "You show the checkout: Ottu's page, or the Checkout SDK on your page." },
      { step: 4, text: "Your customer pays, and Ottu saves the card." },
      {
        step: 5,
        text: "Ottu sends the result to your webhook URL. Treat it as payment received, activation pending.",
      },
      {
        step: 6,
        text: "Ottu sends subscription.activated when it confirms the first payment. Start the service on that event.",
      },
    ],
  },
  {
    name: "Every cycle",
    stops: [
      {
        step: 7,
        text: "Ottu emails a reminder, then charges the saved card on the billing date.",
      },
      {
        step: 8,
        text: "Your customer gets the reminder with a link to their page.",
      },
    ],
  },
  {
    name: "Payment fails",
    stops: [
      {
        step: 7,
        text: "Ottu retries one hour apart, 3 retries by default. When the last one fails, the subscription becomes past_due.",
      },
      {
        step: 8,
        text: "Ottu emails your customer after each failed attempt, then a final-failure email. It never cancels on its own.",
      },
      {
        step: 9,
        text: "Your customer pays the balance on their page, or you cancel. Ottu sends subscription.past_due to your events endpoint.",
      },
    ],
  },
  {
    name: "Customer cancels",
    stops: [
      { step: 8, text: "Your customer opens the link from any email." },
      {
        step: 9,
        text: "They cancel on their page. It takes effect at the end of the paid period, and they can undo it until then.",
      },
    ],
  },
];
const autopayLinks: StoryLink[] = [
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6, undefined, "reply"],
  [5, 7, "then, every cycle"],
  [7, 8, undefined, "reply"],
  [8, 9],
];

export default function AutoPayStory(): React.JSX.Element {
  return (
    <StoryDiagram
      title="How AutoPay works"
      sub={`"You" is the merchant: your server makes one call, Ottu runs the rest · click a side or a step, or walk a journey`}
      lanes={autopayLanes}
      steps={autopaySteps}
      links={autopayLinks}
      journeys={autopayJourneys}
      // Beside the Workflow steps (#161111 R23): the buttons go above the
      // lanes, so the lanes get the column's full width.
      controls="top"
      fillWidth
      name="autopay"
    />
  );
}
