// Page text lighting boxes of a story diagram, and the diagram telling the
// text which box is lit (#161111 R23: the Workflow steps beside the AutoPay
// diagram light up its boxes). They talk through window events, so the text
// can sit anywhere on the page, for example in a <TextBeside> next to it.
//
// The diagram takes part when it has a `name` (StoryProps.name); the text
// uses <StorySteps story="<name>"> (src/components/StorySteps).
import { useEffect, useRef } from "react";

/** What the text asks: light `step` (1-based), or nothing when null. */
export type StoryLightRequest = {
  story: string;
  step: number | null;
  /** true: keep it lit (a click); false: only while pointed at. */
  pin: boolean;
};

/** What the diagram tells: the step lit now, or null. */
export type StoryLitNotice = { story: string; step: number | null };

const REQUEST = "ottu:story-light";
const NOTICE = "ottu:story-lit";

export function requestStoryLight(detail: StoryLightRequest): void {
  window.dispatchEvent(new CustomEvent<StoryLightRequest>(REQUEST, { detail }));
}

export function noticeStoryLit(detail: StoryLitNotice): void {
  window.dispatchEvent(new CustomEvent<StoryLitNotice>(NOTICE, { detail }));
}

/** Calls `handle` with every event of `type` meant for `story`. The latest
 * `handle` is used, so it needs no memoising. */
function useStoryEvent<T extends { story: string }>(
  type: string,
  story: string | undefined,
  handle: (detail: T) => void,
): void {
  const latest = useRef(handle);
  latest.current = handle;
  useEffect(() => {
    if (!story) return;
    const listener = (e: Event) => {
      const detail = (e as CustomEvent<T>).detail;
      if (detail?.story === story) latest.current(detail);
    };
    window.addEventListener(type, listener);
    return () => window.removeEventListener(type, listener);
  }, [type, story]);
}

/** In the diagram: the text's requests. */
export const useStoryLightRequests = (
  story: string | undefined,
  handle: (r: StoryLightRequest) => void,
): void => useStoryEvent(REQUEST, story, handle);

/** In the text: which step the diagram lights. */
export const useStoryLitNotices = (
  story: string | undefined,
  handle: (n: StoryLitNotice) => void,
): void => useStoryEvent(NOTICE, story, handle);
