import React from "react";
import { AbsoluteFill, Audio, Sequence, useCurrentFrame } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { resolveStagedAsset, validateEpisodeAssets } from "./assets";
import {
  computeBgmVolumeAtFrame,
  shouldLoopBgm,
  validateBgmConfig,
} from "./audio";
import { SceneRenderer, assertSupportedSceneTypes } from "./SceneRegistry";
import { extractBrandTags } from "./TopicVisuals";
import { EPISODE_FPS, validateAndBuildTimeline } from "./timing";
import { SceneTransition, ShortEpisodePayload } from "./types";

function renderTransition(transition: SceneTransition, key: string) {
  const timing = linearTiming({ durationInFrames: transition.duration_frames });
  const direction = transition.direction ?? "from-right";

  switch (transition.type) {
    case "slide":
      return (
        <TransitionSeries.Transition
          key={key}
          presentation={slide({ direction })}
          timing={timing}
        />
      );
    case "wipe":
      return (
        <TransitionSeries.Transition
          key={key}
          presentation={wipe({ direction })}
          timing={timing}
        />
      );
    case "fade":
    default:
      return (
        <TransitionSeries.Transition
          key={key}
          presentation={fade()}
          timing={timing}
        />
      );
  }
}

export const ShortEpisode: React.FC<ShortEpisodePayload> = (payload) => {
  const frame = useCurrentFrame();
  const mode = payload.mode ?? "production";

  validateEpisodeAssets(payload);
  validateBgmConfig(payload.bgm);
  assertSupportedSceneTypes(payload);
  const timeline = validateAndBuildTimeline(payload);

  const narrationSrc = resolveStagedAsset(
    payload.job_id,
    payload.narration.staged_filename,
  );
  const bgmSrc = payload.bgm
    ? resolveStagedAsset(payload.job_id, payload.bgm.staged_filename)
    : null;

  const sfxVol = Math.min(0.45, Math.max(0.1, payload.sfx?.volume ?? 0.28));
  const whooshSrc = payload.sfx?.whoosh
    ? resolveStagedAsset(payload.job_id, payload.sfx.whoosh)
    : null;
  const popSrc = payload.sfx?.pop
    ? resolveStagedAsset(payload.job_id, payload.sfx.pop)
    : null;
  const tickSrc = payload.sfx?.tick
    ? resolveStagedAsset(payload.job_id, payload.sfx.tick)
    : null;
  const chimeSrc = payload.sfx?.chime
    ? resolveStagedAsset(payload.job_id, payload.sfx.chime)
    : null;

  const activeWindows =
    payload.narration.active_segments &&
    payload.narration.active_segments.length > 0
      ? payload.narration.active_segments
      : (payload.captions?.items ?? []).map((c) => ({
          start_ms: c.start_ms,
          end_ms: c.end_ms,
        }));

  const currentMs = (frame / EPISODE_FPS) * 1000;
  const activeCaption = payload.captions?.items.find(
    (c) => currentMs >= c.start_ms && currentMs < c.end_ms,
  );
  const totalProgressPct = Math.min(
    100,
    Math.max(0, (frame / Math.max(1, timeline.totalFrames)) * 100),
  );
  const activeSceneIdx = Math.max(
    0,
    timeline.scenes.findIndex(
      (s) =>
        frame >= s.startFrame &&
        frame < s.startFrame + s.sequenceDurationFrames,
    ),
  );
  const headerTags = extractBrandTags(payload.title);

  return (
    <AbsoluteFill style={{ backgroundColor: payload.theme.background }}>
      {/* Architectural 72px/24px studio grid + dot matrix */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.12) 1.5px, transparent 1.5px)",
          backgroundSize: "72px 72px",
        }}
      />

      {/* Ambient radial studio spotlight */}
      <div
        style={{
          position: "absolute",
          top: -220,
          right: -180,
          width: 620,
          height: 620,
          borderRadius: "50%",
          backgroundColor: payload.theme.accent,
          opacity: 0.14,
          filter: "blur(150px)",
          transform: `translateY(${Math.sin(frame / 45) * 35}px)`,
        }}
      />

      <TransitionSeries>
        {timeline.scenes.map((item, idx) => (
          <React.Fragment key={`scene-${item.scene.scene_number}-${idx}`}>
            <TransitionSeries.Sequence
              durationInFrames={item.sequenceDurationFrames}
            >
              <SceneRenderer
                scene={item.scene}
                jobId={payload.job_id}
                theme={payload.theme}
                mode={mode}
                episodeTitle={payload.title}
              />
            </TransitionSeries.Sequence>
            {item.transitionOut &&
              renderTransition(
                item.transitionOut,
                `transition-${item.scene.scene_number}-${idx}`,
              )}
          </React.Fragment>
        ))}
      </TransitionSeries>

      {/* Top editorial progress bar + luxury topic header */}
      <div
        style={{
          position: "absolute",
          top: 56,
          left: 64,
          right: 80,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: "100%",
            height: 6,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.12)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${totalProgressPct}%`,
              height: "100%",
              borderRadius: 999,
              backgroundColor: payload.theme.accent,
              boxShadow: `0 0 18px ${payload.theme.accent}`,
            }}
          />
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily:
              "Inter, Plus Jakarta Sans, system-ui, -apple-system, sans-serif",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 18px",
              borderRadius: 999,
              backgroundColor: "rgba(15,23,42,0.78)",
              border: `1.5px solid ${payload.theme.accent}55`,
              color: "#F8FAFC",
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.08em",
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                backgroundColor: payload.theme.accent,
                boxShadow: `0 0 10px ${payload.theme.accent}`,
              }}
            />
            {headerTags[0]}
          </div>

          <div
            style={{
              padding: "8px 18px",
              borderRadius: 999,
              backgroundColor: "rgba(15,23,42,0.78)",
              border: "1.5px solid rgba(255,255,255,0.18)",
              color: "#CBD5E1",
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.08em",
            }}
          >
            0{activeSceneIdx + 1} / 0{timeline.scenes.length}
          </div>
        </div>
      </div>

      {/* Subtle cinema vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at center, transparent 58%, rgba(2,6,23,0.62) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Strictly 1-line kinetic captions inside 9:16 safe zone (fixed word spacing, no overlap) */}
      {activeCaption && (
        <div
          style={{
            position: "absolute",
            top: 1295,
            left: 90,
            width: 820,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "nowrap",
              justifyContent: "center",
              alignItems: "center",
              gap: 18,
              whiteSpace: "nowrap",
              fontFamily:
                "Montserrat, Inter, Plus Jakarta Sans, system-ui, -apple-system, sans-serif",
            }}
          >
            {(() => {
              type NormWord = { text: string; start_ms: number; end_ms: number };
              const rawWords = activeCaption.words as Array<{ text?: string; word?: string; start_ms: number; end_ms: number }> | undefined;
              const timedWords: NormWord[] =
                rawWords && rawWords.length > 0
                  ? rawWords.map((w) => ({
                      text: w.word ?? w.text ?? "",
                      start_ms: w.start_ms,
                      end_ms: w.end_ms,
                    }))
                  : (() => {
                      const raw = activeCaption.text.split(/\s+/).filter(Boolean);
                      const span = Math.max(
                        1,
                        activeCaption.end_ms - activeCaption.start_ms,
                      );
                      const totalChars = raw.reduce(
                        (s, w) => s + Math.max(2, w.length),
                        0,
                      );
                      let cur = activeCaption.start_ms;
                      return raw.map((w, idx) => {
                        const dur =
                          (Math.max(2, w.length) / Math.max(1, totalChars)) *
                          span;
                        const end =
                          idx === raw.length - 1
                            ? activeCaption.end_ms
                            : cur + dur;
                        const item: NormWord = { text: w, start_ms: cur, end_ms: end };
                        cur = end;
                        return item;
                      });
                    })();

              // Group into 1-line chunks (max 4 words or 22 chars per line)
              const chunks: NormWord[][] = [];
              let currentChunk: NormWord[] = [];
              let charCount = 0;
              for (const w of timedWords) {
                const nextLen = charCount + w.text.length + (currentChunk.length > 0 ? 1 : 0);
                if (
                  currentChunk.length >= 4 ||
                  (currentChunk.length >= 1 && nextLen > 22)
                ) {
                  chunks.push(currentChunk);
                  currentChunk = [w];
                  charCount = w.text.length;
                } else {
                  currentChunk.push(w);
                  charCount = nextLen;
                }
              }
              if (currentChunk.length > 0) chunks.push(currentChunk);

              const activeChunk =
                chunks.find(
                  (ch) =>
                    currentMs >= ch[0].start_ms &&
                    currentMs <= ch[ch.length - 1].end_ms + 80,
                ) ??
                chunks.find((ch) => currentMs < ch[0].start_ms) ??
                chunks[chunks.length - 1] ??
                [];

              return activeChunk.map((w, wIdx) => {
                const isSpoken = currentMs >= w.start_ms;
                const isActive =
                  currentMs >= w.start_ms && currentMs < w.end_ms + 40;
                return (
                  <span
                    key={`${wIdx}-${w.text}`}
                    style={{
                      fontSize: 48,
                      fontWeight: 800,
                      letterSpacing: "-0.02em",
                      lineHeight: 1.2,
                      padding: "0 3px",
                      color: isActive
                        ? "#FFD166"
                        : isSpoken
                          ? "#FFFFFF"
                          : "rgba(241,245,249,0.58)",
                      textShadow: isActive
                        ? "0 0 22px rgba(255,209,102,0.65), 0 3px 12px rgba(0,0,0,0.95)"
                        : "0 2px 6px rgba(0,0,0,0.95), 0 6px 24px rgba(0,0,0,0.85)",
                      transform: `scale(${isActive ? 1.07 : 1})`,
                      display: "inline-block",
                    }}
                  >
                    {w.text}
                  </span>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* Bottom Studio Anchor + Audio Waveform Equalizer (fills lower Reel cleanly) */}
      <div
        style={{
          position: "absolute",
          top: 1485,
          left: 90,
          width: 820,
          padding: "14px 24px",
          borderRadius: 20,
          backgroundColor: "rgba(10, 16, 32, 0.56)",
          border: "1px solid rgba(255,255,255,0.1)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            color: "#94A3B8",
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: "0.08em",
            fontFamily: "JetBrains Mono, monospace",
          }}
        >
          {headerTags[0]}
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 28 }}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((bar) => {
            const h = 10 + Math.round((Math.sin(frame * 0.28 + bar * 0.9) * 0.5 + 0.5) * 18);
            return (
              <div
                key={bar}
                style={{
                  width: 5,
                  height: h,
                  borderRadius: 99,
                  backgroundColor: payload.theme.accent,
                  opacity: 0.85,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Continuous neural narration starting at frame 0 */}
      <Audio src={narrationSrc} volume={1} />

      {/* Continuous BGM with narration-driven ducking and 1.5s fade-out */}
      {payload.bgm && bgmSrc && (
        <Audio
          src={bgmSrc}
          loop={shouldLoopBgm(payload.bgm, payload.narration.duration_ms)}
          volume={(f) =>
            computeBgmVolumeAtFrame(
              f,
              timeline.totalFrames,
              payload.bgm!,
              activeWindows,
            )
          }
        />
      )}

      {/* Layered Studio Sound Effects synced to transitions & visual entrances */}
      {timeline.scenes.map((item, idx) => {
        const isLast = idx === timeline.scenes.length - 1;
        const stType = item.scene.scene_type;
        return (
          <React.Fragment key={`sfx-${item.scene.scene_number}-${idx}`}>
            {whooshSrc && idx > 0 && (
              <Sequence
                from={Math.max(0, item.startFrame - 3)}
                durationInFrames={24}
              >
                <Audio src={whooshSrc} volume={sfxVol} />
              </Sequence>
            )}
            {popSrc &&
              (stType === "concept_cards" ||
                stType === "code_highlight" ||
                stType === "comparison") && (
                <Sequence from={item.startFrame + 6} durationInFrames={18}>
                  <Audio src={popSrc} volume={sfxVol * 0.85} />
                </Sequence>
              )}
            {tickSrc && stType === "stat_callout" && (
              <Sequence from={item.startFrame + 2} durationInFrames={24}>
                <Audio src={tickSrc} volume={sfxVol * 0.85} />
              </Sequence>
            )}
            {chimeSrc && isLast && (
              <Sequence from={item.startFrame} durationInFrames={45}>
                <Audio src={chimeSrc} volume={sfxVol} />
              </Sequence>
            )}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
