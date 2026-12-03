// Text on the left, its visual on the right, 55 / 45 (#161111 R23). Whichever
// column is shorter stays in view and follows the reader both ways, so neither
// side shows a white block. Below 1200px the columns stack. Not tied to any
// page: the split comes from src/css/split.css.
//
//   <SplitColumns aside={<ApiPanel label="Example" data={…} />}>
//     The text.
//   </SplitColumns>
//
// In MDX, use <ReferenceAside> (text + cards) or <TextBeside> (text + one
// visual): both are built on it, like any component that holds its own visual.
import React, { useRef } from "react";
import { useFollowScroll } from "./useFollowScroll";
import styles from "./styles.module.css";

type Props = {
  /** The right column. Left out, the text takes the full width. */
  aside?: React.ReactNode;
  /** When stacked, show the aside before the text. */
  asideFirst?: boolean;
  className?: string;
  /** The left column. */
  children: React.ReactNode;
};

function Columns({ aside, asideFirst, className = "", children }: Props): React.JSX.Element {
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLElement>(null);
  useFollowScroll(left);
  useFollowScroll(right);
  return (
    <div className={`${styles.wrap} ${asideFirst ? styles.asideFirst : ""} ${className}`}>
      <div ref={left} className={styles.text}>
        {children}
      </div>
      <aside ref={right} className={styles.aside}>
        {aside}
      </aside>
    </div>
  );
}

export default function SplitColumns(props: Props): React.JSX.Element {
  const { aside, className, children } = props;
  if (aside === undefined || aside === null || aside === false)
    return <div className={className}>{children}</div>;
  return <Columns {...props} />;
}
