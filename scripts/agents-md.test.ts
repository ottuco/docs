// Agent instructions live in AGENTS.md files (root AGENTS.md). Claude Code reads
// them through a CLAUDE.md beside each one that holds only `@AGENTS.md`, which
// works in every Claude Code version and setting. These tests keep the pairs whole.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const SKIP = new Set(["node_modules", "build", ".docusaurus", ".git", ".scratch", ".claude"]);

function find(name: string, dir = ".", found: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP.has(entry.name)) find(name, path.join(dir, entry.name), found);
    } else if (entry.name === name) {
      found.push(path.join(dir, entry.name));
    }
  }
  return found;
}

test("the repo root has an AGENTS.md", () => {
  assert.ok(fs.existsSync("AGENTS.md"));
});

test("every AGENTS.md has a CLAUDE.md beside it that imports it and nothing else", () => {
  for (const agents of find("AGENTS.md")) {
    const claude = path.join(path.dirname(agents), "CLAUDE.md");
    assert.ok(fs.existsSync(claude), `${claude} is missing`);
    assert.equal(fs.readFileSync(claude, "utf8").trim(), "@AGENTS.md", `${claude} must hold only @AGENTS.md`);
  }
});

test("every CLAUDE.md has an AGENTS.md beside it", () => {
  for (const claude of find("CLAUDE.md")) {
    const agents = path.join(path.dirname(claude), "AGENTS.md");
    assert.ok(fs.existsSync(agents), `${claude} has no AGENTS.md beside it: move its rules into one`);
  }
});
