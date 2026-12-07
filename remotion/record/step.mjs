// Sends one step to the recorder (record/recorder.mjs) and prints its answer.
//
//   node record/step.mjs open "https://…"          open a page (not recorded unless started)
//   node record/step.mjs start <take>              start recording into record/takes/<take>/
//   node record/step.mjs move  "<selector>" [ms]   glide the cursor to an element
//   node record/step.mjs click "<selector>" [ms]   glide there and click
//   node record/step.mjs scroll <y> [ms]           smooth-scroll the page to y
//   node record/step.mjs scrollTo "<selector>" [ms] smooth-scroll an element to the middle
//   node record/step.mjs wait <ms>                 hold still (it shows as a pause)
//   node record/step.mjs eval "<js>"               run JavaScript in the page, print the result
//   node record/step.mjs shot <file.png>           save a screenshot (not part of the take)
//   node record/step.mjs stop                      stop recording, write times.json
import { readFileSync } from "node:fs";

const [step, first, second] = process.argv.slice(2);
const params = {
  open: { url: first },
  start: { name: first },
  move: { selector: first, ms: second },
  click: { selector: first, ms: second },
  scroll: { y: first, ms: second },
  scrollTo: { selector: first, ms: second },
  wait: { ms: first },
  eval: { js: first },
  shot: { file: first },
  stop: {},
}[step];
if (!params) {
  console.error("Usage: node record/step.mjs <open|start|move|click|scroll|scrollTo|wait|eval|shot|stop> …");
  process.exit(1);
}
// The recorder writes a fresh token here each time it starts (recorder.mjs).
let token;
try {
  token = readFileSync(new URL("./.recorder-token", import.meta.url), "utf8");
} catch {
  console.log("No recorder running: run `npm run record:start` first.");
  process.exit(1);
}
const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined));
const answer = await fetch(`http://127.0.0.1:9555/${step}?${query}`, { headers: { "x-recorder-token": token } }).then(
  (r) => r.text(),
  () => null,
);
console.log(answer ?? "No recorder on port 9555: run `npm run record:start` first.");
