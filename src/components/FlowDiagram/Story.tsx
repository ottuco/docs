// Story (swimlane) diagram: one column per actor, steps read top to bottom in
// time order, each card says what happens in plain words.
//
// How the reader uses it:
// - Hover an actor chip or a card to preview it (that actor's steps, or the
//   card and the steps it links to).
// - Click, tap or press Enter on a chip or a card to pin it; again to unpin.
//   Click empty canvas or press Escape to see the whole story again.
// - With `journeys`, a panel under the diagram describes what is pinned, or
//   walks a journey one stop at a time.
//
// Arrow shapes live in storyRoutes.ts, the focus CSS in storyFocus.ts, the
// node ids in storyIds.ts and the panel in StoryPanel.tsx.
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useColorMode } from "@docusaurus/theme-common";
import { ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import Icon from "@mdi/react";
import { mdiPlay } from "@mdi/js";
import {
  CardNode,
  FitOnResize,
  Title,
  edgeLook,
  edgeTypes,
  fitPadding,
  readOnlyFlow,
  type CardData,
} from "./parts";
import {
  STORY_CONTROLS_GAP,
  STORY_CONTROLS_W,
  STORY_FIT_PCT,
  STORY_PANEL_GAP,
  textLeftStyle,
  STORY_BODY_PAD,
  storyBodyHeight,
  storyCardW,
  storyFillCardW,
  storyFillGap,
  storyGap,
  storyCardTops,
  storyLanesHeight,
  storyMaxWidth,
  storyMinWidth,
  storySideAt,
} from "./layout";
import { routeLink } from "./storyRoutes";
import { focusCss, type Hover, type Pin } from "./storyFocus";
import { laneId, linkId, stepId, stepOf } from "./storyIds";
import StoryPanel from "./StoryPanel";
import { noticeStoryLit, useStoryLightRequests } from "./storyLight";
import { useWidthFlag } from "./useWidthFlag";
import type { StoryLane, StoryProps } from "./types";
import styles from "./styles.module.css";

function LaneHead({ data }: NodeProps): React.JSX.Element {
  const d = data as StoryLane & { height: number };
  return (
    <div className={styles.laneCol} style={{ height: d.height }}>
      <div className={styles.laneHead}>
        <Icon path={d.icon} size={0.6} />
        {d.title}
      </div>
    </div>
  );
}

const nodeTypes = { card: CardNode, lane: LaneHead };

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Data reaching here is already cleaned by StoryDiagram (index.tsx): lanes in
// range, no links or journey stops pointing at missing steps.
// Narrower than this (the site's phone layout), a button column would leave
// the lanes too little room: the buttons go back above them.
const NARROW = "(max-width: 996px)";

/** True while the window is narrower than `query` says. */
function useNarrow(query: string): boolean {
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setNarrow(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return narrow;
}

/** Width of `ref`'s element, kept up to date; 0 before it is measured. */
function useWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width)),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

