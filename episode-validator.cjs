const fs = require("fs");
const path = require("path");

const EPISODE_FPS = 30;
const MIN_EPISODE_MS = 15000;
const MAX_EPISODE_MS = 55000;
const MIN_VISIBLE_FRAMES = 30;

const SAFE_JOB_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9._-]{1,128}$/;

const SUPPORTED_SCENE_TYPES = new Set([
  "title_hook",
  "concept_cards",
  "media_clip",
  "code_highlight",
  "comparison",
  "stat_callout",
  "cta_outro",
]);

const SUPPORTED_TRANSITIONS = new Set(["fade", "slide", "wipe", "none"]);

function msToFrame(ms) {
  return Math.round((ms * EPISODE_FPS) / 1000);
}

function makeError(code, message, details) {
  return { code, message, details };
}

function validateSafeJobId(jobId) {
  return typeof jobId === "string" && SAFE_JOB_ID_REGEX.test(jobId);
}

function validateSafeFilename(filename) {
  return (
    typeof filename === "string" &&
    filename !== "." &&
    filename !== ".." &&
    SAFE_FILENAME_REGEX.test(filename)
  );
}

function validateEpisodePayload(payload, publicJobsDir) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return makeError("INVALID_PAYLOAD", "Request body must be a JSON object.");
  }

  const { episode_id, job_id, title, mode = "production", theme, narration, bgm, scenes, captions } =
    payload;

  if (!Number.isInteger(episode_id) || episode_id <= 0) {
    return makeError("INVALID_PAYLOAD", "episode_id must be a positive integer.", {
      episode_id,
    });
  }

  if (!validateSafeJobId(job_id)) {
    return makeError(
      "INVALID_ASSET_PATH",
      "job_id must be 1-64 characters (alphanumeric, hyphen, underscore).",
      { job_id },
    );
  }

  if (typeof title !== "string" || title.trim().length === 0) {
    return makeError("INVALID_PAYLOAD", "title must be a non-empty string.");
  }

  if (mode !== "production" && mode !== "preview") {
    return makeError("INVALID_PAYLOAD", "mode must be 'production' or 'preview'.", {
      mode,
    });
  }

  if (
    !theme ||
    typeof theme.background !== "string" ||
    typeof theme.accent !== "string" ||
    typeof theme.text !== "string"
  ) {
    return makeError(
      "INVALID_PAYLOAD",
      "theme must include background, accent, and text colors.",
    );
  }

  if (!narration || !Number.isFinite(narration.duration_ms)) {
    return makeError(
      "INVALID_PAYLOAD",
      "narration.duration_ms is required and must be a finite number.",
    );
  }

  if (!validateSafeFilename(narration.staged_filename)) {
    return makeError("INVALID_ASSET_PATH", "Invalid narration.staged_filename.", {
      staged_filename: narration.staged_filename,
    });
  }

  if (publicJobsDir) {
    const narrationFile = path.join(publicJobsDir, job_id, narration.staged_filename);
    if (!fs.existsSync(narrationFile)) {
      return makeError(
        "MISSING_STAGED_ASSET",
        `Staged narration audio "${narration.staged_filename}" was not found.`,
        { staged_filename: narration.staged_filename },
      );
    }
  }

  if (bgm) {
    if (!validateSafeFilename(bgm.staged_filename)) {
      return makeError("INVALID_ASSET_PATH", "Invalid bgm.staged_filename.", {
        staged_filename: bgm.staged_filename,
      });
    }
    if (!Number.isFinite(bgm.volume) || bgm.volume < 0 || bgm.volume > 0.4) {
      return makeError(
        "INVALID_PAYLOAD",
        "bgm.volume must be between 0 and 0.4.",
        { volume: bgm.volume },
      );
    }
    if (
      bgm.ducked_volume !== undefined &&
      (!Number.isFinite(bgm.ducked_volume) ||
        bgm.ducked_volume < 0 ||
        bgm.ducked_volume > bgm.volume)
    ) {
      return makeError(
        "INVALID_PAYLOAD",
        "bgm.ducked_volume must be between 0 and bgm.volume.",
        { ducked_volume: bgm.ducked_volume },
      );
    }
    if (!Number.isFinite(bgm.fade_out_ms) || bgm.fade_out_ms < 0) {
      return makeError("INVALID_PAYLOAD", "bgm.fade_out_ms must be >= 0.");
    }
    if (publicJobsDir) {
      const bgmFile = path.join(publicJobsDir, job_id, bgm.staged_filename);
      if (!fs.existsSync(bgmFile)) {
        return makeError(
          "MISSING_STAGED_ASSET",
          `Staged BGM audio "${bgm.staged_filename}" was not found.`,
          { staged_filename: bgm.staged_filename },
        );
      }
    }
  }

  if (payload.sfx && typeof payload.sfx === "object") {
    for (const key of ["whoosh", "pop", "tick", "chime"]) {
      const fname = payload.sfx[key];
      if (fname !== undefined) {
        if (!validateSafeFilename(fname)) {
          return makeError("INVALID_ASSET_PATH", `Invalid sfx.${key} filename.`);
        }
        if (publicJobsDir && !fs.existsSync(path.join(publicJobsDir, job_id, fname))) {
          return makeError("MISSING_STAGED_ASSET", `Staged SFX "${fname}" was not found.`);
        }
      }
    }
  }

  if (narration.duration_ms > MAX_EPISODE_MS) {
    return makeError(
      "NARRATION_TOO_LONG",
      `Narration duration (${narration.duration_ms}ms) exceeds ${MAX_EPISODE_MS}ms. Please revise script.`,
      { duration_ms: narration.duration_ms, excess_ms: narration.duration_ms - MAX_EPISODE_MS },
    );
  }

  if (narration.duration_ms < MIN_EPISODE_MS) {
    return makeError(
      "NARRATION_TOO_SHORT",
      `Narration duration (${narration.duration_ms}ms) is under ${MIN_EPISODE_MS}ms.`,
      { duration_ms: narration.duration_ms, missing_ms: MIN_EPISODE_MS - narration.duration_ms },
    );
  }

  if (!Array.isArray(scenes) || scenes.length === 0) {
    return makeError("INVALID_SCENE_TIMING", "scenes must be a non-empty array.");
  }

  const totalFrames = msToFrame(narration.duration_ms);
  const boundaryFrames = [];

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    if (!scene || typeof scene !== "object") {
      return makeError("INVALID_PAYLOAD", `Scene at index ${i} must be an object.`);
    }

    if (mode === "production" && !SUPPORTED_SCENE_TYPES.has(scene.scene_type)) {
      return makeError(
        "UNSUPPORTED_SCENE_TYPE",
        `Unsupported scene_type "${scene.scene_type}" in scene ${scene.scene_number}.`,
        { scene_number: scene.scene_number, scene_type: scene.scene_type },
      );
    }

    const seg = scene.narration_segment;
    if (
      !seg ||
      !Number.isFinite(seg.start_ms) ||
      !Number.isFinite(seg.end_ms) ||
      seg.end_ms <= seg.start_ms
    ) {
      return makeError(
        "INVALID_SCENE_TIMING",
        `Scene ${scene.scene_number} has invalid narration_segment.`,
        { scene_number: scene.scene_number },
      );
    }

    if (i === 0 && seg.start_ms !== 0) {
      return makeError(
        "INVALID_SCENE_TIMING",
        `First scene must start at 0ms (got ${seg.start_ms}ms).`,
      );
    }

    if (i > 0 && seg.start_ms !== scenes[i - 1].narration_segment.end_ms) {
      return makeError(
        "INVALID_SCENE_TIMING",
        `Scene ${scene.scene_number} start_ms (${seg.start_ms}) does not match previous end_ms (${scenes[i - 1].narration_segment.end_ms}).`,
      );
    }

    if (i === scenes.length - 1 && seg.end_ms !== narration.duration_ms) {
      return makeError(
        "INVALID_SCENE_TIMING",
        `Final scene end_ms (${seg.end_ms}) must equal narration.duration_ms (${narration.duration_ms}).`,
      );
    }

    if (Array.isArray(scene.assets)) {
      for (const asset of scene.assets) {
        if (!asset || !validateSafeFilename(asset.staged_filename)) {
          return makeError("INVALID_ASSET_PATH", "Invalid asset staged_filename.", {
            scene_number: scene.scene_number,
            staged_filename: asset && asset.staged_filename,
          });
        }
        if (
          publicJobsDir &&
          (asset.type === "image" ||
            asset.type === "video" ||
            asset.type === "hyperframes_clip")
        ) {
          const assetFile = path.join(publicJobsDir, job_id, asset.staged_filename);
          if (!fs.existsSync(assetFile)) {
            return makeError(
              "MISSING_STAGED_ASSET",
              `Staged asset "${asset.staged_filename}" for scene ${scene.scene_number} was not found.`,
              { scene_number: scene.scene_number, staged_filename: asset.staged_filename },
            );
          }
        }
      }
    }

    boundaryFrames.push(msToFrame(seg.start_ms));
  }

  boundaryFrames.push(totalFrames);

  let prevTransitionOut = 0;
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const baseFrames = boundaryFrames[i + 1] - boundaryFrames[i];
    const isLast = i === scenes.length - 1;
    const tr = scene.transition_after;

    if (tr) {
      if (!SUPPORTED_TRANSITIONS.has(tr.type)) {
        return makeError("INVALID_PAYLOAD", `Unsupported transition type "${tr.type}".`);
      }
      if (isLast && tr.type !== "none" && tr.duration_frames > 0) {
        return makeError(
          "INVALID_SCENE_TIMING",
          `Final scene (${scene.scene_number}) must not define a trailing transition.`,
        );
      }
    }

    const tOut =
      !isLast && tr && tr.type !== "none" && tr.duration_frames > 0
        ? tr.duration_frames
        : 0;

    if (!Number.isInteger(tOut) || tOut < 0) {
      return makeError(
        "TRANSITION_EXCEEDS_SCENE",
        `Scene ${scene.scene_number} has invalid transition duration_frames.`,
      );
    }

    const visibleFrames = baseFrames - prevTransitionOut - tOut;
    if (visibleFrames < MIN_VISIBLE_FRAMES) {
      return makeError(
        "TRANSITION_EXCEEDS_SCENE",
        `Scene ${scene.scene_number} has only ${visibleFrames} visible frames (minimum ${MIN_VISIBLE_FRAMES}).`,
        { scene_number: scene.scene_number, visibleFrames },
      );
    }

    prevTransitionOut = tOut;
  }

  if (captions && Array.isArray(captions.items)) {
    let prevEnd = 0;
    for (let i = 0; i < captions.items.length; i++) {
      const cap = captions.items[i];
      if (
        !cap ||
        !Number.isFinite(cap.start_ms) ||
        !Number.isFinite(cap.end_ms) ||
        cap.start_ms < 0 ||
        cap.end_ms <= cap.start_ms ||
        cap.end_ms > narration.duration_ms ||
        cap.start_ms < prevEnd
      ) {
        return makeError(
          "INVALID_CAPTION_TIMING",
          `Caption item ${i} has invalid or overlapping timing.`,
          { index: i },
        );
      }
      prevEnd = cap.end_ms;
    }
  }

  return null;
}

module.exports = {
  validateEpisodePayload,
  validateSafeJobId,
  validateSafeFilename,
};
