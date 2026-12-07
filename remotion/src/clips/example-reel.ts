import type { ReelClip } from "./types";

// An example to copy, not a clip on any page: it has no `output`, so
// `npm run render -- example-reel` writes it to remotion/out/. It reuses the
// AutoPay customer page screenshots the business page already shows.
export const exampleReel: ReelClip = {
  kind: "reel",
  id: "example-reel",
  label: "AutoPay",
  slides: [
    {
      image: "img/business/autopay/portal-01-summary-active.png",
      title: "The customer's page",
      caption: "Plan, status, next charge, saved cards and history on one page.",
    },
    {
      image: "img/business/autopay/cards-02-add-card.png",
      title: "Add a card",
      caption: "A secure checkout saves the new card. No payment is taken.",
    },
    {
      image: "img/business/autopay/reactivation-01-confirm.png",
      title: "Undo a cancellation",
      caption: "One click, no new checkout.",
      seconds: 4,
    },
  ],
};
