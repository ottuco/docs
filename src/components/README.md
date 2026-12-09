# Shared parts for docs pages

One set for every section (#160604, #161111). Reuse these; a missing part is
added here under a general name, not built for one page.

## Which part to use

| You have | Use |
|---|---|
| Text, and one thing to show (demo, diagram, code, screenshot) | `TextBeside` |
| Text, and small cards (table, code, note) | `ReferenceAside` + `ReferenceCard` |
| Text with visuals in between | `Beside` + `Visual` |
| Steps, with a screenshot for each | `StepShow` + `Step` |
| A list of the page's endpoints and events, at the top | `ApiShortcuts` |
| One API endpoint, its fields and examples | `ApiReference` |
| An API call the reader can run | `ApiReference` with `scenario` and `run` |
| Check a reader's webhook receiver live | `WebhookValidator` |
| Events, one row each | `EventList` (`EventRows/`) |
| Items with a plain title, one row each (tools) | `EventList` with `title` on each `EventRow` |
| Symptoms and their fixes | `SymptomList` (`SymptomRows/`) |
| Settings or object fields | `AttributeList` |
| An event or object, every field beside its example | `EventObject` |
| Retries over time | `Timeline` |
| One case out of many, with its event | `CasePicker` |
| A JSON example in the right column | `JsonCard` |
| JSON or code in your own component | `ApiPanel` |
| A screenshot that opens large on click | `ZoomImage` |
| Two options compared, yes, no or a short label ("Coming soon") | `Comparison` |
| A sample conversation with an AI tool, drawn the way Claude, ChatGPT, Antigravity or a terminal shows it (`clients` adds tabs to switch) | `ChatExample` |
| A merchant ID the reader types once, filling every address on the page | `ValueInput` with `Value` / `ValueCode` (`PageValue/`) |
| Sample questions or prompts, each with a copy button | `PromptList` |
| Your own component with a right column | `SplitColumns` |

## What you get without doing anything

- **Width:** text 55%, visual 45%, on every page under `docs/developers/`. The
  one place that sets it is `src/css/split.css`. Do not write your own columns.
- **Scroll:** the shorter column stays in view and follows the reader up and
  down, also when it is taller than the window. Do not add `position: sticky`.
  (`Beside` does this for its right column only; `StepShow` and `ApiReference`
  keep their own sticky right column.)
- **Small screens:** below 1200px the columns stack (`Beside`, `StepShow` and
  `ApiReference`: below 997px).
- **Images:** `ZoomImage`, `StepShow` and `Beside image` open in the same viewer
  (`Lightbox`). Do not link an image to a new tab.
- **Colours:** `src/css/colors.css`, one variable per job (`--ottu-link`,
  `--ottu-api`, `--ottu-success`…). Use the variable, never a hex. Code colours:
  `src/css/brand-code.css`.

## Examples

### TextBeside

```mdx
import TextBeside from "@site/src/components/TextBeside";
import { ZoomImage } from "@site/src/components/Lightbox";

<TextBeside visual={<ZoomImage src="/img/…/page.png" alt="What it shows" />}>

Your text.

</TextBeside>
```

A screenshot that follows tabs on the left: make the visual a second `<Tabs>`
with the same `groupId` and `className="tabs-follow"`.

A story diagram beside short steps (the AutoPay Workflow): `<TextBeside
wideVisual visual={<AutoPayStory />}>` gives the diagram 60%, because its
lanes need about 630px. It sits side by side from 1560px and stacks below
that. The only exception to the 55 / 45 split (`docs/developers/AGENTS.md`).
To make the steps light the diagram's boxes, wrap the list in
`<StorySteps story="…" boxes={[…]}>` (src/components/StorySteps).

### ReferenceAside

Each `ReferenceCard` goes to the right, the rest is the text.

```mdx
import ReferenceAside, { ReferenceCard } from "@site/src/components/ReferenceAside";

<ReferenceAside>

<ReferenceCard title="Retries at a glance">

| Attempt | Wait |
|---|---|
| 1 | none |

</ReferenceCard>

Your text.

</ReferenceAside>
```

### StepShow (no import needed)

```mdx
<StepShow>
<Step image="/img/…/1.png" alt="What it shows" spot="10,20,30,8">

Open **Webhook Config**.

</Step>
</StepShow>
```

`spot` draws a ring: left, top, width, height, in percent of the image. Save
screenshots at 2x. A tall one (an email): add `fitWhole`.

### ApiShortcuts

Around the page's opening text. The endpoints come from the page's
`ApiReference`s. `events` is your list; leave it out if there are none. A page
with only events shows only events.

```mdx
import ApiShortcuts from "@site/src/components/ApiReference/Shortcuts";

<ApiShortcuts events={[
  { name: "payment.paid", meaning: "The customer paid.", href: "#payment-paid", group: "Payment" },
]}>

Your opening text.

</ApiShortcuts>
```

### SplitColumns (in a component)

```tsx
<SplitColumns aside={<ApiPanel label="Example" data={event} />}>
  {text}
</SplitColumns>
```

`asideFirst` puts the right column first on small screens. Without `aside` the
text takes the full width.

### Run

The Run panel works for any API. Each API needs one file,
`ApiExecute/scenarios/<name>/index.ts`, listed in `scenarios/index.ts`: the
request, what it needs first, and what to clean up. `scenarios/autopay/` is the
example. `AutoPayDemo` is for AutoPay only.
