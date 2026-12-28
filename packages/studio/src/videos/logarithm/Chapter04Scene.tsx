import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";
import { CurvedArrow, Frame } from "./Chapter03Scene";

const F = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);

/** 04 章：先用与 03 章同款的两行舞台验证 8×16=128 ↔ 3+4=7，再展开 2 的链条解释。 */
const POWERS = [2, 4, 8, 16, 32, 64, 128];
const COUNTS = [1, 2, 3, 4, 5, 6, 7];
const ROW6_X = [300, 564, 828, 1092, 1356, 1620]; // 与 03 章完全一致
const ROW7_X = [240, 470, 700, 930, 1160, 1390, 1620]; // 缩放后给 128 空出第 7 列
const ROW_Y = 420;
const COUNT_Y = 628;
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const BLUE = MATH_PALETTE.blue400;
const GREEN = MATH_PALETTE.green;
const YELLOW = "#f9e2af"; // Catppuccin Yellow
const RED = "#f0523a";    // 呼应舞台 1 的 ×
const GREEN_OP = "#8fd66f"; // 呼应舞台 1 的 +

export const Chapter04Scene: React.FC = () => {
  const t = useCurrentFrame() / F;

  // 与 audio.json 逐句对齐（04 章起始帧 3304）
  const pickP = prog(t, 0.25, 0.8);          // 「这次拿8和16相乘」先框 8（蓝）、16（绿）
  const mulP = prog(t, 1.35, 1.85);          // 「相乘」时上方写 8×16
  const zoomP = prog(t, 2.4, 3.25);          // 「8乘16」缩放两行数轴，给 128 空出第 7 列
  const row128P = prog(t, 3.25, 3.55);       // 空位让好后显示 128
  const eq128P = prog(t, 3.53, 3.93);        // 「等于128」先补 =128
  const arrow128P = prog(t, 3.98, 4.6);      // 从等式的 128 射向数轴上的 128
  const resultP = prog(t, 4.6, 4.95);        // 落到后框出 128
  const count7P = prog(t, 6.2, 6.9);         // 「128下面的计数数是7」写下计数 7
  const down7P = prog(t, 7.0, 7.8);          // 从 128 向下箭头指向 7
  const downArrowsP = prog(t, 9.75, 10.75);  // 「现在把8和16下面的计数相加」蓝/绿向下箭头
  const box3P = prog(t, 10.9, 11.4);         // 框住计数 3
  const box4P = prog(t, 11.4, 11.9);         // 框住计数 4
  const eq34P = prog(t, 11.9, 12.45);        // 下方写 3+4
  const eq7P = prog(t, 13.95, 14.25);        // 「3加4等于7」补 =7
  const arrow7P = prog(t, 14.3, 14.85);      // 等式的 7 直线射向下排计数 7
  const box7P = prog(t, 14.85, 15.15);       // 落到后框出下排的 7
  const verifyP = prog(t, 16.3, 16.9);       // 「答案一样,所以这不是碰巧」红/绿呼应弧线

  // 第二阶段：「它之所以成立,原因在这里:」仍保持数轴画面，到「8是三个2相乘」再切到 2 的分解
  const tableOut = 1 - prog(t, 20.8, 21.3);
  const reasonIn = prog(t, 21.04, 21.7);
  const joinP = prog(t, 24.67, 26.49);
  const formulaP = prog(t, 28.30, 29.29) * (1 - prog(t, 30.45, 30.75));
  const plaquesP = prog(t, 30.85, 31.69);

  const xOf = (i: number) => (i < 6 ? lerp(ROW6_X[i], ROW7_X[i], zoomP) : ROW7_X[6]);

  // 下排「=7」直线射向计数 7 的方框左侧
  const A0 = { x: 1125, y: 815 }, A1 = { x: xOf(6) - 48, y: COUNT_Y };
  const tip = { x: A0.x + (A1.x - A0.x) * arrow7P, y: A0.y + (A1.y - A0.y) * arrow7P };
  const adx = A1.x - A0.x, ady = A1.y - A0.y, adl = Math.hypot(adx, ady) || 1;
  const aux = adx / adl, auy = ady / adl, ah = 15, aspread = 0.5;
  const abx = tip.x - aux * ah, aby = tip.y - auy * ah;

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* ===== 阶段一：与 03 章同款的两行舞台 ===== */}
        <g opacity={tableOut}>
          <line x1={180} y1={540} x2={1740} y2={540} stroke={MATH_PALETTE.text} strokeWidth={2} />
          <text x={110} y={ROW_Y} fill={MATH_PALETTE.text} fontSize={64}
            textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">
            2<tspan baselineShift="super" fontSize={40}>n</tspan>
          </text>
          <text x={110} y={COUNT_Y} fill={MATH_PALETTE.sky200} fontSize={54}
            textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">n</text>

          {/* 上方单独写 8×16=128，数字颜色与方框一一对应 */}
          <g opacity={mulP} fontFamily="DejaVu Serif, serif" fontSize={60} textAnchor="middle" dominantBaseline="central">
            <text x={740} y={180} fill={BLUE}>8</text>
            <text x={840} y={180} fill={MATH_PALETTE.muted}>×</text>
            <text x={940} y={180} fill={GREEN}>16</text>
            <text x={1060} y={180} fill={MATH_PALETTE.muted} opacity={eq128P}>=</text>
            <text x={1190} y={180} fill={YELLOW} opacity={eq128P}>128</text>
          </g>

          {/* 等式的 128 射向数轴上的 128；保留到蓝/绿向下箭头开始时再淡出 */}
          <CurvedArrow p0={{ x: 1190, y: 215 }} p1={{ x: 1420, y: 260 }}
            p2={{ x: xOf(6), y: ROW_Y - 74 }} color={YELLOW} p={arrow128P}
            opacity={arrow128P * (1 - downArrowsP)} />

          {/* 红色弧线连接 8 与 16，弧顶画 ×（呼应舞台 1）；「答案一样」时才出现 */}
          {verifyP > 0 && (
            <g opacity={verifyP}>
              <path d={`M ${xOf(2) + 48} 345 Q ${(xOf(2) + xOf(3)) / 2} 245 ${xOf(3) - 48} 345`}
                fill="none" stroke={RED} strokeWidth={3} strokeLinecap="round" />
              <text x={(xOf(2) + xOf(3)) / 2} y={275} fill={RED} fontSize={44}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">×</text>
            </g>
          )}

          {/* 上排 2,4,8,16,32,64,128：只框选，数字保持普通字色、不移动 */}
          {POWERS.map((v, i) => {
            const box = i === 2 ? { c: BLUE, op: pickP }
              : i === 3 ? { c: GREEN, op: pickP }
              : i === 6 ? { c: YELLOW, op: resultP }
              : null;
            return (
              <g key={`top-${i}`} opacity={i === 6 ? row128P : 1}>
                {box && <Frame x={xOf(i)} y={ROW_Y} color={box.c} w={i === 6 ? 196 : 136} op={box.op} />}
                <text x={xOf(i)} y={ROW_Y} fill={MATH_PALETTE.text} fontSize={i === 6 ? 82 : 96}
                  textAnchor="middle" dominantBaseline="central"
                  fontFamily="DejaVu Serif, serif">{v}</text>
              </g>
            );
          })}

          {/* 128 → 7 的向下箭头 */}
          {down7P > 0 && (
            <g opacity={down7P}>
              {(() => {
                const x = xOf(6), y0 = ROW_Y + 74, y1 = COUNT_Y - 54;
                const yTip = y0 + (y1 - y0) * down7P;
                return (
                  <>
                    <line x1={x} y1={y0} x2={x} y2={yTip} stroke={YELLOW} strokeWidth={3} strokeLinecap="round" />
                    <path d={`M ${x - 9} ${yTip - 16} L ${x} ${yTip} L ${x + 9} ${yTip - 16}`}
                      fill="none" stroke={YELLOW} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                  </>
                );
              })()}
            </g>
          )}

          {/* 「现在把8和16下面的计数相加」：蓝/绿向下箭头，从 8、16 指向计数 3、4 */}
          {downArrowsP > 0 && (
            <g opacity={downArrowsP}>
              {[{ x: xOf(2), c: BLUE }, { x: xOf(3), c: GREEN }].map(({ x, c }) => {
                const y0 = ROW_Y + 74, y1 = COUNT_Y - 54;
                const yTip = y0 + (y1 - y0) * downArrowsP;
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

          {/* 下排计数 1..7：与上排同色对应，不移动、不变色 */}
          {COUNTS.map((v, i) => {
            const box = i === 2 ? { c: BLUE, op: box3P }
              : i === 3 ? { c: GREEN, op: box4P }
              : i === 6 ? { c: YELLOW, op: box7P }
              : null;
            return (
              <g key={`cnt-${i}`} opacity={i === 6 ? count7P : 1}>
                {box && <Frame x={xOf(i)} y={COUNT_Y} color={box.c} w={80} h={84} op={box.op} />}
                <text x={xOf(i)} y={COUNT_Y} fill={MATH_PALETTE.sky200} fontSize={50}
                  textAnchor="middle" dominantBaseline="central"
                  fontFamily="DejaVu Serif, serif">{v}</text>
              </g>
            );
          })}

          {/* 绿色弧线连接 3 与 4，弧底画 +（呼应舞台 1） */}
          {verifyP > 0 && (
            <g opacity={verifyP}>
              <path d={`M ${xOf(2) + 30} 690 Q ${(xOf(2) + xOf(3)) / 2} 790 ${xOf(3) - 30} 690`}
                fill="none" stroke={GREEN_OP} strokeWidth={3} strokeLinecap="round" />
              <text x={(xOf(2) + xOf(3)) / 2} y={760} fill={GREEN_OP} fontSize={44}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="DejaVu Serif, serif">+</text>
            </g>
          )}

          {/* 下方等式：「现在把…相加」写 3+4，「3加4等于7」补 =7 */}
          <g fontFamily="DejaVu Serif, serif" fontSize={52} textAnchor="middle" dominantBaseline="central" opacity={eq34P}>
            <text x={740} y={820} fill={BLUE}>3</text>
            <text x={840} y={820} fill={MATH_PALETTE.muted}>+</text>
            <text x={940} y={820} fill={GREEN}>4</text>
            <text x={1040} y={820} fill={MATH_PALETTE.muted} opacity={eq7P}>=</text>
            <text x={1125} y={820} fill={YELLOW} opacity={eq7P}>7</text>
          </g>

          {/* 等式的 7 用直线射向下排计数 7，落到后再加框；保留到末句呼应弧线出现时淡出 */}
          {arrow7P > 0 && (
            <g opacity={arrow7P * (1 - verifyP)}>
              <line x1={A0.x} y1={A0.y} x2={tip.x} y2={tip.y}
                stroke={YELLOW} strokeWidth={3} strokeLinecap="round" />
              <path d={`M ${abx + auy * ah * aspread} ${aby - aux * ah * aspread} L ${tip.x} ${tip.y} L ${abx - auy * ah * aspread} ${aby + aux * ah * aspread}`}
                fill="none" stroke={YELLOW} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </g>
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
            <g key={`l2-${i}`} opacity={prog(t, 21.04 + i * 0.6, 21.44 + i * 0.6) * (1 - joinP)}>
              <text x={240 + i * 150} y={440} fill={MATH_PALETTE.blue400} fontSize={72}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">2</text>
              {i < 2 && <text x={315 + i * 150} y={440} fill={MATH_PALETTE.muted} fontSize={50}
                textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">×</text>}
            </g>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <g key={`r2-${i}`} opacity={prog(t, 22.19 + i * 0.45, 22.59 + i * 0.45) * (1 - joinP)}>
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
                  <g key={`chain-${i}`} opacity={prog(t, 24.89 + i * 0.35, 25.29 + i * 0.35)}>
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
                opacity={prog(t, 26.49, 27.29)}>= 128</text>
            </g>
          )}

          {/* 3 + 4 = 7 与 2³ × 2⁴ = 2⁷ 上下并排，颜色对应 */}
          {formulaP > 0 && (
            <g opacity={formulaP}>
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
