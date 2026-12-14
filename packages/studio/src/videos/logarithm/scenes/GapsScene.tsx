import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Formula } from "../../../components/math/Formula";
import { MATH_PALETTE, MathGrid } from "../../../components/math/MathGrid";

export const GapsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const appear = spring({ frame, fps, config: { damping: 16 } });
  const fillProgress = interpolate(frame, [95, 165], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <MathGrid />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          gap: 54,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 90,
            opacity: appear,
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 58, color: MATH_PALETTE.muted, fontFamily: "DejaVu Serif, serif" }}>
              4
            </div>
            <div style={{ fontSize: 38, color: MATH_PALETTE.amber, marginTop: 14 }}>2</div>
          </div>

          <div
            style={{
              padding: "18px 42px",
              borderRadius: 16,
              border: `2px dashed ${MATH_PALETTE.coral}`,
              background: "rgba(251, 113, 133, 0.08)",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 64, color: MATH_PALETTE.coral, fontFamily: "DejaVu Serif, serif" }}>
              7
            </div>
            <div
              style={{
                fontSize: 40,
                color: fillProgress > 0.35 ? MATH_PALETTE.cyan : MATH_PALETTE.coral,
                marginTop: 12,
                fontFamily: "DejaVu Serif, serif",
              }}
            >
              {fillProgress > 0.35 ? "≈ 2.807" : "?"}
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 58, color: MATH_PALETTE.muted, fontFamily: "DejaVu Serif, serif" }}>
              8
            </div>
            <div style={{ fontSize: 38, color: MATH_PALETTE.amber, marginTop: 14 }}>3</div>
          </div>
        </div>

        <div style={{ opacity: fillProgress }}>
          <Formula
            tex="2^{2.807} \approx 7 \quad \Longleftrightarrow \quad \text{小数指数填满所有空隙}"
            fontSize={46}
            color={MATH_PALETTE.text}
            glow="rgba(56,189,248,0.22)"
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
