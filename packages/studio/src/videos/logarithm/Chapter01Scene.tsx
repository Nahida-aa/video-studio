import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Formula } from "../../components/math/Formula";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

const F = 30;
const s = (sec: number) => sec * F;

/** 01 章连续舞台：所有元素按绝对时间出现后保留（淡出而非消失），不随句子切换重置。 */
export const Chapter01Scene: React.FC = () => {
  const f = useCurrentFrame();

  // 阶段进度：画面时间轴按 29s 设计，按旁白总长 35.25s 拉伸，使各阶段与字幕对齐。
  const t = (f / F) * (29 / 35.25);
  const introOp = Math.min(1, interpolate(t, [0, 0.6], [0, 1], { extrapolateRight: "clamp" }));
  const resultOp = interpolate(t, [1.0, 1.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 1614 手算阶段：5s 起
  const handOp = interpolate(t, [5, 5.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const handFade = interpolate(t, [10.5, 11.5], [1, 0.16], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const hour = Math.min(4.4, Math.max(0, (t - 5) / 5.5 * 4.4));
  const clockAngle = hour / 12 * 360;

  // 纸堆阶段：10.5s 起，N 计数
  const paperOp = interpolate(t, [10.5, 11.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const paperFade = interpolate(t, [14, 15], [1, 0.14], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const N = Math.round(Math.min(10000, Math.max(0, (t - 10.5) / 3.5 * 10000 / 100) * 100));

  // 问号阶段：14s 起
  const qOp = interpolate(t, [14, 14.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const qFade = interpolate(t, [18, 19], [1, 0.16], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 分屏对比：18s 起
  const splitOp = interpolate(t, [18, 18.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const splitFade = interpolate(t, [23.5, 24.5], [1, 0.16], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const addP = interpolate(t, [18.5, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const mulP = interpolate(t, [19, 22.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // ×→+ 弧线：23.5s 起
  const arcOp = interpolate(t, [23.5, 24.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const arcP = interpolate(t, [24, 25.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const plusOp = interpolate(t, [25.2, 25.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const arcFade = interpolate(t, [26.5, 27.2], [1, 0.16], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 标题：26.5s 起；标题出现时把此前所有阶段清场，避免残留元素堆在标题后面
  const titleOp = interpolate(t, [26.5, 27.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cleanup = interpolate(t, [26.3, 27.3], [1, 0.05], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const partials = [290352, 48392, 193568, 435528, 338744];
  const rightEdge = 1180;
  const topY = 350;
  const lineH = 78;
  const underlineY = topY + 2 * lineH + 6;

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* ---- 阶段 1：现代乘法（保留在背景） ---- */}
        <g opacity={introOp * 0.5 * handFade * cleanup}>
          <text x={300} y={330} fill={MATH_PALETTE.text} fontSize={64} textAnchor="middle" fontFamily="DejaVu Serif, serif">48,392 × 79,416</text>
        </g>

        {/* ---- 阶段 2：1614 手算竖式（参考原视频 7-16s） ---- */}
        <g opacity={handOp * handFade * cleanup}>
          {/* 年份 + 计时 + 时钟 */}
          <text x={1780} y={130} fill={MATH_PALETTE.amber} fontSize={44} textAnchor="end" fontFamily="DejaVu Serif, serif">1614</text>
          <text x={140} y={130} fill={MATH_PALETTE.amber} fontSize={40} fontFamily="DejaVu Serif, serif">t ≈ {hour.toFixed(1)} h</text>
          <g transform="translate(1740 250)" stroke="#b7bcc6" fill="none">
            <circle r={70} strokeWidth={3} />
            {Array.from({ length: 12 }).map((_, i) => {
              const a = i / 12 * Math.PI * 2;
              return <line key={i} x1={Math.sin(a) * 56} y1={-Math.cos(a) * 56} x2={Math.sin(a) * 66} y2={-Math.cos(a) * 66} strokeWidth={2} />;
            })}
            <line x1={0} y1={0} x2={Math.sin(clockAngle * Math.PI / 180) * 48} y2={-Math.cos(clockAngle * Math.PI / 180) * 48} strokeWidth={4} strokeLinecap="round" />
          </g>
          {/* 幽灵余像：之前算过的乘法堆叠（半透明斜体） */}
          {Array.from({ length: 5 }).map((_, i) => (
            <g key={i} opacity={0.06 + i * 0.015} transform={`translate(${140 + i * 22} ${120 + i * 10})`}>
              <text fill={MATH_PALETTE.muted} fontSize={22} fontStyle="italic" fontFamily="DejaVu Serif, serif">{`${(i + 1) * 3720} × 8,450`}</text>
              <text y={40} fill={MATH_PALETTE.muted} fontSize={22} fontStyle="italic" fontFamily="DejaVu Serif, serif">{((i + 1) * 31434000).toLocaleString("en-US")}</text>
            </g>
          ))}
          {/* 乘数/被乘数（右对齐） */}
          <text x={rightEdge} y={topY} fill={MATH_PALETTE.text} fontSize={56} textAnchor="end" fontFamily="DejaVu Serif, serif">48,392</text>
          <text x={rightEdge} y={topY + lineH} fill={MATH_PALETTE.text} fontSize={56} textAnchor="end" fontFamily="DejaVu Serif, serif">79,416</text>
          <text x={rightEdge - 400} y={topY + lineH} fill={MATH_PALETTE.cyan} fontSize={56} textAnchor="end" fontFamily="DejaVu Serif, serif">×</text>
          <line x1={rightEdge - 430} y1={underlineY} x2={rightEdge + 10} y2={underlineY} stroke={MATH_PALETTE.muted} strokeWidth={3} />
          {/* 逐行部分积 */}
          {partials.map((v, i) => {
            const op = interpolate(t, [5.6 + i * 0.7, 6.2 + i * 0.7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <text key={i} x={rightEdge - i * 28} y={underlineY + lineH * (i + 1)} fill={MATH_PALETTE.text} fontSize={44} textAnchor="end" fontFamily="DejaVu Serif, serif" opacity={op}>
                {v.toLocaleString("en-US")}
              </text>
            );
          })}
          <line x1={rightEdge - 430} y1={underlineY + lineH * (partials.length + 1) + 4} x2={rightEdge + 10} y2={underlineY + lineH * (partials.length + 1) + 4} stroke={MATH_PALETTE.muted} strokeWidth={3} opacity={interpolate(t, [9.2, 9.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
          <text x={rightEdge} y={underlineY + lineH * (partials.length + 2) + 4} fill={MATH_PALETTE.amber} fontSize={56} textAnchor="end" fontFamily="DejaVu Serif, serif" opacity={interpolate(t, [9.8, 10.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
            3,843,099,072
          </text>
        </g>

        {/* ---- 阶段 3：纸堆 + N 计数（保留在背景） ---- */}
        <g opacity={paperOp * paperFade * cleanup}>
          {Array.from({ length: Math.min(14, Math.floor((t - 10.5) * 4)) }).map((_, i) => (
            <rect key={i} x={1500 + (i % 3) * 6} y={880 - i * 18} width={240} height={14} rx={2}
              fill="rgba(248,250,252,0.06)" stroke="rgba(248,250,252,0.22)" strokeWidth={1} />
          ))}
          <text x={140} y={980} fill={MATH_PALETTE.cyan} fontSize={34} fontFamily="DejaVu Serif, serif">N = {N.toLocaleString("en-US")}</text>
        </g>

        {/* ---- 阶段 4：问号 + 乘法→加法（保留） ---- */}
        <g opacity={qOp * qFade * cleanup}>
          <text x={960} y={420} fill={MATH_PALETTE.amber} fontSize={110} textAnchor="middle" fontFamily="DejaVu Serif, serif">?</text>
          <text x={960} y={520} fill={MATH_PALETTE.text} fontSize={46} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">
            乘法 <tspan fill={MATH_PALETTE.amber}>→</tspan> 加法？
          </text>
        </g>

        {/* ---- 阶段 5：分屏对比（保留） ---- */}
        <g opacity={splitOp * splitFade * cleanup}>
          <line x1={960} y1={560} x2={960} y2={820} stroke="rgba(255,255,255,0.15)" strokeWidth={2} />
          <text x={480} y={620} fill={MATH_PALETTE.green} fontSize={38} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">加法 · 几秒</text>
          <text x={1440} y={620} fill={MATH_PALETTE.coral} fontSize={38} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">乘法 · 大半天</text>
          <rect x={300} y={700} width={360} height={20} rx={10} fill="rgba(255,255,255,0.08)" />
          <rect x={300} y={700} width={360 * addP} height={20} rx={10} fill={MATH_PALETTE.green} />
          <rect x={1260} y={700} width={360} height={20} rx={10} fill="rgba(255,255,255,0.08)" />
          <rect x={1260} y={700} width={360 * mulP} height={20} rx={10} fill={MATH_PALETTE.coral} />
        </g>

        {/* ---- 阶段 6：×→+ 手绘弧线（保留） ---- */}
        <g opacity={arcOp * arcFade * cleanup}>
          <text x={760} y={520} fill="#f0523a" fontSize={130} textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">×</text>
          <path d={`M 830 520 Q 960 380 1090 520`} fill="none" stroke="#b7bcc6" strokeWidth={4} strokeLinecap="round"
            strokeDasharray={420} strokeDashoffset={420 * (1 - arcP)} opacity={arcP} />
          <text x={960} y={380} fill={MATH_PALETTE.amber} fontSize={60} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={interpolate(t, [25, 25.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>?</text>
          <text x={1160} y={520} fill="#8fd66f" fontSize={130} textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif" opacity={plusOp}>+</text>
        </g>

        {/* ---- 阶段 7：标题 ---- */}
        <g opacity={titleOp}>
          <text x={960} y={540} fill={MATH_PALETTE.text} fontSize={96} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif" letterSpacing="0.12em" style={{ filter: "drop-shadow(0 0 30px rgba(56,189,248,0.5))" }}>
            对数的故事
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
