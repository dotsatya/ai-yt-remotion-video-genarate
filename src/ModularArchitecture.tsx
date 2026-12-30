
import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  interpolate,
  spring,
  useVideoConfig,
} from "remotion";

type Module = {
  title: string;
  path: string;
  description: string;
  color: string;
};

type SceneProps = {
  episode_id: number;
  scene_number: number;
  title: string;
  subtitle: string;
  modules: Module[];
  closing_text: string;
  duration_seconds: number;
};

export const ModularArchitecture: React.FC<SceneProps> = ({
  title,
  subtitle,
  modules,
  closing_text,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = (start: number, end: number) =>
    interpolate(frame, [start, end], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

  const titleProgress = spring({
    frame,
    fps,
    config: { damping: 18 },
  });

  const moduleWidth = 450;
  const gap = 130;
  const totalWidth =
    modules.length * moduleWidth + (modules.length - 1) * gap;
  const startX = (1920 - totalWidth) / 2;

  const firstModuleX = startX;
  const firstModuleCenter = firstModuleX + moduleWidth / 2;

  // Dependency leakage animation
  const leakageProgress = spring({
    frame: frame - 560,
    fps,
    config: { damping: 18 },
  });

  const dependencyBreak = progress(700, 735);

  // Closing message
  const closingProgress = spring({
    frame: frame - 820,
    fps,
    config: { damping: 18 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#080D18",
        fontFamily: "Arial, sans-serif",
        color: "#F8FAFC",
      }}
    >
      {/* Background */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 45%, #17243A 0%, #080D18 65%)",
          opacity: 0.9,
        }}
      />

      {/* Heading */}
      <div
        style={{
          position: "absolute",
          top: 100,
          width: "100%",
          textAlign: "center",
          opacity: titleProgress,
          transform: `translateY(${interpolate(
            titleProgress,
            [0, 1],
            [35, 0],
          )}px)`,
        }}
      >
        <div
          style={{
            fontSize: 24,
            color: "#94A3B8",
            letterSpacing: 5,
            marginBottom: 18,
          }}
        >
          REACT NATIVE • APP ARCHITECTURE
        </div>

        <div style={{ fontSize: 58, fontWeight: 800 }}>
          {title}
        </div>

        <div
          style={{
            fontSize: 25,
            color: "#94A3B8",
            marginTop: 18,
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* Architecture modules */}
      {modules.map((module, index) => {
        const entrance = spring({
          frame: frame - 25 - index * 18,
          fps,
          config: { damping: 16 },
        });

        const highlight = interpolate(
          frame,
          [
            220 + index * 100,
            250 + index * 100,
            330 + index * 100,
            370 + index * 100,
          ],
          [0, 1, 1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          },
        );

        const x = startX + index * (moduleWidth + gap);

        return (
          <React.Fragment key={module.title}>
            <div
              style={{
                position: "absolute",
                top: 390,
                left: x,
                width: moduleWidth,
                height: 220,
                boxSizing: "border-box",
                padding: 30,
                borderRadius: 22,
                border: `2px solid ${module.color}`,
                backgroundColor: "#111B2B",
                opacity: entrance,
                transform: `translateY(${interpolate(
                  entrance,
                  [0, 1],
                  [60, 0],
                )}px) scale(${1 + highlight * 0.025})`,
                boxShadow: `0 15px 50px ${module.color}${highlight > 0.1 ? "55" : "18"}`,
              }}
            >
              <div
                style={{
                  fontSize: 17,
                  color: module.color,
                  letterSpacing: 3,
                  marginBottom: 22,
                }}
              >
                MODULE 0{index + 1}
              </div>

              <div style={{ fontSize: 34, fontWeight: 700 }}>
                {module.title}
              </div>

              <div
                style={{
                  fontSize: 22,
                  color: "#CBD5E1",
                  marginTop: 14,
                }}
              >
                {module.description}
              </div>

              <div
                style={{
                  fontSize: 19,
                  color: "#64748B",
                  marginTop: 18,
                }}
              >
                {module.path}
              </div>
            </div>

            {/* Animated dependency arrows */}
            {index < modules.length - 1 && (
              <div
                style={{
                  position: "absolute",
                  top: 480,
                  left: x + moduleWidth,
                  width: gap,
                  height: 4,
                  backgroundColor: "#64748B",
                  transform: `scaleX(${spring({
                    frame: frame - 115 - index * 22,
                    fps,
                    config: { damping: 20 },
                  })})`,
                  transformOrigin: "left",
                  opacity: entrance,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    right: -2,
                    top: -8,
                    width: 16,
                    height: 16,
                    borderTop: "4px solid #94A3B8",
                    borderRight: "4px solid #94A3B8",
                    transform: "rotate(45deg)",
                  }}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}

      {/* Unnecessary dependency */}
      {modules.length > 0 && (
        <>
          {/* Red dependency line */}
          <div
            style={{
              position: "absolute",
              top: 610,
              left: firstModuleCenter - 2,
              width: 4,
              height: 105 * leakageProgress * (1 - dependencyBreak),
              backgroundColor: "#F87171",
              boxShadow: "0 0 15px #EF4444",
              opacity: leakageProgress,
            }}
          />

          {/* Dependency node */}
          <div
            style={{
              position: "absolute",
              top: 720,
              left: firstModuleCenter - 160,
              width: 320,
              height: 78,
              borderRadius: 16,
              border: "2px solid #F87171",
              backgroundColor: "#291820",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "column",
              opacity: leakageProgress,
              transform: `scale(${interpolate(
                leakageProgress,
                [0, 1],
                [0.8, 1],
              )})`,
            }}
          >
            <div
              style={{
                fontSize: 17,
                color: "#FCA5A5",
                letterSpacing: 2,
              }}
            >
              EXTERNAL LIBRARY
            </div>

            <div
              style={{
                fontSize: 23,
                fontWeight: 700,
                marginTop: 5,
              }}
            >
              Heavy Dependency
            </div>
          </div>

          {/* Broken dependency indicator */}
          <div
            style={{
              position: "absolute",
              top: 650,
              left: firstModuleCenter - 19,
              width: 38,
              height: 38,
              borderRadius: 50,
              backgroundColor: "#7F1D1D",
              border: "2px solid #F87171",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
              fontWeight: 800,
              color: "#FECACA",
              opacity: leakageProgress * dependencyBreak,
              transform: `scale(${dependencyBreak})`,
            }}
          >
            ×
          </div>

          {/* Dependency status */}
          <div
            style={{
              position: "absolute",
              top: 815,
              left: firstModuleCenter - 200,
              width: 400,
              textAlign: "center",
              fontSize: 18,
              fontWeight: 700,
              color: "#34D399",
              letterSpacing: 2,
              opacity: leakageProgress * dependencyBreak,
            }}
          >
            DEPENDENCY ISOLATED
          </div>
        </>
      )}

      {/* Final message */}
      <div
        style={{
          position: "absolute",
          bottom: 105,
          width: "100%",
          textAlign: "center",
          opacity: closingProgress,
          transform: `translateY(${interpolate(
            closingProgress,
            [0, 1],
            [25, 0],
          )}px)`,
        }}
      >
        <div
          style={{
            fontSize: 29,
            fontWeight: 700,
            color: "#34D399",
          }}
        >
          {closing_text}
        </div>

        <div
          style={{
            fontSize: 21,
            color: "#94A3B8",
            marginTop: 12,
          }}
        >
          A cleaner dependency tree makes your app easier to manage.
        </div>
      </div>
    </AbsoluteFill>
  );
};
