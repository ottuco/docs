// Render screenshot reels from src/clips/index.ts.
//
//   npm run render -- <clip-id> [<clip-id> …]   render these clips
//   npm run render -- --all                     render every clip
//   npm run render -- <clip-id> --preview       write to out/ even if the clip has an `output`
//   npm run render                              list the clip ids
//
// A clip with `output` goes to ../static/<output>.mp4 plus <output>-poster.jpg
// (committed, shown on a page); a clip without one goes to out/<id>.mp4 (not
// committed, for previews).
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { getCompositions, renderMedia, renderStill } from "@remotion/renderer";

const workspace = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const staticDir = resolve(workspace, "../static");
const sourcesDir = resolve(workspace, "sources");

// Each kind of clip reads its files from its own public folder: a reel's
// screenshots from the docs' static/ (as in remotion.config.ts), a captioned
// recording from remotion/sources/ (kept out of static/, so not deployed).
const bundles = new Map();
const bundleFor = async (publicDir) => {
  if (!bundles.has(publicDir))
    bundles.set(publicDir, await bundle({ entryPoint: resolve(workspace, "src/index.ts"), publicDir }));
  return bundles.get(publicDir);
};
const publicDirOf = (composition) => ("video" in composition.defaultProps ? sourcesDir : staticDir);

const compositions = await getCompositions(await bundleFor(staticDir));
const ids = compositions.map((c) => c.id);

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log(`Clips: ${ids.join(", ")}\nRender: npm run render -- <clip-id> … | --all`);
  process.exit(0);
}
const preview = args.includes("--preview");
const named = args.filter((a) => !a.startsWith("--"));
const wanted = args.includes("--all") ? ids : named;
const unknown = wanted.filter((id) => !ids.includes(id));
if (unknown.length > 0) {
  console.error(`Unknown clip: ${unknown.join(", ")}. Known: ${ids.join(", ")}`);
  process.exit(1);
}

for (const composition of compositions.filter((c) => wanted.includes(c.id))) {
  const { output, posterSecond = 1 } = composition.defaultProps;
  const base = output && !preview ? resolve(staticDir, output) : resolve(workspace, "out", composition.id);
  mkdirSync(dirname(base), { recursive: true });
  const serveUrl = await bundleFor(publicDirOf(composition));
  console.log(`▶ ${composition.id} → ${base}.mp4`);
  await renderMedia({
    serveUrl,
    composition,
    codec: "h264",
    crf: 28, // higher is smaller; keep a committed clip under about 2 MB
    imageFormat: "jpeg",
    muted: true,
    outputLocation: `${base}.mp4`,
  });
  await renderStill({
    serveUrl,
    composition,
    frame: Math.min(Math.round(posterSecond * composition.fps), composition.durationInFrames - 1),
    imageFormat: "jpeg",
    output: `${base}-poster.jpg`,
  });
}
console.log("✓ done");
