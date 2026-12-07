/**
 * Copy the published payment event examples into the webhook URL validator's templates.
 *
 * Usage:
 *   npm run sync-validator-templates
 *
 * Reads src/components/EventObject/examples/payment.*.json, replaces the top-level
 * `id` and `created` with the "{id}" and "{created}" placeholders (same key order),
 * and writes mcp-server/validator-templates.json as { events: { <file base name>: … }, unknown }.
 * The docs server relays a body only if it equals one of these templates
 * (mcp-server/validator.mjs); a test fails when this file drifts from the examples.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXAMPLES_DIR = path.join(ROOT, "src", "components", "EventObject", "examples");
export const TEMPLATES_PATH = path.join(ROOT, "mcp-server", "validator-templates.json");

// Check 6: an event name no receiver knows yet.
const UNKNOWN = {
  id: "{id}",
  event: "test.unknown_event",
  created: "{created}",
  version: 3,
  is_sandbox: true,
  data: {},
};

const PLACEHOLDERS: Record<string, string> = { id: "{id}", created: "{created}" };

export function buildValidatorTemplates(): string {
  const names = fs
    .readdirSync(EXAMPLES_DIR)
    .filter((file) => /^payment\..+\.json$/.test(file))
    .map((file) => file.slice(0, -".json".length))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const events: Record<string, Record<string, unknown>> = {};
  for (const name of names) {
    const example = JSON.parse(fs.readFileSync(path.join(EXAMPLES_DIR, `${name}.json`), "utf8"));
    for (const key of Object.keys(PLACEHOLDERS)) {
      if (typeof example[key] !== "string") throw new Error(`${name}.json has no top-level ${key}`);
    }
    events[name] = Object.fromEntries(
      Object.entries(example).map(([key, value]) => [key, PLACEHOLDERS[key] ?? value]),
    );
  }
  return JSON.stringify({ events, unknown: UNKNOWN }, null, 2) + "\n";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(TEMPLATES_PATH, buildValidatorTemplates());
  console.log(`Wrote ${path.relative(ROOT, TEMPLATES_PATH)}`);
}
