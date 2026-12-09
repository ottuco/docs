// The prompts a reader copies into their coding agent, by topic. A page shows
// its own in the "Build with AI" menu (src/components/PageActions) with
// `agent_prompt: <topic>` in its front matter.
import { AUTOPAY_PROMPT } from "./autopay";
import { DOCS_MCP_PROMPT } from "./docs-mcp";
import { OPERATIONS_PROMPT } from "./operations";
import { OTTU_MCP_PROMPT } from "./ottu-mcp";
import { PSQ_PROMPT } from "./psq";
import { WEBHOOKS_PROMPT } from "./webhooks";

export const PROMPTS = {
  webhooks: {
    prompt: WEBHOOKS_PROMPT,
    about: "For Claude Code, Cursor or Copilot: signature check, de-duplication, every event, tests",
  },
  operations: {
    prompt: OPERATIONS_PROMPT,
    about: "For Claude Code, Cursor or Copilot: capture, refund, void, cancel, expire, delete, safe retries, tests",
  },
  psq: {
    prompt: PSQ_PROMPT,
    about: "For Claude Code, Cursor or Copilot: status query, find by order number, after a 502 or 504, tests",
  },
  autopay: {
    prompt: AUTOPAY_PROMPT,
    about: "For Claude Code, Cursor or Copilot: create, access from status, events, cancel, tests",
  },
  "ottu-mcp": {
    prompt: OTTU_MCP_PROMPT,
    about: "For Claude Code, Codex or Antigravity: add the Ottu MCP, sign in, check it works",
  },
  "docs-mcp": {
    prompt: DOCS_MCP_PROMPT,
    about: "For Claude Code, Codex, Cursor or VS Code: add the Ottu Docs MCP, or read llms.txt",
  },
} as const;

export type PromptTopic = keyof typeof PROMPTS;

export function isPromptTopic(value: unknown): value is PromptTopic {
  return typeof value === "string" && Object.hasOwn(PROMPTS, value);
}
