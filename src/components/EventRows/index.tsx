// A list of events, one row each: the event name, one line on when it is
// sent, and a small tag for what to do with it. A row with children opens on
// click (or Enter / Space) to show them; a row without children does not open.
// Every row is an anchor, and a link to it opens the row.
//
//   import { EventList, EventGroup, EventRow } from "@site/src/components/EventRows";
//
//   <EventList example={<ApiPanel label="payment.paid" data={…} />}>
//   <EventGroup title="Payment">
//   <EventRow id="payment-paid" name="payment.paid" when="The customer paid." action="Grant access">
//
//   Optional details, as Markdown.
//
//   </EventRow>
//   </EventGroup>
//   </EventList>
//
// `example` (or a Beside `<Visual>` child of EventList) goes to a sticky
// right column at the page's split (--beside-columns); without one the list
// takes the full width.
//
// `action`: a short tag. Green means do it (Fulfil, Grant access), orange
// means decide or hold (Your policy, Capture later), red means stop or
// release (End access, Release stock), grey means wait (Nothing yet). Any
// other text gets a neutral tag.
import React, { createContext, useContext, useEffect, useState } from "react";
import Icon from "@mdi/react";
import { mdiChevronRight } from "@mdi/js";
import useBrokenLinks from "@docusaurus/useBrokenLinks";
import { useHashNavigation } from "@site/src/components/ApiReference/useHash";
import SplitColumns from "@site/src/components/SplitColumns";
import styles from "./styles.module.css";

// Green: do it. Orange: decide, or hold. Red: stop or release. Grey: wait.
const TONES: Record<string, string> = {
  "grant access": styles.good,
  fulfil: styles.good,
  "record refund": styles.good,
  "end access": styles.bad,
  "release stock": styles.bad,
  "alert a person": styles.bad,
  "your policy": styles.warn,
  "hold stock": styles.warn,
  "capture later": styles.warn,
  "nothing yet": styles.nothing,
  wait: styles.nothing,
  "nothing to charge": styles.nothing,
  "keep your records": styles.nothing,
  "mark cash on delivery": styles.good,
};

/** A small tag for what to do with an event. */
export function ActionTag({ children }: { children: string }): React.JSX.Element {
  const tone = TONES[children.trim().toLowerCase()] ?? styles.neutral;
  return <span className={`${styles.tag} ${tone}`}>{children}</span>;
}

/** True when there is something to show: blank lines from MDX do not count. */
export function hasContent(children: React.ReactNode): boolean {
  return React.Children.toArray(children).some(
    (child) => !(typeof child === "string" && child.trim() === ""),
  );
}

/** Open when the URL's hash is this row's id, on load and on every visit to it. */
export function useOpenOnHash(id: string): [boolean, React.Dispatch<React.SetStateAction<boolean>>] {
  const { hash, visit } = useHashNavigation();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (hash === id) setOpen(true);
  }, [hash, visit, id]);
  return [open, setOpen];
}

// The list's right column shows the example of the row last opened.
const ExampleContext = createContext<((example: React.ReactNode) => void) | null>(null);

export function EventRow({
  id,
  name,
  when,
  action,
  example,
  children,
}: {
  /** The anchor, e.g. "payment-paid". */
  id: string;
  /** The event name, e.g. "payment.paid". */
  name: string;
  /** One line: when it is sent. */
  when: React.ReactNode;
  /** What to do with it, e.g. "Grant access". */
  action?: string;
  /** This event's example: shown in the list's right column when the row is opened. */
  example?: React.ReactNode;
  /** Details shown when the row is opened. */
  children?: React.ReactNode;
}): React.JSX.Element {
  useBrokenLinks().collectAnchor(id);
  const [open, setOpen] = useOpenOnHash(id);
  const show = useContext(ExampleContext);
  useEffect(() => {
    if (open && example && show) show(example);
    // `example` is a fresh element every render; opening is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, show]);
  const detailsId = `${id}-details`;
  const expandable = hasContent(children);

  const content = (
    <>
      <span className={styles.line}>
        <code className={styles.name}>{name}</code>
        {action && <ActionTag>{action}</ActionTag>}
      </span>
      <span className={styles.when}>{when}</span>
    </>
  );

  return (
    <li id={id} className={`${styles.row} ${open && expandable ? styles.open : ""}`}>
      <div className={styles.head}>
        {expandable ? (
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon path={mdiChevronRight} size={0.8} className={styles.chevron} />
            <span className={styles.content}>{content}</span>
          </button>
        ) : example !== undefined && show ? (
          // No details, but an example: a click shows it in the right column.
          <button
            type="button"
            className={styles.toggle}
            aria-pressed={open}
            onClick={() => {
              setOpen(true);
              show(example);
            }}
          >
            <span className={styles.content}>{content}</span>
          </button>
        ) : (
          <div className={`${styles.toggle} ${styles.still}`}>
            <span className={styles.content}>{content}</span>
          </div>
        )}
        <a className="hash-link" href={`#${id}`} aria-label={`Direct link to ${name}`}>
          {"​"}
        </a>
      </div>
      {expandable && (
        // Kept in the page while closed, so search and Ctrl+F find the text.
        <div id={detailsId} className={styles.details} hidden={!open}>
          {children}
        </div>
      )}
    </li>
  );
}

export function EventGroup({
  title,
  children,
}: {
  /** e.g. "Payment". */
  title?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <section className={styles.group} aria-label={title}>
      {/* A label, not a heading: the page's own headings carry the outline. */}
      {title && <p className={styles.groupTitle}>{title}</p>}
      <ul className={styles.rows}>{children}</ul>
    </section>
  );
}

const isVisual = (node: React.ReactNode): node is React.ReactElement<{ children: React.ReactNode }> =>
  React.isValidElement(node) && Boolean((node.type as { besideVisual?: boolean }).besideVisual);

export function EventList({
  example,
  children,
}: {
  /** Shown in a sticky right column beside the list. */
  example?: React.ReactNode;
  children: React.ReactNode;
}): React.JSX.Element {
  const nodes = React.Children.toArray(children);
  const visuals = nodes.filter(isVisual).map((v) => v.props.children);
  const fallback = example ?? (visuals.length > 0 ? visuals : undefined);
  const [shown, setShown] = useState<React.ReactNode>(null);
  return (
    <ExampleContext.Provider value={setShown}>
      <SplitColumns aside={shown ?? fallback} className={styles.list}>
        {nodes.filter((n) => !isVisual(n))}
      </SplitColumns>
    </ExampleContext.Provider>
  );
}

export default EventList;
