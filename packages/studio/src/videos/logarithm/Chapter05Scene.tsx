import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";
import { CurvedArrow, Frame } from "./Chapter03Scene";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);

/** 05 章：全程在同一张两行数轴表上演示查表做乘法（8×32=256 ↔ 3+5=8），再讲纳皮尔与「乘法换加法」。 */
const TOP = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
const BOT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const ROW_X = TOP.map((_, i) => 240 + i * 156);
const ROW_Y = 420;
const COUNT_Y = 628;

const BLUE = MATH_PALETTE.blue400;
const GREEN = MATH_PALETTE.green;
const YELLOW = MATH_PALETTE.amber; // Catppuccin Yellow
const RED = "#f0523a";    // 呼应舞台 1 的 ×
const GREEN_OP = "#8fd66f"; // 呼应舞台 1 的 +

export const Chapter05Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 与 audio.json 逐句对齐（05 章起始帧 4368）
  const tableIn = prog(t, 0.4, 2.0);          // 「现在想想这说明了什么」完整数表铺开
  const countsP = (i: number) => prog(t, 7.39 + i * 0.18, 7.75 + i * 0.18); // 「下面写着它对应的计数数」逐个写出

  // 查表演示：8 × 32 = 256 ↔ 3 + 5 = 8（沿用 03/04 章的方框、独立等式与箭头语言）
  const pickP = prog(t, 10.45, 11.1);         // 「那么乘任何两个数」框 8（蓝）、32（绿）
  const mulP = prog(t, 11.5, 12.0);           // 上方写 8×32
  const crossP = prog(t, 12.05, 12.7);        // 「都可以完全不做乘法」红色 × 与划掉斜线
  const downArrowsP = prog(t, 14.4, 15.4);    // 「查出它们各自的计数数」蓝/绿向下箭头
  const box3P = prog(t, 15.5, 16.0);          // 框计数 3
  const box5P = prog(t, 16.0, 16.5);          // 框计数 5
  const eq35P = prog(t, 16.65, 17.2);         // 「再相加」下方写 3+5
  const eq8P = prog(t, 17.43, 17.9);          // 补出和 =8
  const arrowEq8toTable8P = prog(t, 17.9, 18.5); // 等式的 8 → 下排计数 8
  const box8P = prog(t, 18.5, 18.8);          // 落到后框出计数 8（查表起点）
  const arrow8to256P = prog(t, 18.85, 19.75); // 「再找到这个和对应的上面的数」下排 8 → 上排 256
  const box256P = prog(t, 19.75, 20.1);       // 落到后框出上排 256
  const arrow256ToEqP = prog(t, 21.25, 22.05);// 「那就是乘积」上排 256 → 等式右侧落点
  const eq256P = prog(t, 22.05, 22.4);        // 箭头到达后才补出 =256

  // 纳皮尔与二十年：数轴保持显示，叠加 Note 与年份刻度
  const napierIn = prog(t, 22.99, 23.7);
  const napierOut = 1 - prog(t, 30.94, 31.3);
  const yearsP = prog(t, 25.31, 29.0);
  const bandP = prog(t, 29.65, 30.4);

  // 收尾：两行数轴不变，等式换成「上排 · 相乘 / 下排 · 相加」
  const payoffIn = prog(t, 31.18, 32.0);
  const eqOut = 1 - prog(t, 31.05, 31.4);
  const redCurvesOp = Math.max(crossP * (1 - downArrowsP), payoffIn);
  const greenCurvesOp = Math.max(eq35P * eqOut, payoffIn);

  const xOf = (i: number) => ROW_X[i];

  // 等式的 8 直线射向下排计数 8 的方框下缘
  const E0 = { x: 1165, y: 798 }, E1 = { x: xOf(7), y: COUNT_Y + 44 };
  const eTip = { x: E0.x + (E1.x - E0.x) * arrowEq8toTable8P, y: E0.y + (E1.y - E0.y) * arrowEq8toTable8P };
  const edx = E1.x - E0.x, edy = E1.y - E0.y, edl = Math.hypot(edx, edy) || 1;
  const eux = edx / edl, euy = edy / edl, eh = 15, espread = 0.5;
  const ebx = eTip.x - eux * eh, eby = eTip.y - euy * eh;

  // 下排计数 8 竖直向上指向上排 256（同列 i=7，穿过分隔线）
  const UP0 = { x: xOf(7), y: COUNT_Y - 42 }, UP1 = { x: xOf(7), y: ROW_Y + 58 };
  const upTip = { x: UP0.x, y: UP0.y + (UP1.y - UP0.y) * arrow8to256P };

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* 持续显示：分隔横线与行标 2ⁿ / n */}
        <g opacity={tableIn}>
          <line x1={170} y1={540} x2={1760} y2={540} stroke={MATH_PALETTE.text} strokeWidth={2} />
          <text x={110} y={ROW_Y} fill={MATH_PALETTE.text} fontSize={64}
            textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">
            2<tspan baselineShift="super" fontSize={40}>n</tspan>
          </text>
          <text x={110} y={COUNT_Y} fill={MATH_PALETTE.sky200} fontSize={54}
            textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">n</text>
        </g>

        {/* 上方单独写 8×32=256，数字颜色与方框一一对应 */}
        <g opacity={mulP * eqOut} fontFamily="DejaVu Serif, serif" fontSize={56} textAnchor="middle" dominantBaseline="central">
          <text x={740} y={180} fill={BLUE}>8</text>
          <text x={840} y={180} fill={MATH_PALETTE.muted}>×</text>
          <text x={940} y={180} fill={GREEN}>32</text>
          <text x={1060} y={180} fill={MATH_PALETTE.muted} opacity={eq256P}>=</text>
          <text x={1200} y={180} fill={YELLOW} opacity={eq256P}>256</text>
        </g>

        {/* 红色弧线连接 8 与 32，弧顶画 × 并被划掉（不做乘法），末句回归 */}
        {redCurvesOp > 0 && (
          <g opacity={redCurvesOp}>
            <path d={`M ${xOf(2) + 40} 345 Q ${(xOf(2) + xOf(4)) / 2} 255 ${xOf(4) - 40} 345`}
              fill="none" stroke={RED} strokeWidth={3} strokeLinecap="round" />
            <text x={(xOf(2) + xOf(4)) / 2} y={270} fill={RED} fontSize={44}
              textAnchor="middle" dominantBaseline="central"
              fontFamily="DejaVu Serif, serif">×</text>
            {crossP > 0 && eqOut > 0 && (() => {
              const mx = (xOf(2) + xOf(4)) / 2;
              return (
                <line x1={mx - 40} y1={278}
                  x2={mx - 40 + 80 * crossP} y2={278 - 16 * crossP}
                  stroke={MATH_PALETTE.coral} strokeWidth={4} strokeLinecap="round" />
              );
            })()}
          </g>
        )}

        {/* 查到上排 256 后，箭头先指向上方等式的落点，到达后才补出 =256 */}
        <CurvedArrow p0={{ x: xOf(7), y: ROW_Y - 58 }} p1={{ x: 1310, y: 270 }}
          p2={{ x: 1200, y: 218 }} color={YELLOW} p={arrow256ToEqP}
          opacity={arrow256ToEqP * (1 - napierIn)} />

        {/* 上排 2,4,8,…,1024：只框选，数字保持普通字色、不移动 */}
        {TOP.map((v, i) => {
          const box = i === 2 ? { c: BLUE, op: pickP }
            : i === 4 ? { c: GREEN, op: pickP }
            : i === 7 ? { c: YELLOW, op: box256P }
            : null;
          return (
            <g key={`top-${i}`} opacity={tableIn}>
              {box && <Frame x={xOf(i)} y={ROW_Y} color={box.c} w={i >= 6 ? 116 : 104} h={104} op={box.op} />}
              <text x={xOf(i)} y={ROW_Y} fill={MATH_PALETTE.text} fontSize={v >= 1000 ? 44 : 54}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">{v}</text>
            </g>
          );
        })}

        {/* 8→3（蓝）、32→5（绿）向下箭头 */}
        {downArrowsP > 0 && (
          <g opacity={downArrowsP}>
            {[{ x: xOf(2), c: BLUE }, { x: xOf(4), c: GREEN }].map(({ x, c }) => {
              const y0 = ROW_Y + 60, y1 = COUNT_Y - 48;
              const yTip = y0 + (y1 - y0) * downArrowsP;
              return (
                <g key={`down-${x}`}>
                  <line x1={x} y1={y0} x2={x} y2={yTip} stroke={c} strokeWidth={3} strokeLinecap="round" />
                  <path d={`M ${x - 8} ${yTip - 14} L ${x} ${yTip} L ${x + 8} ${yTip - 14}`}
                    fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              );
            })}
          </g>
        )}

        {/* 下排计数 1..10：sky-200，与上排同列对应 */}
        {BOT.map((v, i) => {
          const box = i === 2 ? { c: BLUE, op: box3P }
            : i === 4 ? { c: GREEN, op: box5P }
            : i === 7 ? { c: YELLOW, op: box8P }
            : null;
          return (
            <g key={`cnt-${i}`} opacity={countsP(i)}>
              {box && <Frame x={xOf(i)} y={COUNT_Y} color={box.c} w={64} h={72} op={box.op} />}
              <text x={xOf(i)} y={COUNT_Y} fill={MATH_PALETTE.sky200} fontSize={40}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">{v}</text>
            </g>
          );
        })}

        {/* 绿色弧线连接 3 与 5，弧底画 +（呼应舞台 1） */}
        {greenCurvesOp > 0 && (
          <g opacity={greenCurvesOp}>
            <path d={`M ${xOf(2) + 22} 690 Q ${(xOf(2) + xOf(4)) / 2} 790 ${xOf(4) - 22} 690`}
              fill="none" stroke={GREEN_OP} strokeWidth={3} strokeLinecap="round" />
            <text x={(xOf(2) + xOf(4)) / 2} y={760} fill={GREEN_OP} fontSize={44}
              textAnchor="middle" dominantBaseline="central"
              fontFamily="DejaVu Serif, serif">+</text>
          </g>
        )}

        {/* 下方等式：「再相加」写 3+5，「那就是乘积」补 =8 */}
        <g opacity={eq35P * eqOut} fontFamily="DejaVu Serif, serif" fontSize={52} textAnchor="middle" dominantBaseline="central">
          <text x={740} y={820} fill={BLUE}>3</text>
          <text x={840} y={820} fill={MATH_PALETTE.muted}>+</text>
          <text x={940} y={820} fill={GREEN}>5</text>
          <text x={1040} y={820} fill={MATH_PALETTE.muted} opacity={eq8P}>=</text>
          <text x={1125} y={820} fill={YELLOW} opacity={eq8P}>8</text>
        </g>

        {/* 等式的 8 先指向下排计数 8，落到后框出它 */}
        {arrowEq8toTable8P > 0 && (
          <g opacity={arrowEq8toTable8P * (1 - arrow8to256P)}>
            <line x1={E0.x} y1={E0.y} x2={eTip.x} y2={eTip.y}
              stroke={YELLOW} strokeWidth={3} strokeLinecap="round" />
            <path d={`M ${ebx + euy * eh * espread} ${eby - eux * eh * espread} L ${eTip.x} ${eTip.y} L ${ebx - euy * eh * espread} ${eby + eux * eh * espread}`}
              fill="none" stroke={YELLOW} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {/* 下排计数 8 竖直向上指向上排 256：从表里查出「和对应的上面的数」 */}
        {arrow8to256P > 0 && (
          <g opacity={arrow8to256P * (1 - prog(t, 21.45, 21.85))}>
            <line x1={UP0.x} y1={UP0.y} x2={upTip.x} y2={upTip.y}
              stroke={YELLOW} strokeWidth={3} strokeLinecap="round" />
            <path d={`M ${upTip.x - 8} ${upTip.y + 14} L ${upTip.x} ${upTip.y} L ${upTip.x + 8} ${upTip.y + 14}`}
              fill="none" stroke={YELLOW} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {/* 纳皮尔与二十年：数轴保持显示，角落浮出手写表，下方推进 20 年刻度 */}
        <g opacity={napierIn * napierOut}>
          <text x={200} y={180} fill={YELLOW} fontSize={68}
            fontFamily="DejaVu Serif, serif" fontStyle="italic">Napier</text>
          <text x={200} y={236} fill={MATH_PALETTE.muted} fontSize={30}
            fontFamily="Noto Sans CJK SC, sans-serif">纳皮尔 · 1614</text>
          <g transform="translate(1640 110)" opacity={1 - 0.4 * yearsP}>
            <rect x={0} y={0} width={220} height={150} rx={6} fill="rgba(255,255,255,0.05)"
              stroke="rgba(255,255,255,0.2)" strokeWidth={2} />
            {Array.from({ length: 6 }).map((_, r) => (
              <line key={r} x1={16} y1={24 + r * 22} x2={204} y2={24 + r * 22}
                stroke="rgba(255,255,255,0.16)" strokeWidth={2} />
            ))}
          </g>
          <g opacity={prog(t, 25.0, 25.5) * (1 - bandP)}>
            <line x1={560} y1={310} x2={1760} y2={310} stroke="rgba(255,255,255,0.25)" strokeWidth={3} />
            {Array.from({ length: 20 }).map((_, i) => (
              <line key={i} x1={560 + i * 60} y1={296} x2={560 + i * 60} y2={324}
                stroke={YELLOW} strokeWidth={2} opacity={prog(t, 25.31 + i * 0.18, 25.55 + i * 0.18)} />
            ))}
            <text x={560 + 1200 * yearsP} y={280} fill={YELLOW} fontSize={32}
              textAnchor="middle" fontFamily="DejaVu Serif, serif">≈ {Math.round(yearsP * 20)} 年</text>
          </g>
          {bandP > 0 && (
            <g opacity={bandP}>
              <rect x={600} y={294} width={1120} height={32} rx={16}
                fill="rgba(249,226,175,0.18)" stroke={YELLOW} strokeWidth={2} />
              <text x={1160} y={356} fill={MATH_PALETTE.muted} fontSize={30} textAnchor="middle"
                fontFamily="Noto Sans CJK SC, sans-serif">二十年的心血，凝成这张表</text>
            </g>
          )}
        </g>

        {/* 收尾：两行数轴不变，等式换成「上排 · 相乘 / 下排 · 相加」 */}
        {payoffIn > 0 && (
          <g opacity={payoffIn} fontFamily="Noto Sans CJK SC, sans-serif" fontSize={56}>
            <text x={960} y={210} fill={BLUE} textAnchor="middle" dominantBaseline="central">上排 · 相乘</text>
            <text x={960} y={820} fill={GREEN} textAnchor="middle" dominantBaseline="central">下排 · 相加</text>
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
