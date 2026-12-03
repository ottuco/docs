// The webhook event, Stripe style: every field on the left and the example on
// the right with a picker between events. Same field list as ApiReference,
// fed from a hand-written schema because a webhook has no OpenAPI operation.
// No inner scrollbar anywhere. The columns are SplitColumns (the docs' one
// split), which keeps the shorter column in view:
// - <EventObject />: the envelope fields (folded) beside a short example per
//   event, `data` cut to its first keys (a caption says so and links to the
//   full bodies under Events).
// - <EventObject part="data" />: the `data` fields beside the full `data` body.
// - `single`: one fixed example (payment.paid), no picker, for an object panel
//   ("The event object", "The Payment object").
//
// Usage in MDX: <EventObject title="The event object" single />
//               <EventObject part="data" title="The Payment object" single />
import React from "react";
import SplitColumns from "@site/src/components/SplitColumns";
import FieldList from "@site/src/components/ApiReference/Fields";
import { fieldsOf } from "@site/src/components/ApiReference/schema";
import { ExamplePanel, useExample } from "@site/src/components/ApiExecute/ResponseExamples";
import type { ResponseExamples } from "@site/src/components/ApiExecute";
import boxStyles from "@site/src/components/ApiExecute/styles.module.css";
import own from "./styles.module.css";
import { EVENT_SCHEMA } from "./schema";
import { EventPanel } from "@site/src/components/CasePicker";
import created from "./examples/payment.created.json";
import pending from "./examples/payment.pending.json";
import attempted from "./examples/payment.attempted.json";
import authorized from "./examples/payment.authorized.json";
import paid from "./examples/payment.paid.json";
import paidCapture from "./examples/payment.paid.capture.json";
import failed from "./examples/payment.failed.json";
import cod from "./examples/payment.cod.json";
import canceled from "./examples/payment.canceled.json";
import expired from "./examples/payment.expired.json";
import invalidated from "./examples/payment.invalidated.json";
import refundPending from "./examples/payment.refund_pending.json";
import refunded from "./examples/payment.refunded.json";
import refundRejected from "./examples/payment.refund_rejected.json";
import voided from "./examples/payment.voided.json";
import deleted from "./examples/payment.deleted.json";

const FIELDS = fieldsOf(EVENT_SCHEMA, "response");

// payment.paid first so the picker opens on it; the rest in catalogue order.
const EXAMPLES: ResponseExamples = [
  { code: "payment.paid", examples: [{ name: "paid", summary: "a card payment", value: paid }] },
  { code: "payment.created", examples: [{ name: "created", summary: "a new payment", value: created }] },
  { code: "payment.pending", examples: [{ name: "pending", summary: "the payer opened the page", value: pending }] },
  { code: "payment.attempted", examples: [{ name: "attempted", summary: "a declined try, retry allowed", value: attempted }] },
  { code: "payment.authorized", examples: [{ name: "authorized", summary: "a successful card authorization", value: authorized }] },
  { code: "payment.paid", examples: [{ name: "capture", summary: "a capture of an authorized payment", value: paidCapture }] },
  { code: "payment.failed", examples: [{ name: "failed", summary: "a final failed try", value: failed }] },
  { code: "payment.cod", examples: [{ name: "cod", summary: "cash on delivery acknowledged", value: cod }] },
  { code: "payment.canceled", examples: [{ name: "canceled", summary: "canceled through the API", value: canceled }] },
  { code: "payment.expired", examples: [{ name: "expired", summary: "expired when its time passed", value: expired }] },
  { code: "payment.invalidated", examples: [{ name: "invalidated", summary: "the payment provider page failed to open", value: invalidated }] },
  { code: "payment.refund_pending", examples: [{ name: "refund_pending", summary: "a refund awaiting the payment provider", value: refundPending }] },
  { code: "payment.refunded", examples: [{ name: "refunded", summary: "a partial refund", value: refunded }] },
  { code: "payment.refund_rejected", examples: [{ name: "refund_rejected", summary: "a refund the payment provider rejected", value: refundRejected }] },
  { code: "payment.voided", examples: [{ name: "voided", summary: "void of the uncaptured rest", value: voided }] },
  { code: "payment.deleted", examples: [{ name: "deleted", summary: "a paid payment archived", value: deleted }] },
];

