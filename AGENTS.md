# Agent instructions for the Ottu documentation

For every coding agent: Claude Code, Codex, Cursor, Antigravity, Copilot. Folders with rules of their own have their own `AGENTS.md`; read it before you work there:

| Folder | Its `AGENTS.md` covers |
|---|---|
| `docs/developers/` | Developer pages: page template, Live Demo, "What your customer sees", Step-by-Step, review rules |
| `docs/developers/payments/checkout-sdk/` | The Checkout SDK platform pages |
| `docs/business/` | Business pages |
| `docs/ai/` | The AI section: Ottu MCP, agents, Ottu Docs MCP |
| `mcp-server/` | The docs backend, the live demos' merchant config, local demo setup |
| `src/theme/` | Swizzled OpenAPI Schema components and their deep links |
| `src/css/` | Colours |
| `src/diagrams/` | Diagrams of every kind, Mermaid in pages included |

**Instruction files.** Rules live only in `AGENTS.md` files, which every agent reads; Claude Code (v2.1.277 or later) reads them natively: the root one at start, a folder's when it opens a file there. Never add a `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` to the repo: any of them makes Claude Code skip every `AGENTS.md` (`npm test` checks). Keep these files lean prose plus pointers, without long code blocks.

## Project

Ottu is a payment processing platform. This repository is its official public documentation (a public GitHub repo), for two audiences:

- **Developers:** API integration, SDKs, webhooks, payment operations, tokenization.
- **Business users:** dashboard setup, payment management, merchant workflows.

Docusaurus 3 with TypeScript, npm (not yarn), CSS modules and SCSS. Content follows a Stripe-like structure by business capability, not by API endpoint. Plugins that shape the work:

- `docusaurus-plugin-openapi-docs` and its theme: the interactive API reference, generated from the enriched OpenAPI spec.
- `docusaurus-plugin-mcp-server`: the docs as an MCP server for AI tools (the Ottu Docs MCP; setup on `/ai/docs-mcp/`, not in the navbar). Sections are filtered with `excludeRoutes`.
- `@easyops-cn/docusaurus-search-local`: local search, indexed at build time.
- `@docusaurus/theme-mermaid` (`markdown.mermaid: true`).

## Documentation philosophy

- **Domain-structured:** by business domain (Payments, Operations, Cards & Tokenization, Webhooks), the way developers think about their problem.
- **Self-contained pages:** each page gives full context. Never "as described above"; repeat critical context with a link. A reader landing from a search engine must understand the page alone.
- **Progressive disclosure:** lead with the common case; advanced options, edge cases and deep configuration go in collapsible `<details>`.
- **Cross-referenced:** every mention of a payment concept, endpoint, error code or webhook event links to its page, in the body text, not only in a Related list. Add hints and admonitions pointing to related features.
- **Code-first for developers:** a complete runnable example first, then what it does and why. Developer pages follow `docs/developers/AGENTS.md` where it differs.
- **Feature-benefit for business users:** what the feature does for their business, dashboard-first, no code (`docs/business/AGENTS.md`).

## Writing standards

- Every page ends with "What's Next?" or "Related": the logical next steps and 3–5 related topics.
- Admonitions: `:::note` supplementary, `:::tip` best practice or a guided next feature ("Want to save the card? See Tokenization"), `:::warning` gotchas that break things, `:::danger` security risks, data loss, irreversible actions.
- No jargon without definition: the first use of a payment term (MID, PG, tokenization, PCI DSS) links to the glossary.
- Code examples are copy-paste ready against the sandbox with only an API key to substitute, include the auth header, and link to Authentication.
- **Demo `merchant_id`:** Checkout SDK samples use `ksa.ottu.dev` (canonical: `docs/developers/payments/checkout-sdk/web.mdx`).
- **API base URLs:** never hardcode `https://ksa.ottu.dev` in a fenced block. Import `OTTU_CONNECT_BASE_URL` from `@site/src/constants/api` and render the sample with `<CodeBlock>` template literals (`OTTU_DEV_BASE_URL` is a deprecated alias). Canonical: `docs/developers/payments/wallet/index.mdx`.
- **Code tabs:** `<Tabs groupId="language">` in the order cURL, Python, Node.js, PHP.
- **Words:** **connector** for what links a merchant to a payment provider, **payment provider** for the bank or processor (never "payment gateway", "gateway" or "PG"). **Payment Status Query (PSQ)** at the first mention on a page, **PSQ** after (never "inquiry"). API field, endpoint, tool and permission names keep their real names (`pg_codes`, `/inquiry/`, `payment.inquiry`) until Connect renames them, and so do product names (Mastercard Payment Gateway Services, Ottu PG) and dashboard labels quoted as the screen shows them. Ticket #161248.
- **Developer pages:** a minimal working example first, common errors right after, links to the interactive API reference for each endpoint. Each major feature reaches a working call fast, in its Live Demo or Step-by-Step; there is no separate Quickstart page and no title carries a time ("5 minutes").

## Page template (where it fits)

Overview, Use cases, Quick implementation, Detailed guide, API reference (inline or the generated page), Error handling, Best practices, What's Next / Related. Developer pages use the stricter template in `docs/developers/AGENTS.md`.

## Where things are

- `docs/overview/` about Ottu, architecture, changelog. `docs/developers/` API docs, SDKs, webhooks, operations; `docs/developers/apis/` is generated, never edit it. `docs/business/` dashboard guides. `docs/ai/` the AI section. `docs/glossary/`, `docs/resources/`.
- `src/components/` React components (catalogue: `src/components/README.md`), `src/theme/` swizzled theme components, `src/utils/` utilities, `src/css/` styles (`colors.css`, `custom.css`), `static/` assets.
- `.scratch/` (gitignored, not deployed): plans, analysis and design exploration.

