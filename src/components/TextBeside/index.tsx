// Text on the left, a visual on the right (a live demo, a diagram, a code
// sample), Stripe style, in the page's one split (SplitColumns): the shorter
// column stays in view while the other scrolls by, so neither shows a large
// empty block (#161111 R10, R13, R23). Below 1200px the text comes first and
// the visual follows, full width.
//
// Usage in MDX:
//   <TextBeside visual={<AutoPayDemo />}>
//
//   The text about the visual, as ordinary paragraphs.
//
//   </TextBeside>
//
// A screenshot as the visual: visual={<ZoomImage src="/img/…" alt="…" />}
// (src/components/Lightbox). It opens large on click.
//
// A wide visual (a diagram with lanes) next to short text:
// <TextBeside wideVisual visual={…}> gives it 60% instead of 45%.
import React from "react";
import SplitColumns from "@site/src/components/SplitColumns";
import styles from "./styles.module.css";

export default function TextBeside({
  visual,
  wideVisual = false,
  children,
}: {
  /** What goes on the right. */
  visual: React.ReactNode;
  /** The visual gets 60% of the width, the text 40% (default 45 / 55). */
  wideVisual?: boolean;
  /** The text on the left. */
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <SplitColumns aside={visual} className={wideVisual ? styles.wideVisual : undefined}>
      {children}
    </SplitColumns>
  );
}
