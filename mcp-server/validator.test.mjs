import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkSend } from "./validator.mjs";

const templates = JSON.parse(readFileSync(new URL("./validator-templates.json", import.meta.url), "utf8"));
const NOW = 1_800_000_000;
const ID = "evt_test_01ARZ3NDEKTSV4RRFFQ69G5FAV";
const RUN = "3b241101-e2bb-4255-8caf-4136c566a962";

function iso(seconds) {
  return new Date(seconds * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
}

function build({ template = "paid", check = 2, mutate, id = ID, created = iso(NOW), headers = {}, run_id = RUN } = {}) {
  const event = { ...structuredClone(templates[template]), id, created };
  if (mutate) mutate(event);
  return {
    run_id,
    url: "https://merchant.example/webhooks/ottu",
    check,
    body: JSON.stringify(event),
    headers: {
      "Idempotency-Key": id,
      "Ottu-Signature": `t=${NOW}` + ",v2=" + "a".repeat(64),
      ...headers,
    },
  };
}

test("accepts the paid template with a fresh id", () => {
  const input = build();
  const result = checkSend(input, NOW);
  assert.deepEqual(result, { ok: true, raw: input.body, url: input.url, check: 2, runId: RUN });
});

test("accepts the unknown template for check 6", () => {
  const result = checkSend(build({ template: "unknown", check: 6 }), NOW);
  assert.equal(result.ok, true);
  assert.equal(result.check, 6);
});

test("rejects an extra key in data", () => {
  const result = checkSend(build({ mutate: (e) => { e.data.extra = "x"; } }), NOW);
  assert.deepEqual(result, { ok: false, error: "not a test event" });
});

test("rejects a changed event name for check 2", () => {
  const result = checkSend(build({ mutate: (e) => { e.event = "payment.failed"; } }), NOW);
  assert.deepEqual(result, { ok: false, error: "not a test event" });
});

test("rejects the unknown template for a paid check and the paid template for check 6", () => {
  assert.equal(checkSend(build({ template: "unknown", check: 3 }), NOW).ok, false);
  assert.equal(checkSend(build({ template: "paid", check: 6 }), NOW).ok, false);
});

test("rejects check 1 and out-of-range checks", () => {
  for (const check of [1, 7, 0, "2", 2.5]) {
    assert.equal(checkSend(build({ check }), NOW).ok, false, String(check));
  }
});

test("rejects an id that is not evt_test_", () => {
  const id = "evt_01JABCDEFGHJKMNPQRSTVWXYZ0";
  assert.equal(checkSend(build({ id }), NOW).ok, false);
});

test("rejects Idempotency-Key different from id", () => {
  const result = checkSend(build({ headers: { "Idempotency-Key": "evt_test_01ARZ3NDEKTSV4RRFFQ69G5FAW" } }), NOW);
  assert.equal(result.ok, false);
});

test("rejects a malformed Ottu-Signature", () => {
  for (const sig of ["t=1800000000,v1=" + "a".repeat(64), `t=${NOW},v2=${"a".repeat(63)}`, `t=${NOW},v2=${"A".repeat(64)}`, `t=${NOW}1,v2=${"a".repeat(64)}`, undefined]) {
    assert.equal(checkSend(build({ headers: { "Ottu-Signature": sig } }), NOW).ok, false, String(sig));
  }
});

test("rejects t older than 900 s", () => {
  const sig = (t) => `t=${t},v2=${"a".repeat(64)}`;
  assert.equal(checkSend(build({ headers: { "Ottu-Signature": sig(NOW - 901) } }), NOW).ok, false);
  assert.equal(checkSend(build({ headers: { "Ottu-Signature": sig(NOW + 901) } }), NOW).ok, false);
  assert.equal(checkSend(build({ headers: { "Ottu-Signature": sig(NOW - 900) } }), NOW).ok, true);
});

test("rejects created 11 minutes old", () => {
  assert.equal(checkSend(build({ created: iso(NOW - 660) }), NOW).ok, false);
  assert.equal(checkSend(build({ created: iso(NOW + 660) }), NOW).ok, false);
  assert.equal(checkSend(build({ created: iso(NOW - 600) }), NOW).ok, true);
});

test("rejects a created value that is not ISO 8601 UTC", () => {
  assert.equal(checkSend(build({ created: "1800000000" }), NOW).ok, false);
  assert.equal(checkSend(build({ created: iso(NOW).replace("Z", "+00:00") }), NOW).ok, false);
});

test("rejects a body over 4 KB", () => {
  const input = build();
  input.body = input.body + " ".repeat(4097);
  assert.equal(checkSend(input, NOW).ok, false);
});

test("rejects a body that is not JSON or not a string", () => {
  assert.equal(checkSend({ ...build(), body: "{nope" }, NOW).ok, false);
  assert.equal(checkSend({ ...build(), body: { id: ID } }, NOW).ok, false);
});

test("rejects run_id that is not a UUID", () => {
  assert.equal(checkSend(build({ run_id: "not-a-uuid" }), NOW).ok, false);
  assert.equal(checkSend(build({ run_id: "3b241101-e2bb-1255-8caf-4136c566a962" }), NOW).ok, false);
});

test("rejects missing input", () => {
  assert.equal(checkSend(null, NOW).ok, false);
  assert.equal(checkSend({}, NOW).ok, false);
});
