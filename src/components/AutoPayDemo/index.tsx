import React from "react";
import BrowserOnly from "@docusaurus/BrowserOnly";
import styles from "./styles.module.css";

export default function AutoPayDemo(): React.JSX.Element {
  return (
    <BrowserOnly
      fallback={
        <div className={styles.demo}>
          <div className={styles.top}>
            <span className={styles.title}>Try an AutoPay subscription</span>
            <button className={styles.startBtn} disabled>
              Start demo
            </button>
          </div>
        </div>
      }
    >
      {() => {
        const AutoPayDemoInner = require("./AutoPayDemoInner").default;
        return <AutoPayDemoInner />;
      }}
    </BrowserOnly>
  );
}
