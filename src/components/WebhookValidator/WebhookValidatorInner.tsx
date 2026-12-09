import React, { useId, useState } from "react";
import Link from "@docusaurus/Link";
import Icon from "@mdi/react";
import { mdiAlertCircleOutline, mdiCheck, mdiLoading, mdiPlay } from "@mdi/js";
import ApiPanel from "@site/src/components/ApiPanel";
import { getWebhookRelayUrl } from "@site/src/utils/sandbox";
// The Run panel's look, as is (no new look: rule 7.9).
import run from "../ApiExecute/styles.module.css";
import styles from "./styles.module.css";
import {
  EVENT_OPTIONS,
  newTestEventId,
  notRunReason,
  planRun,
  urlProblem,
  verdict,
  type CheckId,
  type PlannedSend,
  type TemplateKey,
} from "./checks";
import { relaySend } from "./relay";

const CHECKS: { id: CheckId; title: string }[] = [
  { id: 1, title: "Reachable over HTTPS" },
  { id: 2, title: "Accepts a correctly signed event" },
  { id: 3, title: "Rejects a wrong signature" },
  { id: 4, title: "Rejects an old timestamp" },
  { id: 5, title: "Answers a duplicate with 2xx" },
  { id: 6, title: "Accepts an unknown event" },
];

type StepState = "pending" | "running" | "done" | "failed";

interface Row {
  state: StepState;
  status?: number;
  ms?: number;
  warn?: string;
  note?: string;
  /** No href when the hint is the relay's own error (timeout, TLS, connect). */
  hint?: { text: string; href?: string };
  /** Why the row did not run (see notRunReason). */
  notRun?: string;
  sent?: PlannedSend;
}

type Rows = Record<CheckId, Row>;

const emptyRows = (): Rows => ({
  1: { state: "pending" },
  2: { state: "pending" },
  3: { state: "pending" },
  4: { state: "pending" },
  5: { state: "pending" },
  6: { state: "pending" },
});

const CLOCK_OFF =
  "Your computer's clock looks off by more than a few minutes. Set it to the correct time and run again.";

/** Rows still running go back to pending: the run stopped before they got an answer. */
const settle = (rows: Rows): Rows => {
  const next = { ...rows };
  for (const { id } of CHECKS) {
    if (next[id].state === "running") next[id] = { state: "pending" };
  }
  return next;
};

/** The request as it went out: headers, a blank line, the raw body. Never the key. */
const requestText = (s: PlannedSend) =>
  `Ottu-Signature: ${s.headers["Ottu-Signature"]}\nIdempotency-Key: ${s.headers["Idempotency-Key"]}\n\n${s.raw}`;

function StepIcon({ state }: { state: StepState }) {
  return (
    <span className={run.stepIcon} data-state={state}>
      {state === "done" && <Icon path={mdiCheck} size={0.65} />}
      {state === "running" && <Icon path={mdiLoading} size={0.65} spin />}
      {state === "failed" && <Icon path={mdiAlertCircleOutline} size={0.65} />}
    </span>
  );
}

