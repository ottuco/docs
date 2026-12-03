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
import ApiPanel from "@site/src/components/ApiPanel";
import fullStyles from "@site/src/components/JsonCard/styles.module.css";
import Collapsible from "@site/src/components/JsonCard/Collapsible";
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

/** Per printed line of `JSON.stringify(value, null, 2)`: does a key in `keys` cover it? */
export function markedLines(value: unknown, keys: string[]): boolean[] {
  const lines: Line[] = [];
  printLines(value as Json, [], 0, undefined, true, lines);
  const parsed = keys.map(parseKey);
  return lines.map((line) => matches(parsed, line.path));
}

/**
 * The JSON in the docs' one code panel (ApiPanel, as the API reference
 * shows its examples), with the lines of `keys` marked and optional plain
 * lines (a request line, headers) above it.
 */
/** Lines the panel shows before a long example is cut to its short form. */
const MAX_LINES = 30;
/** Keys a short example keeps from an object (plus any key `keys` points at). */
const SHORT_KEYS = 8;

const isObject = (v: unknown): v is Record<string, Json> => v !== null && typeof v === "object" && !Array.isArray(v);

/** The keys `keys` points at directly under `prefix` (e.g. "data" for "data.status"). */
const pointedAt = (keys: string[], prefix: string[]): Set<string> =>
  new Set(
    keys
      .map(parseKey)
      .filter((k) => k.length > prefix.length && prefix.every((seg, i) => k[i] === seg))
      .map((k) => k[prefix.length]),
  );

/**
 * First SHORT_KEYS plain values of an object, plus every key that is pointed
 * at. A pointed-at object keeps only the keys pointed at inside it (or all of
 * it, when the key points at the object itself).
 */
function pick(obj: Record<string, Json>, keys: string[], prefix: string[]): Record<string, Json> {
  const keep = pointedAt(keys, prefix);
  // Keys point into this object: show just those. None: its first plain values.
  if (keep.size > 0) return pickOnly(obj, keys, prefix);
  const out: Record<string, Json> = {};
  let plain = 0;
  for (const [k, v] of Object.entries(obj)) {
    if (!isObject(v) && !Array.isArray(v) && plain < SHORT_KEYS) {
      out[k] = v;
      plain += 1;
    }
  }
  return out;
}

/** An object a key points at as a whole: its first SHORT_KEYS entries. */
const firstEntries = (v: Json): Json =>
  isObject(v) && Object.keys(v).length > SHORT_KEYS ? Object.fromEntries(Object.entries(v).slice(0, SHORT_KEYS)) : v;

/** Only the keys pointed at inside an object (recursively). */
function pickOnly(obj: Record<string, Json>, keys: string[], prefix: string[]): Record<string, Json> {
  const keep = pointedAt(keys, prefix);
  const out: Record<string, Json> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!keep.has(k)) continue;
    const deeper = keys.map(parseKey).some((p) => p.length > prefix.length + 1 && p[prefix.length] === k);
    out[k] = isObject(v) && deeper ? pickOnly(v, keys, [...prefix, k]) : firstEntries(v);
  }
  return out;
}

/**
 * A long example cut to what a reader scans: an event keeps its envelope and
 * the first keys of `data`; any other object its first keys. Keys that
 * `keys` points at always stay. `trimmed` says whether anything was cut.
 */
export function shortExample(value: unknown, keys: string[]): { short: unknown; trimmed: boolean } {
  const lines = (JSON.stringify(value, null, 2) ?? "").split("\n").length;
  if (lines <= MAX_LINES || !isObject(value)) return { short: value, trimmed: false };
  if (isObject(value.data)) {
    const top: Record<string, Json> = {};
    const keepTop = pointedAt(keys, []);
    for (const [k, v] of Object.entries(value)) {
      if (k === "data") top.data = pick(value.data, keys, ["data"]);
      else if (!isObject(v) || keepTop.has(k)) top[k] = v;
    }
    return { short: top, trimmed: true };
  }
  return { short: pick(value, keys, []), trimmed: true };
}

function Panel({ label, value, keys, head }: { label: string; value: unknown; keys: string[]; head: string[] }) {
  const json = JSON.stringify(value, null, 2) ?? "";
  const text = [...head, json].join("\n");
  const marks = [...head.map(() => false), ...markedLines(value, keys)];
  // No inner scrollbar: the example shows in full, like the event object's.
  return (
    <ApiPanel
      label={label}
      data={text}
      marked={keys.length > 0 ? marks : undefined}
      maxHeight="none"
      className={styles.panel}
    />
  );
}

/**
 * The JSON in the docs' one code panel (ApiPanel, as the API reference
 * shows its examples), with the lines of `keys` marked and optional plain
 * lines (a request line, headers) above it. A long example shows in short,
 * with the full one behind "Show the full event" (or "example") under it,
 * so the panel is never far taller than the text beside it.
 */
export function EventPanel({
  label,
  event,
  keys,
  preamble,
  shorten = true,
}: {
  label: string;
  event: unknown;
  keys: string[];
  /** Plain lines printed above the JSON (a request line, headers). */
  preamble?: string[];
  /** Cut a long example to its short form (the full one opens under it). */
  shorten?: boolean;
}) {
  const head = preamble && preamble.length > 0 ? [...preamble, ""] : [];
  const { short, trimmed } = shorten ? shortExample(event, keys) : { short: event, trimmed: false };
  if (!trimmed) return <Panel label={label} value={event} keys={keys} head={head} />;
  const isEvent = isObject(event) && typeof event.event === "string";
  return (
    <div className={fullStyles.card}>
      <Panel label={label} value={short} keys={keys} head={head} />
      <Collapsible summary={isEvent ? "Show the full event" : "Show the full example"}>
        <Panel label={label} value={event} keys={keys} head={[]} />
      </Collapsible>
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
