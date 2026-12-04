# Design Tokens

The exact values an Ottu docs diagram uses. Colours come from **`src/css/colors.css`**: Menna's colour system (Public Docs group, 3 Dec 2026, approved by Dacian; #161111). It has one CSS variable per job, with light values in `:root` and dark values under `html[data-theme="dark"]`. A diagram uses the **job** (`var(--ottu-text)`), never a hex, so a colour changes in `colors.css` and nowhere else.

A diagram renders **inline**, in the page DOM (via `<Diagram>`), so it inherits those variables from the page. That is what makes one rule set serve both modes: when the reader toggles the theme, the variables change and the diagram follows. No dark overrides, no second file.

## The one rule that governs colour

> **Almost everything is grey. Orange is a spotlight, not a paint job.**

Most nodes are neutral scaffolding: the reader's eye should slide over them and land on the **1–2** nodes that actually matter. Those get the Ottu orange fill. If you find yourself colouring a third node, stop and ask "what is the ONE thing the reader must notice?" A 7-node diagram with 1 orange node reads as premium; the same diagram with 5 colours reads as a toy.

Orange is the brand, and in Menna's system orange means "Ottu". (Older diagrams accented with blue `#0B82BE`; that is retired. Blue, `--ottu-api`, now means the merchant side and replies.)

## Colour jobs

Every colour a diagram may use, the class that carries it, and its value in each mode. The values are copied from `colors.css` for reference only: **write the variable, never the hex.**

| Job in the diagram | Class | Variable | Light | Dark |
|---|---|---|---|---|
| Canvas behind the diagram, arrow-label chips | `.arrow-label-bg` | `--ottu-bg-page` | `#ffffff` | `#121212` |
| Card / node fill | `.node` | `--ottu-bg-surface` | `#f7f7f7` | `#1a1a1a` |
| Card edge, container dashed edge, dividers | `.node`, `.container-bg`, `.divider` | `--ottu-border` | `#dadada` | `#383838` |
| Node titles | `.label` | `--ottu-text` | `#1a1a1a` | `#ffffff` |
| Subtitles, container caption, arrow labels | `.sub`, `.platform-label`, `.arrow-label` | `--ottu-text-secondary` | `#4a4a4a` | `#b3b3b3` |
| Plain arrows and their heads | `.arrow`, `.arrow-head` | `--ottu-text-secondary` | `#4a4a4a` | `#b3b3b3` |
| **Accent**: the key Ottu service, filled (**1–2 nodes**) | `.accent` fill | `--ottu-brand-fill` | `#bd5908` | `#bd5908` |
| Accent edge, and orange text or lines on the canvas | `.accent` stroke | `--ottu-link` | `#ac5108` | `#f57f20` |
| Text on a filled accent or danger node | `.label-white`, `.sub-white` | `--ottu-on-fill` | `#ffffff` | `#ffffff` |
| **Danger**: genuine risk only (**0–1 nodes**), filled | `.danger` fill | `--ottu-error-fill` | `#b00020` | `#b00020` |
| Danger edge, error lines or text on the canvas | `.danger` stroke | `--ottu-error` | `#b00020` | `#ff5252` |
| Success (an outcome that went through) | none standard | `--ottu-success` | `#287f52` | `#38b172` |
| Warning | none standard | `--ottu-warning` | `#ac5108` | `#f57f20` |

### Coloured arrows and actor markers (only when a diagram needs them)

The standard classes draw every arrow grey. When a diagram must tell directions or actors apart, use the same jobs the React Flow diagrams use, so the two kinds of diagram read alike:

| Mark | Variable |
|---|---|
| Request arrow, Ottu marker | `--ottu-link` |
| Reply / result arrow, merchant marker | `--ottu-api` (`#0a78b0`, both modes) |
| Customer marker | `--ottu-text-secondary` |
| Bank / payment provider marker | `--ottu-text` |

An arrowhead takes its colour from the class on the marker's `<path>`, so each arrow colour needs its own `<marker>` (for example `arrow-request` with `class="arrow-head-request"`). Add these classes to the diagram's `<style>` with the variable, the same way as the standard ones.

