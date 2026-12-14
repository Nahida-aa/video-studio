import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Formula } from "../../../components/math/Formula";
import { MATH_PALETTE, MathGrid } from "../../../components/math/MathGrid";

export const RulesScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const r1 = spring({ frame, fps, config: { damping: 18 } });
  const r2 = spring({ frame: frame - 65, fps, config: { damping: 18 } });
  const r3 = spring({ frame: frame - 125, fps, config: { damping: 18 } });
  const ex = interpolate(frame, [185, 220], [0, 1], {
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
          gap: 30,
          paddingBottom: 210,
        }}
      >
        <div style={{ opacity: r1, transform: `translateY(${(1 - r1) * 16}px)` }}>
          <Formula
            tex="\log_2(a \cdot b) = \log_2(a) + \log_2(b)"
            fontSize={58}
            color={MATH_PALETTE.cyan}
            glow="rgba(56,189,248,0.28)"
          />
        </div>
        <div style={{ opacity: r2, transform: `translateY(${(1 - r2) * 16}px)` }}>
          <Formula
            tex="\log_2\!\left(\frac{a}{b}\right) = \log_2(a) - \log_2(b)"
            fontSize={52}
            color={MATH_PALETTE.text}
          />
        </div>
        <div style={{ opacity: r3, transform: `translateY(${(1 - r3) * 16}px)` }}>
          <Formula
            tex="\log_2(a^n) = n \cdot \log_2(a)"
            fontSize={52}
            color={MATH_PALETTE.amber}
          />
        </div>

        <div
          style={{
            marginTop: 24,
            opacity: ex,
            padding: "20px 44px",
            borderRadius: 16,
            background: "rgba(134, 239, 172, 0.08)",
            border: "1px solid rgba(134, 239, 172, 0.35)",
          }}
        >
          <Formula
            tex="32 \times 8 \;\longrightarrow\; 5 + 3 = 8 \;\longrightarrow\; 2^8 = 256"
            fontSize={44}
            color={MATH_PALETTE.green}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
