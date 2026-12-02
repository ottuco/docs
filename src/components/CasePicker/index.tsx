// Pick a case, see what to match on: chips on the left choose the case and
// show its explanation; the right column (sticky) shows the event for that
// case in the Ottu code panel, with the keys to match highlighted.
//
//   import { CasePicker, CaseGroup, Case } from "@site/src/components/CasePicker";
//
//   <CasePicker label="Choose a case">
//   <CaseGroup label="Payments">
//   <Case
//     id="payment-to-order"
//     label="A payment to your order"
//     keys={["event", "data.operation", "data.order_no"]}
//     event={{ event: "payment.paid", data: { operation: "purchase", order_no: "A-1001" } }}
//   >
//
//   The explanation, as Markdown.
//
//   </Case>
//   </CaseGroup>
//   </CasePicker>
//
// `keys` are dotted paths into `event`: "data.order_no" marks the order_no
// line inside data; a key whose value is an object or array marks the whole
// block; "data.items[0].sku" (or "data.items.0.sku") reaches into an array,
// and "[]" or "*" matches any item. The selected case is written to the URL
// (#<case id>), each case id is an anchor, and a link to one selects it. The
// first case is selected by default. <Case>s can also sit directly in
// <CasePicker>, without a group.
import React, { useEffect, useState } from "react";
import useBrokenLinks from "@docusaurus/useBrokenLinks";
import { useHashNavigation } from "@site/src/components/ApiReference/useHash";
import SplitColumns from "@site/src/components/SplitColumns";
import panelStyles from "@site/src/components/ApiPanel/styles.module.css";
import styles from "./styles.module.css";

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export type CaseProps = {
  /** The anchor, e.g. "payment-to-order". */
  id: string;
  /** The chip's text, e.g. "A payment to your order". */
  label: string;
  /** Dotted paths into `event` to highlight, e.g. "data.order_no". */
  keys?: string[];
  /** The event for this case, as a JSON object. */
  event: unknown;
  /** The panel's title. Defaults to the event's `event` field, else "Event". */
  eventLabel?: string;
  /** The explanation, shown on the left. */
  children?: React.ReactNode;
};

/** One case. Renders nothing on its own: <CasePicker> reads its props. */
export function Case(_props: CaseProps): React.JSX.Element | null {
  return null;
}
(Case as { pickerCase?: boolean }).pickerCase = true;

/** A labelled group of <Case>s. Renders nothing on its own. */
export function CaseGroup(_props: { label: string; children: React.ReactNode }): React.JSX.Element | null {
  return null;
}
(CaseGroup as { pickerGroup?: boolean }).pickerGroup = true;

type Group = { label?: string; cases: CaseProps[] };

const marked = (node: React.ReactNode, mark: "pickerCase" | "pickerGroup") =>
  React.isValidElement(node) && Boolean((node.type as unknown as Record<string, unknown>)[mark]);

function readGroups(children: React.ReactNode): Group[] {
  const groups: Group[] = [];
  let loose: Group | undefined;
  React.Children.toArray(children).forEach((node) => {
    if (marked(node, "pickerGroup")) {
      const group = node as React.ReactElement<{ label: string; children: React.ReactNode }>;
      groups.push({
        label: group.props.label,
        cases: React.Children.toArray(group.props.children)
          .filter((c) => marked(c, "pickerCase"))
          .map((c) => (c as React.ReactElement<CaseProps>).props),
      });
      loose = undefined;
    } else if (marked(node, "pickerCase")) {
      if (!loose) {
        loose = { cases: [] };
        groups.push(loose);
      }
      loose.cases.push((node as React.ReactElement<CaseProps>).props);
    }
  });
  return groups;
}

// ── The event, printed as JSON with a path on every line ───────────────────

type Line = { depth: number; path: string[]; key?: string; body: React.ReactNode };

function valueToken(value: Json): React.ReactNode {
  const text = JSON.stringify(value);
  const kind = value === null ? "null" : typeof value;
  return <span className={kind === "string" ? styles.string : styles.literal}>{text}</span>;
}

function printLines(value: Json, path: string[], depth: number, key: string | undefined, last: boolean, out: Line[]) {
  const comma = last ? "" : ",";
  const isArray = Array.isArray(value);
  if (value !== null && typeof value === "object") {
    const entries: [string, Json][] = isArray
      ? (value as Json[]).map((v, i) => [String(i), v])
      : Object.entries(value as Record<string, Json>);
    const [open, close] = isArray ? ["[", "]"] : ["{", "}"];
    if (entries.length === 0) {
      out.push({ depth, path, key, body: `${open}${close}${comma}` });
      return;
    }
    out.push({ depth, path, key, body: open });
    entries.forEach(([k, v], i) =>
      printLines(v, [...path, k], depth + 1, isArray ? undefined : k, i === entries.length - 1, out),
    );
    out.push({ depth, path, body: `${close}${comma}` });
    return;
  }
  out.push({
    depth,
    path,
    key,
    body: (
      <>
        {valueToken(value)}
        {comma}
      </>
    ),
  });
}

