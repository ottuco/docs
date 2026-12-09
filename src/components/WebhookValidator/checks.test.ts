import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  signV2,
  planRun,
  verdict,
  notRunReason,
  newTestEventId,
  EVENT_OPTIONS,
  urlProblem,
  URL_PROBLEMS,
  type CheckId,
} from "./checks";
// @ts-ignore the server module is plain JS
import { checkSend } from "../../../mcp-server/validator.mjs";
import templates from "../../../mcp-server/validator-templates.json";
import { SENDS_PER_RUN } from "../../../mcp-server/relay.mjs";
import { ERRORS as RELAY_ERRORS, resolveTarget } from "../../../mcp-server/public-url.mjs";

const NOW = 1792417440;
const RUN_ID = "3f2b8c1e-5a4d-4e6f-8a1b-9c0d1e2f3a4b";

function ids() {
  const list = ["evt_test_01ARZ3NDEKTSV4RRFFQ69G5FAV", "evt_test_01ARZ3NDEKTSV4RRFFQ69G5FAW"];
  let i = 0;
  return () => list[i++];
}
const parse = (raw: string) => JSON.parse(raw);
const sigParts = (h: string) => /^t=(\d{10}),v2=([0-9a-f]{64})$/.exec(h)!;

describe("signV2", () => {
  it("matches the published test vector", async () => {
    const sig = await signV2("pu9MpX3yPR", 1792417440, '{"id":"evt_1","data":{"customer_first_name":"Zoë احمد"}}');
    assert.equal(sig, "b230321937edb54b51b91f65d544aa8039e413f0a8e034e59acb9b13e11e7d4e");
  });
});

describe("EVENT_OPTIONS", () => {
  it("lists exactly the events in validator-templates.json", () => {
    assert.deepEqual(new Set(EVENT_OPTIONS.map((o) => o.value)), new Set(Object.keys(templates.events)));
    assert.equal(EVENT_OPTIONS.length, Object.keys(templates.events).length);
  });
});

