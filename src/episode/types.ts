export type EpisodeMode = "production" | "preview";

export type AssetType =
  | "image"
  | "video"
  | "hyperframes_clip"
  | "audio"
  | "svg";

export type TransitionType = "fade" | "slide" | "wipe" | "none";

export type TransitionDirection =
  | "from-left"
  | "from-right"
  | "from-top"
  | "from-bottom";

export type SupportedSceneType =
  | "title_hook"
  | "concept_cards"
  | "code_highlight"
  | "comparison"
  | "stat_callout"
  | "media_clip"
  | "cta_outro";

export interface SceneAssetMetadata {
  width?: number;
  height?: number;
  duration_ms?: number;
  mime_type?: string;
  loop?: boolean;
}

export interface SceneAsset {
  asset_id: number;
  type: AssetType;
  staged_filename: string;
  metadata?: SceneAssetMetadata;
}

export interface SceneTransition {
  type: TransitionType;
  direction?: TransitionDirection;
  duration_frames: number;
}

export interface NarrationSegment {
  start_ms: number;
  end_ms: number;
}

export interface EpisodeScene {
  scene_number: number;
  scene_type: string;
  narration_segment: NarrationSegment;
  transition_after?: SceneTransition;
  props: Record<string, unknown>;
  assets: SceneAsset[];
}

export interface EpisodeNarration {
  asset_id: number;
  staged_filename: string;
  duration_ms: number;
  active_segments?: NarrationSegment[];
}

export interface EpisodeBgm {
  asset_id: number;
  staged_filename: string;
  duration_ms?: number;
  volume: number;
  ducked_volume?: number;
  duck_attack_frames?: number;
  duck_release_frames?: number;
  fade_out_ms: number;
}

export interface CaptionWord {
  text: string;
  start_ms: number;
  end_ms: number;
}

export interface CaptionItem {
  text: string;
  start_ms: number;
  end_ms: number;
  words?: CaptionWord[];
}

export interface EpisodeCaptions {
  granularity: "phrase" | "word";
  items: CaptionItem[];
}

export interface EpisodeTheme {
  background: string;
  accent: string;
  text: string;
}

export interface EpisodeSfx {
  whoosh?: string;
  pop?: string;
  tick?: string;
  chime?: string;
  volume?: number;
}

export type ShortEpisodePayload = {
  episode_id: number;
  job_id: string;
  title: string;
  mode?: EpisodeMode;
  theme: EpisodeTheme;
  narration: EpisodeNarration;
  bgm?: EpisodeBgm;
  sfx?: EpisodeSfx;
  scenes: EpisodeScene[];
  captions: EpisodeCaptions;
};

export type EpisodeErrorCode =
  | "NARRATION_TOO_LONG"
  | "NARRATION_TOO_SHORT"
  | "INVALID_SCENE_TIMING"
  | "TRANSITION_EXCEEDS_SCENE"
  | "UNSUPPORTED_SCENE_TYPE"
  | "INVALID_ASSET_PATH"
  | "INVALID_CAPTION_TIMING"
  | "INVALID_PAYLOAD";

export class EpisodeValidationError extends Error {
  public readonly code: EpisodeErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: EpisodeErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(`[${code}] ${message}`);
    this.name = "EpisodeValidationError";
    this.code = code;
    this.details = details;
  }
}
