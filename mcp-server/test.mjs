/**
 * Integration tests for the MCP + Webhook relay server.
 * Starts the server, runs tests against it, then exits.
 *
 * Usage: node test.mjs
 * Exit code: 0 = all passed, 1 = failure
 */

import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import http from "http";
import https from "https";
import os from "os";
import crypto from "crypto";
import { execFileSync } from "child_process";
import { loadIndexer } from "docusaurus-plugin-mcp-server";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 9876;
const BASE_URL = `http://localhost:${PORT}`;

let server;
let serverOut = ""; // everything the server printed, for the log-line test
let origin; // stands in for the docs site that serves /_mcp-data
let certDir; // throwaway CA + leaf certificates for the validator receivers
let receiver; // HTTPS receiver signed by the test CA the relay trusts
let strangerReceiver; // HTTPS receiver signed by a CA the relay is not given
const received = []; // { path, headers, body } per request the receivers got
const DOCS_ORIGIN_PORT = 9877;
const DOCS_ORIGIN = `http://localhost:${DOCS_ORIGIN_PORT}`;

// Must match the FlexSearch settings in server.mjs and docusaurus.config.ts.
const FLEXSEARCH = { tokenize: "strict", resolution: 3, context: false };

const page = (route, title, description, markdown, headings = []) => ({
  route,
  title,
  description,
  markdown,
  headings: headings.map((text) => ({ level: 2, text, id: text })),
});

// A handful of pages, indexed the same way the site build indexes the docs.
// "dashboard" and "merchant" are on every page on purpose.
const PAGES = [
  page("/", "Docs home", "Start here.", "Welcome, merchant. Open the dashboard."),
  page(
    "/business/users-and-access",
    "Users and Access",
    "Get the list of users on your account.",
    "Each merchant has users. In the dashboard, open Users to see the list of users.",
    ["How do I get the list of users on my account?"]
  ),
  page(
    "/business/users-and-access/password",
    "Change or Reset Your Password",
    "Change your password or have it reset.",
    "A merchant user can change the password in the dashboard, or ask for a password reset.",
    ["I forgot my password"]
  ),
  page(
    "/business/payment-management/export-transactions",
    "Export Transactions",
    "Export your transactions to a file.",
    "A merchant can export transactions from the dashboard to CSV.",
    ["How do I export my transactions?"]
  ),
  page(
    "/business/payment-management/settlements",
    "Settlements",
    "Where the money goes.",
    "The merchant bank settles payments. The dashboard shows each payment.",
    ["My customer paid but the money is not in my bank"]
  ),
];

async function startDocsOrigin() {
  const indexer = await loadIndexer("flexsearch", { flexsearch: FLEXSEARCH });
  await indexer.initialize({
    baseUrl: DOCS_ORIGIN,
    serverName: "test",
    serverVersion: "1.0.0",
    outputDir: os.tmpdir(),
  });
  await indexer.indexDocuments(PAGES);
  const artifacts = await indexer.finalize();
  origin = http.createServer((req, res) => {
    const name = (req.url || "").replace("/_mcp-data/", "");
    if (!artifacts.has(name)) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(artifacts.get(name)));
  });
  await new Promise((resolve) => origin.listen(DOCS_ORIGIN_PORT, resolve));
}
let passed = 0;
let failed = 0;

function log(msg) {
  console.log(`  ${msg}`);
}

function pass(name) {
  passed++;
  console.log(`  \x1b[32m✓\x1b[0m ${name}`);
}

function fail(name, reason) {
  failed++;
  console.log(`  \x1b[31m✗\x1b[0m ${name}: ${reason}`);
}

