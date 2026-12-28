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

const Frame: React.FC<{ x: number; y: number; color: string; w?: number; h?: number; op: number }> = ({
  x, y, color, w = 136, h = 132, op,
}) =>
  op > 0 ? (
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8}
      fill="rgba(255,255,255,0.03)" stroke={color} strokeWidth={3} opacity={op} />
  ) : null;

export const Chapter03Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 与 audio.json 逐句对齐
  const rowBoxP = prog(t, 0.5, 1.3) * (1 - prog(t, 3.96, 4.4)); // 先框住上排（2ⁿ 除外）
  const pickP = prog(t, 3.96, 4.5);          // 「挑4和8」时只框 4、8
  const mulP = prog(t, 5.15, 5.75);          // 「把它们相乘」时上方才写 4×8
  const arrow32P = prog(t, 7.45, 8.15);      // 「等于32」时从等式 32 射向数轴上的 32
  const resultP = prog(t, 8.15, 8.55);       // 箭头落到后框出 32、等式补 =32
  const focusCountP = prog(t, 9.05, 9.9);    // 看向 4、8 下方的计数
  const box2P = prog(t, 12.05, 12.7);        // 「4下面写的是2」框 2
  const box3P = prog(t, 14.60, 15.3);        // 「8下面写的是3」框 3
  const plusP = prog(t, 17.44, 18.2);        // 下方写 2+3
  const sumP = prog(t, 19.0, 20.1);          // 框出 5，下方补 =5
  const verifyP = prog(t, 25.55, 26.3);      // 弹出 ✓

  const xOf = (i: number) => ROW_X[i];

  // 从等式里的 32 射向数轴上的 32（弧长采样，箭头贴合前端）
  const A0 = { x: 1100, y: 215 }, A1 = { x: 1250, y: 260 }, A2 = { x: xOf(4), y: ROW_Y - 74 };
  const abez = (s: number) => ({
    x: (1 - s) ** 2 * A0.x + 2 * (1 - s) * s * A1.x + s ** 2 * A2.x,
    y: (1 - s) ** 2 * A0.y + 2 * (1 - s) * s * A1.y + s ** 2 * A2.y,
  });
  const N = 40;
  const apts = Array.from({ length: N + 1 }, (_, i) => abez(i / N));
  const acum = [0];
  for (let i = 1; i <= N; i++) {
    acum.push(acum[i - 1] + Math.hypot(apts[i].x - apts[i - 1].x, apts[i].y - apts[i - 1].y));
  }
  const aLen = acum[N];
  const aTarget = arrow32P * aLen;
  let aseg = 1;
  while (aseg < N && acum[aseg] < aTarget) aseg++;
  const afr = (aTarget - acum[aseg - 1]) / (acum[aseg] - acum[aseg - 1] || 1);
  const atx = apts[aseg - 1].x + (apts[aseg].x - apts[aseg - 1].x) * afr;
  const aty = apts[aseg - 1].y + (apts[aseg].y - apts[aseg - 1].y) * afr;
  const adx = apts[aseg].x - apts[aseg - 1].x, ady = apts[aseg].y - apts[aseg - 1].y;
  const adl = Math.hypot(adx, ady) || 1;
  const aux = adx / adl, auy = ady / adl;
  const ah = 16, aspread = 0.5;
  const abx = atx - aux * ah, aby = aty - auy * ah;
  const aw1x = abx + auy * ah * aspread, aw1y = aby - aux * ah * aspread;
  const aw2x = abx - auy * ah * aspread, aw2y = aby + aux * ah * aspread;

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
          <text x={1000} y={180} fill={MATH_PALETTE.muted} opacity={resultP}>=</text>
          <text x={1100} y={180} fill={YELLOW} opacity={resultP}>32</text>
        </g>

        {/* 等式的 32 射向数轴上的 32，落到后再给 32 加框 */}
        {arrow32P > 0 && resultP < 1 && (
          <g opacity={arrow32P * (1 - resultP)}>
            <path d={`M ${A0.x} ${A0.y} Q ${A1.x} ${A1.y} ${A2.x} ${A2.y}`}
              fill="none" stroke={YELLOW} strokeWidth={3} strokeLinecap="round"
              strokeDasharray={aLen} strokeDashoffset={aLen * (1 - arrow32P)} />
            <path d={`M ${aw1x} ${aw1y} L ${atx} ${aty} L ${aw2x} ${aw2y}`}
              fill="none" stroke={YELLOW} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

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

        {/* 下排计数 1..6：与上排同色对应，不移动、不变色 */}
        {COUNTS.map((v, i) => {
          const box = i === 1 ? { c: BLUE, op: Math.max(focusCountP * 0.35, box2P) }
            : i === 2 ? { c: GREEN, op: Math.max(focusCountP * 0.35, box3P) }
            : i === 4 ? { c: YELLOW, op: sumP }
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

        {/* 绿色弧线连接 2 与 3，弧顶画 +（呼应舞台 1）；末句「对应」时才出现 */}
        {verifyP > 0 && (
          <g opacity={verifyP}>
            <path d={`M ${xOf(1) + 30} 690 Q ${(xOf(1) + xOf(2)) / 2} 790 ${xOf(2) - 30} 690`}
              fill="none" stroke={GREEN_OP} strokeWidth={3} strokeLinecap="round" />
            <text x={(xOf(1) + xOf(2)) / 2} y={760} fill={GREEN_OP} fontSize={44}
              textAnchor="middle" dominantBaseline="central"
              fontFamily="DejaVu Serif, serif">+</text>
          </g>
        )}

        {/* 下方单独写 2+3=5，数字颜色与方框一一对应 */}
        <g fontFamily="DejaVu Serif, serif" fontSize={52} textAnchor="middle" dominantBaseline="central">
          <text x={780} y={820} fill={BLUE} opacity={box2P}>2</text>
          <text x={850} y={820} fill={MATH_PALETTE.muted} opacity={plusP}>+</text>
          <text x={920} y={820} fill={GREEN} opacity={box3P}>3</text>
          <text x={1000} y={820} fill={MATH_PALETTE.muted} opacity={sumP}>=</text>
          <text x={1090} y={820} fill={YELLOW} opacity={sumP}>5</text>
        </g>

        {/* 末段：弹出 ✓ 表示上下对应成立 */}
        {verifyP > 0 && (
          <text x={960} y={480} fill={MATH_PALETTE.emerald} fontSize={78}
            textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
            opacity={verifyP}>✓</text>
        )}
      </svg>
    </AbsoluteFill>
  );
};
