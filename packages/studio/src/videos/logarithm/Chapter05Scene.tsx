import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);

/** 05 章：完整数表 → 查表做乘法的流程 → 纳皮尔二十年造表 → 乘法换成加法。 */
const TOP = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
const BOT = TOP.map((_, i) => i + 1);
const COL_W = 176;
const X0 = 180;

export const Chapter05Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 完整表展开与横向慢扫
  const tableIn = prog(t, 0.4, 2.0);
  const pan = 80 * prog(t, 0.6, 5.2);
  const pullback = prog(t, 2.88, 4.6);
  const tableScale = 1 - 0.12 * pullback;

  // 流程演示（10.28–22.54s）：圈 8 与 32，划掉 ×；计数 3+5=8；向上指到 256
  const demoIn = prog(t, 10.28, 11.0);
  const pickP = prog(t, 10.6, 11.6);
  const crossP = prog(t, 11.8, 12.6);
  const addP = prog(t, 14.24, 15.6);
  const sumP = prog(t, 16.2, 17.3);
  const upP = prog(t, 18.2, 19.6);
  const prodP = prog(t, 19.6, 20.8);
  const demoOut = 1 - prog(t, 22.3, 23.0);

  // 纳皮尔与二十年（22.98–30.93s）
  const napierIn = prog(t, 22.98, 23.8);
  const napierOut = 1 - prog(t, 30.7, 31.4);
  const yearsP = prog(t, 25.3, 29.2);
  const bandP = prog(t, 29.64, 30.93);

  // 收尾：擦掉大数相乘，换成两段相加（31.17–35.65s）
  const payoffIn = prog(t, 31.17, 32.0);
  const eraseP = prog(t, 32.2, 33.4);
  const replaceP = prog(t, 33.2, 34.6);

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* ===== 阶段一 + 流程底图：完整数表 ===== */}
        <g opacity={tableIn * (1 - 0.8 * napierIn * napierOut) * (1 - 0.75 * bandP) * (1 - payoffIn)}
          transform={`translate(960 500) scale(${tableScale}) translate(-960 -500)`}>
          <g transform={`translate(${-pan} 0)`}>
            <line x1={X0 - 80} y1={540} x2={X0 + TOP.length * COL_W} y2={540}
              stroke="rgba(255,255,255,0.3)" strokeWidth={2} />
            {TOP.map((v, i) => {
              const cx = X0 + i * COL_W;
              const picked = (i === 2 || i === 4) ? pickP * demoOut : 0;
              const product = i === 7 ? prodP * demoOut : 0;
              return (
                <g key={v}>
                  {(picked > 0 || product > 0) && (
                    <circle cx={cx} cy={420} r={64} fill="rgba(60,130,246,0.12)"
                      stroke={MATH_PALETTE.blue400} strokeWidth={3} opacity={Math.max(picked, product)} />
                  )}
                  <text x={cx} y={420} fill={product > 0.2 || picked > 0.2 ? MATH_PALETTE.blue400 : MATH_PALETTE.text}
                    fontSize={v >= 1000 ? 58 : 68} textAnchor="middle" dominantBaseline="central"
                    fontFamily="DejaVu Serif, serif">{v}</text>
                  <line x1={cx} y1={486} x2={cx} y2={586} stroke="rgba(255,255,255,0.2)" strokeWidth={2} />
                  <text x={cx} y={628} fill={(i === 2 || i === 4) ? (pickP * demoOut > 0.2 ? MATH_PALETTE.blue400 : MATH_PALETTE.sky200) : MATH_PALETTE.sky200}
                    fontSize={46} textAnchor="middle" dominantBaseline="central"
                    fontFamily="DejaVu Serif, serif" opacity={1 - 0.7 * addP * demoOut * ((i === 2 || i === 4) ? 1 : 0)}>
                    {BOT[i]}
                  </text>
                </g>
              );
            })}
          </g>
        </g>

        {/* ===== 流程演示叠加 ===== */}
        <g opacity={demoIn * demoOut} transform={`translate(960 500) scale(${tableScale}) translate(-960 -500)`}>
          <g transform={`translate(${-pan} 0)`}>
            {/* 8 与 32 之间的 × 浮在数字上方被划掉，避免遮住 16 */}
            <text x={X0 + 3 * COL_W} y={310} fill={MATH_PALETTE.coral} fontSize={54}
              textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
              opacity={pickP}>×</text>
            <line x1={X0 + 3 * COL_W - 36} y1={270} x2={X0 + 3 * COL_W + 36} y2={350}
              stroke={MATH_PALETTE.coral} strokeWidth={5} strokeLinecap="round"
              strokeDasharray={120} strokeDashoffset={120 * (1 - crossP)} opacity={crossP} />

            {/* 3 与 5 飞到一起，加号出现，和 = 8 */}
            {addP > 0 && (
              <g>
                <text x={X0 + 2 * COL_W + (X0 + 4 * COL_W - (X0 + 2 * COL_W)) * 0.28 * addP}
                  y={760} fill={MATH_PALETTE.blue400} fontSize={56}
                  textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                  opacity={1 - sumP}>3</text>
                <text x={X0 + 4 * COL_W - (X0 + 4 * COL_W - (X0 + 2 * COL_W)) * 0.28 * addP}
                  y={760} fill={MATH_PALETTE.blue400} fontSize={56}
                  textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                  opacity={1 - sumP}>5</text>
                <text x={X0 + 3 * COL_W} y={760} fill={MATH_PALETTE.blue400} fontSize={52}
                  textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                  opacity={addP * (1 - sumP)}>+</text>
                <text x={X0 + 3 * COL_W + (X0 + 7 * COL_W - (X0 + 3 * COL_W)) * upP}
                  y={760 - 132 * upP} fill={MATH_PALETTE.amber} fontSize={64}
                  textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
                  opacity={sumP * (1 - prog(t, 19.0, 19.6))}>8</text>
              </g>
            )}

            {/* 和沿竖线向上汇入 256 下方的计数 8，标注「乘积」 */}
            {upP > 0 && (
              <g opacity={upP}>
                <line x1={X0 + 7 * COL_W} y1={628} x2={X0 + 7 * COL_W} y2={486}
                  stroke={MATH_PALETTE.amber} strokeWidth={3} strokeDasharray="8 8"
                  strokeDashoffset={142 * (1 - upP)} />
                <text x={X0 + 7 * COL_W} y={300} fill={MATH_PALETTE.amber} fontSize={34}
                  textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif" opacity={prodP}>乘积</text>
              </g>
            )}
          </g>
        </g>

        {/* ===== 纳皮尔与二十年造表 ===== */}
        <g opacity={napierIn * napierOut}>
          <text x={220} y={200} fill={MATH_PALETTE.amber} fontSize={76}
            fontFamily="DejaVu Serif, serif" fontStyle="italic">Napier</text>
          <text x={220} y={264} fill={MATH_PALETTE.muted} fontSize={34}
            fontFamily="Noto Sans CJK SC, sans-serif">纳皮尔 · 1614</text>
          {/* 手写字表缩略图 */}
          <g transform="translate(1560 120)" opacity={1 - 0.4 * yearsP}>
            <rect x={0} y={0} width={280} height={200} rx={6} fill="rgba(255,255,255,0.05)"
              stroke="rgba(255,255,255,0.2)" strokeWidth={2} />
            {Array.from({ length: 7 }).map((_, r) => (
              <line key={r} x1={20} y1={28 + r * 25} x2={260} y2={28 + r * 25}
                stroke="rgba(255,255,255,0.16)" strokeWidth={2} />
            ))}
          </g>
          {/* 时间轴：约 20 年，纸张逐年叠上去 */}
          <g opacity={prog(t, 25.0, 25.6)}>
            <line x1={620} y1={740} x2={1760} y2={740} stroke="rgba(255,255,255,0.25)" strokeWidth={3} />
            {Array.from({ length: 20 }).map((_, i) => (
              <g key={i} opacity={prog(t, 25.3 + i * 0.18, 25.55 + i * 0.18)}>
                <line x1={620 + i * 60} y1={726} x2={620 + i * 60} y2={754}
                  stroke={MATH_PALETTE.amber} strokeWidth={2} />
                <rect x={1000 + i * 12} y={420 - i * 9} width={340} height={24} rx={2}
                  fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.22)" strokeWidth={1} />
              </g>
            ))}
            <text x={620 + 1140 * yearsP} y={800} fill={MATH_PALETTE.amber} fontSize={36}
              textAnchor="middle" fontFamily="DejaVu Serif, serif">≈ {Math.round(yearsP * 20)} 年</text>
          </g>
          {/* 巨表收拢成一条横向刻度带 */}
          {bandP > 0 && (
            <g opacity={bandP}>
              <rect x={240} y={520} width={1440} height={36} rx={18}
                fill="rgba(245,158,11,0.18)" stroke={MATH_PALETTE.amber} strokeWidth={2} />
              {Array.from({ length: 24 }).map((_, i) => (
                <line key={i} x1={260 + i * 60} y1={520} x2={260 + i * 60} y2={556}
                  stroke={MATH_PALETTE.amber} strokeWidth={2} />
              ))}
              <text x={960} y={640} fill={MATH_PALETTE.muted} fontSize={36} textAnchor="middle"
                fontFamily="Noto Sans CJK SC, sans-serif">二十年的心血，凝成一张表</text>
            </g>
          )}
        </g>

        {/* ===== 收尾：擦掉大数相乘，换成两段相加 ===== */}
        <g opacity={payoffIn}>
          <text x={420} y={340} fill={MATH_PALETTE.coral} fontSize={40} textAnchor="middle"
            fontFamily="Noto Sans CJK SC, sans-serif" opacity={1 - replaceP}>大数相乘</text>
          <text x={420} y={460} fill={MATH_PALETTE.coral} fontSize={54} textAnchor="middle"
            fontFamily="DejaVu Serif, serif" opacity={1 - eraseP}>372 × 845</text>
          <line x1={280} y1={470} x2={560} y2={450} stroke={MATH_PALETTE.coral} strokeWidth={5}
            strokeDasharray={400} strokeDashoffset={400 * (1 - eraseP)} opacity={eraseP} />
          <text x={1480} y={340} fill={MATH_PALETTE.sky200} fontSize={40} textAnchor="middle"
            fontFamily="Noto Sans CJK SC, sans-serif" opacity={replaceP}>两段相加</text>
          <text x={1480} y={440} fill={MATH_PALETTE.sky200} fontSize={56} textAnchor="middle"
            fontFamily="DejaVu Serif, serif" opacity={replaceP}>3 + 5 = 8</text>
          <text x={1480} y={530} fill={MATH_PALETTE.sky200} fontSize={48} textAnchor="middle"
            fontFamily="Noto Sans CJK SC, sans-serif" opacity={replaceP}>查表 → 8 → 256</text>
          <text x={960} y={740} fill={MATH_PALETTE.emerald} fontSize={42} textAnchor="middle"
            fontFamily="Noto Sans CJK SC, sans-serif" opacity={replaceP}>费力的乘法，换成轻松的加法</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
