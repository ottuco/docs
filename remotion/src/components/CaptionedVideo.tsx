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
import { ottu } from "../theme";
import type { Caption } from "../clips/types";

// A screen recording with one caption at a time near the bottom: a dark pill,
// numbered in Ottu orange, that fades in and out. The recording comes from
// remotion/sources/ (the public folder when rendering a captioned clip).

const FADE_FRAMES = 8;

const CaptionPill: React.FC<{ number: number; text: string; frames: number }> = ({
  number,
  text,
  frames,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, FADE_FRAMES, frames - FADE_FRAMES, frames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const rise = interpolate(frame, [0, FADE_FRAMES], [8, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 34 }}>
      <div
        style={{
          opacity,
          transform: `translateY(${rise}px)`,
          display: "flex",
          alignItems: "center",
          gap: 14,
          maxWidth: "78%",
          padding: "12px 22px 12px 12px",
          borderRadius: 999,
          background: `${ottu.ink}EB`, // charcoal, 92% opaque
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.25)",
          fontFamily: ottu.fontFamily,
        }}
      >
        <span
          style={{
            flex: "none",
            width: 34,
            height: 34,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            background: ottu.primary,
            color: "#fff",
            fontWeight: 700,
            fontSize: 18,
          }}
        >
          {number}
        </span>
        <span style={{ color: "#fff", fontSize: 24, fontWeight: 500, lineHeight: 1.3 }}>{text}</span>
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
        const frames = Math.round((caption.to - caption.from) * fps);
        return (
          <Sequence key={i} from={from} durationInFrames={frames} layout="none">
            <CaptionPill number={i + 1} text={caption.text} frames={frames} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
