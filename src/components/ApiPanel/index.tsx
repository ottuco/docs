import React from "react";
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
  /** Prism language of the text, e.g. "bash". JSON is recognised on its own. */
  language?: string;
}) {
  const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  return (
    <div
      className={
        className ? `${styles.apiPanel} ${className}` : styles.apiPanel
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