## API reference pipeline

Fetch, enrich, generate (full docs: `scripts/README.md`):

- The raw spec `static/Ottu_API.yaml` is fetched from Ottu core (`/schema/public`) and committed; sources are in `static/api-sources.yaml`.
- Overlays in `static/api-enrichments/` add permissions, better descriptions and links: `operations/` one file per tag (matched by `operationId`), `schemas/`, `_shared/`, `_variables.yaml` (template variables such as `{{apiBaseUrl}}`).
- Output: `static/Ottu_API_enriched.yaml` (gitignored) and `docs/developers/apis/`. Never edit either by hand. Deep links into schema fields: `src/theme/AGENTS.md`.

## Commands

- `npm install`; `npm start` (dev server, :3000); `npm run build`; `npm run serve` (the built site)
- `npm test`: the tsx test suite, files listed in `package.json`
- `npm run typecheck`
- `npm run webhook` / `npm run webhook:local`: the docs backend on :8090 (`mcp-server/AGENTS.md`)
- API reference: `npm run fetch-api` (download), `npm run enrich-api`, `npm run gen-api` (enrich and regenerate), `npm run update-api` (all of it)

## Branches and deploy

DigitalOcean App Platform: `main` → docs.ottu.com, `dev` → docs.ottu.dev. Base URL `/`. Semantic commit messages; test the build locally before pushing.

## Navigation

All sidebars are in `sidebars.ts`: `mainSidebar` (overview, glossary, resources), `developerSidebar` (collapsible categories, method badges, `customProps.targetHref` for in-page links), `businessSidebar`, `aiSidebar` (after Business in the navbar). The API reference is `{type: 'autogenerated', dirName: 'developers/apis'}`.

Two sub-menu patterns; choose one per feature, because mixing them gave the inconsistent look of ticket #153887:

- **A, anchor sub-menu**, when one long page tells the whole story: the category links the page (`link: {type: 'doc'}`) and each child is `type: 'link'` to an anchor on it. Examples: `developers/payments/checkout-api`, `developers/payments/payment-methods`, `business/wallet`. Every hash must equal a heading id on that page (Docusaurus slugs the heading: lower case, hyphens, no punctuation; `## Why use Wallet` → `#why-use-wallet`), or the scroll silently breaks. Use `##` headings; `###` entries bloat the menu. The links create no routes.
- **B, multi-page category**, when each child deserves its own page: children are `type: 'doc'`. Example: `developers/payments/checkout-sdk`, one page per platform.
- The tree guide (the bar on the left of the active path) comes from nesting depth. `developerSidebar` and `businessSidebar` wrap everything in a top-level category for that reason: don't flatten them.

## Quality

- `npm run build`, `npm run typecheck` and `npm test` pass. `onBrokenLinks` is `warn` for now (the goal is `throw`): add no broken link or anchor.
- TypeScript strict. Everything works offline, with no external service needed for core functionality.
- No blog content, no local settings in the repo.

## Colours and diagrams

- Every colour is a job in `src/css/colors.css`, the new.ottu.com palette: use the variable for the job, never a hex, and no dark-mode colour rules in components. Before writing any colour, read `src/css/AGENTS.md`.
- Diagrams: React Flow when the reader interacts, inline SVG for a static picture, Mermaid only as a draft. Before adding or changing any diagram, read `src/diagrams/AGENTS.md`.

## Payment domain

- **Merchant:** the business integrating with Ottu. Calls the server-side APIs (Checkout, User Cards, Auto-Debit, Operations), creates payment sessions, receives webhooks, starts refunds and auto-debit charges. The main audience of the developer docs.
- **Customer:** the person paying. Uses only the checkout UI (Checkout SDK, hosted page, the payment provider's page): enters the card, authenticates (3DS), sees the result. **Never calls Ottu's API.**
- **Ottu:** the platform. APIs, SDKs, hosted checkout, webhooks; sits between the merchant and the payment provider.
- **Payment provider:** the bank or processor behind it (KNET, MPGS, Cybersource).
- **Connector:** links a merchant to a payment provider. Set up by Ottu staff; the merchant gets connector codes, which API calls pass as `pg_codes`.
- **Microservices (AutoPay, Wallet, …) are never actors.** Name one only as the feature ("AutoPay subscriptions"); whatever charges, emails or hosts is Ottu. Diagrams never draw a microservice as its own lane or box.

Every payment follows this flow; always get it right:

1. Merchant → Ottu API: creates a session (for example with the Checkout API).
2. Ottu → merchant: `session_id`, `checkout_url` and/or SDK initialization data.
3. Merchant → customer: shows the checkout (SDK embed, redirect or link).
4. Customer → Ottu: enters the card, authenticates.
5. Ottu → payment provider, through the merchant's connector.
6. Ottu → merchant: the result to `webhook_url`.
7. Ottu → customer: redirect to `redirect_url`.

The merchant always calls the API; the customer only uses the UI. Never show a customer calling an endpoint.

## Agent skills and recipes

Written for Claude Code, readable by any agent:

- Skills: `.claude/skills/svg-diagram/SKILL.md`, `.claude/skills/docusaurus/SKILL.md`. The `react-flow-diagram` skill is shared from the team toolbox repo (`ottuco/toolbox`, `skills/`); link it as its README says.
- Recipes: `.claude/commands/add-gateway.md`, `add-message-provider.md`, `code-blocks.md`.
