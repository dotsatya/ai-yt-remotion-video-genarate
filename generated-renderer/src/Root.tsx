
import React from "react";
import { Composition } from "remotion";
import { GeneratedScene } from "./GeneratedScene";
import { ShortEpisode } from "./episode/ShortEpisode";
import {
  EPISODE_FPS,
  EPISODE_HEIGHT,
  EPISODE_WIDTH,
  validateAndBuildTimeline,
} from "./episode/timing";
import { ShortEpisodePayload } from "./episode/types";
import sampleEpisode from "./episode/sample-episode.json";

type SceneProps = {
  duration_seconds: number;
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="GeneratedScene"
        component={GeneratedScene}
        defaultProps={{
          duration_seconds: 35,
        } satisfies SceneProps}
        calculateMetadata={({ props }) => ({
          durationInFrames: (props as SceneProps).duration_seconds * 30,
        })}
        fps={30}
        width={1920}
        height={1080}
      />

      <Composition
        id="ShortEpisode"
        component={ShortEpisode}
        defaultProps={sampleEpisode as unknown as ShortEpisodePayload}
        calculateMetadata={({ props }) => {
          const payload = props as unknown as ShortEpisodePayload;
          const timeline = validateAndBuildTimeline(payload);
          return {
            durationInFrames: timeline.totalFrames,
            fps: EPISODE_FPS,
            width: EPISODE_WIDTH,
            height: EPISODE_HEIGHT,
          };
        }}
        fps={EPISODE_FPS}
        width={EPISODE_WIDTH}
        height={EPISODE_HEIGHT}
      />
    </>
  );
};
