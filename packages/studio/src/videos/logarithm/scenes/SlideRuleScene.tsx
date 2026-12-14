import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../../components/math/MathGrid";

const TICKS = [1, 2, 3, 4, 6, 8, 12, 16];

export const SlideRuleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const x0 = 260;
  const unit = 350; // 每翻一倍（log2 增加 1）的像素距离
  const mapLogX = (v: number) => x0 + Math.log2(v) * unit;

  const baseOpacity = spring({ frame, fps, config: { damping: 18 } });
  // 上尺向右滑动 log2(3) 的距离，演示 3 * 4 = 12
  const slideProgress = interpolate(frame, [95, 195], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const slideOffset = Math.log2(3) * unit * slideProgress;
  const braceOpacity = interpolate(frame, [205, 240], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bottomY = 620;
  const topY = 470;

  return (
    <AbsoluteFill>
      <MathGrid />
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "relative" }}
      >
        <text
          x={960}
          y={200}
          fill={MATH_PALETTE.text}
          fontSize={44}
          textAnchor="middle"
          opacity={baseOpacity}
          fontFamily="Noto Sans CJK SC, Inter, sans-serif"
        >
          计算尺：把乘法变成「刻度长度相加」
        </text>

        {/* 下尺（固定） */}
        <g opacity={baseOpacity}>
          <rect
            x={210}
            y={bottomY - 12}
            width={1500}
            height={92}
            rx={10}
            fill="rgba(255,255,255,0.04)"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth={2}
          />
          <line
            x1={x0}
            y1={bottomY}
            x2={mapLogX(16)}
            y2={bottomY}
            stroke={MATH_PALETTE.axis}
            strokeWidth={3}
          />
          {TICKS.map((v) => {
            const tx = mapLogX(v);
            const isPow2 = (v & (v - 1)) === 0;
            return (
              <g key={`bot-${v}`}>
                <line
                  x1={tx}
                  y1={bottomY - 16}
                  x2={tx}
                  y2={bottomY + 16}
                  stroke={isPow2 ? MATH_PALETTE.green : MATH_PALETTE.axis}
                  strokeWidth={isPow2 ? 3 : 2}
                />
                <text
                  x={tx}
                  y={bottomY + 52}
                  fill={v === 3 || v === 12 ? MATH_PALETTE.cyan : MATH_PALETTE.text}
                  fontSize={32}
                  textAnchor="middle"
                  fontFamily="DejaVu Serif, serif"
                >
                  {v}
                </text>
              </g>
            );
          })}
        </g>

        {/* 上尺（滑动） */}
        <g transform={`translate(${slideOffset}, 0)`} opacity={baseOpacity}>
          <rect
            x={210}
            y={topY - 68}
            width={1020}
            height={88}
            rx={10}
            fill="rgba(56, 189, 248, 0.08)"
            stroke="rgba(56, 189, 248, 0.35)"
            strokeWidth={2}
          />
          <line
            x1={x0}
            y1={topY}
            x2={mapLogX(6)}
            y2={topY}
            stroke={MATH_PALETTE.cyan}
            strokeWidth={3}
          />
          {[1, 2, 3, 4, 6].map((v) => {
            const tx = mapLogX(v);
            return (
              <g key={`top-${v}`}>
                <line
                  x1={tx}
                  y1={topY - 16}
                  x2={tx}
                  y2={topY + 14}
                  stroke={v === 4 ? MATH_PALETTE.amber : MATH_PALETTE.cyan}
                  strokeWidth={3}
                />
                <text
                  x={tx}
                  y={topY - 28}
                  fill={v === 4 ? MATH_PALETTE.amber : MATH_PALETTE.cyan}
                  fontSize={32}
                  textAnchor="middle"
                  fontFamily="DejaVu Serif, serif"
                >
                  {v}
                </text>
              </g>
            );
          })}
        </g>

        {/* 垂直读数虚线：4 对准下方 12 */}
        <g opacity={braceOpacity}>
          <line
            x1={mapLogX(12)}
            y1={topY + 14}
            x2={mapLogX(12)}
            y2={bottomY - 16}
            stroke={MATH_PALETTE.amber}
            strokeWidth={3}
            strokeDasharray="8 6"
          />
          <text
            x={960}
            y={820}
            fill={MATH_PALETTE.green}
            fontSize={44}
            textAnchor="middle"
            fontFamily="DejaVu Serif, Noto Serif CJK SC, serif"
          >
            log(3) + log(4) = log(12)  →  3 × 4 = 12
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
