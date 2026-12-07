import type { CaptionedClip } from "./types";

// The AutoPay customer page demo on the business page ("The self-service
// page", #161111 R18): a sandbox recording made with record/, with one caption
// per step (#158914 R4: short captions saying what happens and why it matters
// to the merchant). The uncaptioned recording is remotion/sources/<video>.
export const autopayCustomerPage: CaptionedClip = {
  kind: "captions",
  id: "autopay-customer-page",
  video: "customer-page-demo.mp4",
  seconds: 49.8,
  width: 1280,
  height: 832,
  output: "video/autopay/customer-page-demo",
  posterSecond: 1,
  captions: [
    { from: 0, to: 7.5, text: "Your customer's own page: plan, status, next charge and saved cards" },
    { from: 7.5, to: 22.8, text: "Add a card: Ottu's secure checkout saves it, no payment taken" },
    { from: 22.8, to: 29.8, text: "Switch the active card: the next charge uses it" },
    // From here the page is scrolled to its top and its toasts and the
    // Reactivate button sit at the bottom: the captions go to the top.
    { from: 29.8, to: 38, text: "Cancel: your customer can say why", place: "top" },
    { from: 38, to: 43.5, text: "Access lasts to the end of the paid period", place: "top" },
    { from: 43.5, to: 49.8, text: "Changed their mind? Reactivate in one click, no new checkout", place: "top" },
  ],
};
