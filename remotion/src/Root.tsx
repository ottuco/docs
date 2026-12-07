import React from "react";
import { Composition } from "remotion";
import { VIDEO } from "./theme";
import { Reel, reelFrames } from "./components/Reel";
import { CaptionedVideo } from "./components/CaptionedVideo";
import { clips } from "./clips";

// One composition per clip in src/clips/index.ts. `output` and `posterSecond`
// ride along in the props for scripts/render.mjs; the components ignore them.
export const RemotionRoot: React.FC = () => (
  <>
    {clips.map((clip) =>
      clip.kind === "reel" ? (
        <Composition
          key={clip.id}
          id={clip.id}
          component={Reel}
          defaultProps={{
            label: clip.label,
            slides: clip.slides,
            output: clip.output,
            posterSecond: clip.posterSecond,
          }}
          durationInFrames={reelFrames(clip.slides)}
          fps={VIDEO.fps}
          width={VIDEO.width}
          height={VIDEO.height}
        />
      ) : (
        <Composition
          key={clip.id}
          id={clip.id}
          component={CaptionedVideo}
          defaultProps={{
            video: clip.video,
            captions: clip.captions,
            output: clip.output,
            posterSecond: clip.posterSecond,
          }}
          durationInFrames={Math.round(clip.seconds * VIDEO.fps)}
          fps={VIDEO.fps}
          width={clip.width}
          height={clip.height}
        />
      ),
    )}
  </>
);
