import React from "react";
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { resolveStagedAsset } from "./assets";
import {
  EpisodeMode,
  EpisodeScene,
  EpisodeTheme,
  EpisodeValidationError,
} from "./types";

import {
  TopicHeroStage,
  TopicIcon,
  detectVisualDomain,
  extractBrandTags,
} from "./TopicVisuals";

export interface SceneRenderProps {
  scene: EpisodeScene;
  jobId: string;
  theme: EpisodeTheme;
  mode: EpisodeMode;
  episodeTitle?: string;
}

const SAFE_CONTAINER: React.CSSProperties = {
  paddingTop: 225,
  paddingBottom: 670,
  paddingLeft: 90,
  paddingRight: 170,
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  fontFamily: "Montserrat, Inter, Plus Jakarta Sans, system-ui, -apple-system, sans-serif",
  boxSizing: "border-box",
  backgroundColor: "#05070e",
  backgroundImage:
    "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
  backgroundSize: "56px 56px",
};

const fitHeadingSize = (text: string, base: number) =>
  text.length > 34
    ? Math.round(base * 0.72)
    : text.length > 22
      ? Math.round(base * 0.84)
      : base;

const AnimatedPhotoCard: React.FC<{
  src: string;
  accent: string;
  height?: number;
  delay?: number;
}> = ({ src, accent, height = 420, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: frame - delay,
    fps,
    config: { damping: 14, stiffness: 120 },
  });
  const kenBurnsScale = interpolate(frame, [0, 150], [1.0, 1.12], {
    extrapolateRight: "clamp",
  });
  const sheenX = interpolate(frame, [8, 46], [-120, 220], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height,
        borderRadius: 28,
        overflow: "hidden",
        border: `2px solid ${accent}55`,
        boxShadow: `0 28px 70px rgba(0,0,0,0.55), 0 0 40px ${accent}22`,
        backgroundColor: "#0B1120",
        transform: `translateY(${interpolate(enter, [0, 1], [36, 0])}px) scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
        opacity: enter,
      }}
    >
      <Img
        src={src}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${kenBurnsScale})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(15,23,42,0.05) 0%, rgba(15,23,42,0.45) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${sheenX}%`,
          width: "35%",
          background:
            "linear-gradient(90deg, transparent, rgba(255,255,255,0.16), transparent)",
          transform: "skewX(-20deg)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};

const TitleHookScene: React.FC<SceneRenderProps> = ({
  scene,
  jobId,
  theme,
  episodeTitle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 150 } });
  const heading = String(scene.props.heading ?? "");
  const subheading = scene.props.subheading
    ? String(scene.props.subheading)
    : null;
  const imageAsset = scene.assets.find((a) => a.type === "image");
  const fontSize = fitHeadingSize(heading, 78);
  const contextText = `${episodeTitle ?? ""} ${heading} ${subheading ?? ""}`;

  return (
    <AbsoluteFill style={{ ...SAFE_CONTAINER, backgroundColor: theme.background, alignItems: "center", gap: 28 }}>
      {imageAsset ? (
        <AnimatedPhotoCard
          src={resolveStagedAsset(jobId, imageAsset.staged_filename)}
          accent={theme.accent}
          height={540}
        />
      ) : (
        <TopicHeroStage
          domain={detectVisualDomain(contextText, scene.scene_type)}
          titleText={contextText}
          accent={theme.accent}
          height={540}
        />
      )}

      <div
        style={{
          color: theme.text,
          fontSize,
          fontWeight: 900,
          lineHeight: 1.08,
          letterSpacing: "-0.03em",
          textAlign: "center",
          maxWidth: "100%",
          overflowWrap: "break-word",
          textShadow: "0 10px 36px rgba(0,0,0,0.65)",
          transform: `translateY(${interpolate(pop, [0, 1], [36, 0])}px)`,
          opacity: pop,
        }}
      >
        {heading}
      </div>

      <div
        style={{
          width: `${interpolate(pop, [0, 1], [0, 200])}px`,
          height: 6,
          borderRadius: 999,
          backgroundColor: theme.accent,
          boxShadow: `0 0 24px ${theme.accent}`,
        }}
      />

      {subheading && (
        <div
          style={{
            color: "#CBD5E1",
            fontSize: 36,
            fontWeight: 600,
            textAlign: "center",
            maxWidth: "100%",
            overflowWrap: "break-word",
            opacity: interpolate(frame, [8, 22], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {subheading}
        </div>
      )}
    </AbsoluteFill>
  );
};

const ConceptCardsScene: React.FC<SceneRenderProps> = ({
  scene,
  jobId,
  theme,
  episodeTitle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const heading = String(scene.props.heading ?? "");
  const items = Array.isArray(scene.props.items)
    ? (scene.props.items as Array<{
        title?: string;
        subtitle?: string;
        color?: string;
      }>)
    : [];
  const imageAsset = scene.assets.find((a) => a.type === "image");
  const traceProgress = interpolate(frame, [4, 42], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const contextText = `${episodeTitle ?? ""} ${heading}`;

  return (
    <AbsoluteFill style={{ ...SAFE_CONTAINER, backgroundColor: theme.background, gap: 22 }}>
      <div
        style={{
          color: theme.text,
          fontSize: fitHeadingSize(heading, 60),
          fontWeight: 900,
          letterSpacing: "-0.025em",
          maxWidth: "100%",
          overflowWrap: "break-word",
        }}
      >
        {heading}
      </div>

      {imageAsset ? (
        <AnimatedPhotoCard
          src={resolveStagedAsset(jobId, imageAsset.staged_filename)}
          accent={theme.accent}
          height={380}
        />
      ) : (
        <TopicHeroStage
          domain={detectVisualDomain(contextText, scene.scene_type)}
          titleText={contextText}
          accent={theme.accent}
          height={380}
        />
      )}

      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 20 }}>
        {items.length > 1 && (
          <svg
            width="24"
            height="100%"
            style={{
              position: "absolute",
              left: 34,
              top: 28,
              bottom: 28,
              pointerEvents: "none",
              zIndex: 0,
            }}
          >
            <line
              x1="12"
              y1="0"
              x2="12"
              y2="100%"
              stroke={`${theme.accent}33`}
              strokeWidth="4"
            />
            <line
              x1="12"
              y1="0"
              x2="12"
              y2={`${traceProgress * 100}%`}
              stroke={theme.accent}
              strokeWidth="4"
            />
          </svg>
        )}

        {items.map((item, idx) => {
          const enter = spring({
            frame: frame - idx * 6,
            fps,
            config: { damping: 13, stiffness: 140 },
          });
          const cardColor = item.color ?? theme.accent;
          return (
            <div
              key={`${item.title ?? idx}-${idx}`}
              style={{
                position: "relative",
                zIndex: 1,
                background:
                  "linear-gradient(135deg, rgba(30,41,59,0.94), rgba(15,23,42,0.96))",
                border: `1.5px solid ${cardColor}55`,
                borderLeft: `10px solid ${cardColor}`,
                borderRadius: 22,
                padding: "24px 28px",
                boxShadow: "0 18px 42px rgba(0,0,0,0.4)",
                display: "flex",
                alignItems: "center",
                gap: 20,
                transform: `translateX(${interpolate(enter, [0, 1], [65, 0])}px) scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
                opacity: enter,
              }}
            >
              <div
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 15,
                  backgroundColor: `${cardColor}22`,
                  border: `1.5px solid ${cardColor}66`,
                  color: cardColor,
                  fontWeight: 900,
                  fontSize: 22,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                0{idx + 1}
              </div>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    color: theme.text,
                    fontSize: 34,
                    fontWeight: 800,
                    overflowWrap: "break-word",
                  }}
                >
                  {item.title}
                </div>
                {item.subtitle && (
                  <div
                    style={{
                      color: "#94A3B8",
                      fontSize: 25,
                      marginTop: 4,
                      overflowWrap: "break-word",
                    }}
                  >
                    {item.subtitle}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const MediaClipScene: React.FC<SceneRenderProps> = ({
  scene,
  jobId,
  theme,
}) => {
  const frame = useCurrentFrame();
  const heading = scene.props.heading ? String(scene.props.heading) : null;
  const videoAsset = scene.assets.find(
    (a) => a.type === "hyperframes_clip" || a.type === "video",
  );
  const imageAsset = scene.assets.find((a) => a.type === "image");

  return (
    <AbsoluteFill>
      {videoAsset && (
        <OffthreadVideo
          src={resolveStagedAsset(jobId, videoAsset.staged_filename)}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
      {!videoAsset && imageAsset && (
        <AbsoluteFill style={{ ...SAFE_CONTAINER, backgroundColor: theme.background }}>
          <AnimatedPhotoCard
            src={resolveStagedAsset(jobId, imageAsset.staged_filename)}
            accent={theme.accent}
            height={780}
          />
        </AbsoluteFill>
      )}
      {heading && (
        <div
          style={{
            position: "absolute",
            top: 140,
            left: 72,
            right: 88,
            backgroundColor: "rgba(9, 13, 22, 0.84)",
            border: `2px solid ${theme.accent}66`,
            borderRadius: 22,
            padding: "22px 28px",
            color: theme.text,
            fontSize: fitHeadingSize(heading, 44),
            fontWeight: 900,
            overflowWrap: "break-word",
            boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
            fontFamily: "Inter, system-ui, -apple-system, sans-serif",
            opacity: interpolate(frame, [0, 14], [0, 1], {
              extrapolateRight: "clamp",
            }),
          }}
        >
          {heading}
        </div>
      )}
    </AbsoluteFill>
  );
};

const isLikelyCodeText = (text: string) => {
  const s = text.trim();
  return (
    s.includes("\n") ||
    /[{};=<>]|=>|\b(const|let|var|function|import|export|return|def|class|SELECT|FROM|await)\b/.test(s)
  );
};

const CodeHighlightScene: React.FC<SceneRenderProps> = ({
  scene,
  jobId,
  theme,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });
  const heading = String(scene.props.heading ?? "");
  const code = String(scene.props.code ?? "");
  const caption = scene.props.caption ? String(scene.props.caption) : null;
  const imageAsset = scene.assets.find((a) => a.type === "image");
  const isCode = isLikelyCodeText(code);
  const scanY = interpolate(frame, [10, 60], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  if (!isCode) {
    return (
      <AbsoluteFill style={{ ...SAFE_CONTAINER, backgroundColor: theme.background, gap: 26 }}>
        <div
          style={{
            color: theme.text,
            fontSize: fitHeadingSize(heading, 56),
            fontWeight: 900,
            letterSpacing: "-0.03em",
            overflowWrap: "break-word",
          }}
        >
          {heading}
        </div>
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 440,
            borderRadius: 28,
            background: "linear-gradient(155deg, rgba(16,24,44,0.95), rgba(5,7,14,0.98))",
            border: `2px solid ${theme.accent}66`,
            boxShadow: `0 26px 64px rgba(0,0,0,0.65), 0 0 42px ${theme.accent}24`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 24,
            transform: `scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
            opacity: enter,
          }}
        >
          <div
            style={{
              width: 130,
              height: 130,
              borderRadius: 22,
              border: "3px solid #FFD166",
              boxShadow: "0 0 32px rgba(255,209,102,0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TopicIcon kind="camera" color="#FFD166" size={56} />
          </div>
          <div style={{ color: "#FFFFFF", fontSize: 34, fontWeight: 800, textAlign: "center", padding: "0 32px" }}>
            {code}
          </div>
          {caption && (
            <div style={{ color: theme.accent, fontSize: 24, fontWeight: 700, textAlign: "center" }}>
              {caption}
            </div>
          )}
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ ...SAFE_CONTAINER, backgroundColor: theme.background, gap: 28 }}>
      <div
        style={{
          color: theme.text,
          fontSize: fitHeadingSize(heading, 56),
          fontWeight: 900,
          letterSpacing: "-0.025em",
          overflowWrap: "break-word",
        }}
      >
        {heading}
      </div>

      {imageAsset && (
        <AnimatedPhotoCard
          src={resolveStagedAsset(jobId, imageAsset.staged_filename)}
          accent={theme.accent}
          height={280}
        />
      )}

      <div
        style={{
          position: "relative",
          backgroundColor: "#090D16",
          border: `2px solid ${theme.accent}77`,
          borderRadius: 24,
          overflow: "hidden",
          boxShadow: `0 26px 64px rgba(0,0,0,0.6), 0 0 42px ${theme.accent}22`,
          transform: `scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
          opacity: enter,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "16px 24px",
            backgroundColor: "#111827",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: "#EF4444",
            }}
          />
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: "#F59E0B",
            }}
          />
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: "#10B981",
            }}
          />
        </div>
        <div style={{ position: "relative" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${scanY}%`,
              height: 36,
              background: `linear-gradient(180deg, transparent, ${theme.accent}22, transparent)`,
              pointerEvents: "none",
            }}
          />
          <pre
            style={{
              margin: 0,
              padding: 36,
              color: "#E2E8F0",
              fontSize: 28,
              lineHeight: 1.55,
              whiteSpace: "pre-wrap",
              overflowWrap: "break-word",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            }}
          >
            {code}
          </pre>
        </div>
      </div>

      {caption && (
        <div
          style={{
            color: theme.accent,
            fontSize: 30,
            fontWeight: 700,
            overflowWrap: "break-word",
          }}
        >
          {caption}
        </div>
      )}
    </AbsoluteFill>
  );
};

const ComparisonScene: React.FC<SceneRenderProps> = ({
  scene,
  jobId,
  theme,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const heading = String(scene.props.heading ?? "");
  const left = (scene.props.left ?? {}) as {
    label?: string;
    points?: string[];
  };
  const right = (scene.props.right ?? {}) as {
    label?: string;
    points?: string[];
  };
  const imageAsset = scene.assets.find((a) => a.type === "image");
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });
  const leftBar = interpolate(frame, [8, 40], [0, 38], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rightBar = interpolate(frame, [12, 48], [0, 94], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const renderColumn = (
    col: { label?: string; points?: string[] },
    color: string,
    icon: string,
    barPct: number,
  ) => (
    <div
      style={{
        background:
          "linear-gradient(135deg, rgba(30,41,59,0.95), rgba(15,23,42,0.95))",
        border: `1.5px solid ${color}44`,
        borderTop: `8px solid ${color}`,
        borderRadius: 24,
        padding: "26px 30px",
        boxShadow: "0 18px 42px rgba(0,0,0,0.4)",
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <div style={{ color, fontSize: 36, fontWeight: 900 }}>{col.label}</div>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: `${color}22`,
            color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 900,
            fontSize: 22,
          }}
        >
          {icon}
        </div>
      </div>

      {(col.points ?? []).map((pt, idx) => (
        <div
          key={idx}
          style={{
            color: theme.text,
            fontSize: 30,
            fontWeight: 600,
            marginTop: 8,
            overflowWrap: "break-word",
          }}
        >
          • {pt}
        </div>
      ))}

      <div
        style={{
          marginTop: 18,
          height: 12,
          borderRadius: 999,
          backgroundColor: "rgba(255,255,255,0.08)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${barPct}%`,
            height: "100%",
            borderRadius: 999,
            backgroundColor: color,
            boxShadow: `0 0 16px ${color}`,
          }}
        />
      </div>
    </div>
  );

  return (
    <AbsoluteFill
      style={{
        ...SAFE_CONTAINER,
        backgroundColor: theme.background,
        gap: 22,
      }}
    >
      <div
        style={{
          color: theme.text,
          fontSize: fitHeadingSize(heading, 56),
          fontWeight: 900,
          letterSpacing: "-0.025em",
          overflowWrap: "break-word",
        }}
      >
        {heading}
      </div>

      {imageAsset && (
        <AnimatedPhotoCard
          src={resolveStagedAsset(jobId, imageAsset.staged_filename)}
          accent={theme.accent}
          height={240}
        />
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 18,
          flex: 1,
        }}
      >
        {renderColumn(left, "#F87171", "✕", leftBar)}
        {renderColumn(right, "#34D399", "✓", rightBar)}
      </div>

      <div
        style={{
          padding: "18px 24px",
          borderRadius: 20,
          backgroundColor: "rgba(12,18,34,0.92)",
          border: `1.5px solid ${theme.accent}66`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ color: "#F8FAFC", fontSize: 25, fontWeight: 800 }}>
          {scene.props.verdict ? String(scene.props.verdict) : `${right.label ?? "Upgraded"} outperforms on speed & quality`}
        </div>
        <div style={{ color: "#34D399", fontSize: 20, fontWeight: 900 }}>VERIFIED</div>
      </div>
    </AbsoluteFill>
  );
};

const StatCalloutScene: React.FC<SceneRenderProps> = ({
  scene,
  jobId,
  theme,
  episodeTitle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 135 } });
  const rawStat = String(scene.props.stat ?? "");
  const label = String(scene.props.label ?? "");
  const sublabel = scene.props.sublabel ? String(scene.props.sublabel) : null;
  const imageAsset = scene.assets.find((a) => a.type === "image");
  const contextText = `${episodeTitle ?? ""} ${label} ${sublabel ?? ""}`;

  const match = rawStat.match(/^(\d+(?:\.\d+)?)(.*)$/);
  const rollProgress = interpolate(frame, [2, 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  let displayStat = rawStat;
  if (match) {
    const targetNum = Number(match[1]);
    const suffix = match[2] ?? "";
    const currentNum = Number.isInteger(targetNum)
      ? Math.round(targetNum * rollProgress)
      : (targetNum * rollProgress).toFixed(1);
    displayStat = `${currentNum}${suffix}`;
  }

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringSweep = interpolate(frame, [0, 38], [0, ringCircumference], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const barSweep = interpolate(frame, [0, 38], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ ...SAFE_CONTAINER, backgroundColor: theme.background, alignItems: "center", gap: 24 }}>
      {imageAsset ? (
        <AnimatedPhotoCard
          src={resolveStagedAsset(jobId, imageAsset.staged_filename)}
          accent={theme.accent}
          height={440}
        />
      ) : (
        <TopicHeroStage
          domain={detectVisualDomain(contextText, scene.scene_type)}
          titleText={contextText}
          accent={theme.accent}
          height={440}
        />
      )}

      <div
        style={{
          width: "100%",
          background:
            "linear-gradient(135deg, rgba(30,41,59,0.92), rgba(15,23,42,0.96))",
          border: `2px solid ${theme.accent}55`,
          borderRadius: 28,
          padding: "32px 36px",
          boxShadow: `0 24px 60px rgba(0,0,0,0.5), 0 0 40px ${theme.accent}20`,
          display: "flex",
          flexDirection: "column",
          gap: 22,
          transform: `scale(${pop})`,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
          }}
        >
          <div
            style={{
              position: "relative",
              width: 112,
              height: 112,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="112"
              height="112"
              style={{
                position: "absolute",
                inset: 0,
                transform: "rotate(-90deg)",
              }}
            >
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="10"
              />
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                fill="none"
                stroke={theme.accent}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringCircumference - ringSweep}
              />
            </svg>
            <div
              style={{
                width: 18,
                height: 18,
                borderRadius: 999,
                backgroundColor: theme.accent,
                boxShadow: `0 0 18px ${theme.accent}`,
              }}
            />
          </div>

          <div
            style={{
              color: theme.accent,
              fontSize: fitHeadingSize(displayStat, 88),
              fontWeight: 900,
              lineHeight: 1.05,
              textAlign: "left",
              overflowWrap: "break-word",
              minWidth: 0,
              textShadow: `0 0 32px ${theme.accent}44`,
            }}
          >
            {displayStat}
          </div>
        </div>

        <div
          style={{
            width: "100%",
            height: 10,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.08)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${barSweep}%`,
              height: "100%",
              borderRadius: 999,
              background: `linear-gradient(90deg, ${theme.accent}88, ${theme.accent})`,
              boxShadow: `0 0 18px ${theme.accent}`,
            }}
          />
        </div>
      </div>

      <div
        style={{
          color: theme.text,
          fontSize: fitHeadingSize(label, 52),
          fontWeight: 900,
          textAlign: "center",
          maxWidth: "100%",
          overflowWrap: "break-word",
        }}
      >
        {label}
      </div>
      {sublabel && (
        <div
          style={{
            color: "#94A3B8",
            fontSize: 32,
            textAlign: "center",
            maxWidth: "100%",
            overflowWrap: "break-word",
          }}
        >
          {sublabel}
        </div>
      )}
    </AbsoluteFill>
  );
};

const CtaOutroScene: React.FC<SceneRenderProps> = ({
  scene,
  theme,
  episodeTitle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14 } });
  const pulse = 1 + Math.sin(frame / 8) * 0.03;
  const heading = String(scene.props.heading ?? "");
  const handle = scene.props.handle ? String(scene.props.handle) : null;
  const tags = extractBrandTags(`${episodeTitle ?? ""} ${heading}`);

  return (
    <AbsoluteFill style={{ ...SAFE_CONTAINER, backgroundColor: theme.background, alignItems: "center", gap: 30 }}>
      <div
        style={{
          width: "100%",
          borderRadius: 32,
          padding: "42px 36px",
          background:
            "linear-gradient(145deg, rgba(30,41,59,0.92), rgba(9,13,22,0.98))",
          border: `2px solid ${theme.accent}55`,
          boxShadow: `0 28px 70px rgba(0,0,0,0.55), 0 0 50px ${theme.accent}22`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 28,
          transform: `scale(${pop})`,
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              backgroundColor: "rgba(239,68,68,0.16)",
              border: "1.5px solid rgba(239,68,68,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TopicIcon kind="youtube" color="#F87171" size={38} />
          </div>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              backgroundColor: `${theme.accent}1E`,
              border: `1.5px solid ${theme.accent}66`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TopicIcon kind="globe" color={theme.accent} size={36} />
          </div>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              backgroundColor: "rgba(52,211,153,0.16)",
              border: "1.5px solid rgba(52,211,153,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TopicIcon kind="shield" color="#34D399" size={36} />
          </div>
        </div>

        <div
          style={{
            color: theme.text,
            fontSize: fitHeadingSize(heading, 64),
            fontWeight: 900,
            textAlign: "center",
            maxWidth: "100%",
            overflowWrap: "break-word",
            lineHeight: 1.12,
          }}
        >
          {heading}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
          {tags.map((tag) => (
            <div
              key={tag}
              style={{
                padding: "8px 18px",
                borderRadius: 999,
                backgroundColor: `${theme.accent}1A`,
                border: `1px solid ${theme.accent}55`,
                color: theme.accent,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "0.08em",
              }}
            >
              {tag}
            </div>
          ))}
        </div>
      </div>

      {handle && (
        <div
          style={{
            background: `linear-gradient(135deg, ${theme.accent}, #818CF8)`,
            color: "#0F172A",
            fontSize: 38,
            fontWeight: 900,
            padding: "24px 52px",
            borderRadius: 999,
            boxShadow: `0 16px 45px ${theme.accent}66`,
            transform: `scale(${pop * pulse})`,
          }}
        >
          {handle}
        </div>
      )}
    </AbsoluteFill>
  );
};

const PreviewFallbackScene: React.FC<SceneRenderProps> = ({ scene, theme }) => (
  <AbsoluteFill style={{ ...SAFE_CONTAINER, backgroundColor: theme.background, alignItems: "center" }}>
    <div
      style={{
        border: "3px dashed #F59E0B",
        borderRadius: 24,
        padding: 40,
        color: theme.text,
        textAlign: "center",
      }}
    >
      <div style={{ color: "#F59E0B", fontSize: 32, fontWeight: 800 }}>
        PREVIEW FALLBACK
      </div>
      <div style={{ fontSize: 44, fontWeight: 700, marginTop: 16 }}>
        Unsupported scene_type: &quot;{scene.scene_type}&quot;
      </div>
    </div>
  </AbsoluteFill>
);

const SCENE_REGISTRY: Record<string, React.FC<SceneRenderProps>> = {
  title_hook: TitleHookScene,
  concept_cards: ConceptCardsScene,
  media_clip: MediaClipScene,
  code_highlight: CodeHighlightScene,
  comparison: ComparisonScene,
  stat_callout: StatCalloutScene,
  cta_outro: CtaOutroScene,
};

export function assertSupportedSceneTypes(payload: {
  mode?: EpisodeMode;
  scenes: EpisodeScene[];
}): void {
  const mode: EpisodeMode = payload.mode ?? "production";
  if (mode !== "production") return;

  for (const scene of payload.scenes) {
    if (!SCENE_REGISTRY[scene.scene_type]) {
      throw new EpisodeValidationError(
        "UNSUPPORTED_SCENE_TYPE",
        `Unsupported scene_type "${scene.scene_type}" in scene ${scene.scene_number}.`,
        { scene_number: scene.scene_number, scene_type: scene.scene_type },
      );
    }
  }
}

export const SceneRenderer: React.FC<SceneRenderProps> = (props) => {
  const Component = SCENE_REGISTRY[props.scene.scene_type];
  if (!Component) {
    if (props.mode === "production") {
      throw new EpisodeValidationError(
        "UNSUPPORTED_SCENE_TYPE",
        `Unsupported scene_type "${props.scene.scene_type}" in scene ${props.scene.scene_number}.`,
        {
          scene_number: props.scene.scene_number,
          scene_type: props.scene.scene_type,
        },
      );
    }
    return <PreviewFallbackScene {...props} />;
  }
  return <Component {...props} />;
};
