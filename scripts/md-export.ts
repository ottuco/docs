// Rewrites build/<route>/intro.md, the markdown copy of every docs page that
// AI tools, llms-full.txt and the "Open Markdown" button read. Runs after
// `docusaurus build` and replaces what docusaurus-markdown-source-plugin wrote,
// because the plugin cleans MDX with regexes that do not know where code is:
//   - `<[A-Z]...(/>|</X>)` read `ResponseEntity<String>` in a Java sample as a
//     component and deleted everything up to a later `/>` (whole sections lost);
//   - it deleted `import` lines inside code blocks (JS samples lost imports);
//   - it stripped 4 spaces from every line inside tabs (Python broke).
// Here fenced code is copied byte for byte, tags are read as JSX (quotes and
// braces respected), and the components that carry content are rendered:
// tabs as labelled sections, FAQs as questions, the webhook event object as a
// field table plus every example body, the agent prompt as its text, event and
// tool rows as their name and line, and the merchant ID's addresses and
// commands with their {merchant_id} placeholder (PageValue), use cases as list
// items with their title and link, links with their target, event groups with
// their title, a Comparison as a table. Sample conversations (ChatExample)
// stay out: their figures are made up.
// Tests: scripts/md-export.test.ts (npm test).
//   tsx scripts/md-export.ts build
import fs from "node:fs";
import path from "node:path";
import { EVENT_SCHEMA } from "../src/components/EventObject/schema";
import { isPromptTopic, PROMPTS } from "../src/components/AgentPrompt/prompts";
import { OTTU_CONNECT_BASE_URL } from "../src/constants/api";
import ts from "typescript";

type Schema = {
  type?: string | string[];
  enum?: unknown[];
  description?: string;
  properties?: Record<string, Schema>;
  items?: Schema;
};

const SITE = "https://docs.ottu.com";
const DOCS = path.resolve("docs");
const OUT = path.resolve(process.argv[2] ?? "build");
const EXAMPLES_DIR = path.resolve("src/components/EventObject/examples");

// ── Routes ────────────────────────────────────────────────────────────────
function frontMatter(source: string): { data: Record<string, string>; body: string } {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return { data: {}, body: source };
  const data: Record<string, string> = {};
  const lines = match[1].split(/\r?\n/);
  lines.forEach((line, index) => {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (!kv) return;
    let value = kv[2].trim();
    // A folded (>) or literal (|) block: the indented lines that follow are the value.
    if (/^[>|][+-]?$/.test(value)) {
      const block: string[] = [];
      for (const next of lines.slice(index + 1)) {
        if (!/^\s+\S/.test(next)) break;
        block.push(next.trim());
      }
      value = block.join(" ");
    }
    data[kv[1]] = value.replace(/^["']|["']$/g, "").trim();
  });
  return { data, body: source.slice(match[0].length) };
}

function routeOf(file: string, slug?: string, id?: string): string {
  const rel = path.relative(DOCS, file).replace(/\.(md|mdx)$/, "").split(path.sep);
  // An `id` in the front matter replaces the file name in the route (the API pages: x.api.mdx, id: x).
  if (id && !slug) rel[rel.length - 1] = id;
  // Docusaurus drops a numeric prefix ("01-intro") from every path segment.
  for (let i = 0; i < rel.length; i += 1) rel[i] = rel[i].replace(/^\d+[-_.]/, "");
  if (rel[rel.length - 1] === "index") rel.pop();
  const dir = rel.slice(0, -1).join("/");
  if (slug) return slug.startsWith("/") ? slug.replace(/\/?$/, "/") : `/${dir ? `${dir}/` : ""}${slug}/`;
  return `/${rel.join("/")}${rel.length ? "/" : ""}`;
}

function walk(dir: string, found: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, found);
    else if (/\.(md|mdx)$/.test(entry.name) && !entry.name.startsWith("_") && !["CLAUDE.md", "AGENTS.md"].includes(entry.name)) found.push(full);
  }
  return found;
}

