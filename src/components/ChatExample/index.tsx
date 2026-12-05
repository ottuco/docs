// A sample conversation with an AI tool: what the person asks, the Ottu tool
// the AI calls, and the answer. For pages about the Ottu MCP and agents.
//
//   import ChatExample from "@site/src/components/ChatExample";
//
//   <ChatExample
//     client="Claude"
//     merchant="sandbox.ottu.net"
//     messages={[
//       { from: "you", text: "How much did we take today?" },
//       { from: "tool", title: "Summarize payments", name: "get_payments_summary", access: "read" },
//       { from: "ai", text: "Today you were paid 12,480 KWD.", facts: [["Paid", "214"]] },
//     ]}
//   />
//
// The messages appear one after another once, as the page loads. Nothing
// moves with reduced motion, and without scripting (print) the conversation is
// simply shown. The page's Markdown copy and the docs MCP leave it out (the
// docs-mcp-skip class): its figures are made up. Keep what a reader needs in
// the page's own text. Colours are jobs from src/css/colors.css; the orange
// mark is the only brand colour.
import React from "react";
import Icon from "@mdi/react";
import { mdiConnection } from "@mdi/js";
import styles from "./styles.module.css";

export type ChatMessage =
  | { from: "you"; text: string }
  | { from: "ai"; text: string; facts?: [string, string][] }
  | {
      from: "tool";
      /** The tool's title, as Claude and ChatGPT show it. */
      title: string;
      /** The tool's name, shown small. */
      name?: string;
      access: "read" | "change";
    };

const ACCESS_LABEL = { read: "Read", change: "Change" } as const;

function Message({ message, client }: { message: ChatMessage; client: string }): React.JSX.Element {
  if (message.from === "you") {
    return (
      <p className={styles.you}>
        <span className={styles.speaker}>You: </span>
        {message.text}
      </p>
    );
  }
  if (message.from === "tool") {
    return (
      <div className={styles.tool}>
        <span className={styles.mark} aria-hidden="true">
          <Icon path={mdiConnection} size={0.7} />
        </span>
        <span className={styles.toolText}>
          <span className={styles.speaker}>{client} calls </span>
          <span className={styles.toolTitle}>Ottu: {message.title}</span>
          {message.name && <code className={styles.toolName}>{message.name}</code>}
        </span>
        <span className={`${styles.access} ${message.access === "change" ? styles.change : ""}`}>
          {ACCESS_LABEL[message.access]}
        </span>
      </div>
    );
  }
  return (
    <div className={styles.ai}>
      <p>
        <span className={styles.speaker}>{client}: </span>
        {message.text}
      </p>
      {message.facts && (
        <dl className={styles.facts}>
          {message.facts.map(([label, value]) => (
            <div key={label} className={styles.fact}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export default function ChatExample({
  client,
  merchant,
  messages,
  caption,
}: {
  /** The AI tool the conversation happens in, e.g. "Claude". */
  client: string;
  /** The merchant ID the tool is connected to, e.g. "sandbox.ottu.net". */
  merchant: string;
  messages: ChatMessage[];
  /** One line under the card, e.g. what the numbers are. */
  caption?: string;
}): React.JSX.Element {
  return (
    <figure className={`${styles.figure} docs-mcp-skip`}>
      <div className={styles.card}>
        <div className={styles.head}>
          <span className={styles.client}>{client}</span>
          <span className={styles.connected}>
            <span className={styles.dot} aria-hidden="true" />
            Connected to {merchant}
          </span>
        </div>
        <ol className={styles.messages} aria-label={`Conversation in ${client}`}>
          {messages.map((message, index) => (
            <li
              key={index}
              className={styles.step}
              style={{ "--chat-step": index } as React.CSSProperties}
            >
              <Message message={message} client={client} />
            </li>
          ))}
        </ol>
      </div>
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  );
}
