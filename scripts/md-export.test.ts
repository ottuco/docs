// The Markdown copy of a page (scripts/md-export.ts), checked through the
// command the build runs: one page in a scratch docs folder, its copy read back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { OTTU_CONNECT_BASE_URL } from "../src/constants/api";

const SCRIPT = path.resolve("scripts/md-export.ts");
const TSX = path.resolve("node_modules/.bin/tsx");

function markdownOf(mdx: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "md-export-"));
  try {
    fs.mkdirSync(path.join(dir, "docs"));
    fs.writeFileSync(path.join(dir, "docs", "page.mdx"), `---\ntitle: Page\n---\n\n${mdx}\n`);
    fs.mkdirSync(path.join(dir, "build", "page"), { recursive: true });
    fs.writeFileSync(path.join(dir, "build", "page", "index.html"), "");
    execFileSync(TSX, [SCRIPT, "build"], { cwd: dir, stdio: "pipe" });
    return fs.readFileSync(path.join(dir, "build", "page", "intro.md"), "utf8");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("a CodeBlock with a template literal becomes a code block, the API host filled in", () => {
  const md = markdownOf('<CodeBlock language="bash" title="Create">\n{`curl ${OTTU_CONNECT_BASE_URL}/b/pbl/v2/payment/`}\n</CodeBlock>');
  assert.ok(md.includes(`\`\`\`bash title="Create"\ncurl ${OTTU_CONNECT_BASE_URL}/b/pbl/v2/payment/\n\`\`\``), md);
});

test("a Value shows its template, placeholder included, inside the sentence", () => {
  const md = markdownOf(
    'Your address is <Value name="merchant_id" template="https://{merchant_id}/b/mcp/" />. It reaches one merchant.',
  );
  assert.ok(md.includes("Your address is `https://{merchant_id}/b/mcp/`. It reaches one merchant."), md);
});

test("a ValueCode becomes a code block with its placeholder", () => {
  const md = markdownOf('<ValueCode template="claude mcp add --transport http ottu https://{merchant_id}/b/mcp/" />');
  assert.ok(md.includes("```bash\nclaude mcp add --transport http ottu https://{merchant_id}/b/mcp/\n```"), md);
});

test("a ValueCode written as a template literal keeps its lines, language and title", () => {
  const md = markdownOf(
    '<ValueCode\n  language="json"\n  title="mcp_config.json"\n  template={`{\n  "serverUrl": "https://{merchant_id}/b/mcp/"\n}`}\n/>',
  );
  assert.ok(md.includes('```json title="mcp_config.json"\n{\n  "serverUrl": "https://{merchant_id}/b/mcp/"\n}\n```'), md);
});

test("a ValueInput says which placeholder to replace, with its example", () => {
  const md = markdownOf('<ValueInput name="merchant_id" label="Your merchant ID" example="sandbox.ottu.net" />');
  assert.ok(md.includes("Replace `{merchant_id}` with your merchant ID, for example `sandbox.ottu.net`."), md);
});

test("an EventRow keeps its title, name, tag and line, then its details", () => {
  const md = markdownOf(
    '<EventRow id="find-payments" title="Find payments" name="find_payments" when="Searches your payments." action="Read">\n\n**Try asking:** "Show failed payments."\n\n</EventRow>',
  );
  assert.ok(md.includes('**Find payments** (`find_payments`, Read): Searches your payments.\n\n**Try asking:** "Show failed payments."'), md);
});

test("an EventRow without a title leads with its name, not with an attribute of its example", () => {
  const md = markdownOf(
    '<EventRow id="payment-paid" name="payment.paid" example={<JsonCard title="payment.paid" json={paid} />} when="A purchase succeeded." action="Fulfil" />',
  );
  assert.ok(md.includes("**`payment.paid`** (Fulfil): A purchase succeeded."), md);
});

test("a multi-line import leaves nothing in the copy", () => {
  const md = markdownOf('import {\n  mdiCalendarCheck,\n  mdiEmailFastOutline,\n} from "@mdi/js";\n\nAutoPay charges the saved card.');
  assert.ok(!md.includes("mdiCalendarCheck") && !md.includes("@mdi/js"), md);
  assert.ok(md.includes("AutoPay charges the saved card."), md);
});

test("a UseCase becomes a list item with its title, its text and its link", () => {
  const md = markdownOf(
    '<UseCases>\n  <UseCase icon={mdiWhatsapp} title="Ottu\'s assistant on WhatsApp" href="/resources/#contact" cta="Coming soon, as a preview">Ask Ottu from your phone.</UseCase>\n</UseCases>',
  );
  assert.ok(md.includes("- **Ottu's assistant on WhatsApp**: Ask Ottu from your phone. ([Coming soon, as a preview](/resources/#contact))"), md);
});

test("a Link keeps its text and its target", () => {
  const md = markdownOf('<Link className="button button--primary" to="/ai/mcp/#connect-your-ai-tool">Connect your AI tool</Link>');
  assert.ok(md.includes("[Connect your AI tool](/ai/mcp/#connect-your-ai-tool)"), md);
});

test("an EventGroup keeps its title above its rows", () => {
  const md = markdownOf('<EventGroup title="Payment events">\n<EventRow id="payment-paid" name="payment.paid" when="The customer paid." action="Fulfil" />\n</EventGroup>');
  assert.ok(md.includes("**Payment events**\n\n**`payment.paid`** (Fulfil): The customer paid."), md);
});

test("a Comparison becomes a table of its rows", () => {
  const md = markdownOf(
    '<Comparison\n  withTitle="Your merchant address"\n  withoutTitle="Ottu\'s address"\n  rows={[\n    { label: "Reads your payments", withOk: true, withoutOk: true },\n    { label: "Makes the changes you allow", withOk: true, withoutOk: "Coming soon" },\n    { label: "One address for all your merchants", withOk: false, withoutOk: true },\n  ]}\n/>',
  );
  assert.ok(
    md.includes(
      "| | Your merchant address | Ottu's address |\n|---|---|---|\n| Reads your payments | Yes | Yes |\n| Makes the changes you allow | Yes | Coming soon |\n| One address for all your merchants | No | Yes |",
    ),
    md,
  );
});

test("a ValueCode's code is copied as written: an import line, a {#id} and a <div> stay", () => {
  const md = markdownOf('<ValueCode language="js" template={`import { x } from "y";\nconst a = "{#b}";\nconst c = "<div>";`} />');
  assert.ok(md.includes('```js\nimport { x } from "y";\nconst a = "{#b}";\nconst c = "<div>";\n```'), md);
});

test("a ValueCode written as a template literal keeps an escaped backtick", () => {
  const md = markdownOf("<ValueCode template={`echo \\`date\\` {merchant_id}`} />");
  assert.ok(md.includes("```bash\necho `date` {merchant_id}\n```"), md);
});
