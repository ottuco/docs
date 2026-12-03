// A row under a code card that opens the longer example: a button and the
// content it shows. A plain button + state rather than <details>, because the
// site's own CSS shows a closed <details>'s content.
import React, { useId, useState } from "react";
import styles from "./styles.module.css";

export default function Collapsible({ summary, children }: { summary: string; children: React.ReactNode }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={styles.full}>
      <button
        type="button"
        className={`${styles.summary} ${open ? styles.summaryOpen : ""}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        {summary}
      </button>
      <div id={id} hidden={!open} className={styles.fullBody}>
        {open ? children : null}
      </div>
    </div>
  );
}