export default function Story(input: StoryProps): React.JSX.Element {
  const narrow = useNarrow(NARROW);
  const props: StoryProps =
    narrow && input.controls === "side" ? { ...input, controls: "top" } : input;
  const {
    title,
    sub,
    lanes,
    steps,
    links,
    animate = true,
    maxHeight,
    controls = "top",
    fillWidth = false,
    textLeft = false,
    name,
  } = props;
  const journeys = props.journeys ?? [];
  const hasPanel = journeys.length > 0;
  const { colorMode } = useColorMode();
  const scope = `fd-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  // What the reader is looking at: one thing pinned, one thing hovered.
  const [pin, setPin] = useState<Pin>(null);
  const [hover, setHover] = useState<Hover>(null);
  const [stop, setStop] = useState(0); // current stop of the pinned journey
  // The step the page text points at (storyLight.ts), outlined while it does.
  const [marked, setMarked] = useState<number | null>(null);
  // A pin made from the page text: the reader is reading that text, so the
  // page must not scroll away to show the panel (the effect below).
  const pinnedFromText = useRef(false);

  /** Index of what is pinned, if it is of this kind. */
  const pinnedOf = (kind: NonNullable<Pin>["kind"]) =>
    pin?.kind === kind ? pin.i : null;
  const journeyIndex = pinnedOf("journey");
  const journey = journeyIndex !== null ? journeys[journeyIndex] : null;
  const walked = journey
    ? journey.stops.slice(0, stop + 1).map((x) => x.step)
    : [];

  // The body (lanes and cards). With `fillWidth` the lanes share its width.
  const body = useRef<HTMLDivElement>(null);
  const bodyWidth = useWidth(body);
  const filling = fillWidth && bodyWidth > 0;
  const gap = filling
    ? storyFillGap(lanes.length, bodyWidth, STORY_FIT_PCT)
    : storyGap(lanes.length);
  const cardW = filling ? storyFillCardW(gap) : storyCardW(lanes.length);
  const lanesHeight = storyLanesHeight(props);
  const nodes: Node[] = useMemo(() => {
    const cardTops = storyCardTops({ steps, links });
    const cardX = (lane: number) => lane * gap + (gap - cardW) / 2;
    return [
      ...lanes.map((l, i) => ({
        id: laneId(i),
        type: "lane",
        position: { x: i * gap, y: 0 },
        data: { ...l, height: lanesHeight },
        style: { width: gap },
        selectable: false,
        focusable: false,
        zIndex: -1,
      })),
      ...steps.map((s, i) => ({
        id: stepId(i + 1),
        type: "card",
        position: { x: cardX(s.lane), y: cardTops[i] },
        ariaLabel: `Step ${i + 1}: ${s.title}${s.sub ? `, ${s.sub}` : ""}`,
        data: {
          title: s.title,
          sub: s.sub,
          icon: s.icon,
          tone: s.tone,
          num: i + 1,
          width: cardW,
        } as CardData,
      })),
    ];
  }, [lanes, steps, links, gap, cardW, lanesHeight]);

  const edges: Edge[] = useMemo(
    () =>
      links.map(([from, to, text, kind], i) => {
        const route = routeLink(steps, from, to, gap, cardW);
        return {
          id: linkId(i),
          type: "step",
          source: stepId(from),
          target: stepId(to),
          sourceHandle: route.sourceHandle,
          targetHandle: route.targetHandle,
          data: { text, kind, ...route.data },
          ...edgeLook(kind, animate),
        };
      }),
    [links, steps, gap, cardW, animate],
  );

  // With `maxHeight` the body scrolls: keep the journey's current card in
  // view. Scroll the body ourselves; scrollIntoView would also scroll React
  // Flow's own pane.
  useEffect(() => {
    const el = body.current;
    if (!maxHeight || !el || !journey) return;
    const card = el.querySelector(
      `[data-id="${stepId(journey.stops[stop].step)}"]`,
    );
    if (!card) return;
    const y =
      el.scrollTop +
      card.getBoundingClientRect().top -
      el.getBoundingClientRect().top -
      el.clientHeight / 3;
    el.scrollTo({
      top: Math.max(0, y),
      behavior: reducedMotion() ? "auto" : "smooth",
    });
  }, [maxHeight, journey, stop]);

  // The caption goes beside the diagram only when diagram + caption fit the
  // container; measured, not guessed from the viewport.
  const wrap = useRef<HTMLDivElement>(null);
  const side = useWidthFlag(wrap, storySideAt(props), hasPanel);

  // On a narrow screen the panel sits below the diagram. After a click, scroll
  // down just enough to show it, but never so far that the clicked step
  // leaves the screen.
  useEffect(() => {
    const fromText = pinnedFromText.current;
    pinnedFromText.current = false;
    if (!pin || side || fromText) return;
    const panel = document.getElementById(`${scope}-panel`);
    if (!panel) return;
    let delta =
      panel.getBoundingClientRect().bottom - (window.innerHeight - 12);
    if (delta <= 0) return;
    const stepNo =
      pin.kind === "step"
        ? pin.i
        : pin.kind === "journey"
          ? walked[walked.length - 1]
          : null;
    const node = stepNo
      ? document.querySelector(`#${scope} [data-id="${stepId(stepNo)}"]`)
      : null;
    if (node) {
      const NAVBAR = 72; // navbar plus a little air
      delta = Math.min(
        delta,
        Math.max(0, node.getBoundingClientRect().top - NAVBAR),
      );
    }
    if (delta > 0)
      window.scrollBy({
        top: delta,
        behavior: reducedMotion() ? "auto" : "smooth",
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `walked` follows `stop`
  }, [scope, pin, stop, side]);

  // Clicking the pinned thing again unpins it. A click also drops the hover
  // preview: touch never sends mouseleave, and after unpinning the reader
  // should see the whole story.
  // The reader acting in the diagram takes over from the page text: whatever
  // step the text lit (`marked`) is dropped.
  const hoverHere = (next: Hover) => {
    setMarked(null);
    setHover(next);
  };
  const toggle = (next: NonNullable<Pin>) => {
    setMarked(null);
    setHover(null);
    setStop(0);
    setPin(pinnedOf(next.kind) === next.i ? null : next);
  };
  const showAll = () => {
    setMarked(null);
    setHover(null);
    setPin(null);
  };
  // A card pins its step; a lane column is empty canvas, so it shows all.
  const pickNode = (id: string) => {
    const step = stepOf(id);
    if (step === null) showAll();
    else toggle({ kind: "step", i: step });
  };
  // Page text lights a step: pointing at it previews it, a click pins it.
  useStoryLightRequests(name, ({ step, pin: keep }) => {
    if (keep) {
      if (step === null) showAll();
      else {
        pinnedFromText.current = true;
        toggle({ kind: "step", i: step });
      }
      return;
    }
    setMarked(step);
    setHover(step === null ? null : { kind: "step", i: step });
  });
  // ...and is told which step is lit, from either side, to mark its line.
  const litStep =
    marked ??
    (hover?.kind === "step" ? hover.i : null) ??
    (pin?.kind === "step" && !hover ? pin.i : null);
  useEffect(() => {
    if (name) noticeStoryLit({ story: name, step: litStep });
  }, [name, litStep]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return showAll();
    if (e.key !== "Enter" && e.key !== " ") return;
    // React Flow does not fire onNodeClick from the keyboard.
    const id = (e.target as HTMLElement)
      .closest(".react-flow__node")
      ?.getAttribute("data-id");
    if (id) {
      e.preventDefault();
      pickNode(id);
    }
  };

  const css = focusCss({
    scope,
    hover,
    pin,
    walked,
    laneCount: lanes.length,
    steps,
    links,
    marked,
  });

  // The side buttons, the journey buttons, and the body (lanes and cards):
  // above one another, or with `controls="side"` the buttons in a column on
  // the left of the body.
  const sideChips = (
    <div className={styles.chips} role="group" aria-label="Show one side only">
      {lanes
        .map((l, i) => ({ l, i }))
        .sort((a, b) => (a.l.chipOrder ?? a.i) - (b.l.chipOrder ?? b.i))
        .map(({ l, i }) => (
          <button
            key={i}
            type="button"
            className={`${styles.chip} ${pinnedOf("lane") === i ? styles.chipOn : ""}`}
            aria-pressed={pinnedOf("lane") === i}
            onMouseEnter={() => hoverHere({ kind: "lane", i })}
            onMouseLeave={() => hoverHere(null)}
            onFocus={() => hoverHere({ kind: "lane", i })}
            onBlur={() => hoverHere(null)}
            onClick={() => toggle({ kind: "lane", i })}
          >
            <Icon path={l.icon} size={controls === "side" ? 0.65 : 0.55} />
            {l.chip}
            {controls === "side" ? (
              <span className={styles.chipCount}>
                {steps.filter((s) => s.lane === i).length} steps
              </span>
            ) : null}
          </button>
        ))}
    </div>
  );
  const journeyChips = hasPanel ? (
    <div className={styles.chips} role="group" aria-label="Walk a journey">
      {journeys.map((j, i) => (
        <button
          key={i}
          type="button"
          className={`${styles.chip} ${pinnedOf("journey") === i ? styles.chipOn : ""}`}
          aria-pressed={pinnedOf("journey") === i}
          onClick={() => toggle({ kind: "journey", i })}
        >
          {controls === "side" ? <Icon path={mdiPlay} size={0.65} /> : null}
          {j.name}
          {controls === "side" ? (
            <span className={styles.chipCount}>{j.stops.length} stops</span>
          ) : null}
        </button>
      ))}
    </div>
  ) : null;
  // The body: lanes and cards. With `maxHeight` it is shorter than the lanes
  // and scrolls; the title and buttons stay in view.
  const storyBody = (
    <div
      ref={body}
      className={styles.storyBody}
      style={{ height: storyBodyHeight(props) }}
    >
      <div
        className={styles.frame}
        style={{ height: lanesHeight + STORY_BODY_PAD }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          colorMode={colorMode}
          fitView
          fitViewOptions={{ padding: fitPadding(STORY_FIT_PCT), maxZoom: 1 }}
          {...readOnlyFlow}
          onNodeMouseEnter={(_, n) => {
            const step = stepOf(n.id);
            if (step !== null) hoverHere({ kind: "step", i: step });
          }}
          onNodeMouseLeave={() => hoverHere(null)}
          onNodeClick={(_, n) => pickNode(n.id)}
          onPaneClick={showAll}
        >
          {/* Refit when the lanes widen, not only when the canvas resizes. */}
          <FitOnResize pct={STORY_FIT_PCT} refit={gap} />
        </ReactFlow>
      </div>
    </div>
  );

  const panel = hasPanel ? (
    <StoryPanel
      asText={textLeft}
      id={`${scope}-panel`}
      lanes={lanes}
      steps={steps}
      journey={journey}
      stop={stop}
      pinnedLane={pinnedOf("lane")}
      pinnedStep={pinnedOf("step")}
      onStop={setStop}
      onEscape={showAll}
    />
  ) : null;
  // controls="side": the explanation sits under the buttons, so the column is
  // used top to bottom and the text is next to what the reader picked.
  const panelInSide = controls === "side" && hasPanel;

  const maxWidth = storyMaxWidth(props);
  const diagram = (
    <div className={styles.scroller} style={{ maxWidth }}>
      <div
        id={scope}
        onKeyDown={onKeyDown}
        className={`${styles.canvas} ${styles.frame} ${styles.story}`}
        // Height follows the content: the title and chips may wrap.
        style={{ height: "auto", minWidth: storyMinWidth(props) }}
      >
        {css ? <style>{css}</style> : null}
        <Title title={title} sub={sub} />
        {controls === "side" ? (
          <div
            className={styles.storySide}
            style={{
              gridTemplateColumns: `${STORY_CONTROLS_W}px minmax(0, 1fr)`,
              gap: STORY_CONTROLS_GAP,
            }}
          >
            <div className={styles.controls}>
              <div className={styles.controlsLabel}>Who does what</div>
              {sideChips}
              {journeyChips && (
                <>
                  <hr className={styles.controlsSep} />
                  <div className={styles.controlsLabel}>Walk a journey</div>
                  {journeyChips}
                </>
              )}
              {panelInSide && (
                <>
                  <hr className={styles.controlsSep} />
                  {panel}
                </>
              )}
            </div>
            {storyBody}
          </div>
        ) : (
          <>
            {sideChips}
            {journeyChips}
            {storyBody}
          </>
        )}
      </div>
    </div>
  );

  if (!hasPanel || panelInSide) return diagram;

  // With `textLeft` and room for both, the explanation is page text on the
  // left (first in the DOM too, so it is read before the diagram).
  // The panel moves, never the diagram: moving the diagram would remount it
  // (React Flow mounted twice, and useWidth left watching a detached body).
  const textBeside = side && textLeft;
  return (
    <div
      ref={wrap}
      className={`${styles.storyWrap} ${side ? styles.storyWrapSide : ""} ${textBeside ? styles.storyWrapTextLeft : ""}`}
      style={textBeside ? { ...textLeftStyle, maxWidth } : { gap: STORY_PANEL_GAP, maxWidth }}
    >
      {textBeside && panel}
      {diagram}
      {!textBeside && panel}
    </div>
  );
}
