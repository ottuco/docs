import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildValidatorTemplates, TEMPLATES_PATH } from "../../../scripts/sync-validator-templates";

describe("validator-templates.json", () => {
  it("equals the templates generated from the event examples", () => {
    assert.equal(
      readFileSync(TEMPLATES_PATH, "utf8"),
      buildValidatorTemplates(),
      "mcp-server/validator-templates.json differs from src/components/EventObject/examples: run npm run sync-validator-templates",
    );
  });

  it("has one template per payment example, with id and created as placeholders in place", () => {
    const { events, unknown } = JSON.parse(buildValidatorTemplates());
    assert.equal(Object.keys(events).length, 16);
    const example = JSON.parse(
      readFileSync(new URL("../EventObject/examples/payment.paid.capture.json", import.meta.url), "utf8"),
    );
    const tpl = events["payment.paid.capture"];
    assert.deepEqual(Object.keys(tpl), Object.keys(example));
    assert.deepEqual(tpl, { ...example, id: "{id}", created: "{created}" });
    assert.deepEqual(unknown, {
      id: "{id}",
      event: "test.unknown_event",
      created: "{created}",
      version: 3,
      is_sandbox: true,
      data: {},
    });
    assert.deepEqual(Object.keys(unknown), ["id", "event", "created", "version", "is_sandbox", "data"]);
  });
});
