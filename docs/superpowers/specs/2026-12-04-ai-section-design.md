# AI section of the public docs: design

For Dacian's approval, 2026-12-04. Decisions carry who made them and when; "my call" marks what I settled myself, for him to check. A working preview of every page is committed on branch `claude/interesting-clarke-8be8f1` of `ottuco/docs` (local only, not pushed, based on `dev` at `026d02d`).

## Why

Merchants already ask Claude and ChatGPT about their business. The Ottu MCP lets those tools read a merchant's own payments with the merchant's own sign-in and permissions, and Ottu's address (`mcp.ottu.com`) is what Ottu will submit to the AI app directories. The docs must make it easy to start, show every tool, be honest about what an AI may do, and show that Ottu is ahead in the region: none of the Gulf players checked (Tap, Moyasar, HyperPay, PayTabs, MyFatoorah, Telr, Network International, Amazon Payment Services) documents an official MCP; most stop at `llms.txt`.

## Review of 2026-12-08 (Dacian's video)

Navbar "AI & Agents" with a sparkle; a "Connect your AI tool" sidebar link; chat examples that look like Claude, ChatGPT and a terminal, with tabs on the AI page; the AutoPay two-column layout and "Build with AI" header on every page; a merchant address card in place of the bare field; copyable sample questions; ChatGPT desktop app steps in the ChatGPT tab (there is no separate Codex app: Codex is the CLI); Ottu Assist and Ottu Launchpad on the Agents page; "Docs for AI tools" renamed the Ottu Docs MCP (`/ai/docs-mcp/`), with tabs per AI tool instead of the plugin's install menu. Plan: `~/.claude/plans/recursive-brewing-whisper-of-183df561-8d25-47aa-87f0-7bb2ce04ed11.md`.

## Goals, non-goals, anti-goals

- **Goals:** a new top-level **AI** section after Business, for business users and developers alike (Dacian); connect a supported AI tool in a minute; list every tool, and say how to ask for a new one; compare the two addresses; say it is free and on every merchant; agents, including Ottu's own as coming soon.
- **Non-goals:** Ottu staff access (the staff MCP, `/ottu`, Evola); Arabic pages (the site is English only, `i18n.locales: ["en"]`); the directory listings themselves.
- **Anti-goals:** presenting as live what does not exist; naming a client Ottu does not support; dev hosts or internal names (never "Echo", never a microservice as an actor, per `CLAUDE.md`); a section that looks empty or a wall of text.

## Facts the pages rest on (checked 2026-12-04)

- **Your merchant address,** `https://{merchant_id}/b/mcp/`, where the merchant ID is the merchant's Ottu domain (Dacian). Connect, `feature/160064`, live with go-live #161253. OAuth on the merchant's own realm, public client `connect-mcp` with no secret; read-only until the person allows "Make changes in your Ottu dashboard" on the consent screen; every tool follows the user's dashboard permissions; also accepts `Authorization: Api-Key {key}`, which is not limited to reading. Sessions last 7 days unused, 14 at most.
- **Ottu's address,** `https://mcp.ottu.com/mcp` (Echo `app/central_mcp`): one address for every merchant; the person types the merchant ID at sign-in; one connection reaches one merchant; several merchants in one connection is coming soon (Dacian). Not on prod yet (`CENTRAL_MCP_HOST = None`) and read-only on prod (`CENTRAL_MCP_WRITE_ENABLED = False`). It is the address Ottu submits to the directories (Dacian).
- **Supported clients, updated** (Dacian, 2026-12-04, later, through the coordinator): six tools, each with step-by-step setup: ChatGPT (web and desktop app), Claude (claude.ai and Claude Desktop), Claude Code, Codex CLI, the Google Antigravity app and the Antigravity CLI (`agy`); never Gemini CLI. Codex CLI and Antigravity on the merchant address only. ChatGPT, Claude and Claude Code passed on dev; Codex CLI and Antigravity keep "(To verify.)" until the coordinator's run.
- **Supported clients** (Dacian, 2026-12-04, through the "ottu mcp" coordinator): ChatGPT, Claude (claude.ai and Claude Desktop, one connector flow), Claude Code and Google Antigravity. The docs name no other client and no bridge such as mcp-remote. Another client, or a merchant's own agent, goes to Ottu support (CSD) for review. Antigravity connects to the merchant address only: `~/.gemini/config/mcp_config.json` with `serverUrl` and `"oauth": {"clientId": "connect-mcp"}`, then Customizations, Installed, MCP Servers, Authenticate (https://antigravity.google/docs/mcp/); its callbacks are being added to `connect-mcp`, and the coordinator tests it on dev.
- **Tools** (`contrib/mcp/annotations.py`, new names only): the page lists 12 read and 5 change tools. Three more read tools are no use to a merchant and two are staff-only; all five are left out.
- **Availability:** every Ottu merchant has the Ottu MCP at launch, at no cost (Dacian, 2026-12-04).
- **Not built yet:** Ottu's own agents for merchants, Ottu's assistant on WhatsApp, A2A. The docs show all three as coming soon, WhatsApp as a preview (Dacian, 2026-12-04).

## How others do it

Stripe: one hub, "Agents and AI", remote MCP, OAuth for people and agent keys for autonomous agents, a human-confirmation badge on risky tools, tools grouped by resource, per-client tabs. Checkout.com: "AI tooling for developers", dashboard sign-in with dashboard permissions (our model), 13 tools in two groups, a Claude directory connector. Adyen: a local alpha with an API key. Nobody runs a docs MCP beside a product MCP under two clear names; we do.

