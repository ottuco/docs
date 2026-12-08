// The prompt a developer pastes into their coding agent to give it the Ottu
// documentation. Every step here is stated on docs/ai/docs-mcp.mdx; keep it in
// step. Links are absolute so the agent can open them.
const SITE = "https://docs.ottu.com";

export const DOCS_MCP_PROMPT = `Give yourself the Ottu documentation, so you can use it while you write our Ottu integration. Ottu is a payment platform. Follow every rule below.

## 1. Add the Ottu Docs MCP, under the name "ottu-docs"
Its address is ${SITE}/mcp: an HTTP MCP server, public, with no sign-in and no API key. Use the way that matches the tool you are running in:
- Claude Code: claude mcp add --transport http ottu-docs ${SITE}/mcp
- Codex: codex mcp add ottu-docs --url ${SITE}/mcp
- Cursor: add "ottu-docs": { "type": "http", "url": "${SITE}/mcp" } under "mcpServers" in .cursor/mcp.json (this project) or ~/.cursor/mcp.json (every project)
- VS Code: add "ottu-docs": { "type": "http", "url": "${SITE}/mcp" } under "servers" in .vscode/mcp.json
- Any other tool: add ${SITE}/mcp as a remote HTTP MCP server, the way the tool's own docs say.
Keep any servers already configured. If one named "ottu-docs" exists, show it to me and ask before you replace it.

## 2. If you cannot add an MCP server
Read the docs over plain HTTPS instead:
- ${SITE}/llms.txt lists every page with a one-line summary.
- ${SITE}/llms-full.txt has every page in full, in one file.
- Any page as Markdown: add intro.md to its address, for example ${SITE}/developers/payments/autopay/intro.md

## 3. Check it works
Search the docs for "webhook signature" and tell me which page answers it.

## Rules
- The Ottu Docs MCP only reads the public documentation. It cannot reach our Ottu account: for payments, refunds or payment links, that is the Ottu MCP (${SITE}/ai/mcp).
- When a page and your memory disagree, the page wins: quote the page and link it.`;
