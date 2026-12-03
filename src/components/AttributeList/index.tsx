// A hand-written attribute list that looks exactly like ApiReference's field
// rows ("The Subscription object"): it uses the same stylesheet. For settings,
// options and object fields that have no OpenAPI schema to render from.
//
//   import AttributeList, { Attribute } from "@site/src/components/AttributeList";
//
//   <AttributeList>
//     <Attribute name="timeout" type="integer" defaultValue="15" id="timeout">
//       Seconds Ottu waits for your endpoint to answer.
//     </Attribute>
//     <Attribute name="url" type="string" required>
//       Where Ottu sends the events.
//     </Attribute>
//   </AttributeList>
//
// One line holds the name (mono), the type, the flags and a "Default: x"
// chip; the children are the description under it. Every row is an anchor:
// `id` (or the name when there is no `id`); hovering the row shows the
// heading-style link icon.
import React from "react";
import useBrokenLinks from "@docusaurus/useBrokenLinks";
import fieldStyles from "@site/src/components/ApiReference/styles.module.css";
import styles from "./styles.module.css";

export function Attribute({
  name,
  type,
  defaultValue,
  id,
  required = false,
  deprecated = false,
  copy = false,
  children,
}: {
  name: string;
  /** e.g. "integer", "string", "array of strings". */
  type?: string;
  /** Shown as a "Default: x" chip. */
  defaultValue?: React.ReactNode;
  /** The anchor. Defaults to the name. */
  id?: string;
  required?: boolean;
  deprecated?: boolean;
  /** Clicking the name copies it (a test card number); the link icon keeps the anchor. */
  copy?: boolean;
  /** One sentence: what it is. */
  children?: React.ReactNode;
}): React.JSX.Element {
  // A name such as "Any 2xx is success" becomes "any-2xx-is-success".
  const anchor =
    id ??
    name
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-|-$/g, "");
  // Register the anchor, so links to it pass Docusaurus' broken-anchor check.
  useBrokenLinks().collectAnchor(anchor);
  const [copied, setCopied] = React.useState(false);
  const copyName = (event: React.MouseEvent) => {
    event.preventDefault();
    navigator.clipboard?.writeText(name).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };
  return (
    <li className={`${fieldStyles.field} ${styles.attribute}`} id={anchor}>
      <div className={fieldStyles.fieldHead}>
        <a
          className={fieldStyles.fieldName}
          href={`#${anchor}`}
          {...(copy ? { onClick: copyName, title: "Click to copy" } : {})}
        >
          {deprecated ? <s>{name}</s> : name}
        </a>
        {copy && copied && <span className={styles.copied}>Copied</span>}
        {type && <span className={fieldStyles.fieldType}>{type}</span>}
        {required && <span className={fieldStyles.required}>required</span>}
        {deprecated && <span className={fieldStyles.badge}>deprecated</span>}
        {defaultValue !== undefined && (
          <span className={styles.default}>
            Default: <code>{defaultValue}</code>
          </span>
        )}
        {/* The name already links here: the icon is for the eye only. */}
        <a className="hash-link" href={`#${anchor}`} aria-hidden="true" tabIndex={-1}>
          {"​"}
        </a>
      </div>
      {children !== undefined && <div className={fieldStyles.fieldText}>{children}</div>}
    </li>
  );
}

export default function AttributeList({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return <ul className={`${fieldStyles.fields} ${styles.list}`}>{children}</ul>;
}
