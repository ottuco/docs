/** One screenshot of a reel, with the text shown above it. */
export type Slide = {
  /**
   * The screenshot, as a path inside the docs `static/` folder, e.g.
   * "img/business/autopay/portal-01-summary-active.png". Use the real
   * product screenshots the docs pages already show.
   */
  image: string;
  title: string;
  caption?: string;
  /** Seconds this slide stays on screen (default 3.5). */
  seconds?: number;
};

/** A caption shown over a recording from one second to another. */
export type Caption = {
  from: number;
  to: number;
  text: string;
  /**
   * Where the caption sits: "bottom" (default) or "top", for a stretch where
   * the product shows something at the bottom (a toast, a button).
   */
  place?: "top" | "bottom";
};

/** What every clip has, whatever it is made of. */
type ClipBase = {
  /** Composition id and file name: lowercase words with dashes. */
  id: string;
  /**
   * Where `npm run render` writes the MP4 and its poster, as a path inside
   * the docs `static/` folder without the extension, e.g.
   * "video/autopay/add-card". Leave it out while you iterate: the clip then
   * goes to remotion/out/ (not committed).
   */
  output?: string;
  /** Second of the clip used as the poster image (default 1). */
  posterSecond?: number;
};

/** A clip made from screenshots (src/components/Reel.tsx). */
export type ReelClip = ClipBase & {
  kind: "reel";
  /** The small label above each title, usually the feature name ("AutoPay"). */
  label: string;
  slides: Slide[];
};

/**
 * A screen recording (made with record/) with captions on top
 * (src/components/CaptionedVideo.tsx).
 */
export type CaptionedClip = ClipBase & {
  kind: "captions";
  /**
   * The recording without captions, as a file name in remotion/sources/
   * (kept out of static/, so it is not deployed).
   */
  video: string;
  /** Its length in seconds, and its size in pixels. */
  seconds: number;
  width: number;
  height: number;
  /** In order, not overlapping: one line each, about ten words. */
  captions: Caption[];
};

export type ClipSpec = ReelClip | CaptionedClip;
