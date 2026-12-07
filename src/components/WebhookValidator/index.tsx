import React from "react";
import BrowserOnly from "@docusaurus/BrowserOnly";

/** Send signed test events to the reader's webhook URL and show what it answered. */
export default function WebhookValidator(): React.JSX.Element {
  return (
    <BrowserOnly>
      {() => {
        const WebhookValidatorInner = require("./WebhookValidatorInner").default;
        return <WebhookValidatorInner />;
      }}
    </BrowserOnly>
  );
}