**Never used in a diagram:** purple `--ottu-accent` (it is the Beta badge and the PUT label), and any colour that is not in `colors.css`.

### Contrast (WCAG, checked against the values above)

- Text: `.label` and `.sub` on a card are 16:1 and 8.3:1 (light), 17:1 and 8.3:1 (dark). Captions and arrow labels on the canvas are 8.9:1 in both modes.
- White on the orange accent fill is 4.57:1 and on the danger fill 7.3:1, in both modes. That is why `.sub-white` has **no opacity**: white at 0.9 on `#bd5908` drops to 4.0:1, under the 4.5:1 text minimum.
- Graphics: arrows are 8.9:1 against the canvas; the accent node is 4.6:1 (light) and 4.1:1 (dark) against the page, and its `--ottu-link` edge is 5.3:1 and 7.1:1.
- Card and container edges (`--ottu-border`) are about 1.4:1 (light) and 1.6:1 (dark): deliberately quiet. The text inside a card carries the meaning, and a container is always named by its caption. Don't put meaning in a border alone.

## Typography — Poppins

The docs site sets `--ifm-font-family-base: "Poppins"`. Diagrams must match, or text in the image looks foreign next to the prose around it.

```
font-family: 'Poppins', system-ui, -apple-system, sans-serif;
```

