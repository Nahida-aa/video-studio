import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Formula } from "../../../components/math/Formula";
import { MATH_PALETTE, MathGrid } from "../../../components/math/MathGrid";

const SERIF = "DejaVu Serif, Georgia, serif";

/** 数值行 / 指数行 的列位置 */
const COLS = [620, 960, 1300];
const VALUE_ROW_Y = 400;
const EXP_ROW_Y = 650;

export const GapsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const appear = spring({ frame, fps, config: { damping: 16 } });
  const fillProgress = interpolate(frame, [95, 165], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const formulaOpacity = interpolate(frame, [150, 190], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <MathGrid />
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "relative" }}
      >
        {/* 行标签 */}
        <text
          x={300}
          y={VALUE_ROW_Y + 10}
          fill={MATH_PALETTE.muted}
          fontSize={34}
          textAnchor="middle"
          opacity={appear}
          fontFamily="Noto Sans CJK SC, Inter, sans-serif"
        >
          数值
        </text>
        <text
          x={300}
          y={EXP_ROW_Y + 10}
          fill={MATH_PALETTE.amber}
          fontSize={34}
          textAnchor="middle"
          opacity={appear}
          fontFamily="Noto Sans CJK SC, Inter, sans-serif"
        >
          指数
        </text>

        {/* 竖直连线 */}
        {COLS.map((x, i) => {
          const isMiddle = i === 1;
          return (
            <line
              key={`link-${x}`}
              x1={x}
              y1={VALUE_ROW_Y + 40}
              x2={x}
              y2={EXP_ROW_Y - 40}
              stroke={isMiddle ? MATH_PALETTE.coral : "rgba(148,163,184,0.35)"}
              strokeWidth={2}
              strokeDasharray={isMiddle ? "8 8" : "4 8"}
              opacity={isMiddle ? fillProgress : appear * 0.8}
            />
          );
        })}

        {/* 数值行：4 / 7 / 8 */}
        {[
          { x: COLS[0], v: "4", color: MATH_PALETTE.text },
          { x: COLS[1], v: "7", color: MATH_PALETTE.coral },
          { x: COLS[2], v: "8", color: MATH_PALETTE.text },
        ].map((item) => (
          <text
            key={item.v}
            x={item.x}
            y={VALUE_ROW_Y + 30}
            fill={item.color}
            fontSize={78}
            textAnchor="middle"
            opacity={appear}
            fontFamily={SERIF}
            style={{ filter: "drop-shadow(0 0 14px rgba(255,255,255,0.18))" }}
          >
            {item.v}
          </text>
        ))}

        {/* 指数行：2 / 2.807 / 3 */}
        <text
          x={COLS[0]}
          y={EXP_ROW_Y + 26}
          fill={MATH_PALETTE.amber}
          fontSize={58}
          textAnchor="middle"
          opacity={appear}
          fontFamily={SERIF}
        >
          2
        </text>
        <text
          x={COLS[2]}
          y={EXP_ROW_Y + 26}
          fill={MATH_PALETTE.amber}
          fontSize={58}
          textAnchor="middle"
          opacity={appear}
          fontFamily={SERIF}
        >
          3
        </text>

        {/* 中间的指数：? → 2.807 */}
        <text
          x={COLS[1]}
          y={EXP_ROW_Y + 26}
          fill={fillProgress > 0.35 ? MATH_PALETTE.cyan : MATH_PALETTE.coral}
          fontSize={58}
          textAnchor="middle"
          opacity={appear}
          fontFamily={SERIF}
        >
          {fillProgress > 0.35 ? "2.807" : "?"}
        </text>

        {/* 「有个洞」提示 */}
        <g opacity={appear * (1 - fillProgress * 0.85)}>
          <ellipse
            cx={COLS[1]}
            cy={(VALUE_ROW_Y + EXP_ROW_Y) / 2}
            rx={90}
            ry={54}
            fill="none"
            stroke={MATH_PALETTE.coral}
            strokeWidth={2}
            strokeDasharray="10 10"
            opacity={0.55}
          />
          <text
            x={COLS[1] + 118}
            y={(VALUE_ROW_Y + EXP_ROW_Y) / 2 + 12}
            fill={MATH_PALETTE.coral}
            fontSize={32}
            fontFamily="Noto Sans CJK SC, Inter, sans-serif"
          >
            整数幂之间有空隙
          </text>
        </g>
      </svg>

      <div
        style={{
          position: "absolute",
          top: 800,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: formulaOpacity,
          pointerEvents: "none",
        }}
      >
        <Formula
          tex="2^{2.807\ldots} = 7 \quad\Longleftrightarrow\quad \log_2 7 \approx 2.807"
          fontSize={54}
          color={MATH_PALETTE.text}
          glow="rgba(56,189,248,0.22)"
        />
      </div>
    </AbsoluteFill>
  );
};
