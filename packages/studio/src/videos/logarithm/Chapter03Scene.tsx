import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** 03 章：承接 02 章的两行，聚焦 4×8=32 与 2+3=5 的对应（一条连续舞台）。 */
const POWERS = [2, 4, 8, 16, 32, 64];
const COUNTS = [1, 2, 3, 4, 5, 6];
// 02 章末帧的六列位置；新结果 32 落位时整体轻微左移腾出第七列
const ROW6 = [300, 564, 828, 1092, 1356, 1620];
const ROW7 = [170, 430, 690, 950, 1210, 1470, 1730];
const ROW_Y = 420;
const COUNT_Y = 628;

export const Chapter03Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 各阶段（与 audio.json 逐句对齐）
  const pickP = prog(t, 0.5, 1.3);                 // 聚焦 4 和 8
  const liftP = prog(t, 3.96, 5.2);                // 4、8 浮起靠拢
  const mulOp = prog(t, 4.9, 5.5);                 // 靠拢后 × 才出现
  const resultP = prog(t, 6.79, 7.6);              // 32 落下，上排延长
  const focusCountP = prog(t, 9.53, 10.4);         // 框住下排 2、3
  const countLiftP = prog(t, 12.53, 13.8);         // 2、3 浮起到计算行
  const plusP = prog(t, 17.29, 18.2);              // 2 + 3
  const mergeP = prog(t, 18.8, 19.9);              // 合并成 5
  const drop5P = prog(t, 21.07, 22.2);             // 5 落到新 32 下面
  const verifyP = prog(t, 25.17, 26.0);            // 双路径高亮 + ✓

  const xOf = (i: number) => lerp(ROW6[i], ROW7[i], resultP);
  const newX = ROW7[6];

  // 4、8 浮起向中间靠拢，结果出来后回落到新行位置
  const pairLift = liftP * (1 - resultP);
  const x4 = lerp(xOf(1), 820, pairLift);
  const x8 = lerp(xOf(2), 1100, pairLift);
  const yPair = ROW_Y - 60 * pairLift;

  // 2、3 从下排浮起到计算行（y=760），合并后 5 落到新 32 正下方
  const countFloat = countLiftP * (1 - drop5P);
  const cx2 = lerp(xOf(1), 820, countFloat);
  const cx3 = lerp(xOf(2), 1100, countFloat);
  const cy23 = lerp(COUNT_Y, 760, countFloat);
  const x5 = lerp(960, newX, drop5P);
  const y5 = lerp(760, COUNT_Y, drop5P);

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* 对齐横线（承接 02 章） */}
        <line x1={120} y1={540} x2={1800} y2={540} stroke="rgba(255,255,255,0.3)" strokeWidth={2} />

        {/* 上排原有的 2,4,8,16,32,64；4、8 被选中浮起，其余保持原位 */}
        {POWERS.map((v, i) => {
          const is4 = i === 1, is8 = i === 2;
          const cx = is4 ? x4 : is8 ? x8 : xOf(i);
          const cy = is4 || is8 ? yPair : ROW_Y;
          const hi = pickP * (1 - resultP);
          return (
            <g key={`top-${i}`}>
              {hi > 0 && (is4 || is8) && (
                <circle cx={cx} cy={cy} r={72} fill="rgba(60,130,246,0.12)"
                  stroke={MATH_PALETTE.blue400} strokeWidth={3} opacity={hi} />
              )}
              <text x={cx} y={cy} fill={is4 || is8 ? (hi > 0.1 ? MATH_PALETTE.blue400 : MATH_PALETTE.text) : MATH_PALETTE.text}
                fontSize={96} textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">{v}</text>
            </g>
          );
        })}

        {/* 4 与 8 之间的 × */}
        <text x={960} y={yPair} fill={MATH_PALETTE.blue400} fontSize={76}
          textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
          opacity={mulOp * (1 - resultP)}>×</text>

        {/* 结果 32 从乘号处落到 64 的右边：在新列上方出现并垂直落下，避免横穿 64 */}
        {resultP > 0 && (
          <g opacity={resultP}>
            <text x={newX} y={lerp(ROW_Y - 140, ROW_Y, resultP)}
              fill={MATH_PALETTE.blue400} fontSize={96} textAnchor="middle" dominantBaseline="central"
              fontFamily="DejaVu Serif, serif">32</text>
            {/* 与 32 对应的新竖线 */}
            <line x1={newX} y1={ROW_Y + 66} x2={newX} y2={ROW_Y + 166}
              stroke={MATH_PALETTE.sky200} strokeWidth={2} strokeDasharray="6 8"
              opacity={drop5P} />
          </g>
        )}

        {/* 下排原有的计数 1..6；2、3 浮起参与计算，其原位保留淡出 */}
        {COUNTS.map((v, i) => {
          const is2 = i === 1, is3 = i === 2;
          const faded = (is2 || is3) ? 1 - 0.75 * countLiftP : 1;
          const boxed = (is2 || is3) ? focusCountP * (1 - countLiftP) : 0;
          return (
            <g key={`cnt-${i}`} opacity={faded}>
              {boxed > 0 && (
                <rect x={xOf(i) - 34} y={COUNT_Y - 42} width={68} height={84} rx={8}
                  fill="rgba(60,130,246,0.12)" stroke={MATH_PALETTE.blue400} strokeWidth={3}
                  opacity={boxed} />
              )}
              <text x={xOf(i)} y={COUNT_Y} fill={MATH_PALETTE.sky200} fontSize={50}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">{v}</text>
            </g>
          );
        })}

        {/* 2、3 浮起、相加、合并成 5、落到新 32 下方 */}
        {countLiftP > 0 && (
          <g>
            <text x={cx2} y={cy23} fill={MATH_PALETTE.blue400} fontSize={62}
              textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
              opacity={1 - mergeP}>2</text>
            <text x={cx3} y={cy23} fill={MATH_PALETTE.blue400} fontSize={62}
              textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
              opacity={1 - mergeP}>3</text>
            <text x={960} y={cy23} fill={MATH_PALETTE.blue400} fontSize={62}
              textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
              opacity={plusP * (1 - mergeP)}>+</text>
            <text x={x5} y={y5} fill={drop5P > 0.8 ? MATH_PALETTE.blue400 : MATH_PALETTE.blue400}
              fontSize={lerp(62, 50, drop5P)} textAnchor="middle" dominantBaseline="central"
              fontFamily="DejaVu Serif, serif" opacity={mergeP}>5</text>
          </g>
        )}

        {/* 末段：上排 4×8→32 与下排 2+3→5 两条路径同时高亮，中间弹出 ✓ */}
        {verifyP > 0 && (
          <g opacity={verifyP}>
            <path d={`M ${xOf(1)} 320 Q ${(xOf(1) + newX) / 2} 170 ${newX} 320`}
              fill="none" stroke={MATH_PALETTE.blue400} strokeWidth={3} strokeLinecap="round" />
            <path d={`M ${xOf(2)} 690 Q ${(xOf(2) + newX) / 2} 850 ${newX} 690`}
              fill="none" stroke={MATH_PALETTE.blue400} strokeWidth={3} strokeLinecap="round" />
            <text x={960} y={530} fill={MATH_PALETTE.emerald} fontSize={78}
              textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">✓</text>
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
