// Sending and limits for the webhook URL validator relay.
//
// sendPinned() posts one signed test event to a reader's URL over a connection
// pinned to the address resolveTarget() approved, with full TLS verification,
// no redirects, a total time budget, and nothing of the answer kept but its
// status code. Limits holds the per-IP, per-host and global send budgets.

import https from "node:https";
import tls from "node:tls";
import { isIP } from "node:net";
import { readFileSync } from "node:fs";
import { ipv6Hextets } from "./public-url.mjs";

export const USER_AGENT = "Ottu-Webhook-Validator/1 (+https://docs.ottu.com/developers/webhooks/#testing)";
export const TIMEOUT_ERROR = "No answer within 10 seconds";
export const CONNECT_ERROR = "Could not connect";
const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 64 * 1024;

// The test seam is on only when both variables say so; in production the
// other VALIDATOR_* variables are ignored.
export function relayConfig(env = process.env) {
  const testTarget = env.NODE_ENV === "test" && env.VALIDATOR_TEST_TARGET === "1";
  if (!testTarget) return { testTarget: false, timeoutMs: DEFAULT_TIMEOUT_MS, ca: undefined };
  const timeout = Number.parseInt(env.VALIDATOR_TIMEOUT_MS ?? "", 10);
  return {
    testTarget: true,
    timeoutMs: timeout > 0 ? timeout : DEFAULT_TIMEOUT_MS,
    // Extra trust for the test CA, added to the system roots, never replacing them.
    ca: env.VALIDATOR_TEST_CA ? [...tls.rootCertificates, readFileSync(env.VALIDATOR_TEST_CA, "utf8")] : undefined,
  };
}

export function sendPinned(
  { address, family, host, port, path, raw, headers },
  { timeoutMs = DEFAULT_TIMEOUT_MS, ca } = {}
) {
  const name = host.replace(/\.$/, ""); // resolveTarget may keep a trailing dot
  const hostHeader = (isIP(name) === 6 ? `[${name}]` : name) + (port === 443 ? "" : `:${port}`);
  const body = Buffer.from(raw, "utf8");
  const started = Date.now();
  const elapsed = () => Date.now() - started;

  return new Promise((resolve) => {
    let settled = false;
    let status = null;
    let ms = null;
    let tcpConnected = false;
    let tlsConnected = false;
    let req;
    let timer;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      req?.destroy();
      resolve(result);
    };
    const answered = () => finish({ status, ms });

    try {
      req = https.request({
        method: "POST",
        host: name,
        port,
        path,
        // Connect only to the address that passed the public-address check.
        lookup: (_hostname, options, callback) => {
          if (options && options.all) callback(null, [{ address, family }]);
          else callback(null, address, family);
        },
        // SNI must be a name; for an IP literal the certificate is checked against the IP.
        servername: isIP(name) ? undefined : name,
        ca,
        agent: false,
        headers: {
          Host: hostHeader,
          "Content-Type": "application/json",
          "Content-Length": body.length,
          "User-Agent": USER_AGENT,
          "Ottu-Signature": headers["Ottu-Signature"],
          "Idempotency-Key": headers["Idempotency-Key"],
        },
      });
    } catch {
      // e.g. an invalid header value: nothing was sent and no timer is armed.
      finish({ status: null, ms: elapsed(), error: CONNECT_ERROR });
      return;
    }

    // One budget for connect + TLS + response; not a socket idle timeout.
    // Armed only once the request exists, so no timer outlives a failed start.
    timer = setTimeout(() => {
      if (status !== null) answered(); // answered in time, body still trickling
      else finish({ status: null, ms: elapsed(), error: TIMEOUT_ERROR });
    }, timeoutMs);

    req.on("socket", (socket) => {
      socket.once("connect", () => {
        tcpConnected = true;
      });
      socket.once("secureConnect", () => {
        tlsConnected = true;
      });
    });

    req.on("response", (res) => {
      status = res.statusCode; // a 3xx is reported as is, never followed
      ms = elapsed();
      let total = 0;
      res.on("data", (chunk) => {
        total += chunk.length; // read and discard, up to the cap
        if (total >= MAX_RESPONSE_BYTES) answered();
      });
      res.on("end", answered);
      res.on("error", answered);
      res.on("aborted", answered);
    });

    req.on("error", (err) => {
      if (status !== null) return answered();
      const tlsFailed = tcpConnected && !tlsConnected;
      finish({
        status: null,
        ms: elapsed(),
        error: tlsFailed ? `TLS error: ${err.code || "HANDSHAKE_FAILED"}` : CONNECT_ERROR,
      });
    });

    req.end(body);
  });
}

// ── Limits ──
// In memory (single instance). Windows slide; a refused send uses up nothing, and nothing is ever refunded.
// Entries are only added when every limit passes, so the global cap bounds how
// many keys can be live; expired keys are swept at most once a minute.

const RUN_WINDOW_MS = 10 * 60_000;
const RUNS_PER_IP = 3;
export const SENDS_PER_RUN = 5; // checks 2-6 send one request each; check 1 sends none
const FAILED_LOOKUPS_PER_IP = 5; // per RUN_WINDOW_MS
const HOST_WINDOW_MS = 60_000;
const SENDS_PER_HOST = 10;
const GLOBAL_WINDOW_MS = 60 * 60_000;
const SENDS_GLOBAL = 300;
const SWEEP_EVERY_MS = 60_000;
const MAX_KEYS = 10_000; // fail closed if the maps ever grow past this

