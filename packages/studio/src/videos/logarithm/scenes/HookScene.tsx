import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Formula } from "../../../components/math/Formula";
import { MATH_PALETTE, MathGrid } from "../../../components/math/MathGrid";

export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const appear = spring({ frame, fps, config: { damping: 18 } });
  const strikeProgress = interpolate(frame, [55, 85], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const arrowOpacity = interpolate(frame, [75, 100], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const addSlide = spring({
    frame: frame - 90,
    fps,
    config: { damping: 16 },
  });

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          gap: 44,
        }}
      >
        <div
          style={{
            fontSize: 32,
            color: MATH_PALETTE.muted,
            fontFamily: "Noto Sans CJK SC, Inter, sans-serif",
            letterSpacing: "0.08em",
            opacity: appear,
          }}
        >
          400 年前的计算难题
        </div>

        <div
          style={{
            position: "relative",
            padding: "16px 36px",
            opacity: appear,
            transform: `translateY(${(1 - appear) * 18}px)`,
          }}
        >
          <Formula
            tex="48{,}392 \times 79{,}416 = \; ?"
            fontSize={74}
            glow="rgba(255,255,255,0.22)"
          />
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 820 120"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            <line
              x1={24}
              y1={64}
              x2={24 + 772 * strikeProgress}
              y2={64}
              stroke={MATH_PALETTE.coral}
              strokeWidth={5}
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
            opacity: arrowOpacity,
            transform: `translateY(${(1 - addSlide) * 20}px)`,
          }}
        >
          <span
            style={{
              fontSize: 42,
              color: MATH_PALETTE.amber,
              fontFamily: "Noto Sans CJK SC, Inter, sans-serif",
              fontWeight: 600,
            }}
          >
            乘法 → 加法？
          </span>
          <Formula
            tex="\log(a \cdot b) = \log(a) + \log(b)"
            fontSize={52}
            color={MATH_PALETTE.cyan}
            glow="rgba(56,189,248,0.25)"
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
