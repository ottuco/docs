// Agent instructions live only in AGENTS.md files (root AGENTS.md). Claude Code
// reads them natively, but only while no CLAUDE.md, .claude/CLAUDE.md or
// CLAUDE.local.md sits in the working directory or above it: one such file, even
// a local gitignored one, makes it skip every AGENTS.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const SKIP = new Set(["node_modules", "build", ".docusaurus", ".git", ".scratch", "worktrees"]);
const BLOCKERS = new Set(["CLAUDE.md", "CLAUDE.local.md"]);

function blockers(dir = ".", found: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP.has(entry.name)) blockers(full, found);
    } else if (BLOCKERS.has(entry.name)) {
      found.push(full);
    }
  }
  return found;
}

test("the repo root has an AGENTS.md", () => {
  assert.ok(fs.existsSync("AGENTS.md"));
});

test("no CLAUDE.md or CLAUDE.local.md anywhere, so Claude Code reads the AGENTS.md files", () => {
  assert.deepEqual(blockers(), [], "move these rules into the AGENTS.md of that folder");
});