async function startServer() {
  // The server downloads its docs and search index from BASE_URL/_mcp-data
  // at startup; here that is the local stand-in started above.
  await startDocsOrigin();

  return new Promise((resolve, reject) => {
    server = spawn("node", ["server.mjs"], {
      cwd: __dirname,
      env: {
        ...process.env,
        PORT: String(PORT),
        BASE_URL: DOCS_ORIGIN,
        // Validator test seam: allow https://127.0.0.1:<port>, trust the
        // test CA in addition to the system roots, short timeout.
        NODE_ENV: "test",
        VALIDATOR_TEST_TARGET: "1",
        VALIDATOR_TEST_CA: path.join(certDir, "ca.pem"),
        VALIDATOR_TIMEOUT_MS: "500",
      },
      stdio: ["pipe", "pipe", "pipe"],
    });

    let started = false;
    server.stdout.on("data", (data) => {
      serverOut += data.toString();
      if (!started && serverOut.includes("MCP server ready.")) {
        started = true;
        resolve();
      }
    });
    server.stderr.on("data", (data) => {
      // Ignore MCP artifact fetch errors (expected in test environment)
    });

    setTimeout(() => {
      if (!started) reject(new Error("Server failed to start within 10s"));
    }, 10000);
  });
}

function stopServer() {
  if (server) server.kill("SIGTERM");
  if (origin) origin.close();
  for (const r of [receiver, strangerReceiver]) {
    if (!r) continue;
    r.closeAllConnections();
    r.close();
  }
  if (certDir) fs.rmSync(certDir, { recursive: true, force: true });
}

// ── Validator receivers ──
// Two throwaway CAs, each signing a leaf for 127.0.0.1 (IP SAN). The relay is
// given ca.pem (VALIDATOR_TEST_CA); stranger-ca.pem stays unknown to it.

const OPENSSL_CNF = `[req]
distinguished_name = dn
prompt = no
[dn]
CN = placeholder
[ca]
basicConstraints = critical, CA:TRUE
keyUsage = critical, keyCertSign, cRLSign
[leaf]
basicConstraints = critical, CA:FALSE
keyUsage = critical, digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
subjectAltName = IP:127.0.0.1
`;

function makeCerts() {
  certDir = fs.mkdtempSync(path.join(os.tmpdir(), "validator-certs-"));
  const cnf = path.join(certDir, "openssl.cnf");
  fs.writeFileSync(cnf, OPENSSL_CNF);
  const ssl = (...args) => execFileSync("openssl", args, { cwd: certDir, stdio: "pipe" });
  const ec = ["-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes"];
  for (const name of ["ca", "stranger-ca"]) {
    ssl("req", "-x509", ...ec, "-config", cnf, "-extensions", "ca", "-subj", `/CN=${name}`,
      "-days", "2", "-keyout", `${name}.key`, "-out", `${name}.pem`);
  }
  for (const [leaf, ca] of [["leaf", "ca"], ["stranger-leaf", "stranger-ca"]]) {
    ssl("req", "-new", ...ec, "-config", cnf, "-subj", "/CN=127.0.0.1",
      "-keyout", `${leaf}.key`, "-out", `${leaf}.csr`);
    ssl("x509", "-req", "-in", `${leaf}.csr`, "-CA", `${ca}.pem`, "-CAkey", `${ca}.key`,
      "-CAcreateserial", "-days", "2", "-extfile", cnf, "-extensions", "leaf", "-out", `${leaf}.pem`);
  }
}

// /ok answers 200 with a body the relay must not pass back, /redirect answers
// 302 to /ok, /slow never answers.
const RECEIVER_SECRET = "receiver-secret-body-7f3a";

function receiverHandler(req, res) {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    received.push({ path: req.url, headers: req.headers, body: Buffer.concat(chunks).toString("utf8") });
    if (req.url === "/slow") return; // hold the request open
    if (req.url === "/redirect") {
      res.writeHead(302, { Location: `https://127.0.0.1:${receiver.address().port}/ok` });
      res.end();
      return;
    }
    res.writeHead(200, { "Content-Type": "text/plain", "X-Receiver-Secret": RECEIVER_SECRET });
    res.end(RECEIVER_SECRET);
  });
}

