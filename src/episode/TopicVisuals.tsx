import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export type VisualDomain =
  | "smartphone_battery"
  | "smartphone_camera"
  | "smartphone_general"
  | "ai_tech"
  | "youtube_cta";

export function detectVisualDomain(text: string, sceneType: string): VisualDomain {
  const t = text.toLowerCase();
  if (sceneType === "cta_outro") return "youtube_cta";
  if (/camera|zoom|lens|photo|night|portrait|megapixel|mp|video|telephoto|iso|shutter|firework|focus|pro mode/.test(t)) {
    return "smartphone_camera";
  }
  if (/charg|battery|watt|supervooc|mah|power|thermal|heat|temp/.test(t)) {
    return "smartphone_battery";
  }
  if (/samsung|galaxy|oppo|iphone|phone|mobile|android|snapdragon|one ui|s2[0-9]|x10/.test(t)) {
    return "smartphone_general";
  }
  return "ai_tech";
}

export function extractBrandTags(text: string): string[] {
  const t = text.toLowerCase();
  const tags: string[] = [];
  if (/samsung|galaxy/.test(t)) tags.push("SAMSUNG GALAXY");
  if (/oppo/.test(t)) tags.push("OPPO FIND SERIES");
  if (/iphone|apple/.test(t)) tags.push("APPLE IPHONE");
  if (/snapdragon/.test(t)) tags.push("SNAPDRAGON");
  if (/one ui/.test(t)) tags.push("ONE UI");
  if (/android/.test(t)) tags.push("ANDROID");
  if (/gemini/.test(t)) tags.push("GOOGLE GEMINI");
  if (/claude/.test(t)) tags.push("ANTHROPIC CLAUDE");
  if (/charg|battery|watt/.test(t)) tags.push("FAST CHARGE");
  if (/camera|zoom|photo|portrait/.test(t)) tags.push("PRO OPTICS");
  if (/thermal|temp/.test(t)) tags.push("THERMAL LAB");
  if (tags.length === 0) tags.push("TECH BRIEF", "VERIFIED");
  return tags.slice(0, 3);
}

/** Crisp brand, product, and website/app vector icons */
export const TopicIcon: React.FC<{
  kind: "phone" | "battery" | "camera" | "chip" | "sparkle" | "youtube" | "globe" | "shield";
  color: string;
  size?: number;
}> = ({ kind, color, size = 32 }) => {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (kind) {
    case "battery":
      return (
        <svg {...common}>
          <rect x="2" y="7" width="18" height="10" rx="2" />
          <path d="M22 11v2" />
          <path d="M11 10l-2 2h3l-2 2" />
        </svg>
      );
    case "camera":
      return (
        <svg {...common}>
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
          <circle cx="12" cy="13" r="4" />
        </svg>
      );
    case "chip":
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <rect x="9" y="9" width="6" height="6" />
          <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
        </svg>
      );
    case "sparkle":
      return (
        <svg {...common}>
          <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...common}>
          <rect x="2" y="5" width="20" height="14" rx="4" />
          <polygon points="10 9 16 12 10 15 10 9" fill={color} />
        </svg>
      );
    case "globe":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case "phone":
    default:
      return (
        <svg {...common}>
          <rect x="6" y="2" width="12" height="20" rx="2.5" />
          <path d="M11 18h2" />
        </svg>
      );
  }
};

/**
 * Luxury animated product / object hero stage matched to the topic
 * (Smartphone hardware chassis, live battery wave, optical camera rings, AI nodes).
 */
