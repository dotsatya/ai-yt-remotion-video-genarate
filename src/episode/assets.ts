import { staticFile } from "remotion";
import { EpisodeValidationError, ShortEpisodePayload } from "./types";

const SAFE_JOB_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9._-]{1,128}$/;

export function assertSafeJobId(jobId: string): string {
  if (typeof jobId !== "string" || !SAFE_JOB_ID_REGEX.test(jobId)) {
    throw new EpisodeValidationError(
      "INVALID_ASSET_PATH",
      `Invalid job_id "${String(jobId)}". Only alphanumeric characters, hyphens, and underscores (1-64 chars) are allowed.`,
      { job_id: jobId },
    );
  }
  return jobId;
}

export function assertSafeFilename(stagedFilename: string): string {
  if (
    typeof stagedFilename !== "string" ||
    stagedFilename === "." ||
    stagedFilename === ".." ||
    !SAFE_FILENAME_REGEX.test(stagedFilename)
  ) {
    throw new EpisodeValidationError(
      "INVALID_ASSET_PATH",
      `Invalid staged_filename "${String(stagedFilename)}". Paths, traversal segments, and URLs are forbidden.`,
      { staged_filename: stagedFilename },
    );
  }
  return stagedFilename;
}

/**
 * Resolves a staged asset strictly inside `public/jobs/<job_id>/<staged_filename>`.
 * Uses Remotion's `staticFile` so both Windows Remotion Studio and Docker `remotion render`
 * (with `network_mode: none` and `./public/jobs:/app/public/jobs:ro`) resolve identically.
 */
export function resolveStagedAsset(
  jobId: string,
  stagedFilename: string,
): string {
  const safeJobId = assertSafeJobId(jobId);
  const safeFilename = assertSafeFilename(stagedFilename);
  return staticFile(`jobs/${safeJobId}/${safeFilename}`);
}

export function validateEpisodeAssets(payload: ShortEpisodePayload): void {
  assertSafeJobId(payload.job_id);
  assertSafeFilename(payload.narration.staged_filename);

  if (payload.bgm) {
    assertSafeFilename(payload.bgm.staged_filename);
  }

  if (payload.sfx) {
    for (const key of ["whoosh", "pop", "tick", "chime"] as const) {
      const val = payload.sfx[key];
      if (val) assertSafeFilename(val);
    }
  }

  for (const scene of payload.scenes) {
    for (const asset of scene.assets) {
      assertSafeFilename(asset.staged_filename);
    }
  }
}
