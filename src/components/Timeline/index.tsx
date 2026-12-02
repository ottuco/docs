// A compact vertical timeline for the right column: a retry schedule, a
// billing cycle, any sequence of waits. Each step is a node on one line; the
// optional end node says what happens after the last step.
//
//   <Timeline
//     title="Retry schedule"
//     steps={[
//       { label: "Attempt 1", wait: "Right away" },
//       { label: "Attempt 2", wait: "1 minute later", total: "1 minute from the start" },
//     ]}
//     end={{ label: "After attempt 6", text: "Ottu stops and marks the delivery failed." }}
//   />
//
// With `title`, it is a card like ReferenceCard (small uppercase title row).
import React from "react";
import styles from "./styles.module.css";

export type TimelineStep = {
  /** e.g. "Attempt 2". */
  label: string;
  /** e.g. "1 minute later". */
  wait: string;
  /** Muted, e.g. "6 minutes from the start". */
  total?: string;
};

export default function Timeline({
  steps,
  end,
  title,
}: {
  steps: TimelineStep[];
  /** What happens after the last step. */
  end?: { label: string; text: string };
  /** A title row above the timeline. */
  title?: string;
}): React.JSX.Element {
  return (
    <section className={styles.card} aria-label={title ?? "Timeline"}>
      {title && <div className={styles.title}>{title}</div>}
      <ol className={styles.timeline}>
        {steps.map((step, i) => (
          <li key={`${step.label}-${i}`} className={styles.step}>
            <span className={styles.label}>{step.label}</span>
            <span className={styles.wait}>{step.wait}</span>
            {step.total && <span className={styles.total}>{step.total}</span>}
          </li>
        ))}
        {end && (
          <li className={`${styles.step} ${styles.end}`}>
            <span className={styles.label}>{end.label}</span>
            <span className={styles.wait}>{end.text}</span>
          </li>
        )}
      </ol>
    </section>
  );
}