The two shipped SVGs predate this and use Inter — that is the single biggest piece of drift this skill corrects. **Never emit `'Inter'` in a diagram.** (Mermaid is deliberately left on Trebuchet because it can't size Poppins without overflowing its auto-laid-out nodes; we hand-place every label, so Poppins is correct for us.)

### Type scale (calibrated to a ~1100-wide viewBox)

| Role | Class | Size / weight | Notes |
|---|---|---|---|
| Node title | `.label` / `.label-white` | 13px / 600 | `-white` for text on a filled accent/danger node |
| Node subtitle | `.sub` / `.sub-white` | 11px / 400 | one short clarifying line under the title |
| Container eyebrow | `.platform-label` | 10px / 700, `letter-spacing: 1.6px` | the all-caps boundary label, e.g. `OTTU PLATFORM` |
| Arrow label | `.arrow-label` | 10px / 500, `letter-spacing: 0.3px` | sits in a chip over the line |

These sizes assume the canvas is roughly 1100 units wide. If you scale the viewBox up or down a lot, keep the *rendered* text in this size range rather than keeping the raw numbers.

### How the font actually renders

Diagrams render **inline** — in the page DOM, via the `<Diagram>` component — not as an `<img>`. An inline SVG inherits the host page's fonts, so `font-family: 'Poppins'` resolves to the real Poppins the docs site already loads, for **every** visitor. No embedding, no fallback surprise.

Keep the `system-ui, -apple-system, sans-serif` tail anyway — it only matters if a diagram is ever opened as a standalone file (outside the site), where it degrades gracefully. Rendering inline rather than swapping `<img>` assets is *the* reason Poppins works here: an `<img>`-loaded SVG is an isolated document that can't see the page's web fonts and would fall back to system-ui.

## The `<style>` block — copy it verbatim

One rule set for both modes. It styles every standard class; `assets/template.svg` carries the same block.

```css
.node { fill: var(--ottu-bg-surface); stroke: var(--ottu-border); stroke-width: 1.4; }
.accent { fill: var(--ottu-brand-fill); stroke: var(--ottu-link); stroke-width: 1.4; }
.danger { fill: var(--ottu-error-fill); stroke: var(--ottu-error); stroke-width: 1.4; }
.container-bg { fill: none; stroke: var(--ottu-border); stroke-dasharray: 5 5; stroke-width: 1.2; }
.platform-label { fill: var(--ottu-text-secondary); font: 700 10px 'Poppins', system-ui, -apple-system, sans-serif; letter-spacing: 1.6px; }
.label { fill: var(--ottu-text); font: 600 13px 'Poppins', system-ui, -apple-system, sans-serif; }
.label-white { fill: var(--ottu-on-fill); font: 600 13px 'Poppins', system-ui, -apple-system, sans-serif; }
.sub { fill: var(--ottu-text-secondary); font: 400 11px 'Poppins', system-ui, -apple-system, sans-serif; }
.sub-white { fill: var(--ottu-on-fill); font: 400 11px 'Poppins', system-ui, -apple-system, sans-serif; }
.divider { stroke: var(--ottu-border); stroke-width: 1; }
.arrow { fill: none; stroke: var(--ottu-text-secondary); stroke-width: 1.4; }
.arrow-head { fill: var(--ottu-text-secondary); }
.arrow-label { fill: var(--ottu-text-secondary); font: 500 10px 'Poppins', system-ui, -apple-system, sans-serif; letter-spacing: 0.3px; }
.arrow-label-bg { fill: var(--ottu-bg-page); }
```

Why these choices:

- **The container is transparent** (`fill: none`). Cards are `--ottu-bg-surface`; a surface-filled container would swallow them. With a transparent container the cards sit on the page colour everywhere, and the arrow-label chips (`--ottu-bg-page`) match the canvas inside and outside the container.
- **The container caption is grey**, not orange: the boundary is scaffolding; the orange belongs to the accent node.
- **The accent edge is `--ottu-link`**: a hair darker than the fill in light mode, and the bright brand orange in dark mode, where it lifts the node off the near-black page.

## Dark mode

Nothing to write. `colors.css` redefines the variables under `html[data-theme="dark"]` and the inline SVG inherits them. `scripts/inline-svg.py` no longer appends `[data-theme='dark']` rules; instead it **warns about any literal colour** (hex, `rgb()`, a named colour) left in the `<style>` block or in a `fill`/`stroke` attribute, because a literal can't follow the theme.

If a value ever has to stay a literal (say, a presentation attribute you can't class), use the exact light hex from `colors.css` and add a matching `[data-theme='dark'] .ottu-dgm--<slug> …` rule by hand with the dark hex. That should be rare; prefer a class.

## Shape → role grammar

Consistent shapes let a reader decode the diagram before reading a word.

| Shape | SVG | Role |
|---|---|---|
| Pill (`rx` ≈ half height) | `<rect rx="24">` | A person / external actor (Customer) |
| Rounded rect | `<rect rx="8">` | A service, API, or app (most nodes) |
| Dashed container | `<rect rx="14" class="container-bg">` | A trust/ownership boundary (the Ottu platform) |
| Hexagon / tag | path | A token, artifact, or data object (use sparingly) |

Rough sizing on the 1100-wide canvas: a titled service node is ~180–240 wide × 70 tall; a single-line pill is ~180 × 48; columns of nodes share an `x` and stack ~30–40px apart vertically. Keep columns aligned — misaligned boxes are the fastest way to make a diagram look amateur.

## Arrows

- **Solid** `.arrow` = a synchronous call / direct flow.
- **Dashed** (`stroke-dasharray="4 3"` on the path) = an asynchronous or return path (e.g. a webhook firing back).
- Every arrow ends in `marker-end="url(#arrow)"` (one shared marker — see `svg-conventions.md`).
- Label a flow only when the verb adds information ("enters card", "REST calls", "routes", "HMAC events"). Put the label in an `.arrow-label-bg` chip so it stays legible where it crosses a line.

## What never appears in a diagram

- `'Inter'` or any non-Poppins font.
- A hex, `rgb()` or named colour where a `var(--ottu-...)` job exists, or a hand-written dark-theme block for colours the variables already switch.
- A third accent node, purple `--ottu-accent`, or any colour outside `colors.css`. Blue (`--ottu-api`) appears only on reply arrows and merchant markers, never as a node fill.
- Raster images, drop shadows, or gradients: these are flat vector diagrams.
- Hardcoded `width`/`height` on the root `<svg>` (use `viewBox` + `preserveAspectRatio` so it scales to the column).
- Delivery as an `<img>` / `<ThemedImage>`: an `<img>` is a separate document, so it gets neither Poppins nor the colour variables. Diagrams render **inline** via the `<Diagram>` component.
- Unscoped selectors or shared ids: every diagram is scoped to `.ottu-dgm--<slug>` with slug-suffixed ids (`arrow-<slug>`, …) so several can share one page without colliding. `scripts/inline-svg.py` does this for you.