// The per-IP limiter key: an IPv4 client by its full address, an IPv6 client by
// its /64 (one subscriber usually holds a whole /64, so per-address keys would
// let one reader rotate addresses). An IPv4-mapped address counts as IPv4.
export function limiterKey(ip) {
  const text = String(ip).split("%")[0];
  if (isIP(text) !== 6) return String(ip);
  const h = ipv6Hextets(text);
  if (h.slice(0, 5).every((x) => x === 0) && h[5] === 0xffff) {
    return [h[6] >> 8, h[6] & 255, h[7] >> 8, h[7] & 255].join(".");
  }
  return `${h.slice(0, 4).map((x) => x.toString(16)).join(":")}::/64`;
}

const seconds = (ms) => Math.max(1, Math.ceil(ms / 1000));

export class Limits {
  constructor() {
    this.ips = new Map(); // ip -> [{ runId, at, sends }]
    this.hosts = new Map(); // host -> [timestamps]
    this.addresses = new Map(); // resolved address -> [timestamps]
    this.failures = new Map(); // ip -> [timestamps of failed lookups]
    this.sends = []; // global timestamps
    this.lastSweep = 0;
  }

  sweep(now) {
    while (this.sends.length && now - this.sends[0] >= GLOBAL_WINDOW_MS) this.sends.shift();
    if (now - this.lastSweep < SWEEP_EVERY_MS) return;
    this.lastSweep = now;
    for (const [ip, runs] of this.ips) {
      const live = runs.filter((r) => now - r.at < RUN_WINDOW_MS);
      if (live.length) this.ips.set(ip, live);
      else this.ips.delete(ip);
    }
    for (const [ip, times] of this.failures) {
      const live = times.filter((t) => now - t < RUN_WINDOW_MS);
      if (live.length) this.failures.set(ip, live);
      else this.failures.delete(ip);
    }
    for (const map of [this.hosts, this.addresses]) {
      for (const [key, times] of map) {
        const live = times.filter((t) => now - t < HOST_WINDOW_MS);
        if (live.length) map.set(key, live);
        else map.delete(key);
      }
    }
  }

  take(ip, runId, host, now = Date.now()) {
    this.sweep(now);

    if (this.sends.length >= SENDS_GLOBAL) {
      return { ok: false, retryAfter: seconds(this.sends[0] + GLOBAL_WINDOW_MS - now) };
    }

    const runs = (this.ips.get(ip) || []).filter((r) => now - r.at < RUN_WINDOW_MS);
    let run = runs.find((r) => r.runId === runId);
    const newRun = !run;
    if (run && run.sends >= SENDS_PER_RUN) {
      return { ok: false, retryAfter: seconds(run.at + RUN_WINDOW_MS - now) };
    }
    if (!run && runs.length >= RUNS_PER_IP) {
      return { ok: false, retryAfter: seconds(runs[0].at + RUN_WINDOW_MS - now) };
    }

    const times = (this.hosts.get(host) || []).filter((t) => now - t < HOST_WINDOW_MS);
    if (times.length >= SENDS_PER_HOST) {
      return { ok: false, retryAfter: seconds(times[0] + HOST_WINDOW_MS - now) };
    }

    if ((!this.ips.has(ip) && this.ips.size >= MAX_KEYS) || (!this.hosts.has(host) && this.hosts.size >= MAX_KEYS)) {
      return { ok: false, retryAfter: seconds(SWEEP_EVERY_MS) };
    }

    if (!run) {
      run = { runId, at: now, sends: 0 };
      runs.push(run);
    }
    run.sends += 1;
    this.ips.set(ip, runs);
    times.push(now);
    this.hosts.set(host, times);
    this.sends.push(now);
    return { ok: true };
  }

  // Failed lookups (the name did not resolve, or resolved to a non-public
  // address) have their own per-IP budget, so typos do not use up the run
  // budget but a caller cannot make us resolve names without limit. Nothing
  // is ever given back. Checked before the lookup; recorded after it fails.
  checkFailedLookups(ip, now = Date.now()) {
    this.sweep(now);
    const times = (this.failures.get(ip) || []).filter((t) => now - t < RUN_WINDOW_MS);
    if (times.length >= FAILED_LOOKUPS_PER_IP) {
      return { ok: false, retryAfter: seconds(times[0] + RUN_WINDOW_MS - now) };
    }
    if (!this.failures.has(ip) && this.failures.size >= MAX_KEYS) {
      return { ok: false, retryAfter: seconds(SWEEP_EVERY_MS) };
    }
    return { ok: true };
  }

  recordFailedLookup(ip, now = Date.now()) {
    const times = (this.failures.get(ip) || []).filter((t) => now - t < RUN_WINDOW_MS);
    times.push(now);
    this.failures.set(ip, times);
  }

  // The per-target budget also applies to the resolved address, so many host
  // names pointing at one server share it. Counted only once the name resolved.
  takeAddress(address, now = Date.now()) {
    this.sweep(now);
    const times = (this.addresses.get(address) || []).filter((t) => now - t < HOST_WINDOW_MS);
    if (times.length >= SENDS_PER_HOST) {
      return { ok: false, retryAfter: seconds(times[0] + HOST_WINDOW_MS - now) };
    }
    if (!this.addresses.has(address) && this.addresses.size >= MAX_KEYS) {
      return { ok: false, retryAfter: seconds(SWEEP_EVERY_MS) };
    }
    times.push(now);
    this.addresses.set(address, times);
    return { ok: true };
  }

  size() {
    return { ips: this.ips.size, hosts: this.hosts.size, addresses: this.addresses.size, failures: this.failures.size, sends: this.sends.length };
  }
}
