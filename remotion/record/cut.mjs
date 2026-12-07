// Turns a recorded take (record/takes/<take>/) into an MP4 and a poster.
//
//   node record/cut.mjs <take> --timeline
//       Frame count, length, and every pause longer than 1.5 s with its frame
//       number: the places to cut (typing, loading, a wrong click). Open the
//       frames (record/takes/<take>/f00123.jpg) to see what happens there.
//
//   node record/cut.mjs <take> <cuts.json> <output>
//       Keeps only the frame ranges in cuts.json, shortens long pauses, speeds
//       it up, and writes <output>.mp4 and <output>-poster.jpg. <output> is a
//       path without extension, e.g. sources/customer-page-demo (captions come next).
//
// cuts.json (see cuts.example.json):
//   { "maxPause": 0.9,           longest still moment kept, in seconds
//     "speed": 1.3,              the whole clip plays this much faster
//     "segments": [              frame ranges to keep, in order
//       { "from": 0, "to": 384 },
//       { "from": 700, "to": 1261, "speed": 1.6, "hold": 1.4 }  this part faster; hold its last frame 1.4 s
//     ] }
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [takeName, cutsFile, output] = process.argv.slice(2);
if (!takeName) {
  console.error("Usage: node record/cut.mjs <take> --timeline | <take> <cuts.json> <output>");
  process.exit(1);
}
const takeDir = resolve(here, "takes", takeName);
const times = JSON.parse(fs.readFileSync(resolve(takeDir, "times.json"), "utf8"));
const frameFile = (i) => `f${String(i).padStart(5, "0")}.jpg`;

if (cutsFile === "--timeline") {
  const start = times[0];
  console.log(`${times.length} frames, ${(times.at(-1) - start).toFixed(1)} s`);
  times.forEach((t, i) => {
    const pause = i > 0 ? t - times[i - 1] : 0;
    if (pause > 1.5)
      console.log(`  pause ${pause.toFixed(1).padStart(6)} s before frame ${i} (at ${(times[i - 1] - start).toFixed(1)} s)`);
  });
  process.exit(0);
}

const cuts = JSON.parse(fs.readFileSync(resolve(process.cwd(), cutsFile), "utf8"));
const maxPause = cuts.maxPause ?? 0.9;
const speed = cuts.speed ?? 1;
let list = "";
let length = 0;
for (const { from, to, speed: partSpeed = 1, hold = 0 } of cuts.segments) {
  for (let i = from; i <= to; i++) {
    const gap = i < to ? times[i + 1] - times[i] : 0;
    let seconds = Math.min(gap, maxPause) / (speed * partSpeed);
    if (i === to) seconds = Math.max(seconds, hold / speed, 1 / 30);
    if (seconds <= 0) continue;
    list += `file '${resolve(takeDir, frameFile(i))}'\nduration ${seconds.toFixed(4)}\n`;
    length += seconds;
  }
}
list += `file '${resolve(takeDir, frameFile(cuts.segments.at(-1).to))}'\n`;
const listFile = resolve(takeDir, "cut.txt");
fs.writeFileSync(listFile, list);

const target = resolve(process.cwd(), output);
fs.mkdirSync(dirname(target), { recursive: true });
// Remotion ships ffmpeg (`npx remotion ffmpeg`), so nothing else to install.
// Its build has few filters: the frame rate is set on the output (-r).
execFileSync(
  "npx",
  ["remotion", "ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile,
    "-r", "30", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "26",
    "-movflags", "+faststart", "-an", `${target}.mp4`],
  { stdio: "inherit", cwd: resolve(here, "..") },
);
fs.copyFileSync(resolve(takeDir, frameFile(cuts.segments[0].from)), `${target}-poster.jpg`);
const size = fs.statSync(`${target}.mp4`).size;
console.log(`✓ ${target}.mp4 (${length.toFixed(1)} s, ${(size / 1048576).toFixed(1)} MB) and -poster.jpg`);
