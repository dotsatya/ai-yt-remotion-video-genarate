import { Composition } from "remotion";
import { ModularArchitecture } from "./ModularArchitecture";
import { GeneratedScene } from "./generated/GeneratedScene";
import { ShortEpisode } from "./episode/ShortEpisode";
import {
  EPISODE_FPS,
  EPISODE_HEIGHT,
  EPISODE_WIDTH,
  validateAndBuildTimeline,
} from "./episode/timing";
import { ShortEpisodePayload } from "./episode/types";
import sceneData from "../scene-data.json";
import sampleEpisode from "./episode/sample-episode.json";

export const MyComposition = () => {
  return (
    <>
      <Composition
        id="ModularArchitecture"
        component={ModularArchitecture}
        defaultProps={sceneData}
        durationInFrames={sceneData.duration_seconds * 30}
        fps={30}
        width={1920}
        height={1080}
      />

      <Composition
        id="GeneratedScene"
        component={GeneratedScene}
        durationInFrames={sceneData.duration_seconds * 30}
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