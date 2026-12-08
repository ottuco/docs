// A sample conversation with an AI tool, drawn the way that tool draws it:
// what the person asks, the Ottu tool the AI calls, and the answer. For pages
// about the Ottu MCP and agents.
//
//   import ChatExample from "@site/src/components/ChatExample";
//
//   <ChatExample
//     client="Claude"                       // or clients={["Claude", "ChatGPT", "Claude Code"]}
//     merchant="sandbox.ottu.net"
//     messages={[
//       { from: "you", text: "How much did we take today?" },
//       { from: "tool", title: "Summarize payments", name: "get_payments_summary", access: "read" },
//       { from: "ai", text: "Today you were paid 12,480 KWD.", facts: [["Paid", "214"]] },
//     ]}
//   />
//
// Each AI tool has its own look (Dacian, 8 Dec 2026): Claude's warm page and
// serif answers, ChatGPT's white page and answer cards, Antigravity's agent
// panel, and a terminal for Claude Code and Codex CLI. With `clients`, a row
// of tabs above the card switches the look of the same conversation. Every
// look stays in the page, stacked in one cell, so the card keeps the height of
// the tallest and nothing below it moves when the reader switches.
//
// The messages appear one after another once, as the page loads. Nothing
// moves with reduced motion, and without scripting (print) the conversation is
// simply shown. The page's Markdown copy and the docs MCP leave it out (the
// docs-mcp-skip class): its figures are made up. Keep what a reader needs in
// the page's own text. Colours are the --client-* jobs in src/css/colors.css.
import React, { useId, useRef, useState } from "react";
import styles from "./styles.module.css";

export type ChatMessage =
  | { from: "you"; text: string }
  | { from: "ai"; text: string; facts?: [string, string][] }
  | {
      from: "tool";
      /** The tool's title, as Claude and ChatGPT show it. */
      title: string;
      /** The tool's name, shown by terminal tools. */
      name?: string;
      /** A change tool asks the person first; the chat says they allowed it. */
      access: "read" | "change";
    };

type Look = "claude" | "chatgpt" | "antigravity" | "terminal";

/** Which look an AI tool gets: Claude, ChatGPT and Antigravity their own, the rest a terminal. */
function lookOf(client: string): Look {
  if (client === "Claude") return "claude";
  if (client === "ChatGPT") return "chatgpt";
  if (client === "Antigravity" || client === "Google Antigravity") return "antigravity";
  return "terminal";
}

const LOOK_CLASS: Record<Look, string> = {
  claude: styles.claude,
  chatgpt: styles.chatgpt,
  antigravity: styles.antigravity,
  terminal: styles.terminal,
};

function Tool({ message, look }: { message: Extract<ChatMessage, { from: "tool" }>; look: Look }) {
  const allowed = message.access === "change";
  if (look === "terminal") {
    return (
      <p className={styles.tool}>
        <span className={styles.speaker}>Tool call: </span>
        Called ottu{message.name ? ` (${message.name})` : ""}
        {allowed && <span className={styles.allowed}> · you allowed it</span>}
      </p>
    );
  }
  if (look === "antigravity") {
    return (
      <p className={styles.tool}>
        <span className={styles.speaker}>Tool call: </span>
        {message.name ?? message.title}· ottu
        <span className={styles.chevron} aria-hidden="true">
          ›
        </span>
        {allowed && <span className={styles.allowed}>You allowed it</span>}
      </p>
    );
  }
  return (
    <p className={styles.tool}>
      <span className={styles.speaker}>Tool call: </span>
      {look === "claude" ? "Used" : "Called"} Ottu: {message.title}
      <span className={styles.chevron} aria-hidden="true">
        ›
      </span>
      {allowed && <span className={styles.allowed}>You allowed it</span>}
    </p>
  );
}

function Answer({ message, look, client }: { message: Extract<ChatMessage, { from: "ai" }>; look: Look; client: string }) {
  const facts = message.facts ?? [];
  return (
    <div className={styles.ai}>
      <p>
        <span className={styles.speaker}>{client}: </span>
        {message.text}
      </p>
      {facts.length > 0 && (look === "claude" || look === "antigravity") && (
        <ul className={styles.factList}>
          {facts.map(([label, value]) => (
            <li key={label}>
              <strong>{label}:</strong> {value}
            </li>
          ))}
        </ul>
      )}
      {facts.length > 0 && (look === "chatgpt" || look === "terminal") && (
        <dl className={styles.facts}>
          {facts.map(([label, value]) => (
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

function Message({ message, look, client }: { message: ChatMessage; look: Look; client: string }) {
  if (message.from === "you") {
    return (
      <p className={styles.you}>
        <span className={styles.speaker}>You: </span>
        {message.text}
      </p>
    );
  }
  if (message.from === "tool") return <Tool message={message} look={look} />;
  return <Answer message={message} look={look} client={client} />;
}

export default function ChatExample({
  client,
  clients,
  merchant,
  messages,
  caption,
}: {
  /** The AI tool the conversation happens in, e.g. "Claude". */
  client?: string;
  /** Several AI tools: tabs above the card switch between their looks. The first shows first. */
  clients?: string[];
  /** The merchant ID the tool is connected to, e.g. "sandbox.ottu.net". */
  merchant: string;
  messages: ChatMessage[];
  /** One line under the card, e.g. what the numbers are. */
  caption?: string;
}): React.JSX.Element {
  const names = clients?.length ? clients : [client ?? "Claude"];
  const [index, setIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  // Arrow keys move between the tabs, as the ARIA tabs pattern expects.
  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + names.length) % names.length;
    setIndex(next);
    tabs.current[next]?.focus();
  };

  return (
    <figure className={`${styles.figure} docs-mcp-skip`}>
      {names.length > 1 && (
        <div className={styles.tabs} role="tablist" aria-label="AI tool" onKeyDown={onKeyDown}>
          {names.map((name, i) => (
            <button
              key={name}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={i === index}
              aria-controls={`${id}-panel`}
              tabIndex={i === index ? 0 : -1}
              className={styles.tab}
              onClick={() => setIndex(i)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <div className={styles.stack}>
        {names.map((name, i) => {
          const shown = i === index;
          return (
            <div
              key={name}
              className={`${styles.card} ${LOOK_CLASS[lookOf(name)]} ${shown ? styles.shown : styles.behind}`}
              id={shown ? `${id}-panel` : undefined}
              aria-hidden={shown ? undefined : true}
              {...(shown && names.length > 1 ? { role: "tabpanel", "aria-labelledby": `${id}-tab-${index}` } : {})}
            >
              <div className={styles.head}>
                <span className={styles.client}>{name}</span>
                <span className={styles.connected}>
                  <span className={styles.dot} aria-hidden="true" />
                  Connected to {merchant}
                </span>
              </div>
              <ol className={styles.messages} aria-label={`Conversation in ${name}`}>
                {messages.map((message, m) => (
                  <li key={m} className={styles.step} style={{ "--chat-step": m } as React.CSSProperties}>
                    <Message message={message} look={lookOf(name)} client={name} />
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </div>
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  );
}
