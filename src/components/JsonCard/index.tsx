// A JSON card for the right column: the Ottu code panel with a title, an
// optional few lines above the JSON (a request line and headers), the keys
// to highlight, and a one-line caption under it.
//
//   import JsonCard from "@site/src/components/JsonCard";
//   <JsonCard
//     title="What Ottu sends · payment.paid"
//     lines={["POST /webhooks/ottu", "Ottu-Signature: t=1764583205,v2=5f1c…"]}
//     json={{ id: "evt_01JABCDEF", event: "payment.paid" }}
//     keys={["event"]}
//     caption="Answer 200 within 15 seconds, then process it."
//   />
//
// With `full`, a collapsible row under the card opens the longer example in
// a panel as wide as the card.
//
// `keys` are dotted paths, as in <CasePicker>. Same panel and colours as the
// event in the case picker; nothing here is specific to webhooks.
import React from "react";
import { EventPanel } from "@site/src/components/CasePicker";
import styles from "./styles.module.css";
import Collapsible from "./Collapsible";

export default function JsonCard({
  title,
  lines,
  json,
  keys = [],
  caption,
  full,
  fullTitle,
  fullSummary = "Show the full example",
}: {
  title: string;
  /** Plain lines printed above the JSON, such as a request line and headers. */
  lines?: string[];
  json: unknown;
  keys?: string[];
  caption?: string;
  /** A longer version of the same example, behind a collapsible row under the card. */
  full?: unknown;
  /** The panel title of the longer version. Defaults to `title`. */
  fullTitle?: string;
  /** The text of the collapsible row. */
  fullSummary?: string;
}): React.JSX.Element {
  return (
    <div className={styles.card}>
      <EventPanel label={title} event={json} keys={keys} preamble={lines} shorten={full === undefined} />
      {caption && <p className={styles.caption}>{caption}</p>}
      {full !== undefined && (
        <Collapsible summary={fullSummary}>
          <EventPanel label={fullTitle ?? title} event={full} keys={keys} shorten={false} />
        </Collapsible>
      )}
    </div>
  );
}
