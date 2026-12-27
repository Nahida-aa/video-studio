import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);

/** 02 章：幂表从 2 逐次 ×2 长出来，排成一行、写下计数、翻面核对，最后定格成两行。 */
const POWERS = [2, 4, 8, 16, 32, 64];
const COUNTS = [1, 2, 3, 4, 5, 6];
const DECOMP = ["2", "2×2", "2×2×2", "2⁴", "2⁵", "2⁶"];

/** 六张卡片的中心 x 坐标（对齐水平线后）；2 起始在中央 960，之后被推到最左。 */
const ROW_X = [300, 564, 828, 1092, 1356, 1620];
const ROW_Y = 430;
const CARD_W = 190, CARD_H = 160;

export const Chapter02Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 逐步出现：0=2 起手，1..5 依次滑入 4/8/16/32/64
  // 对齐行：14.67s 起六张卡收束到同一水平线（此前按「从右滑入排开」略带弧度/台阶）
  const alignP = prog(t, 14.67, 16.0);
  // 拉远定格：34.10s 起整组略微缩小，强调「两行」
  const zoomP = prog(t, 34.1, 35.6);
  const scale = 1 - 0.1 * zoomP;

  // 未对齐前：2 居中，后续卡片从右侧依次滑入并排开（间隔略宽、略带错落）
  const looseX = (i: number) => 960 + (i - 2.5) * 255;
  const baseY = (i: number) => ROW_Y + (1 - alignP) * (i === 0 ? 0 : (i % 2 ? -18 : 18));
  const baseX = (i: number) => {
    const arrive = i === 0 ? 1 : prog(t, 6.0 + (i - 1) * 1.05, 6.9 + (i - 1) * 1.05);
    // 新卡从右侧滑入到 looseX，对齐阶段整排左推到 ROW_X
    const pre = looseX(i) + (1 - arrive) * 240;
    return pre + (ROW_X[i] - pre) * alignP;
  };

  // ×2 印章 / 箭头：逐张卡滑入时点亮（不依赖对齐）
  const stampP = (i: number) => prog(t, 5.9 + (i - 1) * 1.05, 6.6 + (i - 1) * 1.05);

  // 尺子与计数 1..6：16.85s 起逐一下垂写下
  const rulerP = (i: number) => prog(t, 16.85 + i * 0.55, 17.45 + i * 0.55);

  // 翻面演示：4→2, 8→3, 16→4, 32→5, 64→6
  const flipAt = [null, 22.09, 25.48, 29.02, 30.25, 31.48] as const;
  const flipP = (i: number) => (flipAt[i] === null ? 0 : prog(t, flipAt[i]!, flipAt[i]! + 0.55));
  /** 高亮当前正在讲解的计数（翻面后保持淡亮，避免元素消失） */
  const focusOp = (i: number) => {
    const at = flipAt[i];
    if (at === null) return 0;
    const on = prog(t, at, at + 0.35);
    const next = i < 5 && flipAt[i + 1] !== null ? prog(t, flipAt[i + 1]!, flipAt[i + 1]! + 0.35) : 0;
    return on * (1 - 0.65 * next);
  };

  const ruleP = prog(t, 15.1, 16.1);
  const twoRowsP = prog(t, 34.1, 35.2);

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, transform: `scale(${scale})`, transformOrigin: "960px 520px" }}
      >
        {/* 2 起手：先居中一张卡 + 右下角 ×2 小印章 */}
        <g opacity={prog(t, 0.2, 0.8) * (1 - prog(t, 5.8, 6.8))}>
          <text x={960} y={210} fill={MATH_PALETTE.muted} fontSize={36} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">
            从一个数的幂开始
          </text>
        </g>

        {/* 对齐后卡片之间的 ×2 箭头，逐次点亮 */}
        {Array.from({ length: 5 }).map((_, k) => {
          const p = stampP(k + 1);
          const x1 = baseX(k) + CARD_W / 2 + 8;
          const x2 = baseX(k + 1) - CARD_W / 2 - 8;
          if (x2 - x1 < 24) return null;
          const y = baseY(k) + 4;
          return (
            <g key={`arrow-${k}`} opacity={p}>
              <line x1={x1} y1={y} x2={x2 - 12} y2={y} stroke={MATH_PALETTE.amber} strokeWidth={3} strokeLinecap="round" />
              <path d={`M ${x2 - 18} ${y - 8} L ${x2} ${y} L ${x2 - 18} ${y + 8}`} fill="none" stroke={MATH_PALETTE.amber} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              <text x={(x1 + x2) / 2} y={y - 18} fill={MATH_PALETTE.amber} fontSize={24} textAnchor="middle" fontFamily="DejaVu Serif, serif">×2</text>
            </g>
          );
        })}

        {/* 六张卡片：出现后保留，翻面显示 2×2… 的展开 */}
        {POWERS.map((v, i) => {
          const appear = i === 0 ? prog(t, 0.3, 1.0) : prog(t, 6.0 + (i - 1) * 1.05, 6.7 + (i - 1) * 1.05);
          const cx = baseX(i), cy = baseY(i);
          const fp = flipP(i);
          const focus = focusOp(i);
          return (
            <g key={v} opacity={appear}>
              {/* 卡片本体（轻微旋转在对齐时归零） */}
              <g transform={`translate(${cx} ${cy}) rotate(${(1 - alignP) * (i === 0 ? 0 : (i % 2 ? -3 : 3))})`}>
                <rect
                  x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={16}
                  fill="#171d2b" stroke={focus > 0.1 ? MATH_PALETTE.amber : "rgba(255,255,255,0.18)"}
                  strokeWidth={focus > 0.1 ? 3 : 2}
                />
                {/* 正面数字：翻面时淡出 */}
                <text
                  x={0} y={10} fill={MATH_PALETTE.text} fontSize={82} textAnchor="middle" dominantBaseline="central"
                  fontFamily="DejaVu Serif, serif" opacity={1 - fp}
                >{v}</text>
                {/* 翻面后的分解式 */}
                {fp > 0 && (
                  <text
                    x={0} y={6} fill={MATH_PALETTE.cyan} fontSize={DECOMP[i].length >= 10 ? 20 : DECOMP[i].length > 7 ? 26 : 44}
                    textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif" opacity={fp}
                  >{DECOMP[i]}</text>
                )}
              </g>
              {/* 右下角 ×2 小印章（仅 2 起手时突出，之后淡化为通用提示） */}
              {i === 0 && (
                <g opacity={prog(t, 0.8, 1.4) * (1 - alignP)} transform={`translate(${cx + CARD_W / 2 - 16} ${cy + CARD_H / 2 - 12})`}>
                  <rect x={-38} y={-20} width={76} height={40} rx={10} fill={MATH_PALETTE.amber} />
                  <text x={0} y={2} fill="#0b0d12" fontSize={24} textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">×2</text>
                </g>
              )}
              {/* 下方垂下的小尺子 + 计数数字 */}
              {rulerP(i) > 0 && (
                <g opacity={rulerP(i)}>
                  <line
                    x1={cx} y1={cy + CARD_H / 2 + 10}
                    x2={cx} y2={cy + CARD_H / 2 + 10 + 110 * rulerP(i)}
                    stroke={focus > 0.1 ? MATH_PALETTE.amber : "rgba(255,255,255,0.25)"} strokeWidth={2}
                  />
                  <text
                    x={cx} y={cy + CARD_H / 2 + 168} fill={focus > 0.1 ? MATH_PALETTE.amber : MATH_PALETTE.green}
                    fontSize={focus > 0.1 ? 62 : 50} textAnchor="middle" dominantBaseline="central"
                    fontFamily="DejaVu Serif, serif"
                  >{COUNTS[i]}</text>
                </g>
              )}
            </g>
          );
        })}

        {/* 对齐横线：把上排大数字与下排小计数分开 */}
        <line x1={180} y1={540} x2={1740} y2={540} stroke="rgba(255,255,255,0.3)" strokeWidth={2}
          strokeDasharray={1560} strokeDashoffset={1560 * (1 - ruleP)} opacity={ruleP} />

        {/* 两行定格说明 */}
        <g opacity={twoRowsP}>
          <text x={960} y={790} fill={MATH_PALETTE.muted} fontSize={32} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">
            上面是<tspan fill={MATH_PALETTE.text}>真正的数字</tspan>，下面是<tspan fill={MATH_PALETTE.green}>小小的计数数</tspan>
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