## Approaches

- **A. Pages under Developers and under Business:** rejected by Dacian ("a new section after the business").
- **B. One long page:** the easiest to keep current, but the tool list and the steps per client make it a wall.
- **C. A small section of six pages:** one job per page, nothing empty. Chosen (my call, shown in the preview).

## The section

Navbar: Overview, Developers, Business, **AI**. The top-bar "MCP" button, which installs the docs MCP, goes; its install menu moves to "Docs for AI tools" (my call, answering Dacian's "find a different way").

| Menu | Page | Holds |
|---|---|---|
| AI | `/ai/`, "AI & Agents" | a sample conversation as the hero; four use cases; one line on what is coming; the "how the Ottu MCP answers you" story diagram; free; FAQ |
| Ottu MCP | `/ai/mcp/` | the two addresses (diagram and comparison); the merchant ID field; steps for Claude, ChatGPT, Claude Code and Antigravity; "ask Ottu support to review any other"; what to ask first; FAQ |
| Tools | `/ai/mcp/tools/` | every tool, grouped, tagged Read or Change, with what to ask and what it needs, and an example conversation beside it; "need a tool? tell Ottu support" |
| Access & safety | `/ai/mcp/access/` | what the AI tool can do (the signed-in user's own dashboard permissions; no read-only split since Dacian's 2026-12-05 decision), API keys for reviewed agents, staying in control, disconnecting |
| Agents | `/ai/agents/` | an agent working through a task; the supported clients as agents; your own agent through a review; coming soon: Ottu's assistant in the dashboard and on WhatsApp, A2A |
| Docs for AI tools | `/ai/docs-for-ai/` | Ottu Docs MCP, `llms.txt`, Markdown pages, integration prompts |

**Names** (my call): "AI & Agents", "Ottu MCP", "Ottu Docs MCP", "your merchant address", "Ottu's address", "merchant ID". The site capitalises every word of a page title, so titles use "&" rather than "and".

**Layout** (my call): the developer layout (55/45 split, no right-hand contents column, React Flow diagrams, calm pages, no tables except the comparison grid), with headings written for the reader rather than the developer six, because business users read this section too.

**Parts.** Reused: TextBeside, UseCases, StoryDiagram, FlowDiagram, StepShow, EventList, Comparison, Beside, ReferenceAside, FAQ. Changed, generic and backward compatible: Comparison takes a text cell ("Coming soon") and a second button, and its button label no longer turns blue on blue; EventRow takes a plain `title` before its name. New, generic: `ChatExample` (a sample conversation, which plays once on load) and `PageValue` (the reader types their merchant ID once and every address and command fills in; kept in that browser only; only a host name is accepted). Both new parts and both changes go to Junaid for review, as the components rule asks.

**Directory listings** (my call): the docs say nothing about the Claude, ChatGPT or Google directories until Ottu is listed.

**"Coming soon" items:** changes through Ottu's address, several merchants in one connection, Ottu's assistant in the dashboard, Ottu's assistant on WhatsApp (preview), A2A. A coming-soon card leads to Ottu support.

## Left to the builder

- Final copy, inside the rules in `CLAUDE.md` and `docs/developers/CLAUDE.md`, and the facts above.
- Remove the "SPIKE" comments and the "to verify" marks once each is verified.
- Give `McpButton` a label, so "Docs for AI tools" can say "Add the Ottu Docs MCP".
- Add an AI group to `scripts/llms-txt.ts`.

**Docs MCP clients** (my call): the "name no other client" rule covers the Ottu MCP. The Ottu Docs MCP is public and needs no sign-in, so "Docs for AI tools" keeps its install menu for coding tools such as Cursor and VS Code.

## Before publishing

- **Tools:** run `tools/list` as a merchant user on dev. The titles, names and Read/Change tags on the Tools page match it; the five tools left out (above) stay out.
- **Clients:** walk each supported client on each address it supports, on dev, with the coordinator ("ottu mcp" session), which has run them there; Dacian signs off. A client that cannot use an address (for example, ChatGPT refusing a typed client ID) is dropped for that address on the page. Antigravity waits for the coordinator's test.
- **Screenshots:** taken on `sandbox.ottu.net` once the MCP is live there; the docs show only that host.
- **Checks:** `npm run typecheck` and `npm run build`.
- **Delivery** (my call, following "merge to dev, review there"): a first pull request into `dev` (docs.ottu.dev), opened as a draft, with placeholder screenshots and the "to verify" marks, merged by Dacian; a second one with the real screenshots and verified steps before anything reaches `main`. Ticket: #156286, to confirm.
- **Go-live on docs.ottu.com** (Dacian, 2026-12-04): once both addresses are live on prod, `mcp.ottu.com` included; every service is planned for prod the week of 2026-12-07. So `main` never shows Ottu's address before it works, and the AI section needs no switch to hide it.

## Found on the way (Connect and Echo, not docs)

- The consent screen's read text still says "gateways" (`mcpReadConsentText`).
- `get_my_access` returns nothing useful to a merchant; `get_server_health_status` and `get_message_providers` say "Staff only" but are not marked staff in the tool table.
- Ottu's address has no Antigravity entry (Echo `app/central_mcp/clients.py`), and Codex is registered there but not named in the docs. The coordinator has put both to Dacian; Echo stays as it is.
