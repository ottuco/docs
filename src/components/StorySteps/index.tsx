// A numbered list of steps that lights the matching boxes of a story diagram
// (#161111 R23: "Your part" beside the AutoPay diagram). Pointing at a step,
// or tabbing to its link, lights its box; a click keeps it lit; pointing at a
// box in the diagram marks its step here. Steps without a box stay plain.
//
// Usage in MDX (the diagram needs the same `name`):
//
//   <TextBeside visual={<AutoPayStory />}>
//
//   <StorySteps story="autopay" boxes={[null, 2, 3, 5, 6, 7]}>
//
//   1. **Check the Setup list** before your first call.
//   2. **Create the subscription** with one Checkout API call.
//
//   </StorySteps>
//
//   </TextBeside>
//
// `boxes` gives, in list order, the diagram step (its number on the card)
// each line lights, or null for none.
import React, { useEffect, useRef } from "react";
import {
  requestStoryLight,
  useStoryLitNotices,
} from "@site/src/components/FlowDiagram/storyLight";
import styles from "./styles.module.css";

type Props = {
  /** `name` of the StoryDiagram to light. */
  story: string;
  /** Diagram step per list item, in order; null for a step with no box. */
  boxes: (number | null)[];
  /** One ordered list (Markdown). */
  children: React.ReactNode;
};

/** The list items, in order. */
const itemsOf = (root: HTMLElement | null): HTMLLIElement[] =>
  root ? Array.from(root.querySelectorAll<HTMLLIElement>(":scope > ol > li")) : [];

export default function StorySteps({ story, boxes, children }: Props): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null);

  // Mark the items that have a box, so they look pointable.
  useEffect(() => {
    itemsOf(root.current).forEach((li, i) => {
      const box = boxes[i];
      if (typeof box === "number") li.dataset.box = String(box);
      else delete li.dataset.box;
    });
  }, [boxes]);

  /** The box of the item holding `target`, or null. */
  const boxAt = (target: EventTarget | null): number | null => {
    const li = (target as HTMLElement | null)?.closest?.("li");
    if (!li || !itemsOf(root.current).includes(li as HTMLLIElement)) return null;
    const box = Number((li as HTMLElement).dataset.box);
    return Number.isInteger(box) ? box : null;
  };
  const light = (step: number | null, pin = false) => requestStoryLight({ story, step, pin });

  // The diagram says which step is lit: mark its line.
  useStoryLitNotices(story, ({ step }) => {
    itemsOf(root.current).forEach((li) => {
      li.classList.toggle(styles.lit, step !== null && li.dataset.box === String(step));
    });
  });

  return (
    <div
      ref={root}
      className={styles.steps}
      onMouseOver={(e) => light(boxAt(e.target))}
      onMouseLeave={() => light(null)}
      onFocus={(e) => light(boxAt(e.target))}
      onBlur={() => light(null)}
      onClick={(e) => {
        // A link goes to its section; a click elsewhere on the line pins its box.
        if ((e.target as HTMLElement).closest("a")) return;
        const box = boxAt(e.target);
        if (box !== null) light(box, true);
      }}
    >
      {children}
    </div>
  );
}
