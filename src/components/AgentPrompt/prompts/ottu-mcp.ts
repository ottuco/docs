// The prompt a merchant pastes into their AI tool (Claude Code, Codex,
// Antigravity) to connect it to the Ottu MCP. Every step here is stated on
// docs/ai/mcp/index.mdx (Connect your AI tool) or docs/ai/mcp/access.mdx; keep
// it in step. Links are absolute so the agent can open them.
const DOCS = "https://docs.ottu.com/ai/mcp";

export const OTTU_MCP_PROMPT = `Connect this AI tool to the Ottu MCP, so I can ask it about my Ottu payments. Ottu is a payment platform; the Ottu MCP is its MCP server for merchants. Follow every rule below.

## Before you start
Ask me for our merchant ID if I have not given it: it is our Ottu dashboard address without https://, for example sandbox.ottu.net.

Our MCP address is then: https://<merchant ID>/b/mcp/
- It uses OAuth sign-in. The OAuth client ID is connect-mcp, and there is no client secret.
- I sign in myself, in the browser, with my own dashboard user. Never ask me for my password or one-time code, and never type them.
- The setup steps for every AI tool, with screenshots: ${DOCS}/#connect-your-ai-tool

## 1. Add the server, under the name "ottu"
Use the way that matches the tool you are running in:
- Claude Code: claude mcp add --transport http ottu https://<merchant ID>/b/mcp/ --client-id connect-mcp
- Codex: codex mcp add ottu --url https://<merchant ID>/b/mcp/ --oauth-client-id connect-mcp
- Google Antigravity (the app or agy): add this to ~/.gemini/config/mcp_config.json, keeping any servers already in it. Edit the file by hand: "agy mcp add" cannot set the OAuth client ID.
  "ottu": { "serverUrl": "https://<merchant ID>/b/mcp/", "oauth": { "clientId": "connect-mcp" } }
- Any other tool: stop and tell me. Ottu connects only the AI tools it has reviewed: ${DOCS}/#connect-your-ai-tool

If a server named "ottu" already exists, show it to me and ask before you replace it.

## 2. Sign in
Start the sign-in and tell me where to finish it:
- Claude Code: tell me to run /mcp, choose ottu, then Authenticate.
- Codex: the add command opens the sign-in in my browser. If it timed out, run: codex mcp login ottu
- Antigravity: tell me to choose Authenticate next to ottu (Plugins, Installed, MCP Servers) and to paste the code the browser shows.
In the browser I sign in with my dashboard user and choose Yes to allow access.

## 3. Check it works
Once I am signed in, list the Ottu tools you can see, then ask the read-only question "How much did we take today?" and show me the answer.

## Rules
- You can do only what my dashboard user can do; a refused action comes back as a permission error. Do not try to work around it: tell me which permission is missing. Details: ${DOCS}/access
- Ask me before every tool that makes a change (a payment link, a payment status query, a webhook resend). Never switch approval prompts off for change tools.
- Never print or store the sign-in tokens.`;