async function startReceivers() {
  const read = (name) => fs.readFileSync(path.join(certDir, name));
  receiver = https.createServer({ key: read("leaf.key"), cert: read("leaf.pem") }, receiverHandler);
  strangerReceiver = https.createServer(
    { key: read("stranger-leaf.key"), cert: read("stranger-leaf.pem") },
    receiverHandler
  );
  for (const r of [receiver, strangerReceiver]) {
    await new Promise((resolve) => r.listen(0, "127.0.0.1", resolve));
  }
}

const receiverUrl = (p, r = receiver) => `https://127.0.0.1:${r.address().port}${p}`;

// A send request exactly as the page builds it: the fixed template with a
// fresh id and created, signed with a test key.
const VALIDATOR_TEMPLATES = JSON.parse(
  fs.readFileSync(path.join(__dirname, "validator-templates.json"), "utf8")
);
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function validatorSend({ url, check = 2, template = "payment.paid", runId = crypto.randomUUID(), body } = {}) {
  const id = "evt_test_" + Array.from(crypto.randomBytes(26), (b) => CROCKFORD[b % 32]).join("");
  const now = Math.floor(Date.now() / 1000);
  const created = new Date(now * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const source = check === 6 ? VALIDATOR_TEMPLATES.unknown : VALIDATOR_TEMPLATES.events[template];
  const raw = body ?? JSON.stringify({ ...source, id, created });
  const v2 = crypto.createHmac("sha256", "test-key").update(`${now}.${raw}`).digest("hex");
  return {
    run_id: runId,
    url,
    check,
    ...(check === 6 ? {} : { template }),
    body: raw,
    headers: { "Idempotency-Key": id, "Ottu-Signature": `t=${now},v2=${v2}` },
  };
}

async function postSend(payload, ip = "203.0.113.10", route = "/validate/send") {
  const res = await fetch(`${BASE_URL}${route}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "do-connecting-ip": ip },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { res, text, json };
}

// Calls an MCP tool the way a client does and returns the text it answers.
async function callTool(name, args) {
  const res = await fetch(`${BASE_URL}/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  const raw = await res.text();
  const json = raw.trimStart().startsWith("{")
    ? raw
    : raw
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5))
        .join("");
  const body = JSON.parse(json);
  return (body.result?.content ?? []).map((c) => c.text).join("\n");
}

// The first address a docs_search answer lists.
function firstUrl(text) {
  const m = text.match(/https?:\/\/[^\s)]+/);
  return m ? m[0] : null;
}

// ── Tests ──

async function testHealthCheck() {
  const res = await fetch(`${BASE_URL}/health`);
  const body = await res.json();

  if (res.status !== 200) return fail("Health check", `status ${res.status}`);
  if (!body.status) return fail("Health check", "missing status field");
  pass("Health check returns 200 with status field");
}

