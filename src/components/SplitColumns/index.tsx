// Text on the left, one visual on the right: the layout Beside uses, as a
// building block for components that hold their own visual (EventList's
// example, CasePicker's event, SymptomList's "Start here" box).
//
//   <SplitColumns aside={<ApiPanel label="Example" data={…} />}>
//     The text.
//   </SplitColumns>
//
// Desktop (>= 997px): the columns read --beside-columns (50/50 by default;
// 55/45 on the pages in src/css/split-55-45.css), and the right column is
// sticky under the navbar while it fits the window (a taller one scrolls with
// the page, as in Beside). Narrow screens: one column, the visual after the
// text. Without `aside` the text takes the full width.
import React, { useEffect, useRef, useState } from "react";
import styles from "./styles.module.css";

// Room the sticky column keeps under the navbar and above the window's bottom.
const MARGIN = 16;

export default function SplitColumns({
  aside,
  className,
  children,
}: {
  /** The right column. Leave it out for a full-width block. */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const column = useRef<HTMLDivElement>(null);
  const [sticky, setSticky] = useState(true);
  const hasAside = aside !== undefined && aside !== null && aside !== false;

  useEffect(() => {
    const el = column.current;
    if (!el) return;
    const measure = () => {
      const navbar = document.querySelector<HTMLElement>(".navbar")?.offsetHeight ?? 60;
      setSticky(el.offsetHeight <= window.innerHeight - navbar - 2 * MARGIN);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [hasAside]);

  if (!hasAside) return <div className={className}>{children}</div>;
  return (
    <div className={`${styles.columns} ${className ?? ""}`}>
      <div className={styles.text}>{children}</div>
      <div ref={column} className={`${styles.aside} ${sticky ? styles.sticky : ""}`}>
        {aside}
      </div>
    </div>
  );
}
