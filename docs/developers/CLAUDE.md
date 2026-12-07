# Developer Documentation Instructions

Context-specific guidance for the developer documentation section. Supplements the root `CLAUDE.md`.

## Audience

- **Primary**: Software developers integrating Ottu's payment APIs and SDKs
- **Secondary**: Technical product managers evaluating Ottu's capabilities
- **Assumed knowledge**: HTTP/REST basics, JSON, at least one programming language
- **NOT assumed**: Payment domain expertise — always link to the glossary on first use of domain terms

## Writing Style: Stripe-Inspired Developer Docs

- **Code-first where there is a sandbox flow**: the Live Demo is the quickstart where one exists; otherwise start with a minimal working example showing the happy path
- **Multi-language tabs**: Use Docusaurus `<Tabs>` with `groupId="language"` in this order: cURL, Python, Node.js, PHP
- **Errors after the happy path**: show common error responses and how to handle them, in the Live Demo, the Step-by-Step or the API Reference, wherever the happy path lives
- **Copy-paste ready**: Every code snippet must work against the sandbox environment with only an API key substitution
- **Fast to a working call**: the Live Demo (or, without one, Step-by-Step) should get developers from zero to a working call quickly
- **Interactive**: Reference the auto-generated API docs at `apis/` for try-it-out exploration; link to specific endpoints using deep-link anchors
- **Self-contained**: Each page provides full context. Include authentication setup, prerequisites, and essential context inline — don't redirect the reader elsewhere for critical information

## Directory Map

```
docs/developers/
├── index.md                        # Developer hub landing page (Key Concepts + Integration Paths)
├── invoices.mdx                    # Invoice creation and management
├── notifications.mdx               # SMS/email notification API
├── operations.mdx                  # Operations (current, v3): refund, capture, void, cancel, expire, delete
├── operations/v2.md                # Operations v2 (obsolete): unlisted, not in the menu, excluded from the docs MCP
├── reports.mdx                     # Transaction report listing and download
│
├── getting-started/
│   ├── index.md                    # Getting started overview — setup, first API call
│   ├── authentication.md           # API keys, basic auth, public key setup
│   └── api-fundamentals.md         # Request/response format, currencies, pagination
│
├── payments/
│   ├── index.md                    # Payments overview (EMPTY — needs content)
│   ├── checkout-api.mdx            # Core: create/retrieve/update payment transactions
│   ├── checkout-sdk/               # Drop-in SDK for web and mobile (split by platform)
│   │   ├── index.md                # Overview and shared SDK flow diagrams
│   │   ├── web.mdx                 # JavaScript/Web SDK
│   │   ├── ios.md                  # iOS Swift SDK
│   │   ├── android.md              # Android Kotlin SDK
│   │   └── flutter.md              # Flutter SDK
│   ├── payment-methods.md          # Discovering available payment methods via pg_codes
│   ├── native-payments.md          # Apple Pay, Google Pay direct payments
│   ├── psq.mdx                     # Payment Status Query (current, v3)
│   ├── psq/v2.mdx                  # Payment Status Query v2 (obsolete): unlisted, not in the menu, excluded from the docs MCP
│   └── sandbox.mdx                 # Sandbox environment, test cards per gateway
│
├── cards-and-tokens/
│   ├── index.md                    # Section overview — save, manage, charge saved cards
│   ├── tokenization.mdx            # How to save cards (with/without payment)
│   ├── user-cards.mdx              # List/delete saved customer cards
│   └── recurring-payments.mdx      # Auto-debit, CIT/MIT, agreement setup, recurring billing
│
├── webhooks/
│   ├── index.mdx                   # The one Webhooks page: When to Use, Setup, Guide (step-by-step, delivery and retries,
│   │                               #   reconciliation, testing, troubleshooting), API Reference (the event object, every event)
│   ├── pg-params.md                # The normalized gateway fields (connector.params); listed under Reference
│   ├── verify-signatures.md        # The Ottu-Signature header, code in eight languages, test vectors, Sign API; under Reference
│   ├── migrate-to-v3.md            # For an integration on the old webhooks: steps and field map (in the Webhooks menu; also linked from What's Next and the old docs)
│   ├── legacy.mdx                  # Target of the "Looking for the old docs?" note (not in the menu)
│   ├── payment-events.mdx          # OLD (format 2) payment webhook body, obsolete note on top
│   ├── operation-events.md         # OLD (format 2) operation webhook body, obsolete note on top
│   └── _*.mdx                      # Code samples shared between pages (partials, not routed)
│
├── reference/
│   ├── v3-errors.mdx               # Error Reference (/errors): the current error format and every code
│   ├── error-codes.md              # Error Codes (legacy): unlisted, not in the menu; reached from the /errors old-docs note
│   ├── payment-states.mdx          # Payment state machine, attempt states, v3 names
│   └── glossary.md                 # Developer glossary (EMPTY — needs content)
│
└── apis/                           # Auto-generated from OpenAPI spec — DO NOT EDIT
    ├── sidebar.ts                  # API sidebar configuration
    ├── ottu-api.info.mdx           # API introduction page
    └── *.api.mdx                   # One file per endpoint (~43 endpoints)
```

