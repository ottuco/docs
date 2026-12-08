# AI Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the new AI section of docs.ottu.com (six pages after Business) from the approved preview, first to `dev`, then with real screenshots, then to `main` when both MCP addresses are live on prod.

**Architecture:** Docusaurus MDX pages under `docs/ai/`, a fourth navbar sidebar (`aiSidebar`), two React Flow diagrams on the shared `FlowDiagram` components, two new generic parts (`ChatExample`, `PageValue`) and two backward-compatible changes to shared parts (`Comparison`, `EventRow`). Every file already exists in the preview commit on `claude/interesting-clarke-8be8f1`; tasks finish, check and commit them in reviewable pieces.

**Tech Stack:** Docusaurus 3.10, React 18, TypeScript, `@xyflow/react` 12 through `src/components/FlowDiagram/`, `@mdi/js`, node:test through tsx.

**Spec:** `docs/superpowers/specs/2026-12-04-ai-section-design.md` (approved by Dacian, 2026-12-04).

## Global Constraints

- AI clients named on Ottu MCP pages: ChatGPT, Claude (claude.ai and Claude Desktop), Claude Code, Google Antigravity. No other client and no bridge (mcp-remote). Anything else: "ask Ottu support to review it".
- Hosts on pages: `sandbox.ottu.net`, `{merchant_id}`, `mcp.ottu.com`, `docs.ottu.com`. No `*.ottu.dev` host, no internal name, never "Echo", never a microservice as an actor.
- Addresses: `https://{merchant_id}/b/mcp/` (OAuth client ID `connect-mcp`, no secret) and `https://mcp.ottu.com/mcp`. Antigravity uses the merchant address only.
- Coming soon, exactly these: changes through Ottu's address; several merchants in one connection; Ottu's assistant in the dashboard; Ottu's assistant on WhatsApp (as a preview); A2A.
- Every Ottu merchant has the Ottu MCP, free.
- Nothing about the Claude, ChatGPT or Google directory listings until Ottu is listed.
- Prose says "connector" and "Payment Status Query (PSQ)"; tool names keep their real names.
- Colours only through `src/css/colors.css` variables; no tables on a page except the comparison grid; no emoji; placeholders written `{name}`; English only.
- Commits and PRs carry the ticket (#156286 unless Dacian names another) and no attribution lines. Dacian merges every PR.
- `main` gets the section only when both addresses are live on prod (planned week of 2026-12-07).

## Review Focus

1. A pasted dashboard URL with scheme, path, port, capitals or a final dot: only the host fills the page (Task 2 test).
2. Text that is not a host (a word, spaces, quotes, shell characters): placeholders stay, the field says what to type, nothing reaches a command (Task 2 test).
3. Browser storage blocked (private window): the field still fills the open page (Task 2 browser check).
4. Reduced motion, or a text copy of the page: the sample conversation shows in full (Task 4 check, Task 8 check of `build/ai/intro.md`).
5. Pages already using `EventList` (Webhooks): unchanged after the `EventRow` change (Task 3 check).

---

### Task 1: Branch, design and plan

**Files:**
- Commit: `docs/superpowers/specs/2026-12-04-ai-section-design.md`, `docs/superpowers/plans/2026-12-04-ai-section.md`

- [ ] **Step 1:** In the worktree, `git switch -c task/156286-ai-section`, then `git reset --soft HEAD~1 && git restore --staged .` (HEAD~1 is the `dev` commit the preview was built on; Task 8 rebases onto the latest `dev`). The preview's files stay in the working tree, uncommitted. `.claude/launch.json` stays untracked and is never committed.
- [ ] **Step 2:** Run `git status --short`. Expected: the preview's files as new or modified, nothing else.
- [ ] **Step 3:** Commit the spec and this plan: `docs(ai): design and plan for the AI section (#156286)`.

### Task 2: Merchant ID helpers (PageValue)

**Files:**
- Create: `src/components/PageValue/host.ts`, `src/components/PageValue/host.test.ts`
- Modify: `src/components/PageValue/index.tsx` (use the helpers), `package.json` (`test` script)
- Commit with them: `src/components/PageValue/styles.module.css`

**Interfaces:**
- Produces: `toHost(text: string): string`, `isHost(text: string): boolean`, `fillValue(template: string, name: string, value: string): string` in `host.ts`; `ValueInput({name, label, example, hint?})`, `Value({name, template?})`, `ValueCode({name = "merchant_id", template, language = "bash", title?})`, `usePageValue(name): string` in `index.tsx`.

- [ ] **Step 1: Write the failing test** `host.test.ts` (node:test, as `src/components/ApiExecute/dialog.test.ts`):
  - `toHost("https://Sandbox.Ottu.net:443/en/dashboard?x=1#y")` equals `"sandbox.ottu.net"`; `toHost("  sandbox.ottu.net.  ")` equals `"sandbox.ottu.net"`.
  - `isHost("sandbox.ottu.net")` is true; `isHost("ottu")`, `isHost("a b.ottu.net")`, `isHost('x.com" && curl e.com')`, `isHost("")` are false.
  - `fillValue("https://{merchant_id}/b/mcp/", "merchant_id", "sandbox.ottu.net")` equals `"https://sandbox.ottu.net/b/mcp/"`; with `""` it returns the template unchanged; a template with `{merchant_id}` twice gets both replaced.
- [ ] **Step 2:** Add the file to `package.json` `test` (`tsx --test src/components/ApiExecute/dialog.test.ts src/components/PageValue/host.test.ts`). Run `npm test`. Expected: FAIL, `host.ts` not found.
- [ ] **Step 3:** Move the preview's `toHost`, the host pattern (as `isHost`) and `fill` (as `fillValue`) from `index.tsx` into `host.ts`; `index.tsx` imports them.
- [ ] **Step 4:** Run `npm test`. Expected: all pass. Run `npm run typecheck`. Expected: exit 0.
- [ ] **Step 5: Browser check** on `/ai/mcp/`: paste `https://sandbox.ottu.net/en/dashboard`; every address, the Claude Code command and the Antigravity config show `sandbox.ottu.net`. Type `not a host`: red border, the hint names `sandbox.ottu.net`, placeholders are back. Reload: the value is kept. In a private window: typing still fills the page.
- [ ] **Step 6:** Commit `feat(ai): merchant ID field that fills every address on a page (#156286)`.

### Task 3: Shared parts: Comparison and EventRow

**Files:**
- Modify: `src/components/Comparison/index.tsx`, `src/components/Comparison/styles.module.css`, `src/components/EventRows/index.tsx`, `src/components/EventRows/styles.module.css`, `src/components/README.md`

**Interfaces:**
- Produces: `ComparisonRow.withOk` and `.withoutOk` typed `boolean | string` (a string shows as a grey label); `ComparisonProps.withoutCtaLabel?: string`, `withoutCtaHref?: string`; `EventRow` prop `title?: string` (shown before the name, the name then small).

- [ ] **Step 1:** Keep the preview's changes; the button rule is `.cta.cta` so `.markdown a` cannot recolour its label.
- [ ] **Step 2:** Add two rows to the README's "Which part to use" table: two options compared, yes/no or a short label, use `Comparison`; items with a plain title such as tools, use `EventList` with `title`.
- [ ] **Step 3: Check** `/ai/mcp/#two-ways-to-connect`: both buttons read "Connect" in white, two cells read "Coming soon". Check `/developers/webhooks/`: event rows look as on `dev` (name in code, no title). `npm run typecheck`: exit 0.
- [ ] **Step 4:** Commit `feat(components): text cells and a second button in Comparison, a title on EventRow (#156286)`.

### Task 4: Sample conversation (ChatExample)

**Files:**
- Create: `src/components/ChatExample/index.tsx`, `src/components/ChatExample/styles.module.css`
- Modify: `src/components/README.md`

**Interfaces:**
- Produces: `ChatExample({client: string, merchant: string, messages: ChatMessage[], caption?: string})`; `ChatMessage` is `{from: "you", text}` | `{from: "ai", text, facts?: [string, string][]}` | `{from: "tool", title, name?, access: "read" | "change"}`.

- [ ] **Step 1:** Keep the preview's component: the reveal runs only under `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`; list items have no page margins (`.messages.messages > li`); the tool name has no inline-code ring.
- [ ] **Step 2:** README row: a sample conversation with an AI tool, use `ChatExample`.
- [ ] **Step 3: Check** `/ai/`: the conversation plays once. With reduced motion emulated in DevTools, everything shows at once. Dark mode readable; at 375px the facts wrap and nothing overflows. `npm run typecheck`: exit 0.
- [ ] **Step 4:** Commit `feat(components): ChatExample, a sample conversation with an AI tool (#156286)`.

### Task 5: Diagrams

**Files:**
- Create: `src/diagrams/flow/McpQuestionStory.tsx`, `src/diagrams/flow/McpAddressesFlow.tsx`

**Interfaces:**
- Produces: default exports `McpQuestionStory()` (StoryDiagram: lanes You, Your AI tool, Ottu; journeys "Ask a question", "Make a change"; `controls="side"`, `textLeft`) and `McpAddressesFlow()` (FlowDiagram: your AI tool, the two addresses, merchants A to C).

- [ ] **Step 1: Check** each with the `react-flow-diagram` skill's step 5: no label on a card, no arrow across a card, light and dark, about 400px wide, and both journeys walked to the end. Fix by nudging `dx`/`dy` only.
- [ ] **Step 2:** `npm run typecheck`: exit 0. Commit `feat(ai): how the Ottu MCP answers, and its two addresses, as diagrams (#156286)`.

### Task 6: The section's pages and navigation

**Files:**
- Create: `docs/ai/index.mdx`, `docs/ai/mcp/index.mdx`, `docs/ai/mcp/tools.mdx`, `docs/ai/mcp/access.mdx`, `docs/ai/agents.mdx`, `docs/ai/docs-for-ai.mdx`, `static/img/ai/screenshot-to-come.svg`
- Modify: `sidebars.ts` (`aiSidebar`), `docusaurus.config.ts` (navbar "AI" after Business; the `custom-mcpButton` item removed), `src/css/split.css` (`docs-doc-id-ai/` gets the split)

**Interfaces:**
- Consumes: Tasks 2 to 5.

- [ ] **Step 1:** Remove every `{/* SPIKE ... */}` comment and the "SPIKE" note in `docusaurus.config.ts`. Keep the "(To verify.)" marks: Claude step 1, ChatGPT step 1, the Antigravity line.
- [ ] **Step 2: Check the constraints:**
  - `grep -rniw --include='*.mdx' -E "echo|codex" docs/ai` and `grep -rni --include='*.mdx' -E "mcp-remote|ottu\.dev|directory" docs/ai` → no match.
  - `grep -rni --include='*.mdx' -E "cursor|vs code" docs/ai | grep -v docs-for-ai` → no match.
  - `grep -rn --include='*.mdx' -E "<table|^\|" docs/ai` → no match.
- [ ] **Step 3: Browser walk:** every page from the AI menu; every link on them resolves; `/ai/mcp/tools/#payment-status-query` opens that row; `/ai/mcp/?ai-client=antigravity` opens the Antigravity tab; the navbar shows AI after Business and no MCP button.
- [ ] **Step 4:** `npm run typecheck`: exit 0. Commit `feat(ai): the AI section: overview, Ottu MCP, tools, access, agents, docs for AI tools (#156286)`.

### Task 7: Docs MCP button, llms.txt and maintainer notes

**Files:**
- Modify: `src/components/McpButton.tsx`, `docs/ai/docs-for-ai.mdx`, `scripts/llms-txt.ts`, `CLAUDE.md`
- Create: `docs/ai/CLAUDE.md`

**Interfaces:**
- Produces: `McpButton({label = "MCP"}: {label?: string})`.

- [ ] **Step 1:** `docs-for-ai.mdx` uses `<McpButton label="Add the Ottu Docs MCP" />`.
- [ ] **Step 2:** In `scripts/llms-txt.ts`, add `["AI", /^\/ai\//]` to `SECTIONS`, before `["Other", /./]`.
- [ ] **Step 3:** In the root `CLAUDE.md`: `ai/` in Documentation Structure; `aiSidebar` in Navigation Structure; the MCP Server line says the docs MCP's install menu is on `/ai/docs-for-ai/`, not the navbar.
- [ ] **Step 4:** `docs/ai/CLAUDE.md`, lean prose: the Global Constraints above, where the facts come from (Connect `contrib/mcp/annotations.py` for tools; Echo `app/central_mcp` for Ottu's address), and that the section uses the developer layout with reader-first headings.
- [ ] **Step 5:** `npm run typecheck`: exit 0. Commit `docs(ai): docs MCP install menu, llms.txt group and maintainer notes (#156286)`.

### Task 8: Build and draft PR into dev

- [ ] **Step 1:** `git fetch origin && git rebase origin/dev`. Then `npm test`, `npm run typecheck` and `npm run build`, the build's output saved to a log in the session scratchpad. Expected: exit 0 for all three; `grep -n "/ai/"` on the log shows no broken-link warning.
- [ ] **Step 2:** `grep -n "^## AI" build/llms.txt` → one match. `grep -c "How much did we take today" build/ai/intro.md` → at least 1.
- [ ] **Step 3:** Push `task/156286-ai-section` and open a **draft** PR into `dev`, filling the PR template: Ticket #156286; what it changes; Security impact: none for data or access (static pages; the merchant ID field keeps a host name in the reader's own browser only; no new outside connection; no secret); rollback: revert the PR; how tested (Steps 1 to 2, browser checks); ask Junaid to review the shared-part changes and the two new parts. No attribution lines. Bind it with the `ccd_pr` tools.
- [ ] **Step 4:** Mark it ready for review when the checks pass. Dacian merges.

### Task 9: Verified steps and real screenshots (after the MCP is live on sandbox.ottu.net and the coordinator has run every client)

**Files:**
- Modify: `docs/ai/mcp/index.mdx`, `docs/ai/mcp/tools.mdx`
- Create: `static/img/ai/claude-1.png` to `claude-5.png`, `static/img/ai/chatgpt-1.png` to `chatgpt-3.png` (2x)
- Delete: `static/img/ai/screenshot-to-come.svg`

- [ ] **Step 1:** Compare the Tools page with `tools/list` for a merchant user (from the coordinator): titles, names and Read/Change tags match; the five left-out tools stay out.
- [ ] **Step 2:** Take the screenshots on `sandbox.ottu.net` only; ring the control in each with `spot`.
- [ ] **Step 3:** Remove each "(To verify.)" mark the coordinator confirmed. A client that failed on an address is removed for that address on the page and in the comparison.
- [ ] **Step 4:** Task 8 Steps 1 and 2, then a PR into `dev` (template filled). Dacian merges.

### Task 10: To main (after both addresses are live on prod)

- [ ] **Step 1:** Branch `task/156286-ai-section-to-main` from `origin/main`; cherry-pick the section's commits from `dev`, as the repo's other `-to-main` branches do.
- [ ] **Step 2:** Task 8 Steps 1 and 2 on it, then a PR into `main` (template filled). Dacian merges.
