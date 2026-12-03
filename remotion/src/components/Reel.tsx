import React from "react";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { VIDEO, ottu } from "../theme";
import type { Slide } from "../clips/types";

// A reel shows real product screenshots one after another, each under a small
// label, a title and a caption, with a slow zoom and a crossfade. The
// screenshots come straight from the docs `static/` folder (remotion.config.ts
// sets it as Remotion's public folder), so a clip always uses the same images
// as the pages.

const DEFAULT_SECONDS = 3.5;
const FADE_FRAMES = 18;

const framesOf = (slide: Slide) =>
  Math.round((slide.seconds ?? DEFAULT_SECONDS) * VIDEO.fps);

/** Length of a reel in frames: the sum of its slides. */
export const reelFrames = (slides: Slide[]): number =>
  slides.reduce((total, slide) => total + framesOf(slide), 0);

const SlideView: React.FC<{ label: string; slide: Slide; frames: number }> = ({
  label,
  slide,
  frames,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, FADE_FRAMES, frames - FADE_FRAMES, frames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const zoom = interpolate(frame, [0, frames], [1.02, 1.07]);
  return (
    <AbsoluteFill style={{ opacity, alignItems: "center" }}>
      <div style={{ marginTop: 40, textAlign: "center", padding: "0 60px" }}>
        <div style={{ color: ottu.primary, fontWeight: 700, fontSize: 20, letterSpacing: 0.5 }}>
          {label}
        </div>
        <div style={{ fontSize: 34, fontWeight: 700, color: ottu.ink, marginTop: 2 }}>
          {slide.title}
        </div>
        {slide.caption && (
          <div style={{ fontSize: 20, color: ottu.muted, marginTop: 6 }}>{slide.caption}</div>
        )}
      </div>
      <div
        style={{
          marginTop: 24,
          width: "60%",
          flex: 1,
          marginBottom: 40,
          borderRadius: 14,
          overflow: "hidden",
          border: `1px solid ${ottu.border}`,
          boxShadow: "0 12px 40px rgba(0, 0, 0, 0.10)",
          background: ottu.surface,
        }}
      >
        <Img
          src={staticFile(slide.image)}
          style={{
            width: "100%",
            transform: `scale(${zoom})`,
            transformOrigin: "top center",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export type ReelProps = {
  label: string;
  slides: Slide[];
  /** For scripts/render.mjs only (see ClipSpec). */
  output?: string;
  posterSecond?: number;
};

export const Reel: React.FC<ReelProps> = ({ label, slides }) => {
  let start = 0;
  return (
    <AbsoluteFill style={{ background: ottu.background, fontFamily: ottu.fontFamily }}>
      {slides.map((slide, i) => {
        const frames = framesOf(slide);
        const from = start;
        start += frames;
        return (
          <Sequence key={i} from={from} durationInFrames={frames}>
            <SlideView label={label} slide={slide} frames={frames} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
