// One signed test event, sent through the docs server's relay to the reader's URL.
// The relay answers with the receiver's status and time only (mcp-server/server.mjs).
import type { PlannedSend } from "./checks";

export type RelayResult =
  | { kind: "answered"; status: number | null; ms: number; error?: string }
  | { kind: "rejected"; error: string }
  /** The relay refused the event's created time or signature time: the reader's clock is off. */
  | { kind: "clock" }
  | { kind: "limited"; retryAfter: number };

// The relay's template and signature errors (mcp-server/validator.mjs). The page builds
// these events itself, so the relay refuses one only when created or t is outside its
// skew window: the computer's clock is wrong.
const CLOCK_ERRORS = new Set(["not a test event", "invalid Ottu-Signature"]);
const COULD_NOT_CONNECT = "Could not connect";
const DEFAULT_RETRY_SECONDS = 60;
// Above the relay's own 10 s limit to the receiver: a stalled relay never leaves the run pending.
const RELAY_TIMEOUT_MS = 20_000;

const unreachable = (ms: number): RelayResult => ({ kind: "answered", status: null, ms, error: COULD_NOT_CONNECT });

/** Seconds from the Retry-After header, else the body's retry_after (the header is hidden cross-origin). */
function retryAfterOf(res: Response, body: any): number {
  for (const value of [res.headers.get("Retry-After"), body?.retry_after]) {
    const seconds = Number(value);
    if (value !== null && value !== undefined && value !== "" && Number.isFinite(seconds) && seconds > 0) {
      return seconds;
    }
  }
  return DEFAULT_RETRY_SECONDS;
}

export async function relaySend(base: string, runId: string, url: string, s: PlannedSend): Promise<RelayResult> {
  const started = Date.now();
  let res: Response;
  let body: any;
  try {
    res = await fetch(`${base}/webhook/validate/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ run_id: runId, url, check: s.check, template: s.template, body: s.raw, headers: s.headers }),
      signal: AbortSignal.timeout(RELAY_TIMEOUT_MS),
    });
  } catch {
    return unreachable(Date.now() - started);
  }
  if (res.status === 413) return { kind: "rejected", error: "The request was too large." };
  try {
    body = await res.json();
  } catch {
    body = undefined;
  }
  if (res.status === 429) return { kind: "limited", retryAfter: retryAfterOf(res, body) };
  if (res.status === 400 && typeof body?.error === "string" && body.error) {
    if (CLOCK_ERRORS.has(body.error)) return { kind: "clock" };
    return { kind: "rejected", error: body.error };
  }
  if (res.status === 200 && body && (body.status === null || Number.isInteger(body.status))) {
    const ms = typeof body.ms === "number" ? body.ms : Date.now() - started;
    if (body.status === null) {
      return { kind: "answered", status: null, ms, error: typeof body.error === "string" && body.error ? body.error : COULD_NOT_CONNECT };
    }
    return { kind: "answered", status: body.status, ms };
  }
  return unreachable(Date.now() - started);
}
