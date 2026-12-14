import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { JumpArc } from "../../../components/math/JumpArc";
import { MATH_PALETTE, MathGrid } from "../../../components/math/MathGrid";

const POWERS = [
  { val: 2, exp: 1 },
  { val: 4, exp: 2 },
  { val: 8, exp: 3 },
  { val: 16, exp: 4 },
  { val: 32, exp: 5 },
  { val: 64, exp: 6 },
];

export const PowersTableScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const xs = POWERS.map((_, i) => 270 + i * 276);
  const topY = 390;
  const botY = 540;

  // 演示 4 * 8 = 32 对应 2 + 3 = 5（第 180 帧后出现）
  const highlightOpacity = interpolate(frame, [185, 215], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "relative" }}
      >
        {POWERS.map((p, i) => {
          const itemSpring = spring({
            frame: frame - i * 12,
            fps,
            config: { damping: 16 },
          });
          const countSpring = spring({
            frame: frame - (95 + i * 10),
            fps,
            config: { damping: 16 },
          });
          const isPicked = p.val === 4 || p.val === 8 || p.val === 32;
          const ringColor =
            p.val === 32 ? MATH_PALETTE.green : MATH_PALETTE.cyan;

          return (
            <g key={p.val}>
              {isPicked && (
                <circle
                  cx={xs[i]}
                  cy={topY - 16}
                  r={46}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth={3}
                  opacity={highlightOpacity}
                />
              )}
              <text
                x={xs[i]}
                y={topY}
                fill={MATH_PALETTE.text}
                fontSize={62}
                textAnchor="middle"
                opacity={itemSpring}
                fontFamily="DejaVu Serif, Georgia, serif"
                style={{
                  filter: "drop-shadow(0 0 12px rgba(255,255,255,0.28))",
                }}
              >
                {p.val}
              </text>

              <text
                x={xs[i]}
                y={botY}
                fill={isPicked && highlightOpacity > 0.2 ? ringColor : MATH_PALETTE.amber}
                fontSize={44}
                textAnchor="middle"
                opacity={countSpring}
                fontFamily="DejaVu Serif, Georgia, serif"
              >
                {p.exp}
              </text>
            </g>
          );
        })}

        {POWERS.slice(0, -1).map((p, i) => {
          const arcProgress = interpolate(
            frame,
            [18 + i * 14, 38 + i * 14],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          );
          return (
            <JumpArc
              key={`arc-${p.val}`}
              x1={xs[i] + 18}
              x2={xs[i + 1] - 18}
              y={topY - 62}
              arcHeight={72}
              label="×2"
              color={MATH_PALETTE.amber}
              progress={arcProgress}
            />
          );
        })}

        <g opacity={highlightOpacity}>
          <rect
            x={460}
            y={650}
            width={1000}
            height={144}
            rx={16}
            fill="rgba(56, 189, 248, 0.08)"
            stroke="rgba(56, 189, 248, 0.35)"
            strokeWidth={2}
          />
          <text
            x={960}
            y={712}
            fill={MATH_PALETTE.text}
            fontSize={42}
            textAnchor="middle"
            fontFamily="DejaVu Serif, Noto Serif CJK SC, serif"
          >
            上排：4 × 8 = 32
          </text>
          <text
            x={960}
            y={768}
            fill={MATH_PALETTE.amber}
            fontSize={42}
            textAnchor="middle"
            fontFamily="DejaVu Serif, Noto Serif CJK SC, serif"
          >
            下排：2 + 3 = 5 （正好落在 32 下方）
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