export const TopicHeroStage: React.FC<{
  domain: VisualDomain;
  titleText: string;
  accent: string;
  height?: number;
}> = ({ domain, titleText, accent, height = 500 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 13, stiffness: 120 } });
  const floatY = Math.sin(frame / 22) * 8;
  const sheenX = interpolate(frame, [6, 55], [-80, 180], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const chargePct = Math.round(
    interpolate(frame, [4, 75], [12, 100], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  const tags = extractBrandTags(titleText);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height,
        borderRadius: 34,
        overflow: "hidden",
        background:
          "linear-gradient(155deg, rgba(30,41,59,0.92) 0%, rgba(9,13,22,0.98) 100%)",
        border: `2px solid ${accent}44`,
        boxShadow: `0 32px 80px rgba(0,0,0,0.6), 0 0 60px ${accent}1A`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "36px 42px",
        boxSizing: "border-box",
        transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px) scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
        opacity: enter,
      }}
    >
      {/* Background radial glow */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 75% 45%, ${accent}26 0%, transparent 60%)`,
          pointerEvents: "none",
        }}
      />

      {/* Left: Brand/Product Tags + Hardware Specs */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          gap: 18,
          maxWidth: "52%",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {tags.map((tag) => (
            <div
              key={tag}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                backgroundColor: `${accent}20`,
                border: `1.5px solid ${accent}66`,
                color: accent,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "0.08em",
              }}
            >
              {tag}
            </div>
          ))}
        </div>

        <div
          style={{
            color: "#F8FAFC",
            fontSize: 34,
            fontWeight: 900,
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
          }}
        >
          {domain === "smartphone_battery"
            ? "HIGH-SPEED POWER LAB"
            : domain === "smartphone_camera"
              ? "PRO-GRADE OPTICS"
              : domain === "smartphone_general"
                ? "FLAGSHIP HARDWARE"
                : "NEXT-GEN ARCHITECTURE"}
        </div>

        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 16,
              backgroundColor: "rgba(255,255,255,0.06)",
              border: `1px solid ${accent}44`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TopicIcon
              kind={
                domain === "smartphone_battery"
                  ? "battery"
                  : domain === "smartphone_camera"
                    ? "camera"
                    : domain === "smartphone_general"
                      ? "phone"
                      : "sparkle"
              }
              color={accent}
              size={30}
            />
          </div>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 16,
              backgroundColor: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.14)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TopicIcon kind="chip" color="#E2E8F0" size={28} />
          </div>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 16,
              backgroundColor: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.14)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TopicIcon kind="shield" color="#34D399" size={28} />
          </div>
        </div>
      </div>

      {/* Right: Animated 3D Titanium Smartphone / Hardware Object */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          transform: `translateY(${floatY}px)`,
        }}
      >
        {domain === "ai_tech" ? (
          <svg width="300" height="340" viewBox="0 0 300 340">
            <defs>
              <linearGradient id="aiGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity="0.9" />
                <stop offset="100%" stopColor="#818CF8" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <circle
              cx="150"
              cy="170"
              r="112"
              fill="none"
              stroke={`${accent}33`}
              strokeWidth="2"
              strokeDasharray="8 8"
            />
            <circle
              cx="150"
              cy="170"
              r="76"
              fill="rgba(15,23,42,0.9)"
              stroke="url(#aiGrad)"
              strokeWidth="3"
            />
            <path
              d="M150 118 L163 157 L202 170 L163 183 L150 222 L137 183 L98 170 L137 157 Z"
              fill="url(#aiGrad)"
            />
          </svg>
        ) : (
          <div
            style={{
              width: 230,
              height: 410,
              borderRadius: 38,
              padding: 10,
              background:
                "linear-gradient(145deg, #475569 0%, #1E293B 48%, #0F172A 100%)",
              border: `2px solid ${accent}88`,
              boxShadow: `0 24px 55px rgba(0,0,0,0.65), 0 0 35px ${accent}33`,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxSizing: "border-box",
            }}
          >
            {/* OLED Inner Screen */}
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: 28,
                background:
                  "linear-gradient(180deg, #090D16 0%, #0F172A 100%)",
                padding: 18,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                alignItems: "center",
                boxSizing: "border-box",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Punch-hole camera */}
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  backgroundColor: "#020617",
                  border: "1.5px solid #334155",
                }}
              />

              {domain === "smartphone_camera" ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      width: 120,
                      height: 120,
                      borderRadius: "50%",
                      border: `4px solid ${accent}`,
                      background:
                        "radial-gradient(circle, #1E293B 25%, #020617 75%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: `0 0 30px ${accent}55`,
                    }}
                  >
                    <div
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: "50%",
                        background: `radial-gradient(circle, ${accent}88 0%, #0B1120 70%)`,
                      }}
                    />
                  </div>
                  <div style={{ color: "#F8FAFC", fontSize: 22, fontWeight: 900 }}>
                    200MP PRO
                  </div>
                </div>
              ) : domain === "smartphone_battery" ? (
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      color: accent,
                      fontSize: 54,
                      fontWeight: 900,
                      lineHeight: 1,
                    }}
                  >
                    {chargePct}%
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: 22,
                      borderRadius: 999,
                      backgroundColor: "rgba(255,255,255,0.08)",
                      overflow: "hidden",
                      padding: 3,
                      boxSizing: "border-box",
                    }}
                  >
                    <div
                      style={{
                        width: `${chargePct}%`,
                        height: "100%",
                        borderRadius: 999,
                        background: `linear-gradient(90deg, ${accent}88, ${accent})`,
                        boxShadow: `0 0 18px ${accent}`,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      color: "#34D399",
                      fontSize: 18,
                      fontWeight: 800,
                      letterSpacing: "0.08em",
                    }}
                  >
                    FAST CHARGING
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 16,
                  }}
                >
                  <TopicIcon kind="phone" color={accent} size={64} />
                  <div style={{ color: "#F8FAFC", fontSize: 20, fontWeight: 900, letterSpacing: "0.08em" }}>
                    GALAXY PRO
                  </div>
                </div>
              )}

              <div
                style={{
                  width: 72,
                  height: 5,
                  borderRadius: 999,
                  backgroundColor: "rgba(255,255,255,0.28)",
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Specular sheen sweep */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${sheenX}%`,
          width: "28%",
          background:
            "linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent)",
          transform: "skewX(-20deg)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