// ── Components that carry content ─────────────────────────────────────────
function typeLabel(schema: Schema): string {
  if (schema.enum) return `enum: ${schema.enum.filter((v) => v !== null).map((v) => `\`${v}\``).join(", ")}`;
  const types = Array.isArray(schema.type) ? schema.type : [schema.type ?? (schema.properties ? "object" : "any")];
  return types.join(" or ");
}

function fieldRows(schema: Schema, prefix = ""): string[] {
  const rows: string[] = [];
  const target = schema.type === "array" && schema.items ? schema.items : schema;
  for (const [name, child] of Object.entries(target.properties ?? {})) {
    const key = `${prefix}${name}`;
    const type = child.type === "array" ? `array${child.items?.type ? ` of ${child.items.type}` : ""}` : typeLabel(child);
    rows.push(`| \`${key}\` | ${type} | ${(child.description ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ")} |`);
    const nested = child.type === "array" ? child.items : child;
    if (nested?.properties) rows.push(...fieldRows(nested, `${key}${child.type === "array" ? "[]" : ""}.`));
  }
  return rows;
}

function eventObject(part: string | undefined): string {
  const data = part === "data";
  const schema = data ? (EVENT_SCHEMA.properties as Record<string, Schema>).data : (EVENT_SCHEMA as Schema);
  // The envelope lists data's own fields once, under its data section (<EventObject part="data" />), not twice.
  const rows = fieldRows(schema, data ? "data." : "").filter((row) => data || !row.startsWith("| `data."));
  if (!data) rows.push("| `data.*` | | Every key of `data` is in the data object table on this page (#data-keys). |");
  const table = ["| Field | Type | Description |", "|---|---|---|", ...rows].join("\n");
  if (data) return table;
  const examples = fs
    .readdirSync(EXAMPLES_DIR)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => {
      const label = name.replace(/\.json$/, "").replace(/\.capture$/, " (capture)");
      return `#### Example: \`${label}\`\n\n\`\`\`json\n${fs.readFileSync(path.join(EXAMPLES_DIR, name), "utf8").trim()}\n\`\`\``;
    });
  return `${table}\n\n### Example bodies, one per event\n\n${examples.join("\n\n")}`;
}

type PGParam = { name: string; category: string; description: string; example?: string; notes?: string };
const PG_CATEGORIES: Record<string, string> = {
  card: "Card Information",
  identifier: "Transaction Identifiers",
  status: "Transaction Status",
  dcc: "Currency Conversion",
};

function pgParams(): string {
  const params = JSON.parse(fs.readFileSync(path.resolve("static/data/pg-params.json"), "utf8")) as PGParam[];
  // Same shape as the page (src/components/PGParamsReference): a heading per
  // category, an entry per param.
  return Object.entries(PG_CATEGORIES)
    .map(([cat, label]) => {
      const entries = params
        .filter((p) => p.category === cat)
        .map((p) =>
          [`#### \`${p.name}\``, p.description, p.example ? `Example: \`${p.example}\`` : "", p.notes ?? ""]
            .filter(Boolean)
            .join("\n\n"),
        );
      return entries.length ? [`### ${label}`, ...entries].join("\n\n") : "";
    })
    .filter(Boolean)
    .join("\n\n");
}

/** A schema the page renders with SchemaEmbed (static/schemas/<path>): its fields as a table. */
function schemaTable(file: string): string {
  const schema = JSON.parse(fs.readFileSync(path.resolve("static/schemas", file), "utf8")) as Schema & { allOf?: Schema[] };
  const merged: Schema = schema.allOf ? { properties: Object.assign({}, ...schema.allOf.map((s) => s.properties ?? {})) } : schema;
  return ["| Field | Type | Description |", "|---|---|---|", ...fieldRows(merged)].join("\n");
}

function agentPrompt(topic: string | undefined): string | null {
  if (!isPromptTopic(topic)) return null;
  return `**Prompt for your coding agent** (copy it into Claude Code, Cursor or Copilot):\n\n\`\`\`text\n${PROMPTS[topic].prompt}\n\`\`\``;
}

/** A code block, as the page's CodeBlock renders it. */
function codeBlock(language: string, title: string | undefined, code: string): string {
  return `\`\`\`${language}${title ? ` title="${title}"` : ""}\n${code.replace(/^\n/, "").replace(/\s+$/, "")}\n\`\`\``;
}

