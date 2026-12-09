// Signing and the six checks for the webhook URL validator. Page logic only.
// The docs server relays a body only if it equals JSON.stringify({ ...template, id, created }).
import templates from "../../../mcp-server/validator-templates.json";

export type CheckId = 1 | 2 | 3 | 4 | 5 | 6;

/** A payment event example's file name, e.g. "payment.paid" or "payment.paid.capture". */
export type TemplateKey = keyof typeof templates.events;

/** The Event select: every payment example, in the order a payment moves through them. */
export const EVENT_OPTIONS: { value: TemplateKey; label: string }[] = (
  [
    "payment.created",
    "payment.pending",
    "payment.attempted",
    "payment.authorized",
    "payment.paid",
    "payment.paid.capture",
    "payment.failed",
    "payment.cod",
    "payment.canceled",
    "payment.expired",
    "payment.invalidated",
    "payment.refund_pending",
    "payment.refunded",
    "payment.refund_rejected",
    "payment.voided",
    "payment.deleted",
  ] as const satisfies readonly TemplateKey[]
).map((value) => ({
  value,
  label: value === "payment.paid.capture" ? "payment.paid (capture)" : templates.events[value].event,
}));

export interface PlannedSend {
  check: CheckId;
  /** The event checks 2-5 send; none on check 6, which sends the unknown event. */
  template?: TemplateKey;
  raw: string;
  headers: { "Ottu-Signature": string; "Idempotency-Key": string };
}

export interface Verdict {
  pass: boolean;
  warn?: string;
  note?: string;
  hint?: { text: string; href: string };
}

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
// Receivers must reject a `t` older than 300 s; the relay itself accepts up to 900 s of clock skew, so a slightly wrong browser clock still works.
const OLD_TIMESTAMP_SECONDS = 600;

const hex = (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");

/** v2 = HMAC-SHA256(key, "<t>." + raw), lowercase hex. */
export async function signV2(key: string, t: number, raw: string): Promise<string> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(`${t}.${raw}`)));
}

/** evt_test_ plus 26 Crockford base32 characters. */
export function newTestEventId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(26));
  return "evt_test_" + Array.from(bytes, (b) => CROCKFORD[b & 31]).join("");
}

function fill(template: Record<string, unknown>, id: string, created: string): string {
  // Spreading keeps the template's key order; the placeholders are replaced in place.
  return JSON.stringify({ ...template, id, created });
}

export async function planRun(
  key: string,
  nowSeconds: number,
  newId: () => string,
  templateKey: TemplateKey = "payment.paid",
): Promise<PlannedSend[]> {
  const realKey = key.trim();
  const created = new Date(nowSeconds * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const idA = newId();
  const idB = newId();
  const event = fill(templates.events[templateKey], idA, created);
  const unknown = fill(templates.unknown, idB, created);

  const send = async (
    check: CheckId,
    template: TemplateKey | undefined,
    raw: string,
    id: string,
    t: number,
    signKey: string,
  ): Promise<PlannedSend> => ({
    check,
    ...(template && { template }),
    raw,
    headers: { "Ottu-Signature": `t=${t},v2=${await signV2(signKey, t, raw)}`, "Idempotency-Key": id },
  });

  const wrongKey = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const check2 = await send(2, templateKey, event, idA, nowSeconds, realKey);
  return [
    check2,
    await send(3, templateKey, event, idA, nowSeconds, wrongKey),
    await send(4, templateKey, event, idA, nowSeconds - OLD_TIMESTAMP_SECONDS, realKey),
    { ...check2, check: 5, headers: { ...check2.headers } },
    await send(6, undefined, unknown, idB, nowSeconds, realKey),
  ];
}

const is2xx = (s: number | null): s is number => s !== null && s >= 200 && s < 300;
const is5xx = (s: number | null): s is number => s !== null && s >= 500 && s < 600;
const is3xx = (s: number | null): s is number => s !== null && s >= 300 && s < 400;

const ADMIN_SETUP = "/developers/webhooks#admin-setup";

/** Ottu does not follow redirects, so a 3xx on the signed event fails checks 1 and 2. */
const redirectHint = (status: number) => ({
  text: `Your URL redirects (${status}). Ottu does not follow redirects: use the final URL.`,
  href: ADMIN_SETUP,
});

/** Why checks 3-6 did not run, from check 2's status. */
export function notRunReason(check2Status: number | null): string {
  return check2Status === null ? "Not run: the URL did not answer." : "Not run: fix the signed event first.";
}

const V2 = "/developers/webhooks/verify-signatures#verify-v2";

const REJECT_HINTS = {
  3: "Your receiver accepted an event signed with the wrong key. If it drops duplicates first, verify the signature before you drop duplicates.",
  4: "Reject a t more than 300 seconds from your clock.",
} as const;

export function verdict(check: CheckId, status: number | null, error?: string): Verdict {
  switch (check) {
    case 1:
      if (status === null) {
        return { pass: false, hint: { text: error || "Ottu could not reach this URL.", href: ADMIN_SETUP } };
      }
      return is3xx(status) ? { pass: false, hint: redirectHint(status) } : { pass: true };
    case 2:
      if (is3xx(status)) return { pass: false, hint: redirectHint(status) };
      return is2xx(status)
        ? { pass: true }
        : {
            pass: false,
            hint: {
              text: "Answer any 2xx to a valid event. Check the HMAC key you pasted and that you verify the raw body.",
              href: V2,
            },
          };
    case 3:
    case 4:
      if (status !== null && !is2xx(status)) {
        return is5xx(status) ? { pass: true, warn: "Answer 401, not 5xx: a 5xx makes Ottu retry." } : { pass: true };
      }
      return { pass: false, hint: { text: REJECT_HINTS[check], href: V2 } };
    case 5:
      return is2xx(status)
        ? { pass: true, note: "We can't see whether you processed it twice: make sure you didn't." }
        : {
            pass: false,
            hint: {
              text: "Answer 2xx to an event you already handled, and change nothing.",
              href: "/developers/webhooks/reference#drop-duplicates",
            },
          };
    case 6:
      return is2xx(status)
        ? { pass: true }
        : {
            pass: false,
            hint: {
              text: "Answer 2xx to an event name you don't know yet.",
              href: "/developers/webhooks/reference#ordering",
            },
          };
  }
}

// The relay's own checks on the URL text (mcp-server/public-url.mjs), run before
// Run so a URL the relay would refuse is fixed in the field. The relay stays the
// guard: it also resolves the host and refuses any address that is not public.
// checks.test.ts holds these messages and rules to the relay's.
export const URL_PROBLEMS = {
  scheme: "Use an https:// URL.",
  port: "Use port 443 or 8443.",
  userinfo: "Remove the user name or password from the URL.",
} as const;

const RELAY_PORTS = new Set([443, 8443]);

export function urlProblem(raw: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return URL_PROBLEMS.scheme;
  }
  if (parsed.protocol !== "https:") return URL_PROBLEMS.scheme;
  if (parsed.username || parsed.password) return URL_PROBLEMS.userinfo;
  const port = parsed.port ? Number(parsed.port) : 443;
  if (!RELAY_PORTS.has(port)) return URL_PROBLEMS.port;
  return null;
}
