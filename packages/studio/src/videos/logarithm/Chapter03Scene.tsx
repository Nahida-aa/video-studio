import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);

/** 03 章：承接 02 章的两行，用框选与弧线展示 4×8=32 对应 2+3=5（数字不移动、不变色）。 */
const POWERS = [2, 4, 8, 16, 32, 64];
const COUNTS = [1, 2, 3, 4, 5, 6];
const ROW_X = [300, 564, 828, 1092, 1356, 1620];
const ROW_Y = 420;
const COUNT_Y = 628;

const Box: React.FC<{ x: number; y: number; w?: number; h?: number; op: number }> = ({
  x, y, w = 136, h = 132, op,
}) =>
  op > 0 ? (
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12}
      fill="rgba(60,130,246,0.08)" stroke={MATH_PALETTE.blue400} strokeWidth={3} opacity={op} />
  ) : null;

export const Chapter03Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 与 audio.json 逐句对齐
  const pickP = prog(t, 0.5, 1.3);           // 框出 4、8
  const mulP = prog(t, 3.96, 4.7);           // 4 和 8 之间出现 ×
  const resultP = prog(t, 6.79, 7.5);        // 框出 32
  const focusCountP = prog(t, 9.53, 10.4);   // 框出下排 2、3
  const plusP = prog(t, 17.29, 18.2);        // 2 和 3 之间出现 +
  const sumP = prog(t, 18.8, 19.9);          // 框出下排 5
  const verifyP = prog(t, 25.17, 26.0);      // 双路径弧线 + ✓

  const xOf = (i: number) => ROW_X[i];
  const x48 = (xOf(1) + xOf(2)) / 2;
  const x32 = xOf(4);

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* 对齐横线（承接 02 章） */}
        <line x1={180} y1={540} x2={1740} y2={540} stroke="rgba(255,255,255,0.3)" strokeWidth={2} />

        {/* 上排 2,4,8,16,32,64：只框选，不变色、不移动 */}
        {POWERS.map((v, i) => {
          const boxOp = (i === 1 || i === 2) ? pickP : (i === 4 ? resultP : 0);
          return (
            <g key={`top-${i}`}>
              <Box x={xOf(i)} y={ROW_Y} op={boxOp} />
              <text x={xOf(i)} y={ROW_Y} fill={MATH_PALETTE.text} fontSize={96}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">{v}</text>
            </g>
          );
        })}
        <text x={x48} y={ROW_Y} fill={MATH_PALETTE.blue400} fontSize={64}
          textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
          opacity={mulP}>×</text>

        {/* 下排计数 1..6：同样只框选，不变色、不移动 */}
        {COUNTS.map((v, i) => {
          const boxOp = (i === 1 || i === 2) ? focusCountP : (i === 4 ? sumP : 0);
          return (
            <g key={`cnt-${i}`}>
              <Box x={xOf(i)} y={COUNT_Y} w={80} h={84} op={boxOp} />
              <text x={xOf(i)} y={COUNT_Y} fill={MATH_PALETTE.sky200} fontSize={50}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">{v}</text>
            </g>
          );
        })}
        <text x={x48} y={COUNT_Y} fill={MATH_PALETTE.blue400} fontSize={48}
          textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
          opacity={plusP}>+</text>

        {/* 末段：上排 4×8→32 与下排 2+3→5 两条弧线对应，中间弹出 ✓ */}
        {verifyP > 0 && (
          <g opacity={verifyP}>
            <path d={`M ${xOf(1)} 330 Q ${x48} 190 ${x32} 330`}
              fill="none" stroke={MATH_PALETTE.blue400} strokeWidth={3} strokeLinecap="round" />
            <path d={`M ${xOf(1)} 700 Q ${x48} 840 ${x32} 700`}
              fill="none" stroke={MATH_PALETTE.blue400} strokeWidth={3} strokeLinecap="round" />
            <text x={960} y={480} fill={MATH_PALETTE.emerald} fontSize={78}
              textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">✓</text>
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
