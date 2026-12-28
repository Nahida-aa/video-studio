import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);

/** 02 章：幂表从 2 逐次 ×2 长出来，排成一行、写下计数、翻面核对，最后定格成两行。 */
const POWERS = [2, 4, 8, 16, 32, 64];
const COUNTS = [1, 2, 3, 4, 5, 6];
const DECOMP = ["2", "2×2", "2×2×2", "2×2×2×2", "2×2×2×2×2", "2×2×2×2×2×2"];

/** 对齐到水平线后的六个数字中心 x；2 从中央 960 出发，在「排成一行」阶段左移到 300。 */
const ROW_X = [300, 564, 828, 1092, 1356, 1620];
const ROW_Y = 420;

export const Chapter02Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 「就拿2来说」(4.27s) 时 2 在屏幕中央出现，随后、在箭头出现之前平滑移到最左 300
  const moveLeftP = prog(t, 4.95, 5.85);
  // 14.67s「把它们排成一行」时轻微错落的卡片归位到同一水平线
  const alignP = prog(t, 14.67, 16.0);
  const zoomP = prog(t, 34.1, 35.6);
  const scale = 1 - 0.1 * zoomP;

  const yOf = (i: number) => ROW_Y + (1 - alignP) * (i === 0 ? 0 : (i % 2 ? -16 : 16));
  const xOf = (i: number) => {
    if (i === 0) return 960 + (ROW_X[0] - 960) * moveLeftP;
    const arrive = prog(t, 6.0 + (i - 1) * 1.05, 6.9 + (i - 1) * 1.05);
    return ROW_X[i] + (1 - arrive) * 300;
  };

  // 弧线 ×2 箭头：逐张卡滑入时画出（弧长同步，箭头贴合前端）
  const arcP = (i: number) => prog(t, 5.9 + (i - 1) * 1.05, 6.7 + (i - 1) * 1.05);

  // 小尺子与计数 1..6：16.85s 起逐一下垂写下
  const rulerP = (i: number) => prog(t, 16.85 + i * 0.55, 17.45 + i * 0.55);

  // 翻面演示：4→2, 8→3, 16→4, 32→5, 64→6
  const flipAt = [null, 22.09, 25.48, 29.02, 30.25, 31.48] as const;
  const flipP = (i: number) => (flipAt[i] === null ? 0 : prog(t, flipAt[i]!, flipAt[i]! + 0.55));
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
        <g opacity={prog(t, 0.2, 0.8) * (1 - prog(t, 3.9, 4.3))}>
          <text x={960} y={210} fill={MATH_PALETTE.muted} fontSize={36} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">
            从一个数的幂开始
          </text>
        </g>

        {/* 弧线箭头：从左侧数字向右上方弯到右侧数字，箭头随绘制前端推进 */}
        {Array.from({ length: 5 }).map((_, k) => {
          // 生长时从尾部画向箭头；翻面时从尾部向箭头回缩（k→k+1 的左侧箭头对应 flipP(k+1)）
          const grow = arcP(k + 1);
          const retract = flipP(k + 1);
          if (grow <= 0 || retract >= 1) return null;
          // 起落点都在数字顶部，横跨两个数字中心附近，弧线更舒展
          const x1 = xOf(k) + 12;
          const x2 = xOf(k + 1) - 12;
          const y1 = yOf(k) - 62;
          const y2 = yOf(k + 1) - 62;
          if (x2 - x1 < 60) return null;
          // 二次贝塞尔：控制点在中点上方，形成向右上弯再落下的弧
          const P0 = { x: x1, y: y1 };
          const P1 = { x: (x1 + x2) / 2, y: Math.min(y1, y2) - 145 };
          const P2 = { x: x2, y: y2 };
          const bez = (s: number) => ({
            x: (1 - s) ** 2 * P0.x + 2 * (1 - s) * s * P1.x + s ** 2 * P2.x,
            y: (1 - s) ** 2 * P0.y + 2 * (1 - s) * s * P1.y + s ** 2 * P2.y,
          });
          const SAMPLES = 60;
          const pts = Array.from({ length: SAMPLES + 1 }, (_, j) => bez(j / SAMPLES));
          const cum = [0];
          for (let j = 1; j <= SAMPLES; j++) {
            cum.push(cum[j - 1] + Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y));
          }
          const totalLen = cum[SAMPLES];
          // 可见段 = [tail, end]，回缩时 tail 从 0 长到 totalLen，箭头留在 end
          const tail = retract * totalLen;
          const end = grow * totalLen;
          if (end - tail <= 1) return null;
          const target = end;
          let seg = 1;
          while (seg < SAMPLES && cum[seg] < target) seg++;
          const frac = (target - cum[seg - 1]) / (cum[seg] - cum[seg - 1] || 1);
          const tipX = pts[seg - 1].x + (pts[seg].x - pts[seg - 1].x) * frac;
          const tipY = pts[seg - 1].y + (pts[seg].y - pts[seg - 1].y) * frac;
          const dx = pts[seg].x - pts[seg - 1].x;
          const dy = pts[seg].y - pts[seg - 1].y;
          const dl = Math.hypot(dx, dy) || 1;
          const ux = dx / dl, uy = dy / dl;
          const head = 15, spread = 0.5;
          const bx = tipX - ux * head, by = tipY - uy * head;
          const w1x = bx + uy * head * spread, w1y = by - ux * head * spread;
          const w2x = bx - uy * head * spread, w2y = by + ux * head * spread;
          return (
            <g key={`arrow-${k}`}>
              <path
                d={`M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`}
                fill="none" stroke={MATH_PALETTE.blue400} strokeWidth={3} strokeLinecap="round"
                strokeDasharray={`${end - tail} ${totalLen}`} strokeDashoffset={-tail}
              />
              <path
                d={`M ${w1x} ${w1y} L ${tipX} ${tipY} L ${w2x} ${w2y}`}
                fill="none" stroke={MATH_PALETTE.blue400} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
              />
              <text
                x={(x1 + x2) / 2} y={Math.min(y1, y2) - 80}
                fill={MATH_PALETTE.blue400} fontSize={24} textAnchor="middle"
                fontFamily="DejaVu Serif, serif" opacity={grow * (1 - retract)}
              >×2</text>
            </g>
          );
        })}

        {/* 数字：无背景、无边框，始终保留；讲解时在数字上方浮现 2×2 分解式 */}
        {POWERS.map((v, i) => {
          const appear = i === 0 ? prog(t, 4.27, 4.77) : prog(t, 6.0 + (i - 1) * 1.05, 6.7 + (i - 1) * 1.05);
          const cx = xOf(i), cy = yOf(i);
          const fp = flipP(i) * (1 - twoRowsP);
          const focus = focusOp(i) * (1 - twoRowsP);
          return (
            <g key={v} opacity={appear}>
              <text
                x={cx} y={cy} fill={focus > 0.1 ? MATH_PALETTE.blue400 : MATH_PALETTE.text}
                fontSize={focus > 0.1 ? 104 : 96} textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif"
              >{v}</text>
              {fp > 0 && (
                <text
                  x={cx} y={cy - 150} fill={MATH_PALETTE.blue400}
                  fontSize={DECOMP[i].length > 7 ? 30 : 36} textAnchor="middle" dominantBaseline="central"
                  fontFamily="DejaVu Serif, serif" opacity={fp}
                >{DECOMP[i]}</text>
              )}
              {/* 下方垂下的小尺子 + 计数数字 */}
              {rulerP(i) > 0 && (
                <g opacity={rulerP(i)}>
                  <line
                    x1={cx} y1={cy + 66}
                    x2={cx} y2={cy + 66 + 100 * rulerP(i)}
                    stroke={focus > 0.1 ? MATH_PALETTE.blue400 : "rgba(255,255,255,0.25)"} strokeWidth={2}
                  />
                  <text
                    x={cx} y={cy + 208} fill={focus > 0.1 ? MATH_PALETTE.blue400 : MATH_PALETTE.sky200}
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

        <g opacity={twoRowsP}>
          <text x={960} y={790} fill={MATH_PALETTE.muted} fontSize={32} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">
            上面是<tspan fill={MATH_PALETTE.text}>真正的数字</tspan>，下面是<tspan fill={MATH_PALETTE.sky200}>小小的计数数</tspan>
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
