import { EPISODE_FPS, msToFrame } from "./timing";
import { EpisodeBgm, EpisodeValidationError, NarrationSegment } from "./types";

export const DEFAULT_BGM_VOLUME = 0.15;
export const MAX_BGM_VOLUME = 0.4;
export const DEFAULT_DUCKED_VOLUME = 0.05;
export const DEFAULT_DUCK_ATTACK_FRAMES = 6;
export const DEFAULT_DUCK_RELEASE_FRAMES = 8;
export const DEFAULT_FADE_OUT_MS = 1500;

export function validateBgmConfig(bgm?: EpisodeBgm): void {
  if (!bgm) return;

  if (!Number.isFinite(bgm.volume) || bgm.volume < 0 || bgm.volume > MAX_BGM_VOLUME) {
    throw new EpisodeValidationError(
      "INVALID_PAYLOAD",
      `bgm.volume (${bgm.volume}) must be between 0 and ${MAX_BGM_VOLUME}.`,
      { volume: bgm.volume, max: MAX_BGM_VOLUME },
    );
  }

  if (bgm.ducked_volume !== undefined) {
    if (
      !Number.isFinite(bgm.ducked_volume) ||
      bgm.ducked_volume < 0 ||
      bgm.ducked_volume > bgm.volume
    ) {
      throw new EpisodeValidationError(
        "INVALID_PAYLOAD",
        `bgm.ducked_volume (${bgm.ducked_volume}) must be between 0 and bgm.volume (${bgm.volume}).`,
        { ducked_volume: bgm.ducked_volume, volume: bgm.volume },
      );
    }
  }

  if (!Number.isFinite(bgm.fade_out_ms) || bgm.fade_out_ms < 0) {
    throw new EpisodeValidationError(
      "INVALID_PAYLOAD",
      `bgm.fade_out_ms (${bgm.fade_out_ms}) must be >= 0.`,
      { fade_out_ms: bgm.fade_out_ms },
    );
  }
}

/**
 * Computes BGM volume at a given frame, combining:
 * 1. Smooth narration-driven ducking (attack/release ramps around active speech windows)
 * 2. Smooth fade-out over the final `fade_out_ms` (default 45 frames / 1.5s)
 */
export function computeBgmVolumeAtFrame(
  frame: number,
  totalFrames: number,
  bgm: EpisodeBgm,
  activeWindows: NarrationSegment[],
): number {
  const baseVolume = Math.min(
    MAX_BGM_VOLUME,
    Math.max(0, bgm.volume ?? DEFAULT_BGM_VOLUME),
  );
  const duckedVolume = Math.min(
    baseVolume,
    Math.max(0, bgm.ducked_volume ?? Math.min(DEFAULT_DUCKED_VOLUME, baseVolume * 0.35)),
  );
  const attackFrames = Math.max(1, bgm.duck_attack_frames ?? DEFAULT_DUCK_ATTACK_FRAMES);
  const releaseFrames = Math.max(1, bgm.duck_release_frames ?? DEFAULT_DUCK_RELEASE_FRAMES);

  // Determine ducking factor in [0, 1] where 1 = fully ducked (narration active)
  let duckFactor = 0;
  for (const win of activeWindows) {
    const startF = msToFrame(win.start_ms);
    const endF = msToFrame(win.end_ms);

    let winFactor = 0;
    if (frame >= startF && frame <= endF) {
      winFactor = 1;
    } else if (frame >= startF - attackFrames && frame < startF) {
      winFactor = (frame - (startF - attackFrames)) / attackFrames;
    } else if (frame > endF && frame <= endF + releaseFrames) {
      winFactor = 1 - (frame - endF) / releaseFrames;
    }

    if (winFactor > duckFactor) {
      duckFactor = winFactor;
    }
  }

  const duckedLevel = baseVolume * (1 - duckFactor) + duckedVolume * duckFactor;

  const fadeOutFrames = Math.max(
    1,
    msToFrame(bgm.fade_out_ms ?? DEFAULT_FADE_OUT_MS),
  );
  const fadeStartFrame = Math.max(0, totalFrames - fadeOutFrames);

  if (frame >= fadeStartFrame) {
    const remaining = Math.max(0, totalFrames - 1 - frame);
    const fadeMultiplier = Math.min(1, remaining / fadeOutFrames);
    return Number((duckedLevel * fadeMultiplier).toFixed(4));
  }

  return Number(duckedLevel.toFixed(4));
}

export function shouldLoopBgm(
  bgm: EpisodeBgm,
  narrationDurationMs: number,
): boolean {
  if (typeof bgm.duration_ms === "number" && Number.isFinite(bgm.duration_ms)) {
    return bgm.duration_ms < narrationDurationMs;
  }
  // If track duration is not provided, loop so short tracks never cut off mid-episode
  return true;
}

export { EPISODE_FPS };
