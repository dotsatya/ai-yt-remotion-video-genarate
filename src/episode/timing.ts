import {
  EpisodeScene,
  EpisodeValidationError,
  SceneTransition,
  ShortEpisodePayload,
} from "./types";

export const EPISODE_FPS = 30;
export const EPISODE_WIDTH = 1080;
export const EPISODE_HEIGHT = 1920;

export const MIN_EPISODE_MS = 22_000;
export const MAX_EPISODE_MS = 30_000;
export const MIN_EPISODE_FRAMES = 660;
export const MAX_EPISODE_FRAMES = 900;
export const MIN_VISIBLE_FRAMES = 30;

export interface ComputedSceneTiming {
  scene: EpisodeScene;
  startFrame: number;
  endFrame: number;
  baseFrames: number;
  sequenceDurationFrames: number;
  transitionOut: SceneTransition | null;
  transitionOutFrames: number;
}

export interface ComputedTimeline {
  totalFrames: number;
  totalDurationMs: number;
  scenes: ComputedSceneTiming[];
}

/**
 * Single consistent milliseconds-to-frames conversion used across
 * episode duration, scene boundaries, transitions, and captions.
 */
export function msToFrame(ms: number): number {
  return Math.round((ms * EPISODE_FPS) / 1000);
}

export function validateAndBuildTimeline(
  payload: ShortEpisodePayload,
): ComputedTimeline {
  const { narration, scenes, captions } = payload;

  if (!narration || !Number.isFinite(narration.duration_ms)) {
    throw new EpisodeValidationError(
      "INVALID_PAYLOAD",
      "narration.duration_ms is required and must be a finite number.",
    );
  }

  if (narration.duration_ms > MAX_EPISODE_MS) {
    throw new EpisodeValidationError(
      "NARRATION_TOO_LONG",
      `Narration duration (${narration.duration_ms}ms) exceeds maximum ${MAX_EPISODE_MS}ms by ${narration.duration_ms - MAX_EPISODE_MS}ms. Please revise the script rather than truncating or speeding up audio.`,
      {
        duration_ms: narration.duration_ms,
        max_ms: MAX_EPISODE_MS,
        excess_ms: narration.duration_ms - MAX_EPISODE_MS,
      },
    );
  }

  if (narration.duration_ms < MIN_EPISODE_MS) {
    throw new EpisodeValidationError(
      "NARRATION_TOO_SHORT",
      `Narration duration (${narration.duration_ms}ms) is shorter than minimum ${MIN_EPISODE_MS}ms by ${MIN_EPISODE_MS - narration.duration_ms}ms. Please add content rather than stretching narration.`,
      {
        duration_ms: narration.duration_ms,
        min_ms: MIN_EPISODE_MS,
        missing_ms: MIN_EPISODE_MS - narration.duration_ms,
      },
    );
  }

  if (!Array.isArray(scenes) || scenes.length === 0) {
    throw new EpisodeValidationError(
      "INVALID_SCENE_TIMING",
      "Episode must contain at least one scene.",
    );
  }

  // Validate contiguous ms boundaries against narration
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const seg = scene.narration_segment;

    if (
      !seg ||
      !Number.isFinite(seg.start_ms) ||
      !Number.isFinite(seg.end_ms) ||
      seg.end_ms <= seg.start_ms
    ) {
      throw new EpisodeValidationError(
        "INVALID_SCENE_TIMING",
        `Scene ${scene.scene_number} has invalid narration_segment (${seg?.start_ms}..${seg?.end_ms}).`,
        { scene_number: scene.scene_number, narration_segment: seg },
      );
    }

    if (i === 0 && seg.start_ms !== 0) {
      throw new EpisodeValidationError(
        "INVALID_SCENE_TIMING",
        `First scene (${scene.scene_number}) must start at 0ms, got ${seg.start_ms}ms.`,
        { scene_number: scene.scene_number, start_ms: seg.start_ms },
      );
    }

    if (i > 0) {
      const prevEnd = scenes[i - 1].narration_segment.end_ms;
      if (seg.start_ms !== prevEnd) {
        throw new EpisodeValidationError(
          "INVALID_SCENE_TIMING",
          `Scene ${scene.scene_number} starts at ${seg.start_ms}ms, expected ${prevEnd}ms (no gaps or overlaps allowed).`,
          {
            scene_number: scene.scene_number,
            expected_start_ms: prevEnd,
            actual_start_ms: seg.start_ms,
          },
        );
      }
    }

    if (i === scenes.length - 1 && seg.end_ms !== narration.duration_ms) {
      throw new EpisodeValidationError(
        "INVALID_SCENE_TIMING",
        `Final scene (${scene.scene_number}) ends at ${seg.end_ms}ms, expected narration.duration_ms (${narration.duration_ms}ms).`,
        {
          scene_number: scene.scene_number,
          expected_end_ms: narration.duration_ms,
          actual_end_ms: seg.end_ms,
        },
      );
    }
  }

  // Convert boundary timestamps once so adjacent scenes share exact integer frame boundaries
  const totalFrames = msToFrame(narration.duration_ms);
  const boundaryFrames: number[] = scenes.map((s) =>
    msToFrame(s.narration_segment.start_ms),
  );
  boundaryFrames.push(totalFrames);

  const computedScenes: ComputedSceneTiming[] = [];

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const startFrame = boundaryFrames[i];
    const endFrame = boundaryFrames[i + 1];
    const baseFrames = endFrame - startFrame;

    if (baseFrames <= 0) {
      throw new EpisodeValidationError(
        "INVALID_SCENE_TIMING",
        `Scene ${scene.scene_number} converted to ${baseFrames} frames (must be > 0).`,
        { scene_number: scene.scene_number, baseFrames },
      );
    }

    const isLast = i === scenes.length - 1;
    const rawTransition = scene.transition_after;

    if (
      isLast &&
      rawTransition &&
      rawTransition.type !== "none" &&
      rawTransition.duration_frames > 0
    ) {
      throw new EpisodeValidationError(
        "INVALID_SCENE_TIMING",
        `Final scene (${scene.scene_number}) must not define a trailing transition.`,
        { scene_number: scene.scene_number, transition_after: rawTransition },
      );
    }

    const transitionOut =
      !isLast &&
      rawTransition &&
      rawTransition.type !== "none" &&
      rawTransition.duration_frames > 0
        ? rawTransition
        : null;

    const transitionOutFrames = transitionOut
      ? transitionOut.duration_frames
      : 0;

    if (transitionOutFrames < 0 || !Number.isInteger(transitionOutFrames)) {
      throw new EpisodeValidationError(
        "TRANSITION_EXCEEDS_SCENE",
        `Scene ${scene.scene_number} has invalid transition duration_frames (${transitionOutFrames}).`,
        { scene_number: scene.scene_number, transitionOutFrames },
      );
    }

    const transitionInFrames =
      i > 0 ? computedScenes[i - 1].transitionOutFrames : 0;

    const visibleFrames = baseFrames - transitionInFrames - transitionOutFrames;
    if (visibleFrames < MIN_VISIBLE_FRAMES) {
      throw new EpisodeValidationError(
        "TRANSITION_EXCEEDS_SCENE",
        `Scene ${scene.scene_number} has only ${visibleFrames} visible frames after transitions (minimum ${MIN_VISIBLE_FRAMES} frames required).`,
        {
          scene_number: scene.scene_number,
          baseFrames,
          transitionInFrames,
          transitionOutFrames,
          visibleFrames,
          minVisibleFrames: MIN_VISIBLE_FRAMES,
        },
      );
    }

    // Add outgoing overlap back into sequenceDurationFrames so TransitionSeries
    // keeps every scene anchored to its exact narration startFrame.
    const sequenceDurationFrames = baseFrames + transitionOutFrames;

    computedScenes.push({
      scene,
      startFrame,
      endFrame,
      baseFrames,
      sequenceDurationFrames,
      transitionOut,
      transitionOutFrames,
    });
  }

  // Validate captions relative to complete episode (non-overlapping)
  if (captions && Array.isArray(captions.items)) {
    let prevEnd = 0;
    for (let i = 0; i < captions.items.length; i++) {
      const cap = captions.items[i];
      if (
        !Number.isFinite(cap.start_ms) ||
        !Number.isFinite(cap.end_ms) ||
        cap.start_ms < 0 ||
        cap.end_ms <= cap.start_ms ||
        cap.end_ms > narration.duration_ms ||
        cap.start_ms < prevEnd
      ) {
        throw new EpisodeValidationError(
          "INVALID_CAPTION_TIMING",
          `Caption item ${i} ("${cap.text}") has invalid or overlapping timing (${cap.start_ms}..${cap.end_ms}ms) for episode duration ${narration.duration_ms}ms.`,
          { index: i, caption: cap, duration_ms: narration.duration_ms },
        );
      }
      prevEnd = cap.end_ms;
    }
  }

  return {
    totalFrames,
    totalDurationMs: narration.duration_ms,
    scenes: computedScenes,
  };
}
