import React, { useEffect, useRef } from "react";
import { Highlight } from "prism-react-renderer";
import { darkCodeTheme } from "@site/src/prism/brandThemes";
import styles from "./styles.module.css";

/** JSON (an object, or text that starts like one), or plain text. */
const languageOf = (text: string): string => (/^\s*[[{]/.test(text) ? "json" : "text");

export default function ApiPanel({
  label,
  data,
  maxHeight,
  className,
  marked,
  scrollToMarked = false,
  language,
}: {
  label: string;
  data: any;
  /** Overrides the body's default max height (a CSS length). */
  maxHeight?: string;
  /** Extra class on the root, e.g. to drop the border inside another box. */
  className?: string;
  /**
   * One flag per line of the printed data: true lines are highlighted like a
   * diff's added line (the Run dialog's extracted values).
   */
  marked?: boolean[];
  /**
   * Scroll the body to the first marked line when the data arrives, so the
   * reader lands on the value to keep (the AutoPay Live Demo, #161111 R30).
   */
  scrollToMarked?: boolean;
  /** Prism language of the text, e.g. "bash". JSON is recognised on its own. */
  language?: string;
}) {
  const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  const body = useRef<HTMLDivElement>(null);
  const firstMarked = marked?.indexOf(true) ?? -1;
  useEffect(() => {
    const box = body.current;
    if (!scrollToMarked || !box || firstMarked < 0) return;
    const line = box.querySelectorAll("pre > span")[firstMarked] as HTMLElement | undefined;
    // Inside the box only: the page itself does not move. A line of context
    // stays above the marked one.
    if (!line) return;
    const offset = line.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTop = Math.max(0, box.scrollTop + offset - 24);
  }, [scrollToMarked, firstMarked, text]);
  return (
    <div
      // `api-panel`: a stable hook for a card that frames the panel (JsonCard).
      className={
        className ? `${styles.apiPanel} api-panel ${className}` : `${styles.apiPanel} api-panel`
      }
    >
      <div className={styles.apiPanelHeader}>
        <span>{label}</span>
        <button
          className={styles.apiPanelCopy}
          onClick={() => navigator.clipboard?.writeText(text)}
        >
          Copy
        </button>
      </div>
      <div
        ref={body}
        className={styles.apiPanelBody}
        style={maxHeight ? { maxHeight } : undefined}
      >
        <Highlight
          code={text ?? ""}
          language={language ?? languageOf(text ?? "")}
          theme={darkCodeTheme}
        >
          {({ tokens, getTokenProps }) => (
            <pre className={marked ? styles.markedPre : undefined}>
              {tokens.map((line, i) => (
                <span key={i} className={marked?.[i] ? styles.markedLine : undefined}>
                  {line.map((token, j) => (
                    <span key={j} {...getTokenProps({ token })} />
                  ))}
                  {"\n"}
                </span>
              ))}
            </pre>
          )}
        </Highlight>
      </div>
    </div>
  );
}