describe("planRun", () => {
  it("checks 2,3,4,5 share one id and 6 has another", async () => {
    const plan = await planRun("k", NOW, ids());
    assert.deepEqual(plan.map((p) => p.check), [2, 3, 4, 5, 6]);
    const idOf = (i: number) => parse(plan[i].raw).id;
    assert.equal(idOf(1), idOf(0));
    assert.equal(idOf(2), idOf(0));
    assert.equal(idOf(3), idOf(0));
    assert.notEqual(idOf(4), idOf(0));
    for (const p of plan) assert.equal(p.headers["Idempotency-Key"], parse(p.raw).id);
  });

  it("check 3 signature differs from check 2 and is 64 hex", async () => {
    const plan = await planRun("k", NOW, ids());
    const a = sigParts(plan[0].headers["Ottu-Signature"]);
    const b = sigParts(plan[1].headers["Ottu-Signature"]);
    assert.equal(plan[1].raw, plan[0].raw);
    assert.equal(b[2].length, 64);
    assert.notEqual(a[2], b[2]);
    assert.equal(b[1], a[1]);
  });

  it("check 4 t is now-600 and its v2 verifies with the key", async () => {
    const plan = await planRun("k", NOW, ids());
    const m = sigParts(plan[2].headers["Ottu-Signature"]);
    assert.equal(Number(m[1]), NOW - 600);
    assert.equal(m[2], await signV2("k", NOW - 600, plan[2].raw));
  });

  it("check 5 is byte-identical to check 2", async () => {
    const plan = await planRun("k", NOW, ids());
    assert.deepEqual(plan[3], { ...plan[0], check: 5 });
  });

  it("a key with spaces and a newline signs like the trimmed key", async () => {
    const a = await planRun("  secret\n", NOW, ids());
    const b = await planRun("secret", NOW, ids());
    assert.equal(a[0].headers["Ottu-Signature"], b[0].headers["Ottu-Signature"]);
    assert.equal(sigParts(a[0].headers["Ottu-Signature"])[2], await signV2("secret", NOW, a[0].raw));
  });

  it("raw bodies equal the templates except id and created", async () => {
    const plan = await planRun("k", NOW, ids());
    const created = new Date(NOW * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
    for (const p of plan) {
      const tpl = p.check === 6 ? templates.unknown : templates.events["payment.paid"];
      const id = parse(p.raw).id;
      assert.equal(p.raw, JSON.stringify({ ...tpl, id, created }));
    }
  });

  it("defaults to payment.paid and names it on checks 2-5 only", async () => {
    const plan = await planRun("k", NOW, ids());
    assert.deepEqual(plan.map((p) => p.template), ["payment.paid", "payment.paid", "payment.paid", "payment.paid", undefined]);
    assert.equal(parse(plan[0].raw).event, "payment.paid");
    assert.equal(parse(plan[4].raw).event, "test.unknown_event");
  });

  it("sends the chosen event on checks 2-5 and the unknown event on check 6", async () => {
    const plan = await planRun("k", NOW, ids(), "payment.refund_rejected");
    const created = new Date(NOW * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
    for (const p of plan.slice(0, 4)) {
      assert.equal(p.template, "payment.refund_rejected");
      assert.equal(p.raw, JSON.stringify({ ...templates.events["payment.refund_rejected"], id: parse(p.raw).id, created }));
    }
    assert.equal(plan[4].template, undefined);
    assert.equal(plan[4].raw, JSON.stringify({ ...templates.unknown, id: parse(plan[4].raw).id, created }));
  });

  it("every option's planned sends are accepted by the server gate", async () => {
    for (const { value } of EVENT_OPTIONS) {
      const plan = await planRun("k", NOW, newTestEventId, value);
      for (const p of plan) {
        const r = checkSend(
          { run_id: RUN_ID, url: "https://example.com/hook", check: p.check, template: p.template, body: p.raw, headers: p.headers },
          NOW,
        );
        assert.equal(r.ok, true, `${value} check ${p.check}: ${r.error}`);
      }
    }
  });

  it("every planned send of checks 2-6 is accepted by the server gate", async () => {
    const plan = await planRun("k", NOW, newTestEventId);
    for (const p of plan) {
      const r = checkSend(
        { run_id: RUN_ID, url: "https://example.com/hook", check: p.check, template: p.template, body: p.raw, headers: p.headers },
        NOW,
      );
      assert.equal(r.ok, true, `check ${p.check}: ${r.error}`);
    }
  });

  it("never exposes the real key on the plan", async () => {
    const plan = await planRun("topsecretkey", NOW, ids());
    assert.equal(JSON.stringify(plan).includes("topsecretkey"), false);
  });
});

describe("EVENT_OPTIONS", () => {
  it("lists every payment event once, in lifecycle order, labelled by event name", () => {
    assert.deepEqual(
      EVENT_OPTIONS.map((o) => o.label),
      [
        "payment.created",
        "payment.pending",
        "payment.attempted",
        "payment.authorized",
        "payment.paid",
        "payment.paid (capture)",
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
      ],
    );
    assert.deepEqual(EVENT_OPTIONS.map((o) => o.value).sort(), Object.keys(templates.events).sort());
    for (const { value, label } of EVENT_OPTIONS) {
      assert.equal(label.replace(" (capture)", ""), templates.events[value as keyof typeof templates.events].event);
    }
  });
});

describe("newTestEventId", () => {
  it("is evt_test_ plus 26 Crockford base32 chars and differs per call", () => {
    const a = newTestEventId();
    assert.match(a, /^evt_test_[0-9A-HJKMNP-TV-Z]{26}$/);
    assert.notEqual(a, newTestEventId());
  });
});

describe("notRunReason", () => {
  it("says the URL did not answer when check 2 got no status", () => {
    assert.equal(notRunReason(null), "Not run: the URL did not answer.");
  });
  it("says to fix the signed event when check 2 got a status", () => {
    assert.equal(notRunReason(401), "Not run: fix the signed event first.");
    assert.equal(notRunReason(302), "Not run: fix the signed event first.");
  });
});

describe("verdict", () => {
  const V2 = "/developers/webhooks/verify-signatures#verify-v2";
  it("check 1", () => {
    assert.deepEqual(verdict(1, 401), { pass: true });
    const f = verdict(1, null);
    assert.equal(f.pass, false);
    assert.equal(f.hint?.text, "Ottu could not reach this URL.");
    assert.equal(f.hint?.href, "/developers/webhooks#admin-setup");
    assert.equal(verdict(1, null, "TLS error: CERT_HAS_EXPIRED").hint?.text, "TLS error: CERT_HAS_EXPIRED");
  });
  it("check 2", () => {
    assert.equal(verdict(2, 204).pass, true);
    const f = verdict(2, 401);
    assert.equal(f.pass, false);
    assert.equal(
      f.hint?.text,
      "Answer any 2xx to a valid event. Check the HMAC key you pasted and that you verify the raw body.",
    );
    assert.equal(f.hint?.href, V2);
    assert.equal(verdict(2, null).pass, false);
  });
  for (const c of [3, 4] as CheckId[]) {
    it(`check ${c}`, () => {
      assert.deepEqual(verdict(c, 401), { pass: true });
      assert.equal(verdict(c, 200).pass, false);
      assert.equal(verdict(c, null).pass, false);
      const w = verdict(c, 500);
      assert.equal(w.pass, true);
      assert.equal(w.warn, "Answer 401, not 5xx: a 5xx makes Ottu retry.");
      assert.equal(verdict(c, 200).hint?.href, V2);
    });
  }
  it("check 3 and 4 hint text", () => {
    assert.equal(
      verdict(3, 200).hint?.text,
      "Your receiver accepted an event signed with the wrong key. If it drops duplicates first, verify the signature before you drop duplicates.",
    );
    assert.equal(verdict(4, 200).hint?.text, "Reject a t more than 300 seconds from your clock.");
  });
  it("check 5", () => {
    const p = verdict(5, 200);
    assert.equal(p.pass, true);
    assert.equal(p.note, "We can't see whether you processed it twice: make sure you didn't.");
    const f = verdict(5, 500);
    assert.equal(f.pass, false);
    assert.equal(f.hint?.text, "Answer 2xx to an event you already handled, and change nothing.");
    assert.equal(f.hint?.href, "/developers/webhooks/reference#drop-duplicates");
  });
  it("a redirect fails check 1 and check 2 with the redirect hint", () => {
    const hint = {
      text: "Your URL redirects (301). Ottu does not follow redirects: use the final URL.",
      href: "/developers/webhooks#admin-setup",
    };
    assert.deepEqual(verdict(1, 301), { pass: false, hint });
    assert.deepEqual(verdict(2, 301), { pass: false, hint });
    assert.equal(verdict(1, 308).hint?.text, "Your URL redirects (308). Ottu does not follow redirects: use the final URL.");
    assert.equal(verdict(1, 300).pass, false);
    assert.equal(verdict(1, 399).pass, false);
    assert.deepEqual(verdict(1, 400), { pass: true });
    assert.deepEqual(verdict(1, 299), { pass: true });
  });
  it("check 6", () => {
    assert.equal(verdict(6, 200).pass, true);
    const f = verdict(6, 400);
    assert.equal(f.pass, false);
    assert.equal(f.hint?.text, "Answer 2xx to an event name you don't know yet.");
    assert.equal(f.hint?.href, "/developers/webhooks/reference#ordering");
  });
});

describe("planRun vs the relay's per-run cap", () => {
  it("sends no more requests per run than the relay allows", async () => {
    const plan = await planRun("k", 1_800_000_000, () => newTestEventId());
    assert.ok(plan.length <= SENDS_PER_RUN, `planRun sends ${plan.length}, the relay allows ${SENDS_PER_RUN} per run`);
  });
});

describe("urlProblem", () => {
  const cases: [string, string | null][] = [
    ["https://shop.example.com/hooks/ottu", null],
    ["https://shop.example.com:8443/hook", null],
    ["  https://shop.example.com/hook  ", null],
    ["asd", URL_PROBLEMS.scheme],
    ["", URL_PROBLEMS.scheme],
    ["shop.example.com/hook", URL_PROBLEMS.scheme],
    ["http://shop.example.com/hook", URL_PROBLEMS.scheme],
    ["ftp://shop.example.com/hook", URL_PROBLEMS.scheme],
    ["https://user:pass@shop.example.com/hook", URL_PROBLEMS.userinfo],
    ["https://shop.example.com:8080/hook", URL_PROBLEMS.port],
    ["https://shop.example.com:443/hook", null],
    ["HTTPS://SHOP.EXAMPLE.COM/hook", null],
    ["https://shop.example.com:/hook", null],
  ];

  it("leaves the address checks to the relay", () => {
    // The relay refuses these after resolving them (not public); the panel lets Run
    // try, because only the relay can resolve a host name.
    for (const url of ["https://localhost/hook", "https://127.0.0.1/hook", "https://10.0.0.5/hook"]) {
      assert.equal(urlProblem(url), null, url);
    }
  });

  for (const [url, expected] of cases) {
    it(`${JSON.stringify(url)} -> ${expected ?? "ok"}`, () => {
      assert.equal(urlProblem(url), expected);
    });
  }

  it("uses the relay's own messages", () => {
    assert.deepEqual(
      { scheme: RELAY_ERRORS.scheme, port: RELAY_ERRORS.port, userinfo: RELAY_ERRORS.userinfo },
      URL_PROBLEMS,
    );
  });

  it("refuses exactly what the relay refuses on the URL text", async () => {
    // A lookup that is never reached for a refused URL; a reached one answers a public address.
    const lookup = async () => [{ address: "93.184.216.34", family: 4 }];
    for (const [url] of cases) {
      const relay = await resolveTarget(url.trim(), lookup);
      assert.equal(urlProblem(url), relay.ok ? null : relay.error, url);
    }
  });
});