async function testWebhookPostAndRetrieve() {
  const orderId = `test-${Date.now()}`;
  const testPayload = { result: "success", session_id: "test_session_123", state: "paid" };

  // POST webhook
  const postRes = await fetch(`${BASE_URL}/${orderId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(testPayload),
  });

  if (postRes.status !== 200) return fail("Webhook POST", `status ${postRes.status}`);
  const postBody = await postRes.json();
  if (postBody.status !== "ok") return fail("Webhook POST", `unexpected response: ${JSON.stringify(postBody)}`);
  pass("Webhook POST accepts payload");
}

async function testWebhookPollHeaders() {
  const orderId = `poll-headers-${Date.now()}`;
  const res = await fetch(`${BASE_URL}/${orderId}/events.json`);

  const contentType = res.headers.get("content-type");
  const cacheControl = res.headers.get("cache-control");

  if (res.status !== 200) return fail("Poll headers", `status ${res.status}`);
  if (!contentType || !contentType.includes("application/json")) {
    return fail("Poll headers", `content-type: ${contentType}`);
  }
  if (!cacheControl || !cacheControl.includes("no-store")) {
    return fail("Poll headers", `cache-control missing no-store: ${cacheControl}`);
  }
  pass("Poll response has correct JSON + no-store headers");
}

async function testWebhookPollReceivesEvents() {
  const orderId = `poll-flow-${Date.now()}`;

  // Empty store → events: []
  const empty = await fetch(`${BASE_URL}/${orderId}/events.json?since=-1`).then((r) => r.json());
  if (empty.events.length !== 0) return fail("Poll empty", `expected empty, got ${empty.events.length}`);
  if (empty.lastId !== -1) return fail("Poll empty", `expected lastId -1, got ${empty.lastId}`);

  // POST a webhook
  await fetch(`${BASE_URL}/${orderId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ result: "success", token: { token: "tok_123" } }),
  });

  // Poll picks it up
  const after = await fetch(`${BASE_URL}/${orderId}/events.json?since=-1`).then((r) => r.json());
  if (after.events.length !== 1) return fail("Poll after POST", `expected 1 event, got ${after.events.length}`);
  if (after.lastId !== 0) return fail("Poll after POST", `expected lastId 0, got ${after.lastId}`);
  if (after.events[0].id !== 0) return fail("Poll after POST", `missing id field`);
  if (!JSON.stringify(after.events[0].payload).includes("tok_123")) {
    return fail("Poll after POST", "payload missing");
  }
  pass("Poll returns webhook events with id + payload + lastId");
}