// `part="data"`: the `data` object alone, its fields and each example's `data`.
const DATA_FIELDS = fieldsOf(EVENT_SCHEMA.properties!.data, "response");
const DATA_EXAMPLES: ResponseExamples = EXAMPLES.map(({ code, examples }) => ({
  code,
  examples: examples.map((example) => ({ ...example, value: (example.value as { data: unknown }).data })),
}));

/** Lines the envelope example may take: about the height of the folded
 * envelope field list beside it. */
const SHORT_LINES = 40;

/** The event with `data` cut to its first keys, so the whole example takes
 * at most SHORT_LINES lines. Whole keys only: nothing is changed or made up. */
function shortened(event: { data: Record<string, unknown> }): { value: unknown; kept: number; total: number } {
  const keys = Object.keys(event.data);
  const lines = (v: unknown) => JSON.stringify(v, null, 2).split("\n").length;
  let kept = 0;
  while (kept < keys.length) {
    const data = Object.fromEntries(keys.slice(0, kept + 1).map((k) => [k, event.data[k]]));
    if (lines({ ...event, data }) > SHORT_LINES) break;
    kept += 1;
  }
  const data = Object.fromEntries(keys.slice(0, kept).map((k) => [k, event.data[k]]));
  return { value: { ...event, data }, kept, total: keys.length };
}

const SHORT_EXAMPLES: ResponseExamples = EXAMPLES.map(({ code, examples }) => ({
  code,
  examples: examples.map((example) => ({
    ...example,
    value: shortened(example.value as { data: Record<string, unknown> }).value,
  })),
}));

/** The examples with their picker, full height (no inner scrollbar). */
function Examples({
  examples,
  title,
  caption,
}: {
  examples: ResponseExamples;
  title: string;
  caption?: (value: unknown) => React.ReactNode;
}): React.JSX.Element | null {
  const { example, picker } = useExample(examples);
  if (!example) return null;
  return (
    <>
      <div className={boxStyles.box}>
        <div className={boxStyles.boxHead}>
          <span className={boxStyles.boxTitle}>{title}</span>
          {picker}
        </div>
        <ExamplePanel example={example} maxHeight="none" />
      </div>
      {caption ? <p className={own.caption}>{caption(example.value)}</p> : null}
    </>
  );
}

export default function EventObject({
  part = "event",
  title,
  single = false,
}: {
  part?: "event" | "data";
  /** The right panel's title (defaults: "data" / "Example"). */
  title?: string;
  /** One fixed example (payment.paid), no picker: an object panel shows the object, not a response. */
  single?: boolean;
}): React.JSX.Element {
  const data = part === "data";
  let aside: React.ReactNode;
  if (single) {
    aside = (
      <EventPanel
        label={title ?? (data ? "data" : "The event object")}
        event={data ? (paid as { data: unknown }).data : paid}
        keys={[]}
      />
    );
  } else if (data) {
    aside = <Examples examples={DATA_EXAMPLES} title={title ?? "data"} />;
  } else {
    aside = (
      <Examples
        examples={SHORT_EXAMPLES}
        title={title ?? "Example"}
        caption={(value) => {
          const kept = Object.keys((value as { data: object }).data).length;
          return (
            <>
              Shortened: <code>data</code> shows its first {kept} keys. Open an event in{" "}
              <a href="#catalogue">Events</a> for its full body.
            </>
          );
        }}
      />
    );
  }
  return (
    <SplitColumns aside={aside}>
      <FieldList fields={data ? DATA_FIELDS : FIELDS} prefix={data ? "data" : "event"} />
    </SplitColumns>
  );
}
