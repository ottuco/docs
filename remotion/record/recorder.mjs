// The recorder: connects to the recording window (record/chrome.sh), keeps one
// DevTools session open (so the cursor and the text swaps stay injected on every
// page), records the screen as JPEG frames on demand, and takes steps from
// record/step.mjs over http://127.0.0.1:9555.
//
//   npm run record:start -- [--swaps record/swaps.json] [--width 1280 --height 832]
//
// Frames land in record/takes/<take>/ (gitignored) with their timestamps;
// record/cut.mjs turns a take into an MP4.
import fs from "node:fs";
import http from "node:http";
import { randomBytes } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const option = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const width = Number(option("width", 1280));
const height = Number(option("height", 832));
// Node 22+ has WebSocket built in; this script needs it (README: Setup).
if (typeof WebSocket === "undefined") {
  console.error(`The recorder needs Node 22 or newer (this is ${process.version}): run \`nvm use 22\` or newer.`);
  process.exit(1);
}

// The text swaps keep real names and addresses out of a recording, so a
// missing or broken file stops here instead of recording without them.
const swapsGiven = process.argv.includes("--swaps");
const swapsFile = option("swaps", resolve(here, "swaps.json"));
let swaps = [];
if (fs.existsSync(swapsFile)) {
  const parsed = JSON.parse(fs.readFileSync(swapsFile, "utf8")).swaps;
  const valid =
    Array.isArray(parsed) &&
    parsed.every((s) => Array.isArray(s) && s.length === 3 && s.every((part) => typeof part === "string"));
  if (!valid) {
    console.error(`${swapsFile}: "swaps" must be a list of ["pattern", "flags", "replacement"].`);
    process.exit(1);
  }
  swaps = parsed;
} else if (swapsGiven) {
  console.error(`No swaps file at ${swapsFile}.`);
  process.exit(1);
} else {
  console.warn(
    `⚠ No record/swaps.json: recording WITHOUT text swaps, so real names and emails will show.\n` +
      `  cp record/swaps.example.json record/swaps.json, unless this page has nothing to hide.`,
  );
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One recorder at a time. Checked before connecting to the window: a page
// serves one DevTools client, so a second recorder would wait there forever.
const alreadyRunning = await fetch("http://127.0.0.1:9555/").then(
  () => true,
  () => false,
);
if (alreadyRunning) {
  console.error("A recorder is already running (port 9555): use that one, or stop it first.");
  process.exit(1);
}

// --- DevTools session -------------------------------------------------------
const noWindow = "No recording window on port 9444: run `npm run record:chrome` first.";
let targets;
try {
  targets = await (await fetch("http://127.0.0.1:9444/json/list")).json();
} catch {
  console.error(noWindow);
  process.exit(1);
}
const page = targets.find((t) => t.type === "page");
if (!page) {
  console.error(`${noWindow} (the window has no open page)`);
  process.exit(1);
}
const socket = new WebSocket(page.webSocketDebuggerUrl);
let lastId = 0;
const pending = new Map();
const listeners = [];
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message.error ? { error: message.error } : message.result);
    pending.delete(message.id);
  } else if (message.method) listeners.forEach((listen) => listen(message));
};
await new Promise((r) => (socket.onopen = r));
const send = (method, params = {}) =>
  new Promise((r) => {
    const id = ++lastId;
    pending.set(id, r);
    socket.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return r.result?.value ?? r.exceptionDetails?.exception?.description;
};

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
const injected = `window.__RECORD_SWAPS = ${JSON.stringify(swaps)};\n${fs.readFileSync(resolve(here, "inject.js"), "utf8")}`;
// Every page opened from now on, and the one already open (a new-document
// script never reaches it): without this, a take of the first page would have
// no cursor and the real merchant name. inject.js runs once per page.
await send("Page.addScriptToEvaluateOnNewDocument", { source: injected });
await evaluate(injected);

// --- recording --------------------------------------------------------------
let take = null; // { dir, name, times: [] }
listeners.push(({ method, params }) => {
  if (method !== "Page.screencastFrame") return;
  send("Page.screencastFrameAck", { sessionId: params.sessionId });
  if (!take) return;
  const name = `f${String(take.times.length).padStart(5, "0")}.jpg`;
  fs.writeFileSync(resolve(take.dir, name), Buffer.from(params.data, "base64"));
  take.times.push(params.metadata.timestamp);
});

// --- the mouse: eased moves, so the cursor glides like a person's ----------
let mouse = { x: width / 2, y: height / 3 };
const moveTo = async (x, y, ms) => {
  const steps = Math.max(8, Math.round(ms / 16));
  const from = mouse;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: from.x + (x - from.x) * eased,
      y: from.y + (y - from.y) * eased,
    });
    await sleep(ms / steps);
  }
  mouse = { x, y };
};
const centreOf = async (selector) =>
  JSON.parse(
    await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return "null";
      const r = el.getBoundingClientRect();
      return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    })()`),
  );

// A new page starts with the cursor off-screen (inject.js draws it on the
// first mouse move): put it back where the mouse is once the page has loaded.
listeners.push(({ method }) => {
  if (method !== "Page.domContentEventFired" && method !== "Page.loadEventFired") return;
  send("Input.dispatchMouseEvent", { type: "mouseMoved", x: mouse.x, y: mouse.y });
});

// --- steps ------------------------------------------------------------------
const steps = {
  async open({ url }) {
    await send("Page.navigate", { url });
    await sleep(3500);
    return "opened";
  },
  async start({ name }) {
    // A plain name only: the folder is emptied first, so a path ("/home/…",
    // "../..") must never get here.
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(name ?? "")) return `error: take name "${name}": letters, digits, - and _ only`;
    if (take) return `error: take "${take.name}" is still recording: stop it first`;
    const dir = resolve(here, "takes", name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    take = { dir, name, times: [] };
    await send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: width, maxHeight: height });
    return `recording ${name}`;
  },
  async stop() {
    if (!take) return "error: no take is recording";
    await send("Page.stopScreencast");
    fs.writeFileSync(resolve(take.dir, "times.json"), JSON.stringify(take.times));
    const summary = `${take.times.length} frames in ${take.dir}`;
    take = null;
    return summary;
  },
  async wait({ ms }) {
    await sleep(Number(ms));
    return "waited";
  },
  async move({ selector, ms = 650 }) {
    const p = await centreOf(selector);
    if (!p) return `not found: ${selector}`;
    await moveTo(p.x, p.y, Number(ms));
    return "moved";
  },
  async click({ selector, ms = 650 }) {
    // Aim after the page has stopped scrolling: a click aimed mid-scroll misses.
    const p = await centreOf(selector);
    if (!p) return `not found: ${selector}`;
    await moveTo(p.x, p.y, Number(ms));
    await sleep(180);
    for (const type of ["mousePressed", "mouseReleased"]) {
      await send("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: 1 });
      await sleep(90);
    }
    return "clicked";
  },
  async scroll({ y, ms = 1200 }) {
    await evaluate(`window.scrollTo({ top: ${Number(y)}, behavior: "smooth" })`);
    await sleep(Number(ms));
    return "scrolled";
  },
  async scrollTo({ selector, ms = 1200 }) {
    await evaluate(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({ behavior: "smooth", block: "center" })`);
    await sleep(Number(ms));
    return "scrolled";
  },
  async eval({ js }) {
    return String(await evaluate(js));
  },
  async shot({ file }) {
    if (!/^[a-z0-9][a-z0-9_.-]*\.png$/i.test(file ?? "")) return `error: "${file}": a plain file name ending in .png`;
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(resolve(process.cwd(), file), Buffer.from(data, "base64"));
    return `saved ${file}`;
  },
};

