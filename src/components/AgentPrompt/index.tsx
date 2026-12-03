// A slim row with a ready prompt the reader copies into their coding agent
// (Claude Code, Cursor, Copilot), and the prompt itself one click away.
// For a page's own prompt use the "Build with AI" menu instead
// (`agent_prompt` in the front matter, src/components/PageActions).
//
// Usage in MDX:
//   import AgentPrompt from "@site/src/components/AgentPrompt";
//   <AgentPrompt topic="webhooks" />
import React, { useState } from "react";
import Icon from "@mdi/react";
import { mdiRobotOutline } from "@mdi/js";
import { PROMPTS, type PromptTopic } from "./prompts";
import styles from "./styles.module.css";

export default function AgentPrompt({
  topic,
}: {
  topic: PromptTopic;
}): React.JSX.Element {
  const { prompt } = PROMPTS[topic];
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const copy = () => {
    navigator.clipboard
      ?.writeText(prompt)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };
  return (
    <div className={styles.compact}>
      <div className={styles.row}>
        <Icon path={mdiRobotOutline} size={0.75} className={styles.rowIcon} />
        <span className={styles.rowLabel}>Building with a coding agent?</span>
        <button type="button" className={styles.rowButton} onClick={copy}>
          {copied ? "Copied" : "Copy prompt"}
        </button>
        <button
          type="button"
          className={styles.rowButton}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide prompt" : "View prompt"}
        </button>
      </div>
      {open && <pre className={styles.rowPrompt}>{prompt}</pre>}
    </div>
  );
}
