import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);

/** 03 章：承接 02 章的两行，用蓝/绿/黄方框对应 4↔2、8↔3、32↔5，并在上下方单独写等式。 */

const POWERS = [2, 4, 8, 16, 32, 64];
const COUNTS = [1, 2, 3, 4, 5, 6];
const ROW_X = [300, 564, 828, 1092, 1356, 1620];
const ROW_Y = 420;
const COUNT_Y = 628;

const BLUE = MATH_PALETTE.blue400;
const GREEN = MATH_PALETTE.green;
const YELLOW = "#f9e2af"; // Catppuccin Yellow
const RED = "#f0523a";    // 呼应舞台 1 的 ×
const GREEN_OP = "#8fd66f"; // 呼应舞台 1 的 +

type Pt = { x: number; y: number };

/** 二次贝塞尔箭头：按弧长生长，箭头始终贴合笔画前端 */
export const CurvedArrow: React.FC<{ p0: Pt; p1: Pt; p2: Pt; color: string; p: number; opacity?: number }> = ({
  p0, p1, p2, color, p, opacity = 1,
}) => {
  if (p <= 0 || opacity <= 0) return null;
  const N = 40;
  const bez = (s: number) => ({
    x: (1 - s) ** 2 * p0.x + 2 * (1 - s) * s * p1.x + s ** 2 * p2.x,
    y: (1 - s) ** 2 * p0.y + 2 * (1 - s) * s * p1.y + s ** 2 * p2.y,
  });
  const pts = Array.from({ length: N + 1 }, (_, i) => bez(i / N));
  const cum = [0];
  for (let i = 1; i <= N; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const len = cum[N];
  const target = p * len;
  let seg = 1;
  while (seg < N && cum[seg] < target) seg++;
  const fr = (target - cum[seg - 1]) / (cum[seg] - cum[seg - 1] || 1);
  const tx = pts[seg - 1].x + (pts[seg].x - pts[seg - 1].x) * fr;
  const ty = pts[seg - 1].y + (pts[seg].y - pts[seg - 1].y) * fr;
  const dx = pts[seg].x - pts[seg - 1].x, dy = pts[seg].y - pts[seg - 1].y;
  const dl = Math.hypot(dx, dy) || 1;
  const ux = dx / dl, uy = dy / dl;
  const h = 16, spread = 0.5;
  const bx = tx - ux * h, by = ty - uy * h;
  const w1x = bx + uy * h * spread, w1y = by - ux * h * spread;
  const w2x = bx - uy * h * spread, w2y = by + ux * h * spread;
  return (
    <g opacity={opacity}>
      <path d={`M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`}
        fill="none" stroke={color} strokeWidth={3} strokeLinecap="round"
        strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
      <path d={`M ${w1x} ${w1y} L ${tx} ${ty} L ${w2x} ${w2y}`}
        fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

export const Frame: React.FC<{ x: number; y: number; color: string; w?: number; h?: number; op: number }> = ({
  x, y, color, w = 136, h = 132, op,
}) =>
  op > 0 ? (
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8}
      fill="rgba(255,255,255,0.03)" stroke={color} strokeWidth={3} opacity={op} />
  ) : null;

export const Chapter03Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 与 audio.json 逐句对齐（03 章起始帧 2307）
  const rowBoxP = prog(t, 0.5, 1.3) * (1 - prog(t, 3.96, 4.4)); // 「从上面一行挑两个数字」整框上排
  const pickP = prog(t, 3.96, 4.5);          // 「挑4和8」时只框 4、8
  const mulP = prog(t, 5.15, 5.75);          // 「把它们相乘」时上方才写 4×8
  const eq32P = prog(t, 7.55, 7.95);         // 「等于32」时先补出 =32
  const arrow32P = prog(t, 8.0, 8.65);       // =32 出现后，从等式的 32 射向数轴上的 32
  const resultP = prog(t, 8.65, 9.0);        // 箭头落到后框出数轴上的 32
  const downArrowP = prog(t, 9.35, 10.45);   // 「现在看看4和8下面的计数」只画蓝/绿向下箭头
  const box2P = prog(t, 12.05, 12.7);        // 「4下面写的是2」框 2
  const box3P = prog(t, 14.60, 15.3);        // 「8下面写的是3」框 3
  const plusP = prog(t, 17.43, 18.05);       // 「把这两个计数加起来」显示 2+3
  const eq5P = prog(t, 19.47, 20.1);         // 「2加3等于5」补 =5
  const arrow5P = prog(t, 22.35, 23.25);     // 「正好就是32下面那个计数」从等式的 5 射向数轴上的 5
  const box5P = prog(t, 23.25, 23.65);       // 箭头落到后再框数轴上的 5
  const verifyP = prog(t, 25.55, 26.3);      // 末句红/绿呼应弧线

  const xOf = (i: number) => ROW_X[i];

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* 对齐横线与行标 2ⁿ / n（承接 02 章，持续显示） */}
        <line x1={180} y1={540} x2={1740} y2={540} stroke={MATH_PALETTE.text} strokeWidth={2} />
        <text x={110} y={ROW_Y} fill={MATH_PALETTE.text} fontSize={64}
          textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">
          2<tspan baselineShift="super" fontSize={40}>n</tspan>
        </text>
        <text x={110} y={COUNT_Y} fill={MATH_PALETTE.sky200} fontSize={54}
          textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">n</text>

        {/* 上方单独写 4×8=32，数字颜色与方框一一对应 */}
        <g opacity={mulP} fontFamily="DejaVu Serif, serif" fontSize={60} textAnchor="middle" dominantBaseline="central">
          <text x={780} y={180} fill={BLUE}>4</text>
          <text x={850} y={180} fill={MATH_PALETTE.muted}>×</text>
          <text x={920} y={180} fill={GREEN}>8</text>
          <text x={1000} y={180} fill={MATH_PALETTE.muted} opacity={eq32P}>=</text>
          <text x={1100} y={180} fill={YELLOW} opacity={eq32P}>32</text>
        </g>

        {/* 等式的 32 射向数轴上的 32；保留到「现在看看4和8下面的计数」向下箭头开始时再淡出 */}
        <CurvedArrow p0={{ x: 1100, y: 215 }} p1={{ x: 1250, y: 260 }}
          p2={{ x: xOf(4), y: ROW_Y - 74 }} color={YELLOW} p={arrow32P}
          opacity={arrow32P * (1 - downArrowP)} />

        {/* 红色弧线连接 4 与 8，弧顶画 ×（呼应舞台 1）；末句「对应」时才出现 */}
        {verifyP > 0 && (
          <g opacity={verifyP}>
            <path d={`M ${xOf(1) + 48} 345 Q ${(xOf(1) + xOf(2)) / 2} 245 ${xOf(2) - 48} 345`}
              fill="none" stroke={RED} strokeWidth={3} strokeLinecap="round" />
            <text x={(xOf(1) + xOf(2)) / 2} y={275} fill={RED} fontSize={44}
              textAnchor="middle" dominantBaseline="central"
              fontFamily="DejaVu Serif, serif">×</text>
          </g>
        )}

        {/* 「从上面一行挑两个数字」：先整体框住上排 2..64（行标 2ⁿ 除外），到「挑4和8」时淡出 */}
        {rowBoxP > 0 && (
          <rect x={xOf(0) - 68} y={ROW_Y - 66} width={xOf(5) - xOf(0) + 136} height={132}
            rx={10} fill="rgba(60,130,246,0.04)" stroke={BLUE} strokeWidth={2}
            strokeDasharray="10 8" opacity={rowBoxP} />
        )}

        {/* 上排 2,4,8,16,32,64：只框选，数字保持普通字色、不移动 */}
        {POWERS.map((v, i) => {
          const box = i === 1 ? { c: BLUE, op: pickP }
            : i === 2 ? { c: GREEN, op: pickP }
            : i === 4 ? { c: YELLOW, op: resultP }
            : null;
          return (
            <g key={`top-${i}`}>
              {box && <Frame x={xOf(i)} y={ROW_Y} color={box.c} op={box.op} />}
              <text x={xOf(i)} y={ROW_Y} fill={MATH_PALETTE.text} fontSize={96}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">{v}</text>
            </g>
          );
        })}

        {/* 「现在看看4和8下面的计数」：蓝/绿向下箭头，从 4、8 指向下方计数 2、3 */}
        {downArrowP > 0 && (
          <g opacity={downArrowP}>
            {[{ x: xOf(1), c: BLUE }, { x: xOf(2), c: GREEN }].map(({ x, c }) => {
              const y0 = ROW_Y + 74, y1 = COUNT_Y - 54;
              const yTip = y0 + (y1 - y0) * downArrowP;
              return (
                <g key={`down-${x}`}>
                  <line x1={x} y1={y0} x2={x} y2={yTip} stroke={c} strokeWidth={3} strokeLinecap="round" />
                  <path d={`M ${x - 9} ${yTip - 16} L ${x} ${yTip} L ${x + 9} ${yTip - 16}`}
                    fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              );
            })}
          </g>
        )}

        {/* 下排计数 1..6：与上排同色对应，不移动、不变色 */}
        {COUNTS.map((v, i) => {
          const box = i === 1 ? { c: BLUE, op: box2P }
            : i === 2 ? { c: GREEN, op: box3P }
            : i === 4 ? { c: YELLOW, op: box5P }
            : null;
          return (
            <g key={`cnt-${i}`}>
              {box && <Frame x={xOf(i)} y={COUNT_Y} color={box.c} w={80} h={84} op={box.op} />}
              <text x={xOf(i)} y={COUNT_Y} fill={MATH_PALETTE.sky200} fontSize={50}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">{v}</text>
            </g>
          );
        })}

        {/* 绿色弧线连接 2 与 3，弧底画 +（呼应舞台 1）；末句时才出现 */}
        {verifyP > 0 && (
          <g opacity={verifyP}>
            <path d={`M ${xOf(1) + 30} 690 Q ${(xOf(1) + xOf(2)) / 2} 790 ${xOf(2) - 30} 690`}
              fill="none" stroke={GREEN_OP} strokeWidth={3} strokeLinecap="round" />
            <text x={(xOf(1) + xOf(2)) / 2} y={760} fill={GREEN_OP} fontSize={44}
              textAnchor="middle" dominantBaseline="central"
              fontFamily="DejaVu Serif, serif">+</text>
          </g>
        )}

        {/* 下方等式：「把这两个计数加起来」写 2+3，「2加3等于5」补 =5 */}
        <g fontFamily="DejaVu Serif, serif" fontSize={52} textAnchor="middle" dominantBaseline="central" opacity={plusP}>
          <text x={780} y={820} fill={BLUE}>2</text>
          <text x={850} y={820} fill={MATH_PALETTE.muted}>+</text>
          <text x={920} y={820} fill={GREEN}>3</text>
          <text x={1000} y={820} fill={MATH_PALETTE.muted} opacity={eq5P}>=</text>
          <text x={1090} y={820} fill={YELLOW} opacity={eq5P}>5</text>
        </g>

        {/* 等式的 5 用直线射向下排计数 5（绕开数字），落到后再给下排的 5 加框；保留到末句呼应弧线出现时淡出 */}
        {arrow5P > 0 && (() => {
          const p0 = { x: 1125, y: 815 }, p1 = { x: xOf(4) - 48, y: COUNT_Y };
          const tip = { x: p0.x + (p1.x - p0.x) * arrow5P, y: p0.y + (p1.y - p0.y) * arrow5P };
          const dx = p1.x - p0.x, dy = p1.y - p0.y, dl = Math.hypot(dx, dy) || 1;
          const ux = dx / dl, uy = dy / dl, h = 15, spread = 0.5;
          const bx = tip.x - ux * h, by = tip.y - uy * h;
          return (
            <g opacity={arrow5P * (1 - verifyP)}>
              <line x1={p0.x} y1={p0.y} x2={tip.x} y2={tip.y}
                stroke={YELLOW} strokeWidth={3} strokeLinecap="round" />
              <path d={`M ${bx + uy * h * spread} ${by - ux * h * spread} L ${tip.x} ${tip.y} L ${bx - uy * h * spread} ${by + ux * h * spread}`}
                fill="none" stroke={YELLOW} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          );
        })()}
      </svg>
    </AbsoluteFill>
  );
};
