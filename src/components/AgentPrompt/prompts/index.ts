// The prompts a reader copies into their coding agent, by topic. A page shows
// its own in the "Build with AI" menu (src/components/PageActions) with
// `agent_prompt: <topic>` in its front matter.
import { AUTOPAY_PROMPT } from "./autopay";
import { WEBHOOKS_PROMPT } from "./webhooks";

export const PROMPTS = {
  webhooks: {
    prompt: WEBHOOKS_PROMPT,
    about: "For Claude Code, Cursor or Copilot: signature check, de-duplication, every event, tests",
  },
  autopay: {
    prompt: AUTOPAY_PROMPT,
    about: "For Claude Code, Cursor or Copilot: create, access from status, events, cancel, tests",
  },
} as const;

export type PromptTopic = keyof typeof PROMPTS;

export function isPromptTopic(value: unknown): value is PromptTopic {
  return typeof value === "string" && Object.hasOwn(PROMPTS, value);
}