/** An event or tool row (EventRows): its title and name, its tag and its one line. Its details follow as text. */
function eventRow(attrs: Record<string, string>): string | null {
  if (!attrs.name) return null;
  const name = `\`${attrs.name}\``;
  const tags = [attrs.title ? name : "", attrs.action ?? ""].filter(Boolean).join(", ");
  return `**${attrs.title ?? name}**${tags ? ` (${tags})` : ""}${attrs.when ? `: ${attrs.when}` : ""}`;
}

/** The field that fills a placeholder on the page (PageValue): the copy says what to put in its place. */
function valueInput(attrs: Record<string, string>): string | null {
  if (!attrs.name || !attrs.label) return null;
  const what = attrs.label.charAt(0).toLowerCase() + attrs.label.slice(1);
  return `Replace \`{${attrs.name}}\` with ${what}${attrs.example ? `, for example \`${attrs.example}\`` : ""}.`;
}

/** The value of a JS literal (arrays, objects, strings, numbers, booleans), read with the TypeScript parser:
 *  no code runs. Anything else (a variable, a call, JSX) is undefined. */
function literal(code: string): unknown {
  const statement = ts.createSourceFile("literal.ts", `(${code})`, ts.ScriptTarget.Latest).statements[0];
  if (!statement || !ts.isExpressionStatement(statement)) return undefined;
  const value = (node: ts.Expression): unknown => {
    if (ts.isParenthesizedExpression(node)) return value(node.expression);
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (ts.isArrayLiteralExpression(node)) return node.elements.map(value);
    if (ts.isObjectLiteralExpression(node)) {
      const object: Record<string, unknown> = {};
      for (const p of node.properties) {
        if (ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))) object[p.name.text] = value(p.initializer);
      }
      return object;
    }
    return undefined;
  };
  return value(statement.expression);
}

/** A Comparison: its rows as a table, each cell Yes, No or its short label ("Coming soon"), as the page shows it. */
function comparison(attrs: Record<string, string>, rowsCode: string | undefined): string | null {
  const rows = rowsCode === undefined ? undefined : literal(rowsCode);
  if (!Array.isArray(rows)) return null;
  const cell = (v: unknown) => (v === true ? "Yes" : v === false ? "No" : typeof v === "string" ? v : "");
  // The titles default as in src/components/Comparison.
  const lines = [`| | ${attrs.withTitle ?? "With AutoPay"} | ${attrs.withoutTitle ?? "Build it yourself"} |`, "|---|---|---|"];
  for (const row of rows) {
    if (row && typeof row === "object") {
      const r = row as Record<string, unknown>;
      lines.push(`| ${cell(r.label)} | ${cell(r.withOk)} | ${cell(r.withoutOk)} |`);
    }
  }
  return lines.join("\n");
}

/** Components whose text stays and gets a frame: a link keeps its target, a use case its title and its link. */
function wrapper(name: string, attrs: Record<string, string>): { before: string; after: string } | null {
  if (name === "Link" && (attrs.to || attrs.href)) return { before: "[", after: `](${attrs.to ?? attrs.href})` };
  if (name === "UseCase" && attrs.title) {
    return { before: `- **${attrs.title}**: `, after: attrs.cta && attrs.href ? ` ([${attrs.cta}](${attrs.href}))` : "" };
  }
  return null;
}

function render(name: string, attrs: Record<string, string>, route: string, expressions: Record<string, string> = {}): string | null {
  if (diagramNames.has(name)) {
    return `_Interactive diagram "${name.replace(/([a-z])([A-Z])/g, "$1 $2")}": open ${SITE}${route} to step through it._`;
  }
  switch (name) {
    case "PGParamsReference":
      return pgParams();
    case "SchemaEmbed":
      return attrs.path ? schemaTable(attrs.path) : null;
    case "EventObject":
      return eventObject(attrs.part);
    case "AgentPrompt":
      // Each section shows its prompt once (webhooks: the hub's Step-by-Step).
      return agentPrompt(attrs.topic);
    case "EventRow":
      return eventRow(attrs);
    case "ValueInput":
      return valueInput(attrs);
    case "EventGroup":
      return attrs.title ? `**${attrs.title}**` : null;
    case "Comparison":
      return comparison(attrs, expressions.rows);
    default:
      return null;
  }
}

// ── MDX to markdown ───────────────────────────────────────────────────────
/** One JSX tag starting at `at` ("<Name ..." or "</Name>"): its end, name, attributes, kind. */
function readTag(text: string, at: number) {
  const match = text.slice(at).match(/^<(\/?)([A-Z][A-Za-z0-9.]*)/);
  if (!match) return null;
  let i = at + match[0].length;
  let quote = "";
  let depth = 0;
  // The brace depth at each character of the tag, -1 inside a quoted value. Attributes are read at depth 0
  // only, so a component in an attribute (example={<JsonCard title="…" />}) does not lend the tag its own.
  const depthAt: number[] = new Array(match[0].length).fill(0);
  for (; i < text.length; i += 1) {
    const ch = text[i];
    depthAt.push(quote ? -1 : depth);
    if (quote) {
      if (ch === quote && text[i - 1] !== "\\") quote = "";
    } else if (ch === '"' || ch === "'" || (ch === "`" && depth > 0)) quote = ch;
    else if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    else if (ch === ">" && depth === 0) break;
  }
  if (i >= text.length) return null;
  const raw = text.slice(at, i + 1);
  const attrs: Record<string, string> = {};
  for (const a of raw.matchAll(/([A-Za-z_]+)=(?:"([^"]*)"|'([^']*)'|\{"([^"]*)"\}|\{`((?:[^`\\]|\\[\s\S])*)`\})/g)) {
    if (depthAt[a.index] === 0) attrs[a[1]] = a[2] ?? a[3] ?? a[4] ?? (a[5] === undefined ? "" : templateLiteral(a[5]));
  }
  // The source of each `name={…}` expression at the tag's own level (rows={[…]}), for components that render
  // a literal. Its closing brace is the first one back at depth 1, outside quotes.
  const expressions: Record<string, string> = {};
  for (const a of raw.matchAll(/([A-Za-z_]+)=\{/g)) {
    if (depthAt[a.index] !== 0) continue;
    const open = a.index + a[0].length - 1;
    const close = depthAt.findIndex((d, k) => k > open && d === 1 && raw[k] === "}");
    if (close > open) expressions[a[1]] = raw.slice(open + 1, close);
  }
  return { end: i + 1, name: match[2], closing: match[1] === "/", selfClosing: raw.endsWith("/>"), attrs, expressions };
}

/** Components imported from src/diagrams on the page being converted (set per page in toMarkdown). */
let diagramNames = new Set<string>();

/** The string a `{\`...\`}` template literal renders: escapes resolved, the known constants substituted. */
function templateLiteral(code: string): string {
  const host = OTTU_CONNECT_BASE_URL.replace("https://", "");
  let out = "";
  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    if (ch === "\\" && i + 1 < code.length) {
      const next = code[i + 1];
      // A backslash before a line break is a line continuation in JavaScript: both disappear.
      if (next !== "\n") out += next === "n" ? "\n" : next === "t" ? "\t" : next;
      i += 1;
    } else if (ch === "$" && code[i + 1] === "{") {
      const end = code.indexOf("}", i);
      const expr = code.slice(i + 2, end).trim();
      if (/^OTTU_(CONNECT|DEV)_BASE_URL$/.test(expr)) out += OTTU_CONNECT_BASE_URL;
      else if (/^OTTU_(CONNECT|DEV)_BASE_URL\.replace\(["']https:\/\/["'],\s*["']["']\)$/.test(expr)) out += host;
      else throw new Error(`md-export: unknown expression \${${expr}} in a CodeBlock; add it to templateLiteral()`);
      i = end;
    } else out += ch;
  }
  return out;
}

const CODE_BLOCK = /<CodeBlock([^>]*)>\s*\{`([\s\S]*?)`\}\s*<\/CodeBlock>/g;

/** Each ValueCode (PageValue) as a code block: its template with the {placeholder}, as the page shows it before
 *  the reader types a value. Done before the fence split, like CodeBlock, so its code is copied as written. */
function valueCodes(body: string): string {
  let out = "";
  let i = 0;
  for (;;) {
    const at = body.indexOf("<ValueCode", i);
    if (at === -1) return out + body.slice(i);
    const tag = readTag(body, at);
    if (!tag || tag.name !== "ValueCode") {
      out += body.slice(i, at + 1);
      i = at + 1;
      continue;
    }
    const { language, title, template } = tag.attrs;
    out += body.slice(i, at) + (template ? `\n${codeBlock(language ?? "bash", title, template)}\n` : "");
    i = tag.end;
  }
}

function prose(text: string, route: string): string {
  let out = "";
  let i = 0;
  // Open components with a frame (wrapper()): what each one adds at its closing tag.
  const frames: { name: string; after: string }[] = [];
  while (i < text.length) {
    const lt = text.indexOf("<", i);
    if (lt === -1) {
      out += text.slice(i);
      break;
    }
    out += text.slice(i, lt);
    // Inline code keeps `<String>` and friends as written.
    const tag = isInsideInlineCode(text, lt) ? null : readTag(text, lt);
    if (!tag) {
      out += "<";
      i = lt + 1;
      continue;
    }
    i = tag.end;
    if (tag.closing) {
      if (frames.at(-1)?.name === tag.name) out += frames.pop()?.after ?? "";
      continue;
    }
    if (tag.name === "Value") {
      // Inline, in its sentence: the template with its {placeholder}, as the page shows it before the reader types.
      out += `\`${tag.attrs.template ?? `{${tag.attrs.name ?? ""}}`}\``;
      continue;
    }
    const frame = tag.selfClosing ? null : wrapper(tag.name, tag.attrs);
    if (frame) {
      out += frame.before;
      frames.push({ name: tag.name, after: frame.after });
      continue;
    }
    const rendered = render(tag.name, tag.attrs, route, tag.expressions);
    if (rendered !== null) out += `\n${rendered}\n`;
    else if (tag.name === "TabItem") out += `\n**${tag.attrs.label ?? tag.attrs.value ?? ""}**\n`;
    else if (tag.name === "FAQItem") out += `\n**Q: ${tag.attrs.question ?? ""}**\n`;
    else if (tag.name === "Admonition") out += `\n> **${tag.attrs.title ?? tag.attrs.type ?? "Note"}**\n`;
    // Every other component: self-closing ones are UI with nothing to read,
    // paired ones are unwrapped so their text stays.
  }
  return out
    // A multi-line import (import {\n a,\n b,\n} from "x";) first: the line rule below takes only its first line.
    .replace(/^import\s[^;'"]*?\{[^}]*\}\s*from\s*["'][^"']+["'];?[ \t]*$/gm, "")
    .replace(/^\s*(import|export)\s.+$/gm, "")
    .replace(/\{OTTU_(CONNECT|DEV)_BASE_URL\}/g, OTTU_CONNECT_BASE_URL)
    .replace(/<\/?(details|summary|div|span|br)\b[^>]*>/g, "")
    .replace(/&#x20;/g, " ")
    // Keep explicit heading ids as anchors, so links like #catalogue still land in the markdown.
    .replace(/^(#{1,6}\s.*?)\s*\{#([\w-]+)\}\s*$/gm, '$1 <a id="$2"></a>')
    .replace(/\]\((\.\.?\/[^)]+?)\.mdx?(#[^)]*)?\)/g, (_m, link: string, hash = "") => `](${resolveLink(route, link)}${hash})`);
}

function isInsideInlineCode(text: string, at: number): boolean {
  const lineStart = text.lastIndexOf("\n", at) + 1;
  const ticks = (text.slice(lineStart, at).match(/`/g) ?? []).length;
  return ticks % 2 === 1;
}

/** Set per page: an index page (docs/x/index.md, route /x/) resolves ./y from /x/, a leaf page from its parent. */
let currentIsIndex = false;

function resolveLink(route: string, rel: string): string {
  const base = route.endsWith("/") ? route : `${route}/`;
  const parent = currentIsIndex ? base : base.split("/").slice(0, -2).join("/") + "/";
  const resolved = path.posix.normalize(path.posix.join(parent, rel)).replace(/\/index$/, "");
  return resolved.replace(/\/?$/, "/");
}

/** The text inside a tab, FAQ answer or admonition component is indented in the MDX source; as markdown that
 *  indent would turn it into a code block. Remove the block's common indent (fences inside move with it). */
function dedentComponents(body: string): string {
  return body.replace(/(<(FAQItem|TabItem|Admonition)\b[^>]*>)([\s\S]*?)(<\/\2>)/g, (_m, open: string, _n, inner: string, close: string) => {
    const lines = inner.split("\n");
    const indents = lines.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length);
    const common = indents.length ? Math.min(...indents) : 0;
    return open + lines.map((l) => l.slice(Math.min(common, l.length - l.trimStart().length))).join("\n") + close;
  });
}

function toMarkdown(body: string, route: string): string {
  diagramNames = new Set(
    [...body.matchAll(/^import\s+(\w+)\s+from\s+["']@site\/src\/diagrams\/[^"']+["']/gm)].map((m) => m[1]),
  );
  body = dedentComponents(body);
  body = body.replace(CODE_BLOCK, (_m, attrs: string, code: string) => {
    const lang = attrs.match(/language=["']([^"']+)["']/)?.[1] ?? "";
    const title = attrs.match(/title=["']([^"']+)["']/)?.[1];
    return `\n${codeBlock(lang, title, templateLiteral(code))}\n`;
  });
  body = valueCodes(body);
  // Split on fenced code (``` or ~~~, any indent); fences are copied as written.
  const parts: string[] = [];
  const lines = body.split("\n");
  let buffer: string[] = [];
  let fence: string | null = null;
  let fenceIndent = 0;
  const flush = (asCode: boolean) => {
    const chunk = buffer.join("\n");
    parts.push(asCode ? chunk : prose(chunk, route));
    buffer = [];
  };
  for (const line of lines) {
    const opener = line.match(/^\s*(`{3,}|~{3,})/);
    if (fence === null && opener) {
      flush(false);
      fence = opener[1];
      fenceIndent = line.length - line.trimStart().length;
      buffer.push(line.trimStart());
    } else if (fence !== null && line.trim().startsWith(fence) && line.trim().replace(/[`~]/g, "") === "") {
      buffer.push(line.replace(/^\s+/, ""));
      flush(true);
      fence = null;
    } else buffer.push(fence !== null ? dedent(line, fenceIndent) : line);
  }
  flush(fence !== null);
  return parts.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** A fence indented as a whole (inside a list item): remove the fence's own indent, keep the rest. */
function dedent(line: string, indent: number): string {
  const lead = line.length - line.trimStart().length;
  return line.slice(Math.min(lead, indent));
}

// ── Main ──────────────────────────────────────────────────────────────────
let written = 0;
const meta: Record<string, { title: string; description: string }> = {};
const skipped: string[] = [];
for (const file of walk(DOCS)) {
  const { data, body } = frontMatter(fs.readFileSync(file, "utf8"));
  const route = routeOf(file, data.slug, data.id);
  if (data.draft === "true" || data.unlisted === "true") {
    // No Markdown copy of an unlisted page (the removed pages kept as
    // redirects, src/components/MovedTo/): drop the one
    // docusaurus-markdown-source-plugin wrote, so llms.txt does not list it.
    const copy = path.join(OUT, route, "intro.md");
    if (fs.existsSync(copy)) fs.unlinkSync(copy);
    continue;
  }
  const target = path.join(OUT, route, "intro.md");
  if (!fs.existsSync(path.dirname(target)) || !fs.existsSync(path.join(OUT, route, "index.html"))) {
    skipped.push(route);
    continue;
  }
  currentIsIndex = path.basename(file).replace(/\.(md|mdx)$/, "") === "index";
  let markdown = toMarkdown(body, route);
  meta[route] = { title: data.title ?? "", description: data.description ?? "" };
  if (!/^#\s/m.test(markdown) && data.title) markdown = `# ${data.title}\n\n${markdown}`;
  // The prompt in the page's "Build with AI" menu: it is not in the page's text.
  const prompt = agentPrompt(data.agent_prompt);
  if (prompt) markdown = `${markdown.trimEnd()}\n\n${prompt}\n`;
  fs.writeFileSync(target, markdown);
  written += 1;
}
fs.writeFileSync(path.join(OUT, ".md-meta.json"), JSON.stringify(meta));
console.log(`md-export: ${written} pages written${skipped.length ? `, ${skipped.length} without a built page` : ""}`);
if (process.env.MD_EXPORT_VERBOSE) console.log(skipped.join("\n"));