## Page Template

Standard structure for developer API/feature pages. **Section order is fixed** — skip sections that don't apply, but never reorder them:

```
# Page Title

[Overview paragraph — what this is and why you need it; a section hub opens with three short steps]

[One "Looking for the old docs?" note, only when the section has an older version]

## When to Use                    ← scenarios / bullet list of when this feature applies

## Setup                          ← (optional) prerequisites, requirements, checklist

## Guide                          ← ALL walkthrough content lives here
  ### Workflow                    ← mermaid diagram + brief explanation of each step
  ### Live Demo                   ← required when the feature has a sandbox flow; before written reference
  ### What your customer sees     ← required for customer-facing features (screenshots/captures, link to the business page)
  ### Step-by-Step                ← only where the Live Demo + API Reference don't cover it
  ### Use Cases                   ← (optional) specific scenarios, provider-specific details

## API Reference                  ← interactive schema via <ApiDocEmbed> (or <ApiReference>), always with this H2 heading
  <ApiDocEmbed path="..." />

## Best Practices                 ← (optional) caching, error handling, performance tips

## FAQ

## What's Next?
```

### Key Rules

- **"Guide" is the single walkthrough section** — all tutorial content goes here. No standalone "How it Works", "Integration Flows", "Quick Start", or "Provider Setup" at H2 level. Use these canonical `###` subsections within Guide:
  - `### Workflow` — mermaid diagram showing the flow + brief explanation of each step
  - `### Live Demo` — **required when the feature has a sandbox flow**; an interactive demo component, placed before the written reference so users experience the flow first
  - `### What your customer sees` — **required for customer-facing features**; captures of what the payer sees, linking to the business page
  - `### Step-by-Step` — numbered instructions with code examples, **only where the Live Demo and the API Reference don't cover it**
  - `### Use Cases` — (optional) specific scenarios, provider-specific details