/** "data.items[0].sku" → ["data", "items", "0", "sku"]; "[]" and "*" match any. */
const parseKey = (key: string): string[] =>
  key
    .replace(/\[(\d*)\]/g, (_, index: string) => `.${index || "*"}`)
    .split(".")
    .filter(Boolean);

const matches = (keys: string[][], path: string[]) =>
  keys.some(
    (key) => key.length > 0 && key.length <= path.length && key.every((seg, i) => seg === "*" || seg === path[i]),
  );

export function EventPanel({
  label,
  event,
  keys,
  preamble,
}: {
  label: string;
  event: unknown;
  keys: string[];
  /** Plain lines printed above the JSON (a request line, headers). */
  preamble?: string[];
}) {
  const text = JSON.stringify(event, null, 2) ?? "";
  const lines: Line[] = [];
  printLines(event as Json, [], 0, undefined, true, lines);
  const parsed = keys.map(parseKey);
  return (
    <div className={`${panelStyles.apiPanel} ${styles.panel}`}>
      <div className={panelStyles.apiPanelHeader}>
        <span>{label}</span>
        <button
          type="button"
          className={panelStyles.apiPanelCopy}
          onClick={() => navigator.clipboard?.writeText(text)}
        >
          Copy
        </button>
      </div>
      <div className={`${panelStyles.apiPanelBody} ${styles.body}`}>
        <pre className={styles.code}>
          {preamble?.map((line, i) => (
            <span key={`pre-${i}`}>
              {line}
              {"\n"}
            </span>
          ))}
          {preamble && preamble.length > 0 && "\n"}
          {lines.map((line, i) => (
            <span key={i} className={matches(parsed, line.path) ? styles.hit : undefined}>
              {"  ".repeat(line.depth)}
              {line.key !== undefined && (
                <>
                  <span className={styles.key}>{JSON.stringify(line.key)}</span>
                  {": "}
                </>
              )}
              {line.body}
              {"\n"}
            </span>
          ))}
        </pre>
      </div>
    </div>
  );
}

// ── The picker ─────────────────────────────────────────────────────────────

export function CasePicker({
  label = "Choose a case",
  children,
}: {
  /** The label above the chips. */
  label?: string;
  /** <CaseGroup>s of <Case>s, or <Case>s directly. */
  children: React.ReactNode;
}): React.JSX.Element | null {
  const groups = readGroups(children);
  // Anything that is not a case or a group (a heading, an intro line) leads the left column.
  const lead = React.Children.toArray(children).filter(
    (node) => !marked(node, "pickerGroup") && !marked(node, "pickerCase"),
  );
  const cases = groups.flatMap((group) => group.cases);
  const brokenLinks = useBrokenLinks();
  cases.forEach((c) => brokenLinks.collectAnchor(c.id));

  const { hash, visit } = useHashNavigation();
  const [selected, setSelected] = useState<string | undefined>(cases[0]?.id);
  // A link to a case (on load or later) selects it.
  useEffect(() => {
    if (cases.some((c) => c.id === hash)) setSelected(hash);
    // `cases` is rebuilt every render; the ids are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash, visit, cases.map((c) => c.id).join("|")]);

  const current = cases.find((c) => c.id === selected) ?? cases[0];
  if (!current) return null;

  const choose = (id: string) => {
    setSelected(id);
    // Replace, not push: picking cases should not fill the back button.
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, "", `${pathname}${search}#${id}`);
  };

  const eventField = (current.event as { event?: unknown } | null)?.event;
  const panelLabel = current.eventLabel ?? (typeof eventField === "string" ? eventField : "Event");

  return (
    <SplitColumns
      className={styles.picker}
      aside={<EventPanel label={panelLabel} event={current.event} keys={current.keys ?? []} />}
    >
      {lead}
      <div className={styles.label}>{label}</div>
      <div className={styles.groups}>
        {groups.map((group, g) => (
          <div
            key={group.label ?? `group-${g}`}
            className={styles.group}
            role="group"
            aria-label={group.label ?? label}
          >
            {group.label && <div className={styles.groupLabel}>{group.label}</div>}
            <div className={styles.chips}>
              {group.cases.map((c) => (
                <button
                  key={c.id}
                  id={c.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={c.id === current.id}
                  onClick={() => choose(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {cases.map((c) => (
        // Every explanation stays in the page, so search and Ctrl+F find it.
        <div key={c.id} className={styles.explanation} hidden={c.id !== current.id}>
          <div className={styles.caseTitle}>{c.label}</div>
          {c.children}
        </div>
      ))}
    </SplitColumns>
  );
}

export default CasePicker;
