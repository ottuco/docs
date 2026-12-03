// Troubleshooting, one row per symptom: the row opens to what to check and
// how to fix it. Same rows, open/close and anchors as EventRows: a link to a
// symptom's id opens it.
//
//   import { SymptomList, Symptom, Check, Fix, StartHere } from "@site/src/components/SymptomRows";
//
//   <SymptomList>
//
//   <StartHere>
//
//   1. The endpoint answers 200 within 15 seconds.
//   1. The signature check uses the raw body.
//
//   </StartHere>
//
//   <Symptom id="delivery-failed" title="Ottu says the delivery failed">
//   <Check>
//
//   What to look at, as Markdown.
//
//   </Check>
//   <Fix>
//
//   What to change.
//
//   </Fix>
//   </Symptom>
//
//   </SymptomList>
//
// The "Start here" box goes to a sticky right column at the page's split
// (--doc-split, src/css/split.css). Pass it as a `<StartHere>` child (Markdown works inside)
// or as `aside={…}`. Without either, the list takes the full width.
import React from "react";
import Icon from "@mdi/react";
import { mdiChevronRight } from "@mdi/js";
import useBrokenLinks from "@docusaurus/useBrokenLinks";
import { ReferenceCard } from "@site/src/components/ReferenceAside";
import SplitColumns from "@site/src/components/SplitColumns";
import { hasContent, useOpenOnHash } from "@site/src/components/EventRows";
import rowStyles from "@site/src/components/EventRows/styles.module.css";
import styles from "./styles.module.css";

function Part({ label, tone, children }: { label: string; tone: string; children: React.ReactNode }) {
  return (
    <div className={`${styles.part} ${tone}`}>
      <div className={styles.partLabel}>{label}</div>
      <div className={styles.partBody}>{children}</div>
    </div>
  );
}

/** What to look at. */
export function Check({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <Part label="Check" tone={styles.check}>
      {children}
    </Part>
  );
}

/** What to change. */
export function Fix({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <Part label="Fix" tone={styles.fix}>
      {children}
    </Part>
  );
}

export function Symptom({
  id,
  title,
  children,
}: {
  /** The anchor, e.g. "delivery-failed". */
  id: string;
  /** The symptom as the reader sees it, e.g. "Ottu says the delivery failed". */
  title: React.ReactNode;
  /** A <Check> and a <Fix>. */
  children?: React.ReactNode;
}): React.JSX.Element {
  useBrokenLinks().collectAnchor(id);
  const [open, setOpen] = useOpenOnHash(id);
  const detailsId = `${id}-details`;
  const expandable = hasContent(children);
  const label = typeof title === "string" ? title : id;

  return (
    <li id={id} className={`${rowStyles.row} ${open && expandable ? rowStyles.open : ""}`}>
      <div className={rowStyles.head}>
        {expandable ? (
          <button
            type="button"
            className={rowStyles.toggle}
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon path={mdiChevronRight} size={0.8} className={rowStyles.chevron} />
            <span className={styles.title}>{title}</span>
          </button>
        ) : (
          <div className={`${rowStyles.toggle} ${rowStyles.still}`}>
            <span className={styles.title}>{title}</span>
          </div>
        )}
        <a className="hash-link" href={`#${id}`} aria-label={`Direct link to ${label}`}>
          {"​"}
        </a>
      </div>
      {expandable && (
        // Kept in the page while closed, so search and Ctrl+F find the text.
        <div id={detailsId} className={`${rowStyles.details} ${styles.parts}`} hidden={!open}>
          {children}
        </div>
      )}
    </li>
  );
}

/** The box beside the symptoms: a short checklist to run first. */
export function StartHere({
  title = "Start here",
  children,
}: {
  title?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <ReferenceCard title={title}>
      <div className={styles.checklist}>{children}</div>
    </ReferenceCard>
  );
}
// Marker that survives hot reload (the function itself is replaced then).
(StartHere as { symptomAside?: boolean }).symptomAside = true;

const isAside = (node: React.ReactNode): boolean =>
  React.isValidElement(node) && Boolean((node.type as { symptomAside?: boolean }).symptomAside);

(Symptom as { symptomRow?: boolean }).symptomRow = true;

export function SymptomList({
  aside,
  children,
}: {
  /** Shown in a sticky right column, e.g. a <StartHere>. */
  aside?: React.ReactNode;
  /** <Symptom>s, and optionally one <StartHere>. */
  children: React.ReactNode;
}): React.JSX.Element {
  const nodes = React.Children.toArray(children);
  const asides = nodes.filter(isAside);
  const right = aside ?? (asides.length > 0 ? asides : undefined);
  const body = nodes.filter((n) => !isAside(n) && hasContent(n));
  // A heading or intro line before the rows leads the left column; only the
  // <Symptom> rows go in the list.
  const isRow = (n: React.ReactNode) =>
    React.isValidElement(n) && Boolean((n.type as { symptomRow?: boolean }).symptomRow);
  return (
    <SplitColumns aside={right} className={rowStyles.list}>
      {body.filter((n) => !isRow(n))}
      <ul className={`${rowStyles.rows} ${styles.rows}`}>{body.filter(isRow)}</ul>
    </SplitColumns>
  );
}

export default SymptomList;
