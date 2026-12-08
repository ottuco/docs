// Short questions or prompts a reader copies into their AI tool, one per row,
// each with its own copy button. For "What to ask first" lists.
//
//   import PromptList from "@site/src/components/PromptList";
//
//   <PromptList items={["How much did we take today, by connector?", "Compare this month with last month."]} />
//
// A plain list without scripting: the buttons only copy. Colours are jobs from
// src/css/colors.css.
import React, { useEffect, useRef, useState } from "react";
import IconCopy from "@theme/Icon/Copy";
import IconSuccess from "@theme/Icon/Success";
import styles from "./styles.module.css";

function Row({ text }: { text: string }): React.JSX.Element {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    let next: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      next = "failed";
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };
  const label = state === "copied" ? "Copied" : state === "failed" ? "Could not copy" : "Copy";
  return (
    <li className={styles.row}>
      <span className={styles.text}>{text}</span>
      <button type="button" className={styles.copy} onClick={copy} aria-label={`${label}: ${text}`} title={label}>
        {state === "copied" ? <IconSuccess className={styles.done} /> : <IconCopy />}
        <span aria-live="polite" className={styles.state}>
          {state === "idle" ? "" : label}
        </span>
      </button>
    </li>
  );
}

export default function PromptList({ items }: { items: string[] }): React.JSX.Element {
  return (
    <ul className={styles.list}>
      {items.map((text) => (
        <Row key={text} text={text} />
      ))}
    </ul>
  );
}
