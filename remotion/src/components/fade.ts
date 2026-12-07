import { interpolate } from "remotion";

/** Shortest slide or caption, in frames: enough for a fade in and out. */
export const MIN_FRAMES = 3;

/**
 * Opacity that fades in over `fadeFrames`, holds, and fades out by the last
 * frame. A short slide or caption gets a shorter fade, so the points stay in
 * increasing order (Remotion's interpolate throws otherwise).
 */
export const fadeInOut = (frame: number, frames: number, fadeFrames: number): number => {
  const length = Math.max(MIN_FRAMES, frames);
  const fade = Math.max(1, Math.min(fadeFrames, Math.floor((length - 1) / 2)));
  return interpolate(frame, [0, fade, length - fade, length], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};
