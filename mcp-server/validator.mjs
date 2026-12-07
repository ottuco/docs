// Template check for the webhook URL validator relay.
// The browser signs fixed test events; the relay forwards a body only if it is
// one of them, byte for byte. validator-templates.json (generated from the docs' event
// examples by `npm run sync-validator-templates`) holds the payment events under
// `events`, keyed by example name, and the unknown event for check 6, with "{id}" and
// "{created}" as placeholders for the two fields the page fills in.
import { readFileSync } from "node:fs";

const templates = JSON.parse(readFileSync(new URL("./validator-templates.json", import.meta.url), "utf8"));

const MAX_BODY_BYTES = 4096;
const MAX_CREATED_SKEW = 600;
const MAX_SIGNATURE_SKEW = 900;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EVENT_ID = /^evt_test_[0-9A-HJKMNP-TV-Z]{26}$/;
const CREATED = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const SIGNATURE = /^t=(\d{10}),v2=[0-9a-f]{64}$/;

const fail = (error) => ({ ok: false, error });

export function checkSend(input, nowSeconds) {
  if (!input || typeof input !== "object") return fail("invalid request");
  const { run_id: runId, url, check, template: templateKey, body, headers } = input;

  if (!Number.isInteger(check) || check < 2 || check > 6) return fail("invalid check");
  if (typeof runId !== "string" || !UUID_V4.test(runId)) return fail("invalid run_id");
  if (typeof url !== "string") return fail("invalid url");
  if (typeof body !== "string" || Buffer.byteLength(body) > MAX_BODY_BYTES) return fail("invalid body");

  let event;
  try {
    event = JSON.parse(body);
  } catch {
    return fail("not a test event");
  }
  if (!event || typeof event !== "object" || Array.isArray(event)) return fail("not a test event");

  const { id, created } = event;
  if (typeof id !== "string" || !EVENT_ID.test(id)) return fail("not a test event");
  if (typeof created !== "string" || !CREATED.test(created)) return fail("not a test event");
  const createdMs = Date.parse(created);
  if (Number.isNaN(createdMs) || Math.abs(createdMs / 1000 - nowSeconds) > MAX_CREATED_SKEW) {
    return fail("not a test event");
  }

  // Checks 2-5 send the payment event the request names; check 6 names none.
  let template;
  if (check === 6) {
    if (templateKey !== undefined) return fail("not a test event");
    template = templates.unknown;
  } else {
    if (typeof templateKey !== "string" || !Object.hasOwn(templates.events, templateKey)) {
      return fail("not a test event");
    }
    template = templates.events[templateKey];
  }
  const expected = JSON.stringify({ ...template, id, created });
  if (body !== expected) return fail("not a test event");

  const h = headers && typeof headers === "object" ? headers : {};
  if (h["Idempotency-Key"] !== id) return fail("invalid Idempotency-Key");
  const match = typeof h["Ottu-Signature"] === "string" ? SIGNATURE.exec(h["Ottu-Signature"]) : null;
  if (!match || Math.abs(Number(match[1]) - nowSeconds) > MAX_SIGNATURE_SKEW) {
    return fail("invalid Ottu-Signature");
  }

  return { ok: true, raw: body, url, check, runId };
}
