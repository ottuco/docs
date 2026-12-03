// "N min read" under a doc's title. src/remark/readingTime.ts adds it to
// every doc with the minutes counted at build time; not written by hand.
// A developer page that has a business twin passes its path as
// `business_guide` in the front matter and gets a small link next to the
// reading time.
import React from "react";
import Link from "@docusaurus/Link";
import styles from "./styles.module.css";

export default function ReadingTime({
  minutes,
  guideHref,
  guideLabel = "Business guide",
}: {
  minutes: number;
  guideHref?: string;
  guideLabel?: string;
}): React.JSX.Element {
  return (
    <p className={styles.readingTime}>
      {minutes} min read
      {guideHref ? (
        <>
          <span aria-hidden="true" className={styles.dot}>
            ·
          </span>
          <Link to={guideHref} className={styles.guide}>
            {guideLabel}
          </Link>
        </>
      ) : null}
    </p>
  );
}