- **"API Reference" always has an H2 heading** — never use bare `<ApiDocEmbed>` with `---` separators. If a page covers multiple related endpoints, use `<Tabs>` wrapping multiple `<ApiDocEmbed>` components. For unified endpoints with a discriminator parameter (e.g., `operation` = refund/capture/void), use tabs with per-tab example payloads above a shared `<ApiDocEmbed>`.
- **Stripe-style reference (`<ApiReference>`)** — `src/components/ApiReference/` renders one endpoint from its generated page's OpenAPI data: fields on the left (path / query parameters, headers, request body, response; nested fields fold under "Show child attributes") and a sticky right column, whose response selector has every status with its example (so there is no separate list of other responses). `api` can be the slug of any generated page in `docs/developers/apis/`: the remark plugin `src/remark/apiReferenceData.ts` makes the doc import that page's operation and title (through `src/remark/apiOperationLoader.cjs`) and pass them to the component, so a field added to the OpenAPI schema shows up after `npm run gen-api` with no code change (the doc rebuilds when its generated pages change, `npm start` included), and the page carries only the endpoints it shows. This works in docs MDX (the plugin is registered on the docs preset); a page in `src/pages/` would need the plugin added there too.
  - **Fields only (any endpoint):** `<ApiReference api="<slug>" />`. The right column shows the documented response examples (none: the fields take the whole width). No code to write. Its anchors start with `{api}-api`, so show each `api` without Run once per page.
  - **With Run:** `<ApiReference api="<slug>" scenario="<name>" run="<endpoint>" />` adds the request (cURL / Python / Node.js / PHP), Run on the sandbox and the live response. `scenario` and `run` name an endpoint of a scenario in `src/components/ApiExecute/scenarios/` (both or neither; an unknown one fails the build). The run panel (`ApiExecuteInner.tsx`) is generic; a scenario (`scenario.ts` has the contract) holds what the schema can't give: the setup steps a call needs (a gateway, a subscription), each endpoint's hand-written request, the state the calls share, what to update or clean up after a call, and an optional bar above the tabs. To run another API, write `scenarios/<name>/index.ts` and list it in `scenarios/index.ts`. AutoPay (`scenarios/autopay/`) is the example: `<ApiExecuteGroup scenario="autopay">` around `<Tabs groupId="autopay-api" queryString>`, one `<ApiReference api="autopay-subscription-detail" scenario="autopay" run="retrieve" tabGroup="autopay-api" />` per tab.
  - **Object section:** `object={{ id, title, intro, primary }}` shows only the object an endpoint returns (AutoPay's "The Subscription object"). `primary` lists the attributes shown first, in that order (not the schema's); the rest fold under "Show N more attributes", Stripe style, and a link to a folded field opens the fold. The right panel carries the object's title and one example, with no picker and no status code. A name the response does not have, or an empty list, fails the build.
  - **Page text about one operation** goes inside the reference, `<ApiReference …>text</ApiReference>`, not before it: it shows under the method and path, where every other operation has its description, so all operations share one layout.
  - `tabGroup` lets a deep link to a field open its tab, so each `<TabItem value>` must equal its `run` (or its `api` when there is no `run`).
  - **Operations as chips:** give the `<Tabs>` around the references `className="api-chips"` and each `<TabItem>` a label that says what the call does ("Retrieve a subscription") and `attributes={{"data-method": "GET"}}`: the tabs become wrapping chips with a method badge (CSS in `src/css/openapi.css`).
  - **Shortcut box:** wrap the page's opening text (right under the title) in `<ApiShortcuts>` (`src/components/ApiReference/Shortcuts.tsx`): the box fills the right half beside it, as at the top of https://docs.stripe.com/api/payment_intents (below 1200px it sits above the text), with every endpoint of the page one per row (each links to its section and opens its tab) and, with `events`, the webhook events, one short line each. Both tabs have the same height and scroll inside; a page with only events shows only that tab. Each event links to its own entry (a subscription event to its heading on the page, a payment event to `/developers/webhooks/#payment-…`); events with a `group` are listed under it. The endpoints are filled in by `src/remark/apiReferenceData.ts` from the page's `<ApiReference>`s, labelled like their `<TabItem>`s: never list them by hand. AutoPay's events are in `src/data/autopay-webhook-events.ts`.
  - **One split, 55 / 45:** every two-column section of a developer page has the same split, set once in `src/css/split.css` (`--doc-split`, `--doc-split-gap`): a page needs no CSS of its own. **One exception, 40 / 60:** a story diagram beside short text, such as the AutoPay Workflow steps, uses `<TextBeside wideVisual>`. A three-lane story needs about 630px, more than 45% gives on most screens, and `<Beside wideVisual>` keeps 55 / 45, so the lanes would scroll sideways. It sits side by side from 1560px; narrower, the text comes first and the diagram follows at full width. Do not use it for anything else. `<ReferenceAside>` and `<TextBeside>` (both built on `src/components/SplitColumns/`), `<Beside>`, `<StepShow>` and `<ApiReference>` read it. In a `SplitColumns` section the shorter column stays in view and follows the reader both ways, even when it is taller than the window. Which part to use when, with an example of each: `src/components/README.md`. Page by page: the reading width of prose (a list in `split.css`), `reading_time: true` in the front matter ("N min read") and `<StepGuide fitImages>`.
  - **One code palette:** every code block and panel uses `src/css/brand-code.css`: the charcoal panel `#302f37` in both modes, light text, orange for keys and keywords, grey comments, no green. A new component that shows code uses `<CodeBlock>`, `<ApiPanel>` or the `--ottu-code-*` variables, never its own colours.
  - **Diagrams on the right, their text on the left:** give a `StoryDiagram` `textLeft` (and leave `controls` at `"top"`, so the side and journey buttons spread across the top of the diagram), or a Flow's `CaptionLayout` `textLeft`: the explanation of what the reader picks is page text on the left, the diagram on the right; narrower than both fit, the text goes under the diagram. AutoPay's workflow and status diagrams are the examples.
  - **Text beside a visual (`<TextBeside visual={…}>text</TextBeside>`):** `src/components/TextBeside/`: text on the left, a live demo, diagram, code or screenshot (`visual={<ZoomImage src=… alt=… />}`) on the right; stacked on narrow screens. For a screenshot that follows tabs on the left, make the visual a second `<Tabs>` with the same `groupId` and `className="tabs-follow"` (its tab row is hidden): AutoPay's First payment.
  - **Use case cards and expandable items:** `<UseCases><UseCase title=… href="#section">One line.</UseCase></UseCases>` is a Stripe-style grid of cards, each linking to its section (`src/components/UseCases/`); `<Expander title=…>Markdown</Expander>` is an expandable row built on `<details>` (`src/components/Expander/`). Both are registered for every MDX page (no import). The AutoPay business page uses them for "Why use AutoPay" and the setup checklist.
  - **Steps beside one screenshot (`<StepShow>`):** a numbered list on the left and one sticky screenshot on the right that follows the step the reader scrolls to, hovers or focuses (`src/components/StepShow/`). Each `<Step image=… alt=… spot="left,top,width,height">` holds its text; `spot` (percent of the screenshot) rings the control it is about, so steps can share one screenshot. On phones each screenshot sits under its step. Clicking a screenshot opens it large over the page (Escape, the close button or a click outside closes it). Use it instead of a `<StepGuide>` carousel when the reader should see text and screenshot together ("What your customer sees" on the AutoPay pages). `StepShow` and `Step` are registered for every MDX page in `src/theme/MDXComponents.tsx`, so no import is needed. Save screenshots at 2x: they are drawn at half their pixels (`density={1}` for a capture taken at its on-page size).
    - **Tall screenshots (`fitWhole`):** a screenshot is shrunk to fit the box beside the steps (at most `min(60vh, 440px)` high), except a tall one (width ÷ height under 0.8, an email or a long page): it keeps its full width and the box shows its top with a fade, the whole image opening on click. Add `fitWhole` to that step to shrink it whole like the others instead (`<Step image=… fitWhole alt=…>`, step 3 of "What your customer sees" on the AutoPay developer page): the reader sees the whole email at once, smaller.
  - **Placeholders** in the run panel's requests and code are written `{name}` (`{subscription_id}`, `{your_api_key}`), like the path parameters on the left, never `<NAME>`.
  - **Prerequisites dialog:** a scenario step's `run()` returns the body it sent and the response; its `picked(state)` says, in the reader's words, what the step took from it (the gateway's `pg_code`, the checkout URL to pay), with `extracted` listing the raw values to highlight in the response. The dialog's button reads "Run" for one step and "Run all" for more, it says that the prerequisites run there and the call itself on the page, and each step's body and response are stacked and folded, with the extracted lines highlighted like a diff. The label and highlight logic is in `src/components/ApiExecute/dialog.ts`, tested by `npm test` (`dialog.test.ts`).
  - **Returns:** `returns="Returns the [Subscription object](#subscription-object)."` shows one Markdown line, Stripe style, in place of the response's field-by-field list; the examples on the right stay.
  - **What follows the schema and what doesn't:** the fields on the left, the response examples and the live response follow the OpenAPI schema with no code change; the request Run sends and the code shown for it are hand-written in the scenario (they chain live sandbox ids the schema's examples don't have). When a request field is renamed or added, a field becomes required, or a path changes, update the scenario's `endpoints`. For AutoPay that is `scenarios/autopay/index.ts`, Create's body in `buildAutoPayRequest()` (`src/utils/autoPayRequest.ts`) and the Create cURL in `docs/developers/payments/autopay/index.mdx`; otherwise Run and the copy-paste code send the old request while the left side already shows the new schema.
  - The rules for `<ApiDocEmbed>` below (H2 heading, `hide_table_of_contents: true`) apply the same way.
- **Layout with API embeds** — Pages with `<ApiDocEmbed>` MUST use `hide_table_of_contents: true`. The API schema renders in the right column where the TOC would normally be. The page layout is: left sidebar + content + API explorer. No right-hand TOC.
- **Section order is fixed** — Overview → When to Use → Setup → Guide → API Reference → Best Practices → FAQ → What's Next? Skip optional sections, never reorder.
- **Optional sections** — Setup, Best Practices can be omitted. When to Use, Guide, FAQ, and What's Next? should be on every page.

### Review rules (every developer page)

Set by Dacian's reviews of 2026-11-17 and 2026-11-18 (#160604 R9-R17, #160903, #161001, #161109, #161111). They apply to every developer page, not only the page that was reviewed.

- **One menu for every section: When to Use, Setup, Guide, API Reference, Best Practices, FAQ.** Exactly these six, in this order, as the page's `##` headings and as the section's left menu (Operations, Payment Status Query, Webhooks). No section invents its own menu, and no title carries a time ("5 minutes"). "Quick implementation" and "Quickstart" do not exist: the one walkthrough is `### Step-by-Step` inside Guide. Since the 2026-12-02 webhooks review, a section may also show Testing and Troubleshooting as `##` entries between Guide and API Reference, and the long detail and Best Practices can move to a "Reference" page linked from the menu (see "Review rules, round 2" below).
- **One long page per section**, as Stripe does: everything about the feature lives under those six headings. Walkthrough material (delivery and retries, reconciliation, testing, troubleshooting) is a `###` inside Guide; what Ottu sends or answers (objects, events, fields, errors) is a `###` inside API Reference. A section with nothing to call (Webhooks) still has API Reference: it holds the event object and every event. Each fact is stated once. (Since the 2026-12-02 review, Testing and Troubleshooting may be `##` entries of their own; see "Review rules, round 2".)
- **A section hub opens with three short steps** that say what the feature is and how to start, and links the business page as a small link next to the reading time (`business_guide` in the front matter), not a "Related guide" block.
- **No right-hand contents column.** Every developer page sets `hide_table_of_contents: true`: the menu is on the left, and the content has two columns, text and visuals. Business pages keep the contents column.
- **Text left, visuals right.** A section's code, JSON, screenshot or diagram sits to the right of the text that explains it: `<Beside>` with the visual in `<Visual>` (`src/components/Beside/`; the right column is sticky while it fits the screen, and never scrolls inside). Screenshots of a procedure use `<StepShow>` (`src/components/StepShow/`): steps on the left, one screenshot on the right with the control ringed. No carousel.
- **No tables.** A table row cannot be linked. Anything a reader may be sent a link to (an event, a status, an error, a field, a setting, a scenario) is a heading with an explicit id, followed by one to three short labelled lines (`**Sent when:**`, `**What to do:**`).
- **Never two notes one under another**, and never a note next to `<AgentPrompt>`. Put a note in the paragraph it belongs to, and keep notes for mistakes that cost money or security.
- **A coding-agent prompt lives in the page's "Build with AI" menu**, not in a card: `agent_prompt: <topic>` in the front matter (`src/components/PageActions/`, topics in `src/components/AgentPrompt/prompts/`). Only a page with that front matter has the menu (now: AutoPay). A walkthrough that is not at the top of its page may repeat the prompt once as the slim `<AgentPrompt topic="…" />` row.
- **Only the current version is documented.** No page compares versions or formats, and there is no version switcher. A section with an older version shows one note at the top of its main page, "Looking for the old docs? Click here", linking to the old page. An old page keeps its URL, is not in the menu, and opens with an "obsolete" note that links the v3 page and the migration guide and names the values renamed in v3 (`refund_queued` is `refund_pending`, `invalided` is `invalidated`). Webhook format 1 is not documented.
- **Webhook first.** Never tell the reader to poll. The Payment Status Query is for a missed webhook, for reconciliation, and after a `502` or `504`.
- **An object is not a response.** An object section does not say "Response" and has no required badges. An operation ends with a `**Returns**` line that links the object.
- **Interactivity reuses what exists**: Run (`<ApiReference … run>`), the Live Demo components, `<StoryDiagram>`, `<StepShow>`, `<FAQ>`. No page-specific widget. A widget must do what it says.
- **Diagrams are React Flow.** A story diagram uses `controls="side"` (chips on the left of the diagram) (the one exception: a story beside its steps in `<TextBeside wideVisual>`, such as the AutoPay Workflow, uses `controls="top"`, so its lanes get the column's whole width), and its part buttons read "Your part", "Ottu's part", "Customer's part", in that order.
- **Examples are clean.** `customer@example.com` as the email, never an `@ottu.com` address or a colleague's name; only the fields the call needs; `{name}` placeholders (`{your_api_key}`). JSON is pretty-printed, one key per line, and no code line runs past its column.
- **Calm pages.** No emoji, no bold headings, no checkbox lists, no colour beyond the design tokens.

### Review rules, round 2 (Dacian's reviews of 2026-12-01 and 2026-12-02)

Set by the AutoPay round 5 review (#161109 R22-R29, #161111 R20-R27) and the Webhooks v3 review (#160604 R18-R28). They apply to every developer page.

- **One shared set of components and one design.** No section builds its own. A pattern that is missing (a timeline, a case picker, an attribute list, event rows, symptom rows) is added to that one set under a generic name, in `src/components/`, and reviewed with Junaid before it is used on a second page.
- **One split everywhere: 55 / 45**, text left, visuals right (`src/css/split.css`, every developer page); the one exception, a story diagram beside short text, is above (`<TextBeside wideVisual>`, 40 / 60). The right column is never empty and stays in view while the reader scrolls. Every page is split, Migrate pages included.
- **One colour system**: every colour is a job in `src/css/colors.css` (Menna's colour system, 3 Dec 2026): `--ottu-link`, `--ottu-api`, `--ottu-success`… A component uses the job, never a hex. Code: the dark panel `#302f37` with orange highlights and no green (`src/css/brand-code.css`).
- **Say a rule, a URL or an event once.** A rule that applies to every item is written once above the list. An operation's path appears once, in small type under its title.
- **Settings and objects are attributes** (`<AttributeList>`): name, type and default on one line, then one sentence. An object that several pages use (the payment object) lives once in Payments and the other pages link to it.
- **Events are one row each** (`<EventList>`): the name, when it is sent and an action tag; the details open on click. The handling rule is written once above the list.
- **Retries are a timeline** (`<Timeline>`) and the rules beside it are rows. **Reconciliation** is "Confirm a payment" plus one case picker (`<CasePicker>`), not a list of cases. **Troubleshooting** is one row per symptom that opens to Check and Fix, with a "Start here" checklist on the right (`<SymptomList>`). **Testing** is three short lines.
- **At most 9 code blocks on the webhooks page**: one receiver per language. The Testing visual is the `<WebhookValidator />` panel, not a code block. Recipes and test-vector runners belong on Verify signatures.
- **The business guide is a small link next to the reading time** (`business_guide` in the front matter), not a block. The coding-agent prompt is a one-line "Build with AI" control in the page actions, not a card.
- **Use the product's own terms** ("private key", never "API key" for it) and **document only what exists**: no invented endpoint.
- **Shared layout pieces**: `<SplitColumns>` (text left, one visual right) is what EventList, CasePicker and SymptomList build on; `<JsonCard>` is the right-column JSON panel (with `full` for a collapsible full example); `<Anchor id>` is a link target that is not a heading. A menu entry one level under the one above gets `className: "sidebar-sub-item"` in `sidebars.ts` (`src/css/sidebar-sub.css`).
- **`<WebhookValidator />`** (`src/components/WebhookValidator/`): the webhooks page's Testing panel. The reader enters a receiver URL and HMAC key and presses Run; the docs relay sends five signed requests and the panel runs six checks on the answers. It reuses `ApiExecute/styles.module.css` and `ApiPanel`; the key is never stored.
- **Name things after what the reader wants** ("Get told when deliveries fail", not "Failure email").

### Additional Rules

- **No standalone Authentication or Permissions sections** — authentication is documented in `getting-started/authentication.md`, and per-endpoint permissions are injected into the API reference via the enrichment engine (`static/api-enrichments/`). Do not duplicate this on individual pages.
- **No per-page SDK/package callouts** — all integration options are documented centrally in `getting-started/index.md#boost-your-integration`. A page links it from What's Next ("Boost your integration"), never as a tip at the top of the page.
- **Every page ends with "What's Next?"** — 3-5 links to the logical next steps in the developer journey.
- **Code block titles** — API request/response examples and webhook payloads use the Docusaurus `title` attribute for premium styling (constrained width, labeled header bar). Use the `/code-blocks` skill for the full convention and naming patterns.
- **FAQ is always second-to-last** (before What's Next). Use the `<FAQ>` / `<FAQItem>` component from `@site/src/components/FAQ` for questions (not H3s, which create sidebar entries).
- **Section headings use H2 (##)** — sub-sections use H3 (###). H4 (####) only for items within a section (e.g., best practice items).

## API Documentation

- **Source of truth**: `static/Ottu_API.yaml` (OpenAPI 3.1.1, ~641KB)
- **Auto-generated output**: `docs/developers/apis/`
- **Generated files per endpoint**: `{slug}.api.mdx`, `{slug}.RequestSchema.json`, `{slug}.StatusCodes.json`, `{slug}.ParamsDetails.json`
- **Regenerate**: `npx docusaurus gen-api-docs ottuApi`
- **Never manually edit** files in `apis/` — they are overwritten on regeneration
- **Deep-link to response fields**: use fragment ID pattern `#response-{path}-{to}-{field}` (see root CLAUDE.md for full schema permalink documentation). On a page that uses `<ApiReference>` the fields have their own anchors instead: `#{run}-api-{path|query|headers|body|response}-{field}-{child}` (`{api}` in place of `{run}` without Run), e.g. `#create-api-body-autopay-frequency`; a field inside a oneOf shape adds `--` and the shape's label (its schema title, or `option_N`), e.g. `#create-api-body-payment_instrument--ApplePayInstrument-payload` or, for a response that is one of several shapes, `#{run}-api-response--{shape}-{field}` (only where the reference shows the response's fields: with `returns`, it shows one line and has no response anchors). Characters other than letters, digits, `_` and `-` become `_`.
- Swizzled `Schema` and `SchemaItem` components in `src/theme/` provide deep-nested permalink support

## Sidebar Configuration

- Developer sidebar defined in `sidebars.ts` under `developerSidebar`
- Uses deeply nested collapsible categories
- `customProps.targetHref` points to in-page anchors for section-level navigation
- API endpoints use `customProps: {method: 'POST'}` (or GET, PATCH, DELETE) for method badges
- Auto-generated API reference: `{type: 'autogenerated', dirName: 'developers/apis'}`
- When adding new pages: add to `sidebars.ts` in the appropriate category following existing patterns

## Cross-Referencing Rules

These links are mandatory whenever the topic is mentioned:

| When you mention... | Link to... |
|---------------------|------------|
| Authentication / API keys | `getting-started/authentication.md` |
| pg_codes / payment gateways | `payments/payment-methods.md` |
| Webhook events / notifications | `webhooks/` (specific events page) |
| Error responses / error codes | `/errors` (`reference/v3-errors.mdx`). Link the old `reference/error-codes.md` only for the Checkout API and the other APIs not on that format, labelled "Error Codes (legacy)" |
| Payment states (created, paid, etc.) | `reference/payment-states.mdx` |
| Domain terms (MID, PG, PCI DSS, tokenization) | Glossary (first use per page) |
| Checkout API / session_id | `payments/checkout-api.mdx` |
| Operations (refund, capture, void) | `/developers/operations` |

Use relative links within the developers section (e.g., `../webhooks/payment-events.mdx`). Use absolute paths when linking outside (e.g., `/glossary/`).

## Payment Domain Context

Key concepts that recur throughout developer docs:

- **Payment Transaction**: Core entity with a lifecycle of states. Created via the Checkout API. Identified by `session_id`.
- **pg_codes**: Payment gateway codes identifying which MID/gateway to route the payment through. Discovered via the Payment Methods API.
- **session_id**: Unique identifier for a payment session, returned by the Checkout API. Used to retrieve, update, and track transactions.
- **Checkout SDK**: Drop-in UI component wrapping the Checkout API for web and mobile. Handles form rendering, validation, and payment submission.
- **Operations**: Post-payment actions on existing transactions — refund, capture, void, cancel, expire, delete.
- **Webhooks**: Server-to-server notifications sent when payment or operation events occur. Must be verified with HMAC signatures.
- **Tokenization**: Saving card details for future payments. PCI-compliant via the payment gateway. Enables recurring payments and auto-debit.

## Files Needing Content

These files exist but are empty (0 bytes). Priority for content creation:

| File | Purpose |
|------|---------|
| `index.md` | Developer hub landing page — overview of all developer resources |
| `payments/index.md` | Payments section overview — what Ottu's payment capabilities are |
| `reference/error-codes.md` | Legacy (unlisted): the error bodies of the APIs not on the `/errors` format, such as the Checkout API |
| `reference/glossary.md` | Developer-focused payment glossary |
| `cards-and-tokens/recurring-payments.mdx` | Auto-debit and recurring payment guide |

## Local Development

### Commands

- `npm start` — Dev server with hot reload (port 3000)
- `npm run build` — Production build
- `npm run serve -- --port 8089` — Serve production build on custom port
- `npm run webhook` — Webhook relay server on port 8090 (for interactive demos)

### Webhook Testing (Payment Journey & Recurring Demo)

The interactive demos need a local webhook relay to receive payment notifications.

1. Run `npm run webhook` — starts the relay server on port 8090
2. Ensure `ifr.ottu.me` tunnel is pointing to `localhost:8090`
3. Run `npm start` — Docusaurus dev server on port 3000
4. The demos will use `https://ifr.ottu.me/webhook/{orderId}` as the webhook URL, which tunnels to the local relay server

## Testing & Sandbox

- Sandbox environment details in `payments/sandbox.md`
- Test cards documented per payment gateway (Ottu PG, KNET, Apple Pay, etc.)
- All code examples should use sandbox base URL
- Webhook testing locally: run `npm run webhook` (see Local Development above)
