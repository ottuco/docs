# Docs video toolkit

Short, silent clips for the Ottu docs, for any feature. Two ways to make one:

| | **Record the real product** (`record/`) | **Screenshot reel** (`src/`, Remotion) |
|---|---|---|
| What you get | A screen recording of the real page in use: clicks, dialogs, a checkout | The docs' screenshots one after another, each with a title and caption |
| Use it when | The reader should *see the flow happen* (Stripe's [customer portal clip](https://docs.stripe.com/recurring-payments#set-up-customer-portal) is the model) | The flow can't be run on the sandbox, or a narrated overview of a few screens is enough |
| Example | `static/video/autopay/customer-page-demo.mp4` (AutoPay business page, #161111 R18) | `src/clips/example-reel.ts` (renders to `out/`, not on a page) |

Every recording gets **captions** on top (C below): one short line per step,
saying what happens and why it matters. A reel already has its own titles.
Every clip writes an MP4 and a poster image that you show with
[`<VideoEmbed>`](../src/components/VideoEmbed/README.md).

This folder is an **isolated workspace**: its own `package.json`,
`tsconfig.json` and `node_modules`. It is never installed, type-checked or built
by the site's deploy (see the end of this file).

## Setup (once)

```bash
cd remotion
npm install        # into remotion/node_modules only (gitignored)
```

Node 22 or newer (the recorder uses Node's built-in WebSocket; the docs site itself stays on Node 20) and Google Chrome (for recordings). Rendering a reel downloads a
headless Chromium the first time, so it needs network access.

## Rules for every clip

- **Real product, clean data.** The Ottu logo stays; the merchant name reads
  **Example Store**; every email address is an example one
  (`customer@example.com`, `shop@example.com`); customers have placeholder
  names (John Edgar, Sarah Mitchell). For a recording, the text swaps in
  `record/swaps.json` do this on screen (see below).
- **Test cards are typed by a person**, never by a script or an AI assistant
  on a hosted page (sandbox included). The recording waits while you type.
- **Captions on every recording.** The clips are silent, so the captions carry
  the explanation. A recording without them does not go on a page.
- **Silent and short.** No audio. Aim for 30 to 50 seconds and **under about
  2 MB**; cut typing, loading screens and mistakes.
- **One clip per flow**, placed next to the text it shows (for example right
  after the list of what a customer can do), with a one-line caption.

## A. Record the real product

What happens: a separate Chrome window opens (its own profile, no tabs), a
recorder connects to it, injects a visible cursor and the text swaps, and
records the screen as frames while you send it steps. Then you cut the frames
into an MP4.

1. **Prepare the data.** Create what the flow needs on the sandbox (for
   AutoPay: a subscription through the Checkout API, paid by a person), so the
   page shows a realistic state.
2. **Open the recording window and the recorder** (two terminals):
   ```bash
   npm run record:chrome                       # the window; don't resize or move it
   cp record/swaps.example.json record/swaps.json   # adjust the swaps if needed
   npm run record:start                        # 1280×832 by default: -- --width 1440 --height 900
   ```
3. **Rehearse without recording.** Open the page and read its controls, so the
   steps use stable selectors (`data-testid` where the product has them):
   ```bash
   node record/step.mjs open "https://sandbox.ottu.net/…"
   node record/step.mjs eval "[...document.querySelectorAll('[data-testid]')].map(e => e.dataset.testid).join(' ')"
   node record/step.mjs shot check.png         # what the window shows now
   ```
4. **Record.** Start a take, then send the steps; each step waits until it is
   done. Keep your own mouse off the window (it moves the on-screen cursor too).
   ```bash
   node record/step.mjs start my-flow
   node record/step.mjs move "[data-testid=plan-name]"
   node record/step.mjs scrollTo "[data-testid=payment-methods]"
   node record/step.mjs click "[data-testid=add-card]"
   # a person types the test card in the window now, then:
   node record/step.mjs wait 1500
   node record/step.mjs stop
   ```
   All steps: `node record/step.mjs` with no arguments lists them (`open`,
   `start`, `move`, `click`, `scroll`, `scrollTo`, `wait`, `eval`, `shot`,
   `stop`). Scroll first and click after: a click aimed while the page still
   scrolls misses.
5. **Find the cuts.** List the pauses, then look at the frames around them
   (`record/takes/my-flow/f00123.jpg`):
   ```bash
   node record/cut.mjs my-flow --timeline
   ```
6. **Cut it.** Copy `record/cuts.example.json`, keep the frame ranges you want
   (in order), and write the recording without captions to `sources/`:
   ```bash
   node record/cut.mjs my-flow my-cuts.json sources/<clip-name>
   ```
   This writes `<clip-name>.mp4` and `<clip-name>-poster.jpg` (delete that
   poster: step 7 makes the one the page uses). Pauses longer
   than `maxPause` are shortened, `speed` speeds up the whole clip, and a
   segment can have its own `speed` and a `hold` on its last frame.
7. **Add the captions** (C below). That writes the clip and its poster where
   the page uses them.

Takes (`record/takes/`), the window's profile and `record/swaps.json` are
gitignored; the recording in `sources/`, the captioned MP4 and its poster are
committed.

## B. Render a screenshot reel

1. Use screenshots the docs already have in `static/img/…` (2x captures, the
   real product, the rules above).
2. Copy `src/clips/example-reel.ts` to `src/clips/<clip-name>.ts`, set `id`,
   `label` (the feature name shown above each title) and the `slides`
   (`image` is a path inside `static/`, `title`, optional `caption` and
   `seconds`). List it in `src/clips/index.ts`.
3. Preview and adjust:
   ```bash
   npm run studio                    # Remotion Studio in the browser
   npm run render -- <clip-name>     # → out/<clip-name>.mp4 + -poster.jpg
   ```
4. When it is ready for a page, add `output: "video/<area>/<clip-name>"` (a
   path inside `static/`, no extension) and render again: it now writes
   `static/video/<area>/<clip-name>.mp4` and its poster. `posterSecond` picks
   the poster frame.

`npm run render` alone lists the clips; `-- --all` renders every one. Colours
and the default size are in `src/theme.ts`; the reel's look is in
`src/components/Reel.tsx`.

## C. Add captions to a recording

1. Keep the recording without captions in `sources/<name>.mp4` (step 6 above).
   It is committed there so anyone can re-render the captions, and it stays
   out of `static/`, so it is not deployed.
2. Copy `src/clips/autopay-customer-page.ts` to `src/clips/<clip-name>.ts`:
   `video` (the file in `sources/`), its `seconds`, `width` and `height`, the
   `output` path in `static/`, and the `captions`: `{ from, to, text }` in
   seconds, in order, one line of about ten words each. Find the seconds by
   watching the recording (or `npx remotion ffmpeg -ss <s> -i sources/<name>.mp4
   -frames:v 1 frame.jpg`). List it in `src/clips/index.ts`.
3. Preview it in `out/`, then write it to its page's path:
   ```bash
   npm run render -- <clip-name> --preview   # → out/<clip-name>.mp4
   npm run render -- <clip-name>             # → static/<output>.mp4 + -poster.jpg
   ```

The captions are numbered pills near the bottom, in Ottu orange and the docs'
ink colour (`src/components/CaptionedVideo.tsx`). To preview a captioned clip
in the Studio, point it at the recordings: `npm run studio -- --public-dir=sources`.

## Put it on a page

```mdx
import VideoEmbed from "@site/src/components/VideoEmbed";

<VideoEmbed
  src="/video/<area>/<clip-name>.mp4"
  poster="/video/<area>/<clip-name>-poster.jpg"
  aspectRatio="1280 / 832"
  loop
  label="What the video shows, for screen readers"
  caption="One line under the video"
/>
```

`loop` plays it silently on a loop while it is on screen, with one pause /
play button, and keeps a click-to-play poster for readers who asked for
reduced motion. Without `loop` it is a poster the reader clicks to play. Match
`aspectRatio` to the clip's size. Details:
[`src/components/VideoEmbed/README.md`](../src/components/VideoEmbed/README.md).

## Size and hosting

Clips are committed to `static/video/<area>/`, so the docs work offline with
no outside service (root `AGENTS.md`). Keep each one small:

- A recording: raise `-crf` in `record/cut.mjs` (26 now; higher is smaller),
  cut more, or record at a smaller `--width/--height`.
- A reel: raise `crf` in `scripts/render.mjs` (28 now), or lower the size in
  `src/theme.ts`.
- Prefer an MP4 to a GIF: the same walkthrough is about ten times smaller.

Whether docs videos should move to an S3 / CDN path instead is an open question
(Mojtahedi, 2026-11-23); if they do, only the `src` and `poster` of the
`<VideoEmbed>` change.

## Why this never runs during a deploy

The DigitalOcean deploy runs `npm ci → npm run typecheck → npm test → npm run
gen-api → npm run build` at the repo root:

- `npm ci` installs the **root** dependencies only. This folder is not an npm
  workspace, so its packages are never installed on deploy.
- `docusaurus build` never reads `remotion/`.
- The root `tsconfig.json` excludes `remotion/`, so `npm run typecheck` skips
  it. Check this workspace with `npx tsc -p . --noEmit` from here.
- `remotion/node_modules/`, `remotion/out/`, `record/takes/`,
  `record/.chrome-profile/` and `record/swaps.json` are gitignored.
