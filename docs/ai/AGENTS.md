# AI section rules

Supplements the root `AGENTS.md`. The section documents the Ottu MCP (the Connect MCP for merchants), agents, and the Ottu Docs MCP. Design: `docs/superpowers/specs/2026-12-04-ai-section-design.md`.

## What the pages may say (Dacian, 2026-12-04)

- **Clients:** only ChatGPT (web and desktop app), Claude (claude.ai and Claude Desktop), Claude Code, Codex CLI (there is no separate Codex app: the ChatGPT desktop app is one app, and it uses the Ottu plugin added on chatgpt.com; Dacian, 2026-12-08) and Google Antigravity (the app and the CLI, `agy`) are named on Ottu MCP pages, each with step-by-step setup (Dacian's update of 2026-12-04, through the "ottu mcp" coordinator). Never Gemini CLI (retired), and no Gemini in sample chats: it can't connect. Codex CLI and Antigravity use the merchant address only. ChatGPT and Claude need their own-client option (User-Defined OAuth Client, Your own OAuth client) with `connect-mcp`: their default automatic registration does not work with the merchant address. No other client and no bridge such as mcp-remote. Anything else: "ask Ottu support to review it". The Ottu Docs MCP page (`/ai/docs-mcp/`) may name coding tools (Cursor, VS Code), because the docs MCP is public and needs no sign-in.
- **Addresses:** your merchant address `https://{merchant_id}/b/mcp/` (the merchant ID is the merchant's Ottu domain; OAuth client ID `connect-mcp`, no secret) and Ottu's address `https://mcp.ottu.com/mcp`. Antigravity uses the merchant address only.
- **One sign-in, the user's own permissions** (Dacian, 2026-12-05): no read-only default, no "allow changes" step and no scopes to pick. The AI tool can do what the signed-in dashboard user can do, and nothing more; a refused action comes back as a permission error. Ottu's address still only reads. Each AI tool may still ask before it runs a tool.
- **Coming soon,** and only these: changes through Ottu's address, several merchants in one connection, Ottu's own agents Ottu Assist (in the dashboard) and Ottu Launchpad (for businesses new to Ottu), on the merchant's own OpenAI or Anthropic API key (Dacian, 2026-12-08: the main agents only, no sub-agents, not the subscription agent), Ottu's assistant on WhatsApp (as a preview), A2A. Every Ottu merchant has the Ottu MCP, free.
- **Never:** "Echo" or any internal service name, a `*.ottu.dev` host, the Claude, ChatGPT or Google directory listings before Ottu is listed. Example hosts are `sandbox.ottu.net` and `{merchant_id}` only.

## Where the facts come from

Tools, titles and Read/Change: Connect `contrib/mcp/annotations.py` and `contrib/mcp/toolsets/`. Sign-in, scopes and consent wording: Connect `contrib/mcp/auth/` and `contrib/keycloak/realm_template/template.py`. Ottu's address: Echo `app/central_mcp/`. Ottu's own agents: Echo `agentic/agent_factory.py` and `agentic/capabilities.py`; the own-key setting: Echo `app/domains/merchant/models.py`. Re-check them before changing a page: the Tools page lists 14 read and 5 change tools (health and message providers added on Dacian's word, 2026-12-09). It leaves out `get_my_access` (empty for a merchant user), the old `pg` names and the staff-only connector setup tools. "Staff only" in the health and message-provider descriptions means the merchant's own superusers and staff-status users (`services/access.require_staff`), not Ottu staff.

## Screenshots

- Setup screenshots come from a real run of each AI tool against a dev merchant, signed in as a test merchant user, never an Ottu staff user: staff see extra tools.
- The pictures show `sandbox.ottu.net`: replace the dev host in terminal text, crop or cover it elsewhere.
- Terminal shots: a 68-column terminal, rendered as the docs' charcoal panel at 2x, without the prompt's path or the window frame.
- Never show personal chats, usage limits, other accounts, a QR code or a one-time-code secret.

## Layout

Developer layout (55/45 split from `src/css/split.css`, no right-hand contents column, React Flow diagrams, calm pages) with headings written for business readers too. Shared parts only (`src/components/README.md`); the section's own are `ChatExample` (a look per AI tool), `PageValue` and `PromptList`. Every page carries `agent_prompt` (`ottu-mcp`, or `docs-mcp` on the Ottu Docs MCP page) for the AutoPay-style "Build with AI" header (Dacian's review, 2026-12-08).