async function testWebhookPollSinceCursor() {
  const orderId = `poll-cursor-${Date.now()}`;

  // POST three events
  for (let i = 0; i < 3; i++) {
    await fetch(`${BASE_URL}/${orderId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seq: i }),
    });
  }

  // since=0 must return only events 1 and 2
  const after = await fetch(`${BASE_URL}/${orderId}/events.json?since=0`).then((r) => r.json());
  if (after.events.length !== 2) return fail("Poll cursor", `since=0 expected 2, got ${after.events.length}`);
  if (after.events[0].id !== 1 || after.events[1].id !== 2) {
    return fail("Poll cursor", `wrong ids: ${after.events.map((e) => e.id).join(",")}`);
  }
  if (after.lastId !== 2) return fail("Poll cursor", `lastId ${after.lastId}`);
  pass("Poll `since` cursor filters already-seen events");
}

async function testWebhookInvalidJSON() {
  const orderId = `bad-json-${Date.now()}`;
  const res = await fetch(`${BASE_URL}/${orderId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "not json",
  });

  if (res.status !== 400) return fail("Invalid JSON", `expected 400, got ${res.status}`);
  pass("Webhook POST rejects invalid JSON with 400");
}

async function testMCPEndpoint() {
  const res = await fetch(`${BASE_URL}/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", method: "tools/list", id: 1 }),
  });

  if (res.status !== 200) {
    return fail("MCP endpoint", `unexpected status ${res.status}`);
  }
  const raw = await res.text();
  for (const tool of ["docs_search", "docs_fetch"]) {
    if (!raw.includes(tool)) return fail("MCP endpoint", `tools/list misses ${tool}`);
  }
  // our descriptions replace the plugin's defaults
  for (const hint of ["two or three specific words", "trailing slash"]) {
    if (!raw.includes(hint)) return fail("MCP endpoint", `tool description misses "${hint}"`);
  }
  pass("MCP endpoint lists docs_search and docs_fetch with our descriptions");
}

async function testFetchAcceptsAddressSpellings() {
  const page = `${DOCS_ORIGIN}/business/users-and-access`;
  const spellings = {
    "as indexed": page,
    "trailing slash": `${page}/`,
    "anchor": `${page}#how-do-i-get-the-list`,
    "slash and query": `${page}/?from=sitemap`,
  };
  for (const [label, url] of Object.entries(spellings)) {
    const text = await callTool("docs_fetch", { url });
    if (!text.includes("Users and Access")) {
      return fail(`docs_fetch ${label}`, `no page for ${url}: ${text.slice(0, 80)}`);
    }
  }
  pass("docs_fetch finds a page with a trailing slash, anchor or query on its address");
}

async function testFetchUnknownStaysNotFound() {
  const misses = {
    "unknown path": `${DOCS_ORIGIN}/business/nope/`,
    "other host": "https://example.com/business/users-and-access",
  };
  for (const [label, url] of Object.entries(misses)) {
    const text = await callTool("docs_fetch", { url });
    if (!text.includes("Page not found")) {
      return fail(`docs_fetch ${label}`, `expected not found, got: ${text.slice(0, 80)}`);
    }
  }
  pass("docs_fetch still answers not found for unknown paths and other hosts");
}

async function testSearchSurvivesMissingAndCommonWords() {
  const cases = {
    // "forgotten" is on no page; "dashboard" is on every page
    "forgotten dashboard password reset": "/business/users-and-access/password",
    "merchant dashboard list users": "/business/users-and-access",
    "merchant export transactions dashboard": "/business/payment-management/export-transactions",
    // already worked before: several words, all on the page
    "password reset": "/business/users-and-access/password",
    // one word goes to the plugin unchanged
    settlements: "/business/payment-management/settlements",
    // only the first eight words are searched; the rest, which point at the
    // home page, are ignored
    "export transactions csv file merchant dashboard your to welcome open start docs home here": "/business/payment-management/export-transactions",
  };
  for (const [query, route] of Object.entries(cases)) {
    const text = await callTool("docs_search", { query });
    const first = firstUrl(text);
    if (first !== `${DOCS_ORIGIN}${route}`) {
      return fail(`docs_search "${query}"`, `first result ${first}, expected ${route}`);
    }
  }
  pass("docs_search ranks the right page first despite missing or common words");
}

async function testSearchNoMatch() {
  const text = await callTool("docs_search", { query: "zebra xylophone" });
  if (firstUrl(text)) return fail("docs_search no match", `got ${firstUrl(text)}`);
  pass("docs_search returns no page when no word matches");
}

async function test404() {
  const res = await fetch(`${BASE_URL}/nonexistent/path/deep`);
  if (res.status !== 404) return fail("404 handler", `expected 404, got ${res.status}`);
  pass("Unknown routes return 404");
}

// ── Validator relay ──
// Per-host budget: the relay allows 10 sends per minute to one host, and every
// receiver here is 127.0.0.1 (the test seam accepts no other host, and every
// spelling of it, 127.1, 0x7f.0.0.1, 127.0.0.1., parses to the same key). The
// suite spends 8 of the 10: http URL 1 (counted before the scheme is judged),
// 2xx 1, slow 1, redirect 1, run limit 3 (the 4th is refused by the per-IP
// limit and uses nothing), unknown CA 1. The template mismatches are refused
// before the limiter, and the lookup test targets another host. More than 2
// new 127.0.0.1 sends will get 429: add them with this count in mind.

let okSend = null; // the 2xx send, reused by the body and log-line tests

async function testValidatorTemplateMismatch() {
  const name = "validator: a template mismatch is 400 and nothing is sent";
  const before = received.length;
  const payload = validatorSend({ url: receiverUrl("/ok") });
  const event = JSON.parse(payload.body);
  event.data.amount = "1000.000";
  payload.body = JSON.stringify(event);
  const { res, json } = await postSend(payload, "203.0.113.1");
  if (res.status !== 400) return fail(name, `status ${res.status}`);
  if (json?.error !== "not a test event") return fail(name, `error ${JSON.stringify(json)}`);
  if (received.length !== before) return fail(name, "the receiver got a request");
  pass(name);
}

async function testValidatorUnknownTemplate() {
  const name = "validator: a template that is not a test event is 400 and nothing is sent";
  const before = received.length;
  const payload = validatorSend({ url: receiverUrl("/ok"), template: "payment.failed" });
  payload.template = "payment.paid";
  const wrong = await postSend(payload, "203.0.113.1");
  if (wrong.res.status !== 400 || wrong.json?.error !== "not a test event") {
    return fail(name, `body of another event: ${wrong.res.status} ${wrong.text}`);
  }
  payload.template = "payment.nope";
  const unknown = await postSend(payload, "203.0.113.1");
  if (unknown.res.status !== 400 || unknown.json?.error !== "not a test event") {
    return fail(name, `unknown key: ${unknown.res.status} ${unknown.text}`);
  }
  if (received.length !== before) return fail(name, "the receiver got a request");
  pass(name);
}

async function testValidatorHttpUrl() {
  const name = "validator: http URL is 400";
  const { res, json } = await postSend(
    validatorSend({ url: `http://127.0.0.1:${receiver.address().port}/ok` }),
    "203.0.113.2"
  );
  if (res.status !== 400) return fail(name, `status ${res.status}`);
  if (json?.error !== "Use an https:// URL.") return fail(name, `error ${JSON.stringify(json)}`);
  pass(name);
}

async function testValidatorOk() {
  const name = "validator: a 2xx receiver gives {status:200}";
  const before = received.length;
  const payload = validatorSend({ url: receiverUrl("/ok?ref=q1") });
  // prod strips /webhook; locally the prefixed route answers too
  const sent = await postSend(payload, "203.0.113.3", "/webhook/validate/send");
  okSend = { payload, ...sent };
  const { res, json } = sent;
  if (res.status !== 200) return fail(name, `status ${res.status} ${sent.text}`);
  if (json?.status !== 200 || !Number.isInteger(json.ms)) return fail(name, `answer ${sent.text}`);
  const got = received.slice(before);
  if (got.length !== 1) return fail(name, `receiver got ${got.length} requests`);
  const [r] = got;
  if (r.path !== "/ok?ref=q1") return fail(name, `path ${r.path}`);
  if (r.body !== payload.body) return fail(name, "body bytes changed on the way");
  if (r.headers["ottu-signature"] !== payload.headers["Ottu-Signature"]) return fail(name, "signature changed");
  if (r.headers["idempotency-key"] !== payload.headers["Idempotency-Key"]) return fail(name, "idempotency key changed");
  if (r.headers["content-type"] !== "application/json") return fail(name, `content-type ${r.headers["content-type"]}`);
  if (r.headers["user-agent"] !== "Ottu-Webhook-Validator/1 (+https://docs.ottu.com/developers/webhooks/#testing)") {
    return fail(name, `user-agent ${r.headers["user-agent"]}`);
  }
  if (r.headers.host !== `127.0.0.1:${receiver.address().port}`) return fail(name, `host ${r.headers.host}`);
  if ("do-connecting-ip" in r.headers || "x-forwarded-for" in r.headers) return fail(name, "client headers leaked");
  pass(name);
}

async function testValidatorBodyNotReturned() {
  const name = "validator: the receiver's body is not returned";
  if (!okSend) return fail(name, "no 2xx send to inspect");
  if (okSend.text.includes(RECEIVER_SECRET)) return fail(name, "receiver body or header came back");
  const keys = Object.keys(okSend.json || {}).sort().join(",");
  if (keys !== "ms,status") return fail(name, `answer keys ${keys}`);
  if (okSend.res.headers.get("x-receiver-secret")) return fail(name, "receiver header came back");
  pass(name);
}

async function testValidatorSlow() {
  const name = 'validator: a slow receiver gives "No answer within 10 seconds"';
  const started = Date.now();
  const { res, json, text } = await postSend(validatorSend({ url: receiverUrl("/slow") }), "203.0.113.4");
  if (res.status !== 200) return fail(name, `status ${res.status} ${text}`);
  if (json?.status !== null || json.error !== "No answer within 10 seconds") return fail(name, `answer ${text}`);
  if (Date.now() - started > 5000) return fail(name, "took longer than the test timeout");
  pass(name);
}

async function testValidatorRedirect() {
  const name = "validator: a 302 is reported, not followed";
  const before = received.length;
  const { res, json, text } = await postSend(validatorSend({ url: receiverUrl("/redirect") }), "203.0.113.5");
  if (res.status !== 200) return fail(name, `status ${res.status} ${text}`);
  if (json?.status !== 302) return fail(name, `answer ${text}`);
  const paths = received.slice(before).map((r) => r.path);
  if (paths.join(",") !== "/redirect") return fail(name, `receiver saw ${paths.join(",")}`);
  pass(name);
}

async function testValidatorRunLimit() {
  const name = "validator: the 4th run_id from one IP in 10 minutes is 429 with Retry-After";
  const ip = "203.0.113.6";
  for (let i = 0; i < 3; i++) {
    const { res, text } = await postSend(validatorSend({ url: receiverUrl("/ok") }), ip);
    if (res.status !== 200) return fail(name, `run ${i + 1}: status ${res.status} ${text}`);
  }
  const before = received.length;
  const { res, json, text } = await postSend(validatorSend({ url: receiverUrl("/ok") }), ip);
  if (res.status !== 429) return fail(name, `4th run: status ${res.status} ${text}`);
  if (json?.error !== "Limit reached") return fail(name, `answer ${text}`);
  const retry = Number(res.headers.get("retry-after"));
  if (!Number.isInteger(retry) || retry < 1 || retry > 600) return fail(name, `Retry-After ${res.headers.get("retry-after")}`);
  if (json.retry_after !== retry) return fail(name, `retry_after ${json.retry_after} vs header ${retry}`);
  if (received.length !== before) return fail(name, "the 4th run was sent");
  pass(name);
}

async function testValidatorLimitBeforeLookup() {
  const name = "validator: limits are checked before the lookup (4th run_id with an unresolvable host is 429)";
  const ip = "203.0.113.6"; // its 3 runs were used up by the run limit test
  const url = "https://does-not-resolve.invalid/webhook"; // .invalid never resolves
  const { res, json, text } = await postSend(validatorSend({ url }), ip);
  if (res.status !== 429 || json?.error !== "Limit reached") return fail(name, `4th run: status ${res.status} ${text}`);
  if (!res.headers.get("retry-after")) return fail(name, "no Retry-After");
  pass(name);
}

const GENERIC_URL_ERROR = "This URL does not point to a public internet address.";

async function testValidatorUnusableTargetsAnswerOneError() {
  const name = "validator: an unresolvable host and a non-public target both answer 400 with the same generic text";
  const unresolved = await postSend(validatorSend({ url: "https://does-not-resolve.invalid/webhook" }), "203.0.113.11");
  if (unresolved.res.status !== 400 || unresolved.json?.error !== GENERIC_URL_ERROR) {
    return fail(name, `unresolved: ${unresolved.res.status} ${unresolved.text}`);
  }
  const notPublic = await postSend(validatorSend({ url: "https://10.0.0.5/webhook" }), "203.0.113.12");
  if (notPublic.res.status !== 400 || notPublic.json?.error !== GENERIC_URL_ERROR) {
    return fail(name, `non-public: ${notPublic.res.status} ${notPublic.text}`);
  }
  if (!/status=unresolved/.test(serverOut) || !/status=not_public/.test(serverOut)) {
    return fail(name, "the log line does not keep the two causes apart");
  }
  pass(name);
}

async function testValidatorFailedLookupsAreBounded() {
  const name = "validator: repeated failed lookups from one IP are cut off with 429 (nothing is refunded)";
  const ip = "203.0.113.9";
  const url = "https://does-not-resolve.invalid/webhook";
  const runId = crypto.randomUUID();
  for (let i = 0; i < 5; i++) {
    const { res, json, text } = await postSend(validatorSend({ url, runId }), ip);
    if (res.status !== 400 || json?.error !== GENERIC_URL_ERROR) return fail(name, `try ${i + 1}: ${res.status} ${text}`);
  }
  const { res, json, text } = await postSend(validatorSend({ url, runId }), ip);
  if (res.status !== 429 || json?.error !== "Limit reached") return fail(name, `6th try: ${res.status} ${text}`);
  if (!res.headers.get("retry-after")) return fail(name, "no Retry-After");
  pass(name);
}

async function testValidatorLogLine() {
  const name = "validator: the log line has host and status but no signature";
  if (!okSend) return fail(name, "no 2xx send to inspect");
  const lines = serverOut.split("\n").filter((l) => l.includes("ip=203.0.113.3"));
  if (lines.length !== 1) return fail(name, `${lines.length} log lines for the 2xx send`);
  if (!/^validator send host=127\.0\.0\.1 check=2 status=200 ms=\d+ ip=203\.0\.113\.3$/.test(lines[0])) {
    return fail(name, `line: ${lines[0]}`);
  }
  const v2 = okSend.payload.headers["Ottu-Signature"].split("v2=")[1];
  for (const secret of [v2, okSend.payload.headers["Idempotency-Key"], "ref=q1", "payment.paid"]) {
    if (serverOut.includes(secret)) return fail(name, `server output contains ${secret}`);
  }
  pass(name);
}

async function testValidatorUnknownCa() {
  const name = 'validator: a receiver with a certificate from an unknown CA gives "TLS error: UNABLE_TO_VERIFY_LEAF_SIGNATURE"';
  const before = received.length;
  const { res, json, text } = await postSend(
    validatorSend({ url: receiverUrl("/ok", strangerReceiver) }),
    "203.0.113.7"
  );
  if (res.status !== 200) return fail(name, `status ${res.status} ${text}`);
  if (json?.status !== null || json.error !== "TLS error: UNABLE_TO_VERIFY_LEAF_SIGNATURE") return fail(name, `answer ${text}`);
  if (received.length !== before) return fail(name, "the body reached an unverified receiver");
  pass(name);
}

async function testValidatorOversizedRequest() {
  const name = "validator: a request body over 16 KB is refused before parsing";
  const res = await fetch(`${BASE_URL}/validate/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "do-connecting-ip": "203.0.113.8" },
    body: "x".repeat(64 * 1024),
  });
  if (res.status !== 413) return fail(name, `status ${res.status}`);
  pass(name);
}

// ── Runner ──

async function run() {
  console.log("\nStarting MCP + Webhook server...");
  makeCerts();
  await startReceivers();
  await startServer();
  console.log(`Server running on port ${PORT}\n`);

  console.log("Running tests:\n");

  await testHealthCheck();
  await testWebhookPostAndRetrieve();
  await testWebhookPollHeaders();
  await testWebhookPollReceivesEvents();
  await testWebhookPollSinceCursor();
  await testWebhookInvalidJSON();
  await testMCPEndpoint();
  await testFetchAcceptsAddressSpellings();
  await testFetchUnknownStaysNotFound();
  await testSearchSurvivesMissingAndCommonWords();
  await testSearchNoMatch();
  await test404();
  await testValidatorTemplateMismatch();
  await testValidatorUnknownTemplate();
  await testValidatorHttpUrl();
  await testValidatorOk();
  await testValidatorBodyNotReturned();
  await testValidatorSlow();
  await testValidatorRedirect();
  await testValidatorRunLimit();
  await testValidatorLimitBeforeLookup();
  await testValidatorUnusableTargetsAnswerOneError();
  await testValidatorFailedLookupsAreBounded();
  await testValidatorLogLine();
  await testValidatorUnknownCa();
  await testValidatorOversizedRequest();

  console.log(`\n  ${passed} passed, ${failed} failed\n`);

  stopServer();
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error("Test runner failed:", err);
  stopServer();
  process.exit(1);
});
