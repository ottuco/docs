import { test } from "node:test";
import assert from "node:assert/strict";
import { Limits, limiterKey, relayConfig, sendPinned } from "./relay.mjs";

test("a request that fails to start resolves as not connected, and no timer fires later", async () => {
  const uncaught = [];
  const onUncaught = (err) => uncaught.push(err);
  process.on("uncaughtException", onUncaught);
  try {
    const result = await sendPinned(
      {
        address: "127.0.0.1",
        family: 4,
        host: "127.0.0.1",
        port: 9, // never reached: the header is refused before connecting
        path: "/",
        raw: "{}",
        headers: { "Ottu-Signature": "t=1,v2=a\nInjected: yes", "Idempotency-Key": "evt" },
      },
      { timeoutMs: 50 }
    );
    assert.equal(result.status, null);
    assert.equal(result.error, "Could not connect");
    await new Promise((r) => setTimeout(r, 200)); // past the 50 ms budget
    assert.deepEqual(uncaught, []);
  } finally {
    process.off("uncaughtException", onUncaught);
  }
});

const MIN = 60_000;
const T0 = 1_800_000_000_000;

test("an IP gets 3 runs per 10 minutes; the 4th waits for the oldest to expire", () => {
  const limits = new Limits();
  for (const [i, run] of ["r1", "r2", "r3"].entries()) {
    assert.deepEqual(limits.take("1.1.1.1", run, `h${i}`, T0 + i * MIN), { ok: true });
  }
  assert.deepEqual(limits.take("1.1.1.1", "r4", "h9", T0 + 3 * MIN), { ok: false, retryAfter: 420 });
  // another IP is not affected
  assert.deepEqual(limits.take("2.2.2.2", "r4", "h9", T0 + 3 * MIN), { ok: true });
  // once r1 is 10 minutes old, a new run fits
  assert.deepEqual(limits.take("1.1.1.1", "r4", "h9", T0 + 10 * MIN), { ok: true });
});

test("a run gets at most 6 sends", () => {
  const limits = new Limits();
  for (let i = 0; i < 6; i++) {
    assert.deepEqual(limits.take("1.1.1.1", "r1", `h${i}`, T0 + i), { ok: true });
  }
  const result = limits.take("1.1.1.1", "r1", "h7", T0 + 6);
  assert.equal(result.ok, false);
  assert.equal(result.retryAfter, 600);
});

test("a target host gets 10 sends per minute, whoever sends them", () => {
  const limits = new Limits();
  for (let i = 0; i < 10; i++) {
    assert.deepEqual(limits.take(`10.0.0.${i}`, `r${i}`, "merchant.example", T0 + i * 1000), { ok: true });
  }
  assert.deepEqual(limits.take("9.9.9.9", "rx", "merchant.example", T0 + 10_000), { ok: false, retryAfter: 50 });
  assert.deepEqual(limits.take("9.9.9.9", "rx", "other.example", T0 + 10_000), { ok: true });
  assert.deepEqual(limits.take("9.9.9.8", "ry", "merchant.example", T0 + MIN), { ok: true });
});

test("the relay sends at most 300 times an hour in total", () => {
  const limits = new Limits();
  for (let i = 0; i < 300; i++) {
    assert.equal(limits.take(`ip${i}`, `r${i}`, `h${i}`, T0 + i).ok, true);
  }
  assert.deepEqual(limits.take("ipx", "rx", "hx", T0 + 1000), { ok: false, retryAfter: 3599 });
  assert.equal(limits.take("ipx", "rx", "hx", T0 + 60 * MIN).ok, true);
});

test("a refused send does not use up any limit", () => {
  const limits = new Limits();
  for (const run of ["r1", "r2", "r3"]) limits.take("1.1.1.1", run, "h", T0);
  for (let i = 0; i < 20; i++) assert.equal(limits.take("1.1.1.1", `x${i}`, "h", T0).ok, false);
  // host h has 3 sends, not 23
  for (let i = 0; i < 7; i++) assert.equal(limits.take(`ip${i}`, `y${i}`, "h", T0).ok, true);
  assert.equal(limits.take("ipz", "z", "h", T0).ok, false);
});

test("expired entries are pruned so memory stays bounded", () => {
  const limits = new Limits();
  for (let i = 0; i < 300; i++) limits.take(`ip${i}`, `r${i}`, `h${i}`, T0);
  limits.take("late", "r", "h", T0 + 61 * MIN);
  assert.equal(limits.size().ips, 1);
  assert.equal(limits.size().hosts, 1);
  assert.equal(limits.size().sends, 1);
});

test("the test seam needs NODE_ENV=test and VALIDATOR_TEST_TARGET=1 together", () => {
  const seam = { VALIDATOR_TEST_TARGET: "1", VALIDATOR_TEST_CA: "/nonexistent.pem", VALIDATOR_TIMEOUT_MS: "500" };
  for (const env of [seam, { ...seam, NODE_ENV: "production" }, { ...seam, NODE_ENV: "test", VALIDATOR_TEST_TARGET: "true" }]) {
    const config = relayConfig(env);
    assert.equal(config.testTarget, false);
    assert.equal(config.timeoutMs, 10_000);
    assert.equal(config.ca, undefined);
  }
});

test("under the seam the timeout and test CA apply, on top of the system roots", async () => {
  const { writeFileSync, mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const tls = await import("node:tls");
  const dir = mkdtempSync(join(tmpdir(), "relay-seam-"));
  try {
    const pem = "-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----\n";
    writeFileSync(join(dir, "ca.pem"), pem);
    const config = relayConfig({
      NODE_ENV: "test",
      VALIDATOR_TEST_TARGET: "1",
      VALIDATOR_TEST_CA: join(dir, "ca.pem"),
      VALIDATOR_TIMEOUT_MS: "500",
    });
    assert.equal(config.testTarget, true);
    assert.equal(config.timeoutMs, 500);
    assert.equal(config.ca.length, tls.rootCertificates.length + 1);
    assert.equal(config.ca.at(-1), pem);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the limiter keys IPv6 clients by their /64 and IPv4 clients by the full address", () => {
  assert.equal(limiterKey("203.0.113.7"), "203.0.113.7");
  assert.equal(limiterKey("::ffff:203.0.113.7"), "203.0.113.7");
  assert.equal(limiterKey("2001:db8:1:2:aaaa::1"), "2001:db8:1:2::/64");
  assert.equal(limiterKey("2001:0DB8:0001:0002:ffff:ffff:ffff:ffff"), "2001:db8:1:2::/64");
  assert.equal(limiterKey("2001:db8::1"), "2001:db8:0:0::/64");
  assert.equal(limiterKey("fe80::1%eth0"), "fe80:0:0:0::/64");
  assert.equal(limiterKey("unknown"), "unknown");

  // Two addresses in one /64 share the 3-runs budget.
  const limits = new Limits();
  for (const [i, run] of ["r1", "r2", "r3"].entries()) {
    assert.equal(limits.take(limiterKey(`2a01:4f8:1:2::${i + 1}`), run, `h${i}`, T0).ok, true);
  }
  assert.equal(limits.take(limiterKey("2a01:4f8:1:2::99"), "r4", "h9", T0).ok, false);
  assert.equal(limits.take(limiterKey("2a01:4f8:1:3::1"), "r4", "h9", T0).ok, true);
});
