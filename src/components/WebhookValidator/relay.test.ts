import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { relaySend } from "./relay";
import type { PlannedSend } from "./checks";

const BASE = "http://localhost:8090";
const RUN_ID = "3f2b8c1e-5a4d-4e6f-8a1b-9c0d1e2f3a4b";
const URL_ = "https://example.org/hooks/ottu";
const SEND: PlannedSend = {
  check: 2,
  template: "payment.paid",
  raw: '{"id":"evt_test_01ARZ3NDEKTSV4RRFFQ69G5FAV"}',
  headers: {
    "Ottu-Signature": "t=1792417440,v2=" + "a".repeat(64),
    "Idempotency-Key": "evt_test_01ARZ3NDEKTSV4RRFFQ69G5FAV",
  },
};

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Replace fetch with one that records the call and answers `answer()`. */
function stubFetch(answer: () => Response | Promise<Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return answer();
  }) as typeof fetch;
  return calls;
}

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

describe("relaySend", () => {
  it("posts the run, URL, check, raw body and headers to the relay", async () => {
    const calls = stubFetch(() => json(200, { status: 200, ms: 12 }));
    await relaySend(BASE, RUN_ID, URL_, SEND);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, `${BASE}/webhook/validate/send`);
    assert.equal(calls[0].init.method, "POST");
    assert.deepEqual(JSON.parse(String(calls[0].init.body)), {
      run_id: RUN_ID,
      url: URL_,
      check: 2,
      template: "payment.paid",
      body: SEND.raw,
      headers: SEND.headers,
    });
  });

  it("names no template for check 6", async () => {
    const calls = stubFetch(() => json(200, { status: 200, ms: 12 }));
    const { template: _, ...rest } = SEND;
    await relaySend(BASE, RUN_ID, URL_, { ...rest, check: 6 });
    assert.equal("template" in JSON.parse(String(calls[0].init.body)), false);
  });

  it("200 maps to answered", async () => {
    stubFetch(() => json(200, { status: 401, ms: 87 }));
    assert.deepEqual(await relaySend(BASE, RUN_ID, URL_, SEND), { kind: "answered", status: 401, ms: 87 });
  });

  it("200 with status null keeps the relay's error", async () => {
    stubFetch(() => json(200, { status: null, ms: 10000, error: "No answer within 10 seconds" }));
    assert.deepEqual(await relaySend(BASE, RUN_ID, URL_, SEND), {
      kind: "answered",
      status: null,
      ms: 10000,
      error: "No answer within 10 seconds",
    });
  });

  it("400 maps to rejected with the server text", async () => {
    stubFetch(() => json(400, { error: "Use an https:// URL." }));
    assert.deepEqual(await relaySend(BASE, RUN_ID, URL_, SEND), { kind: "rejected", error: "Use an https:// URL." });
  });

  it("400 with a template or signature error maps to clock (the page's clock is off)", async () => {
    for (const error of ["not a test event", "invalid Ottu-Signature"]) {
      stubFetch(() => json(400, { error }));
      assert.deepEqual(await relaySend(BASE, RUN_ID, URL_, SEND), { kind: "clock" }, error);
    }
  });

  it("400 with a URL error stays rejected", async () => {
    for (const error of ["Use port 443 or 8443.", "This URL does not point to a public internet address."]) {
      stubFetch(() => json(400, { error }));
      assert.deepEqual(await relaySend(BASE, RUN_ID, URL_, SEND), { kind: "rejected", error }, error);
    }
  });

  it("413 maps to rejected", async () => {
    stubFetch(() => new Response("", { status: 413 }));
    assert.deepEqual(await relaySend(BASE, RUN_ID, URL_, SEND), {
      kind: "rejected",
      error: "The request was too large.",
    });
  });

  it("429 maps to limited with Retry-After seconds", async () => {
    stubFetch(() => json(429, { error: "Limit reached", retry_after: 30 }, { "Retry-After": "540" }));
    assert.deepEqual(await relaySend(BASE, RUN_ID, URL_, SEND), { kind: "limited", retryAfter: 540 });
  });

  it("429 without a header uses the body's retry_after", async () => {
    stubFetch(() => json(429, { error: "Limit reached", retry_after: 120 }));
    assert.deepEqual(await relaySend(BASE, RUN_ID, URL_, SEND), { kind: "limited", retryAfter: 120 });
  });

  it("network error maps to answered with status null and \"Could not connect\"", async () => {
    stubFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    const r = await relaySend(BASE, RUN_ID, URL_, SEND);
    assert.equal(r.kind, "answered");
    assert.equal(r.kind === "answered" && r.status, null);
    assert.equal(r.kind === "answered" && r.error, "Could not connect");
  });

  it("gives the relay call a timeout signal", async () => {
    const calls = stubFetch(() => json(200, { status: 200, ms: 5 }));
    await relaySend(BASE, RUN_ID, URL_, SEND);
    assert.ok(calls[0].init.signal instanceof AbortSignal);
  });

  it("a relay call that times out maps to answered with status null and \"Could not connect\"", async () => {
    // What fetch rejects with when AbortSignal.timeout fires.
    stubFetch(() => {
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    });
    const r = await relaySend(BASE, RUN_ID, URL_, SEND);
    assert.deepEqual(r.kind === "answered" && [r.status, r.error], [null, "Could not connect"]);
  });

  it("a non-JSON answer maps to answered with status null and \"Could not connect\"", async () => {
    stubFetch(() => new Response("<html>Bad gateway</html>", { status: 502 }));
    const r = await relaySend(BASE, RUN_ID, URL_, SEND);
    assert.deepEqual(r.kind === "answered" && [r.status, r.error], [null, "Could not connect"]);
  });

  it("a 200 without a status field maps to \"Could not connect\"", async () => {
    stubFetch(() => json(200, { ok: true }));
    const r = await relaySend(BASE, RUN_ID, URL_, SEND);
    assert.deepEqual(r.kind === "answered" && [r.status, r.error], [null, "Could not connect"]);
  });
});