export default function WebhookValidatorInner(): React.JSX.Element {
  const [event, setEvent] = useState<TemplateKey>("payment.paid");
  const [url, setUrl] = useState("");
  // The URL's problem shows once the reader leaves the field, not on every keystroke.
  const [urlTouched, setUrlTouched] = useState(false);
  const [urlFocused, setUrlFocused] = useState(false);
  const urlProblemId = useId();
  // Lives only here, for the input. Cleared when a run ends.
  const [key, setKey] = useState("");
  const [running, setRunning] = useState(false);
  // The checks list shows from the first press of Run onward.
  const [started, setStarted] = useState(false);
  const [rows, setRows] = useState<Rows>(emptyRows);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const patch = (id: CheckId, row: Row) => setRows((prev) => ({ ...prev, [id]: row }));

  async function onRun() {
    const target = url.trim();
    setRunning(true);
    setStarted(true);
    setUrlError(null);
    setRunError(null);
    setRows(emptyRows());
    try {
      const runId = crypto.randomUUID();
      const base = getWebhookRelayUrl();
      const plan = await planRun(key, Math.floor(Date.now() / 1000), newTestEventId, event);
      for (const send of plan) {
        if (send.check === 2) patch(1, { state: "running" });
        patch(send.check, { state: "running", sent: send });

        const answer = await relaySend(base, runId, target, send);
        if (answer.kind === "rejected") {
          setUrlError(answer.error);
          setRows(settle);
          return;
        }
        if (answer.kind === "clock") {
          setRunError(CLOCK_OFF);
          setRows(settle);
          return;
        }
        if (answer.kind === "limited") {
          const minutes = Math.ceil(answer.retryAfter / 60);
          setRunError(`Limit reached: try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`);
          setRows(settle);
          return;
        }

        const { status, ms, error } = answer;
        let passed: boolean;
        if (status === null) {
          passed = false;
          const failed: Row = { state: "failed", ms, hint: { text: error ?? "Could not connect" }, sent: send };
          if (send.check === 2) patch(1, { state: "failed", ms, hint: failed.hint });
          patch(send.check, failed);
        } else {
          if (send.check === 2) {
            const reach = verdict(1, status);
            patch(1, { state: reach.pass ? "done" : "failed", status, ms, hint: reach.pass ? undefined : reach.hint });
          }
          const v = verdict(send.check, status);
          passed = v.pass;
          patch(send.check, {
            state: v.pass ? "done" : "failed",
            status,
            ms,
            warn: v.warn,
            note: v.note,
            hint: v.pass ? undefined : v.hint,
            sent: send,
          });
        }

        if (send.check === 2 && !passed) {
          const reason = notRunReason(status);
          setRows((prev) => {
            const next = { ...prev };
            for (const id of [3, 4, 5, 6] as CheckId[]) next[id] = { state: "pending", notRun: reason };
            return next;
          });
          return;
        }
      }
    } catch {
      setRunError("Could not sign the test events in this browser.");
      setRows(settle);
    } finally {
      setKey("");
      setRunning(false);
    }
  }

  const urlHint = url.trim() !== "" ? urlProblem(url) : null;
  // Never while the reader is typing in the field. Out of it, shown once they left it or
  // pressed Enter, or once the key is in too: Run is then disabled because of the URL,
  // and the reason must be visible.
  const urlMessage =
    urlError ?? (!urlFocused && (urlTouched || key.trim() !== "") ? urlHint : null);
  const canRun = !running && url.trim() !== "" && urlHint === null && key.trim() !== "";

  return (
    <div className={run.panel}>
      <div className={run.box} role="group" aria-label="Validate your webhook URL">
        <label className={styles.label}>
          Event{" "}
          <select
            className={run.select}
            value={event}
            disabled={running}
            onChange={(e) => setEvent(e.target.value as TemplateKey)}
          >
            {EVENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.label}>
          Webhook URL
          <input
            className={styles.input}
            type="url"
            placeholder="https://"
            autoComplete="off"
            spellCheck={false}
            value={url}
            readOnly={running}
            aria-invalid={urlMessage !== null}
            aria-describedby={urlMessage !== null ? urlProblemId : undefined}
            onFocus={() => setUrlFocused(true)}
            onBlur={() => {
              setUrlFocused(false);
              setUrlTouched(true);
            }}
            onKeyDown={(e) => {
              // Enter asks for the verdict without leaving the field.
              if (e.key === "Enter") {
                setUrlTouched(true);
                setUrlFocused(false);
              }
            }}
            onChange={(e) => {
              setUrl(e.target.value);
              setUrlError(null);
              // Typing again after Enter hides the verdict until the next one. A value
              // filled from outside (autofill, a password manager) does not focus the field,
              // so it does not count as typing and the verdict stays visible.
              setUrlFocused(document.activeElement === e.target);
            }}
          />
        </label>
        {urlMessage !== null && (
          <p id={urlProblemId} role="alert" className={run.error}>
            {urlMessage}
          </p>
        )}
        <label className={styles.label}>
          HMAC key
          <input
            className={styles.input}
            type="password"
            // Not a site password: keep browsers and password managers from saving or filling it.
            autoComplete="new-password"
            data-1p-ignore=""
            data-lpignore="true"
            spellCheck={false}
            value={key}
            readOnly={running}
            onChange={(e) => setKey(e.target.value)}
          />
        </label>
        <div className={run.boxFoot}>
          <span className={run.note}>
            Runs from docs.ottu.com. Your key stays in this browser: the page signs the test events and sends only
            the signed events. Use a test key if you prefer: set the same key in your receiver while you test.
          </span>
          <button className={run.primaryBtn} onClick={onRun} disabled={!canRun}>
            <Icon path={running ? mdiLoading : mdiPlay} size={0.7} spin={running} />
            Run
          </button>
        </div>
        {runError && <p className={run.error}>{runError}</p>}
      </div>

      <div className={run.note}>
        Tests come from the docs site, not from Connect. If your firewall lets only Ottu through, test a URL that
        skips that rule (for example a tunnel to your machine).
      </div>

      {started && (
      <ol className={run.steps} aria-live="polite">
        {CHECKS.map(({ id, title }) => {
          const row = rows[id];
          return (
            <li key={id} className={run.step}>
              <StepIcon state={row.state} />
              <div className={run.stepBody}>
                <div className={run.stepTitle}>{title}</div>
                {row.status !== undefined && (
                  <span className={run.liveTag}>
                    Live · {row.status} · {row.ms} ms
                  </span>
                )}
                {row.notRun && <div className={run.note}>{row.notRun}</div>}
                {row.warn && <div className={run.note}>{row.warn}</div>}
                {row.note && <div className={run.note}>{row.note}</div>}
                {row.hint && (
                  <div className={run.note}>
                    {row.hint.href ? <Link to={row.hint.href}>{row.hint.text}</Link> : row.hint.text}
                  </div>
                )}
                {row.sent && row.state !== "running" && (
                  <div className={run.stepCall}>
                    <details className={run.stepFold}>
                      <summary>Request sent</summary>
                      <ApiPanel label="HTTP" data={requestText(row.sent)} className={run.stepPanel} />
                    </details>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      )}
    </div>
  );
}
