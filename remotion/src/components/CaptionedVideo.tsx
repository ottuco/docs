import React from "react";
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { fadeInOut, MIN_FRAMES } from "./fade";
import { ottu } from "../theme";
import type { Caption } from "../clips/types";

// A screen recording with one caption at a time, near the bottom edge (or the
// top, per caption): a see-through charcoal pill, numbered in Ottu orange, that
// fades in and out. See-through and small so it never hides what it describes. The recording comes from
// remotion/sources/ (the public folder when rendering a captioned clip).

const FADE_FRAMES = 8;

const CaptionPill: React.FC<{ number: number; text: string; frames: number; place: "top" | "bottom" }> = ({
  number,
  text,
  frames,
  place,
}) => {
  const frame = useCurrentFrame();
  const opacity = fadeInOut(frame, frames, FADE_FRAMES);
  const rise = interpolate(frame, [0, FADE_FRAMES], [place === "top" ? -8 : 8, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill
      style={{
        justifyContent: place === "top" ? "flex-start" : "flex-end",
        alignItems: "center",
        padding: place === "top" ? "14px 0 0" : "0 0 14px",
      }}
    >
      <div
        style={{
          opacity,
          transform: `translateY(${rise}px)`,
          display: "flex",
          alignItems: "center",
          gap: 12,
          // At the top, between the page's logo and its language switch.
          maxWidth: place === "top" ? "56%" : "78%",
          padding: "8px 18px 8px 8px",
          borderRadius: 999,
          background: `${ottu.ink}B3`, // charcoal, 70% opaque: the page shows through
          boxShadow: "0 4px 14px rgba(0, 0, 0, 0.18)",
          fontFamily: ottu.fontFamily,
        }}
      >
        <span
          style={{
            flex: "none",
            width: 28,
            height: 28,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            background: ottu.primary,
            color: "#fff",
            fontWeight: 700,
            fontSize: 15,
          }}
        >
          {number}
        </span>
        <span style={{ color: "#fff", fontSize: 21, fontWeight: 500, lineHeight: 1.3, textShadow: "0 1px 2px rgba(0, 0, 0, 0.35)" }}>
          {text}
        </span>
      </div>
    </AbsoluteFill>
  );
};

export type CaptionedVideoProps = {
  video: string;
  captions: Caption[];
  /** For scripts/render.mjs only (see ClipSpec). */
  output?: string;
  posterSecond?: number;
};

export const CaptionedVideo: React.FC<CaptionedVideoProps> = ({ video, captions }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: ottu.background }}>
      <OffthreadVideo src={staticFile(video)} muted />
      {captions.map((caption, i) => {
        const from = Math.round(caption.from * fps);
        // A caption with `to` at or before `from` still gets a few frames:
        // a <Sequence> of 0 frames stops the render.
        const frames = Math.max(MIN_FRAMES, Math.round((caption.to - caption.from) * fps));
        return (
          <Sequence key={i} from={from} durationInFrames={frames} layout="none">
            <CaptionPill number={i + 1} text={caption.text} frames={frames} place={caption.place ?? "bottom"} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
