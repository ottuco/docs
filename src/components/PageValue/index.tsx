// A value the reader types once, such as their merchant ID, that fills every
// place on the page that shows it: inline text and code samples. It is kept in
// this browser only (localStorage), so the next page shows it too.
//
//   import { ValueInput, Value, ValueCode } from "@site/src/components/PageValue";
//
//   <ValueInput name="merchant_id" label="Your merchant ID" example="sandbox.ottu.net" />
//   Your address is <Value name="merchant_id" template="https://{merchant_id}/b/mcp/" />.
//   <ValueCode language="bash" template="claude mcp add --transport http ottu https://{merchant_id}/b/mcp/" />
//
// Until the reader types a value, every place shows the {name} placeholder.
// Only a host name is accepted (letters, digits, dots and dashes), so a typed
// value can never change a command beyond the host.
import React, { useId, useState, useSyncExternalStore } from "react";
import CodeBlock from "@theme/CodeBlock";
import { fillValue, isHost, storedHost, toHost } from "./host";
import styles from "./styles.module.css";

const listeners = new Set<() => void>();
const values: Record<string, string> = {};
const storageKey = (name: string): string => `ottu-docs:${name}`;

function read(name: string): string {
  if (!(name in values)) {
    try {
      values[name] = storedHost(window.localStorage.getItem(storageKey(name)));
    } catch {
      values[name] = "";
    }
  }
  return values[name];
}

function write(name: string, value: string): void {
  values[name] = value;
  try {
    if (value) window.localStorage.setItem(storageKey(name), value);
    else window.localStorage.removeItem(storageKey(name));
  } catch {
    // Private windows and blocked storage: the value still fills this page.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePageValue(name: string): string {
  return useSyncExternalStore(
    subscribe,
    () => read(name),
    () => "",
  );
}

export function ValueInput({
  name,
  label,
  example,
  hint,
}: {
  name: string;
  label: string;
  /** Shown in the empty field. */
  example: string;
  /** One line under the field. */
  hint?: React.ReactNode;
}): React.JSX.Element {
  const id = useId();
  const stored = usePageValue(name);
  // What the reader typed; until they type, the value kept from an earlier visit.
  const [text, setText] = useState<string | null>(null);
  // The error waits until the reader leaves the field once: a host is not valid while it is half typed.
  const [left, setLeft] = useState(false);
  const shown = text ?? stored;
  const invalid = left && shown !== "" && !isHost(toHost(shown));
  const message = invalid ? `Type the host only, for example ${example}.` : hint;
  const hintId = `${id}-hint`;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        id={id}
        className={styles.input}
        type="text"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        placeholder={example}
        value={shown}
        aria-invalid={invalid}
        aria-describedby={message ? hintId : undefined}
        onBlur={() => setLeft(true)}
        onChange={(event) => {
          setText(event.target.value);
          const host = toHost(event.target.value);
          write(name, isHost(host) ? host : "");
        }}
      />
      <p id={hintId} className={styles.hint} aria-live="polite">
        {message}
      </p>
    </div>
  );
}

export function Value({
  name,
  template,
}: {
  name: string;
  /** Text around the value, e.g. "https://{merchant_id}/b/mcp/". Default: the value alone. */
  template?: string;
}): React.JSX.Element {
  const value = usePageValue(name);
  return <code>{fillValue(template ?? `{${name}}`, name, value)}</code>;
}

export function ValueCode({
  name = "merchant_id",
  template,
  language = "bash",
  title,
}: {
  name?: string;
  template: string;
  language?: string;
  title?: string;
}): React.JSX.Element {
  const value = usePageValue(name);
  return (
    <CodeBlock language={language} title={title}>
      {fillValue(template, name, value)}
    </CodeBlock>
  );
}
