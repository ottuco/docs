import React from "react";
import { McpInstallButton } from "docusaurus-plugin-mcp-server/theme";
import BrowserOnly from "@docusaurus/BrowserOnly";

/** The install menu for the Ottu Docs MCP (this site's own docs server), for AI coding tools. */
export default function McpButton({ label = "MCP" }: { label?: string }): React.JSX.Element {
  return (
    <BrowserOnly>
      {() => (
        <McpInstallButton
          serverUrl={`${window.location.origin}/mcp`}
          serverName="ottu-docs"
          label={label}
        />
      )}
    </BrowserOnly>
  );
}
