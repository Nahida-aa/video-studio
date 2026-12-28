import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** 04 章：同一连续舞台先完成 8×16=128 的第二组试验，再展开「3 个 2 × 4 个 2 = 7 个 2」。 */
const POWERS = [2, 4, 8, 16, 32, 64, 32];
const COUNTS = [1, 2, 3, 4, 5, 6, 5];
const ROW7 = [170, 430, 690, 950, 1210, 1470, 1730];
const ROW8 = [110, 330, 550, 770, 990, 1210, 1430, 1650];
const ROW_Y = 420;
const COUNT_Y = 628;

export const Chapter04Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 第一组试验（0–20.46s）
  const doubtP = prog(t, 0.3, 1.0);
  const pickP = prog(t, 0.6, 1.4);
  const liftP = prog(t, 3.15, 4.4);
  const mulOp = prog(t, 4.2, 4.8);
  const resultP = prog(t, 5.46, 6.3);
  const countDropP = prog(t, 8.78, 9.8);
  const focusCountP = prog(t, 12.73, 13.5);
  const countLiftP = prog(t, 13.5, 14.8);
  const plusP = prog(t, 15.4, 16.0);
  const mergeP = prog(t, 16.1, 17.2);
  const confirmP = prog(t, 18.23, 19.2);

  // 第二组：展开 2 的链条（20.9–37.65s）
  const tableOut = 1 - prog(t, 20.6, 21.5);
  const reasonIn = prog(t, 20.9, 21.8);
  const chainsP = prog(t, 23.75, 26.94);
  const joinP = prog(t, 27.38, 29.2);
  const formulaP = prog(t, 31.01, 32.0);
  const plaquesP = prog(t, 33.46, 34.4);

  const xOf = (i: number) => lerp(ROW7[i], ROW8[i], resultP);
  const newX = ROW8[7];

  const pairLift = liftP * (1 - resultP);
  const x8 = lerp(xOf(2), 820, pairLift);
  const x16 = lerp(xOf(3), 1100, pairLift);
  const yPair = ROW_Y - 60 * pairLift;

  const countFloat = countLiftP * (1 - drop7P(t));
  const cx3 = lerp(xOf(2), 820, countFloat);
  const cx4 = lerp(xOf(3), 1100, countFloat);
  const cy34 = lerp(COUNT_Y, 760, countFloat);
  const x7 = lerp(960, newX, prog(t, 18.23, 19.0));
  const y7 = lerp(760, COUNT_Y, prog(t, 18.23, 19.0));

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* ===== 阶段一：第二组试验，沿用 03 章的两行 ===== */}
        <g opacity={tableOut}>
          <line x1={100} y1={540} x2={1820} y2={540} stroke="rgba(255,255,255,0.3)" strokeWidth={2} />
          {/* 03 章的 ✓ 抖动变淡、旁边冒出 ? */}
          <text x={960 - 8 * Math.sin(t * 18) * doubtP} y={530} fill={MATH_PALETTE.emerald}
            fontSize={78} textAnchor="middle" dominantBaseline="central"
            fontFamily="DejaVu Serif, serif" opacity={(1 - 0.75 * doubtP) * (1 - resultP)}>✓</text>
          <text x={1030} y={530} fill={MATH_PALETTE.amber} fontSize={68}
            textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
            opacity={doubtP * (1 - confirmP)}>?</text>

          {POWERS.map((v, i) => {
            const is8 = i === 2, is16 = i === 3;
            const cx = is8 ? x8 : is16 ? x16 : xOf(i);
            const cy = is8 || is16 ? yPair : ROW_Y;
            const hi = pickP * (1 - resultP);
            return (
              <g key={`p-${i}`}>
                {hi > 0 && (is8 || is16) && (
                  <circle cx={cx} cy={cy} r={72} fill="rgba(60,130,246,0.12)"
                    stroke={MATH_PALETTE.blue400} strokeWidth={3} opacity={hi} />
                )}
                <text x={cx} y={cy} fill={is8 || is16 ? (hi > 0.1 ? MATH_PALETTE.blue400 : MATH_PALETTE.text) : MATH_PALETTE.text}
                  fontSize={96} textAnchor="middle" dominantBaseline="central"
                  fontFamily="DejaVu Serif, serif">{v}</text>
              </g>
            );
          })}
          <text x={960} y={yPair} fill={MATH_PALETTE.blue400} fontSize={76}
            textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
            opacity={mulOp * (1 - resultP)}>×</text>
          {resultP > 0 && (
            <text x={newX} y={lerp(ROW_Y - 140, ROW_Y, resultP)} fill={MATH_PALETTE.blue400}
              fontSize={96} textAnchor="middle" dominantBaseline="central"
              fontFamily="DejaVu Serif, serif" opacity={resultP}>128</text>
          )}

          {COUNTS.map((v, i) => {
            const is3 = i === 2, is4 = i === 3;
            const faded = (is3 || is4) ? 1 - 0.75 * countLiftP : 1;
            const boxed = (is3 || is4) ? focusCountP * (1 - countLiftP) : 0;
            return (
              <g key={`c-${i}`} opacity={faded}>
                {boxed > 0 && (
                  <rect x={xOf(i) - 34} y={COUNT_Y - 42} width={68} height={84} rx={8}
                    fill="rgba(60,130,246,0.12)" stroke={MATH_PALETTE.blue400} strokeWidth={3} opacity={boxed} />
                )}
                <text x={xOf(i)} y={COUNT_Y} fill={MATH_PALETTE.sky200} fontSize={50}
                  textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">{v}</text>
              </g>
            );
          })}
          {/* 128 下面的计数 7 + 竖直虚线 */}
          {countDropP > 0 && (
            <g opacity={countDropP}>
              <line x1={newX} y1={ROW_Y + 66} x2={newX} y2={ROW_Y + 166}
                stroke={MATH_PALETTE.sky200} strokeWidth={2} strokeDasharray="6 8" />
              <text x={newX} y={lerp(COUNT_Y - 120, COUNT_Y, countDropP)} fill={MATH_PALETTE.blue400}
                fontSize={50} textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">7</text>
            </g>
          )}
          {/* 3、4 浮起相加合并成 7 */}
          {countLiftP > 0 && (
            <g>
              <text x={cx3} y={cy34} fill={MATH_PALETTE.blue400} fontSize={62}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                opacity={1 - mergeP}>3</text>
              <text x={cx4} y={cy34} fill={MATH_PALETTE.blue400} fontSize={62}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                opacity={1 - mergeP}>4</text>
              <text x={960} y={cy34} fill={MATH_PALETTE.blue400} fontSize={62}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                opacity={plusP * (1 - mergeP)}>+</text>
              <text x={x7} y={y7} fill={MATH_PALETTE.blue400} fontSize={lerp(62, 50, confirmP)}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                opacity={mergeP}>7</text>
            </g>
          )}
          {confirmP > 0 && (
            <text x={960} y={320} fill={MATH_PALETTE.emerald} fontSize={56} textAnchor="middle"
              fontFamily="Noto Sans CJK SC, sans-serif" opacity={confirmP}>✓ 一样，这不是碰巧</text>
          )}
        </g>

        {/* ===== 阶段二：为什么成立 —— 3 个 2 × 4 个 2 = 7 个 2 ===== */}
        <g opacity={reasonIn}>
          {/* 左右两组：8 与 16 及其 2 的分解 */}
          <text x={480} y={250} fill={MATH_PALETTE.text} fontSize={110} textAnchor="middle"
            dominantBaseline="central" fontFamily="DejaVu Serif, serif">8</text>
          <text x={1440} y={250} fill={MATH_PALETTE.text} fontSize={110} textAnchor="middle"
            dominantBaseline="central" fontFamily="DejaVu Serif, serif">16</text>
          <text x={960} y={250} fill={MATH_PALETTE.blue400} fontSize={80} textAnchor="middle"
            dominantBaseline="central" fontFamily="DejaVu Serif, serif"
            opacity={joinP}>×</text>

          {[0, 1, 2].map((i) => (
            <g key={`l2-${i}`} opacity={prog(t, 23.75 + i * 0.6, 24.15 + i * 0.6) * (1 - joinP)}>
              <text x={240 + i * 150} y={440} fill={MATH_PALETTE.blue400} fontSize={72}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">2</text>
              {i < 2 && <text x={315 + i * 150} y={440} fill={MATH_PALETTE.muted} fontSize={50}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">×</text>}
            </g>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <g key={`r2-${i}`} opacity={prog(t, 24.9 + i * 0.45, 25.3 + i * 0.45) * (1 - joinP)}>
              <text x={1110 + i * 150} y={440} fill={MATH_PALETTE.sky200} fontSize={72}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">2</text>
              {i < 3 && <text x={1185 + i * 150} y={440} fill={MATH_PALETTE.muted} fontSize={50}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">×</text>}
            </g>
          ))}

          {/* 首尾接成一排：7 个 2 逐个点亮 */}
          {joinP > 0 && (
            <g opacity={joinP}>
              {Array.from({ length: 7 }).map((_, i) => {
                const cx = 240 + i * 180;
                return (
                  <g key={`chain-${i}`} opacity={prog(t, 27.6 + i * 0.35, 28.0 + i * 0.35)}>
                    <text x={cx} y={450} fill={i < 3 ? MATH_PALETTE.blue400 : MATH_PALETTE.sky200}
                      fontSize={76} textAnchor="middle" dominantBaseline="central"
                      fontFamily="DejaVu Serif, serif">2</text>
                    {i < 6 && <text x={cx + 90} y={450} fill={MATH_PALETTE.muted} fontSize={50}
                      textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">×</text>}
                  </g>
                );
              })}
              <text x={1710} y={450} fill={MATH_PALETTE.amber} fontSize={64}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                opacity={prog(t, 29.2, 30.0)}>= 128</text>
            </g>
          )}

          {/* 3 + 4 = 7 与 2³ × 2⁴ = 2⁷ 上下并排，颜色对应 */}
          {formulaP > 0 && (
            <g opacity={formulaP * (1 - plaquesP)}>
              <text x={960} y={660} fill={MATH_PALETTE.text} fontSize={60} textAnchor="middle"
                fontFamily="DejaVu Serif, serif">
                <tspan fill={MATH_PALETTE.blue400}>3</tspan> + <tspan fill={MATH_PALETTE.sky200}>4</tspan> = <tspan fill={MATH_PALETTE.amber}>7</tspan>
              </text>
              <text x={960} y={760} fill={MATH_PALETTE.text} fontSize={60} textAnchor="middle"
                fontFamily="DejaVu Serif, serif">
                2<tspan fill={MATH_PALETTE.blue400} baselineShift="super" fontSize={38}>3</tspan> × 2<tspan fill={MATH_PALETTE.sky200} baselineShift="super" fontSize={38}>4</tspan> = 2<tspan fill={MATH_PALETTE.amber} baselineShift="super" fontSize={38}>7</tspan>
              </text>
            </g>
          )}

          {/* 结尾词牌：上排 相乘 / 下排 相加 */}
          {plaquesP > 0 && (
            <g opacity={plaquesP}>
              <text x={640} y={680} fill={MATH_PALETTE.blue400} fontSize={68} textAnchor="middle"
                fontFamily="Noto Sans CJK SC, sans-serif">上排 · 相乘</text>
              <text x={1280} y={680} fill={MATH_PALETTE.sky200} fontSize={68} textAnchor="middle"
                fontFamily="Noto Sans CJK SC, sans-serif">下排 · 相加</text>
            </g>
          )}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

function drop7P(t: number): number {
  return prog(t, 18.23, 19.0);
}
