import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);

/** 06 章：表格的空隙 —— 幂之间距离拉大，7 与 12 无处落脚，必须填满空隙。 */
const POWERS = [2, 4, 8, 16, 32, 64];
// 相邻间距逐渐拉大，视觉上「隔得很远」
const TIGHT_X = [220, 480, 740, 1000, 1260, 1520];
const WIDE_X = [150, 390, 670, 990, 1360, 1780];
const ROW_Y = 430;

export const Chapter06Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  const crackP = prog(t, 0.4, 1.6);
  const rowIn = prog(t, 4.2, 5.0);
  const spreadP = prog(t, 6.36, 9.4);
  const gapP = prog(t, 7.0, 10.8);
  const dropIn = prog(t, 11.74, 13.0);
  const landP = prog(t, 14.29, 15.8);
  const goldP = prog(t, 20.13, 21.4);
  const fillP = prog(t, 24.70, 26.2);
  const ladderP = prog(t, 25.4, 27.4);

  const shake = 10 * Math.sin(t * 28) * crackP * (1 - prog(t, 1.6, 2.4));
  const xOf = (i: number) => TIGHT_X[i] + (WIDE_X[i] - TIGHT_X[i]) * spreadP;
  // 4~8 的缝、8~16 的缝（索引 1、2）
  const gap7 = (xOf(1) + xOf(2)) / 2;
  const gap12 = (xOf(2) + xOf(3)) / 2;
  const sway = 6 * Math.sin(t * 3.5) * prog(t, 17.29, 18.0);

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* 表格裂开的一道缝：开头抖动后出现，随后淡出引出上排 */}
        <g opacity={crackP * (1 - prog(t, 3.4, 4.4))} transform={`translate(${shake} 0)`}>
          <line x1={960} y1={120} x2={910} y2={360} stroke={MATH_PALETTE.coral} strokeWidth={3} />
          <line x1={910} y1={360} x2={985} y2={620} stroke={MATH_PALETTE.coral} strokeWidth={3} />
          <line x1={985} y1={620} x2={930} y2={860} stroke={MATH_PALETTE.coral} strokeWidth={3} />
          <text x={960} y={240} fill={MATH_PALETTE.coral} fontSize={44} textAnchor="middle"
            fontFamily="Noto Sans CJK SC, sans-serif">这里有个大问题</text>
        </g>

        {/* 上排幂 + 缝隙带 */}
        <g opacity={rowIn}>
          {POWERS.slice(0, -1).map((_, i) => {
            const x1 = xOf(i) + 62, x2 = xOf(i + 1) - 62;
            return (
              <g key={`gap-${i}`} opacity={gapP}>
                <rect x={x1} y={ROW_Y - 58} width={Math.max(0, x2 - x1)} height={116} rx={10}
                  fill={fillP > 0 && i === 1 ? "rgba(249,226,175,0.12)" : "rgba(148,163,184,0.07)"}
                  stroke={fillP > 0 && i === 1 ? MATH_PALETTE.amber : "rgba(148,163,184,0.35)"}
                  strokeWidth={2} strokeDasharray="8 8" />
                <text x={(x1 + x2) / 2} y={ROW_Y} fill={MATH_PALETTE.muted} fontSize={44}
                  textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                  opacity={((i === 1 || i === 2) ? 1 - landP : 1) * (1 - fillP)}>?</text>
              </g>
            );
          })}

          {POWERS.map((v, i) => (
            <g key={`pw-${i}`}>
              <text x={xOf(i)} y={ROW_Y} fill={goldP > 0.2 ? MATH_PALETTE.amber : MATH_PALETTE.text}
                fontSize={96} textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif" opacity={goldP > 0.2 ? 1 : 1 - 0.15 * goldP}>{v}</text>
              <text x={xOf(i)} y={ROW_Y + 118} fill={MATH_PALETTE.sky200} fontSize={36}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                opacity={goldP > 0.2 ? 0.4 : 0.85}>{i + 1}</text>
            </g>
          ))}
          <text x={960} y={240} fill={goldP > 0.2 ? MATH_PALETTE.amber : MATH_PALETTE.muted} fontSize={36}
            textAnchor="middle"             fontFamily="Noto Sans CJK SC, sans-serif" opacity={goldP * (1 - fillP)}>
            只认识恰好是 2 的整数次幂
          </text>

          {/* 7 和 12 掉落进 4~8 与 8~16 的缝里 */}
          {dropIn > 0 && (
            <g>
              {[
                { v: 7, gx: gap7, startY: 120 },
                { v: 12, gx: gap12, startY: 120 },
              ].map(({ v, gx, startY }) => {
                const y = startY + (ROW_Y - startY) * (0.45 * dropIn + 0.55 * landP);
                const cx = gx + sway;
                const isGray = landP;
                return (
                  <g key={v}>
                    <rect x={cx - 54} y={y - 54} width={108} height={108} rx={10}
                      fill={isGray > 0.5 ? "rgba(148,163,184,0.14)" : "rgba(60,130,246,0.16)"}
                      stroke={isGray > 0.5 ? MATH_PALETTE.muted : MATH_PALETTE.blue400} strokeWidth={3} />
                    <text x={cx} y={y} fill={isGray > 0.5 ? MATH_PALETTE.muted : MATH_PALETTE.text}
                      fontSize={58} textAnchor="middle" dominantBaseline="central"
                      fontFamily="DejaVu Serif, serif">{v}</text>
                    <text x={cx} y={y + 96} fill={MATH_PALETTE.coral} fontSize={26} textAnchor="middle"
                      fontFamily="Noto Sans CJK SC, sans-serif" opacity={landP}>不在表上</text>
                  </g>
                );
              })}
            </g>
          )}

          {/* 梯子伸进 2~4 的空缝 + 「填满」 */}
          {fillP > 0 && (
            <g opacity={fillP}>
              <text x={960} y={240} fill={MATH_PALETTE.amber} fontSize={48}
                textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">填满</text>
              <g stroke={MATH_PALETTE.amber} strokeWidth={3} opacity={ladderP}>
                <line x1={(xOf(0) + xOf(1)) / 2 - 26} y1={ROW_Y + 70}
                  x2={(xOf(0) + xOf(1)) / 2 - 26} y2={ROW_Y + 70 - 190 * ladderP} />
                <line x1={(xOf(0) + xOf(1)) / 2 + 26} y1={ROW_Y + 70}
                  x2={(xOf(0) + xOf(1)) / 2 + 26} y2={ROW_Y + 70 - 190 * ladderP} />
                {Array.from({ length: 6 }).map((_, i) => {
                  const y = ROW_Y + 50 - i * 32;
                  return y >= ROW_Y + 70 - 190 * ladderP
                    ? <line key={i} x1={(xOf(0) + xOf(1)) / 2 - 26} y1={y}
                        x2={(xOf(0) + xOf(1)) / 2 + 26} y2={y} />
                    : null;
                })}
              </g>
            </g>
          )}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