// Only record/step.mjs may send steps: it reads this token from a file a web
// page cannot see, and sends it as a header a cross-site request cannot set
// without a preflight this server never answers. So no page open in a browser
// can start a take, run code in the recording window or write a file.
// The file is written only once the port is ours, and removed only if it
// still holds our token: a second recorder that cannot get the port must not
// break the one already running.
const token = randomBytes(24).toString("hex");
const tokenFile = resolve(here, ".recorder-token");
process.on("exit", () => {
  try {
    if (fs.readFileSync(tokenFile, "utf8") === token) fs.rmSync(tokenFile);
  } catch {
    // no file: nothing to remove
  }
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(0));

http
  .createServer(async (req, res) => {
    if (req.headers["x-recorder-token"] !== token || req.headers.origin) {
      res.statusCode = 403;
      return res.end("forbidden: send steps with node record/step.mjs");
    }
    const url = new URL(req.url, "http://localhost");
    const step = steps[url.pathname.slice(1)];
    try {
      res.end(step ? await step(Object.fromEntries(url.searchParams)) : `unknown step ${url.pathname}`);
    } catch (error) {
      res.end(`error: ${error.message}`);
    }
  })
  .on("error", (error) => {
    console.error(
      error.code === "EADDRINUSE" ? "A recorder is already running (port 9555): use that one, or stop it first." : error.message,
    );
    process.exit(1);
  })
  .listen(9555, "127.0.0.1", () => {
    fs.writeFileSync(tokenFile, token, { mode: 0o600 });
    console.log(`recorder ready (${width}×${height}, ${swaps.length} text swaps). Steps: node record/step.mjs …`);
  });
