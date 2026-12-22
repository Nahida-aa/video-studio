import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Formula } from "../../components/math/Formula";
import { JumpArc } from "../../components/math/JumpArc";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";
import type { Beat, BeatKind } from "./beats";

/** 每个 beat 内部把 frame 当作从 0 开始；时长由外层 Series.Sequence 给定。 */
type SceneProps = { beat: Beat; durationInFrames: number };

const fade = (frame: number, n: number) =>
  interpolate(frame, [0, n], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

const Card: React.FC<{
  x: number;
  y: number;
  value: string | number;
  color?: string;
  scale?: number;
  opacity?: number;
  highlight?: string;
}> = ({ x, y, value, color = MATH_PALETTE.text, scale = 1, opacity = 1, highlight }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
    {highlight && (
      <circle r={58} fill="none" stroke={highlight} strokeWidth={3} opacity={0.9} />
    )}
    <text
      fill={color}
      fontSize={62}
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily="DejaVu Serif, Georgia, serif"
      style={{ filter: "drop-shadow(0 0 12px rgba(255,255,255,0.25))" }}
    >
      {value}
    </text>
  </g>
);

const Caption: React.FC<{ text: string; frame: number; total: number }> = ({
  text,
  frame,
  total,
}) => {
  const op = Math.min(fade(frame, 10), interpolate(frame, [total - 10, total - 1], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  }));
  return (
    <div
      style={{
        position: "absolute",
        bottom: 48,
        width: "100%",
        display: "flex",
        justifyContent: "center",
        opacity: op,
      }}
    >
      <div
        style={{
          background: "transparent",
          padding: "12px 28px",
          fontSize: 30,
          color: MATH_PALETTE.text,
          fontFamily: "Noto Sans CJK SC, Inter, sans-serif",
          maxWidth: "84%",
          textAlign: "center",
          textShadow: "0 2px 12px rgba(0,0,0,0.9), 0 0 4px rgba(0,0,0,0.9)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** 01-a 竖式结果跳出 */
const MulFormula: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const op = fade(frame, 18);
  const resultOp = interpolate(frame, [30, 48], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
        <div style={{ opacity: op }}>
          <Formula tex="48{,}392 \times 79{,}416" fontSize={84} />
        </div>
        <div style={{ opacity: resultOp, transform: `translateY(${(1 - resultOp) * 20}px)` }}>
          <Formula tex="=\, 3{,}843{,}099{,}072" fontSize={72} color={MATH_PALETTE.green} glow="rgba(134,239,172,0.3)" />
        </div>
      </AbsoluteFill>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

/** 01-b 年份倒拨 + 手算竖式（逐位乘、逐行错位相加） */
const HandCalc: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const year = Math.round(interpolate(frame, [0, durationInFrames], [2026, 1620], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  }));

  // 被乘数 48392，逐位部分积（乘数 79416 的每一位，从个位起）
  const partials = [290352, 48392, 193568, 435528, 338744];
  const rightEdge = 1180; // 所有数字右对齐到这条竖线
  const topY = 300;
  const lineH = 92;
  const underlineY = topY + 2 * lineH + 8;

  return (
    <AbsoluteFill>
      <MathGrid />
      <div style={{ position: "absolute", top: 90, width: "100%", textAlign: "center", fontSize: 34, color: MATH_PALETTE.coral, fontFamily: "DejaVu Serif, serif" }}>
        {year}
      </div>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* 被乘数 / 乘数，右对齐；乘号放在乘数左侧 */}
        <text x={rightEdge} y={topY} fill={MATH_PALETTE.text} fontSize={68} textAnchor="end" fontFamily="DejaVu Serif, serif">48,392</text>
        <text x={rightEdge} y={topY + lineH} fill={MATH_PALETTE.text} fontSize={68} textAnchor="end" fontFamily="DejaVu Serif, serif">79,416</text>
        <text x={rightEdge - 470} y={topY + lineH} fill={MATH_PALETTE.cyan} fontSize={68} textAnchor="end" fontFamily="DejaVu Serif, serif">×</text>
        {/* 第一条横线 */}
        <line x1={rightEdge - 520} y1={underlineY} x2={rightEdge + 10} y2={underlineY} stroke={MATH_PALETTE.muted} strokeWidth={3} />
        {/* 逐行部分积，每行随乘数位向右错一位 */}
        {partials.map((v, i) => {
          const op = fade(frame, 40 + i * 18);
          return (
            <text
              key={i}
              x={rightEdge - i * 34}
              y={underlineY + lineH * (i + 1)}
              fill={MATH_PALETTE.amber}
              fontSize={56}
              textAnchor="end"
              fontFamily="DejaVu Serif, serif"
              opacity={op}
            >
              {v.toLocaleString("en-US")}
            </text>
          );
        })}
        {/* 第二条横线 + 最终结果 */}
        <line
          x1={rightEdge - 520}
          y1={underlineY + lineH * (partials.length + 1) + 6}
          x2={rightEdge + 10}
          y2={underlineY + lineH * (partials.length + 1) + 6}
          stroke={MATH_PALETTE.muted}
          strokeWidth={3}
          opacity={fade(frame, 40 + partials.length * 18)}
        />
        <text
          x={rightEdge}
          y={underlineY + lineH * (partials.length + 2) + 6}
          fill={MATH_PALETTE.green}
          fontSize={68}
          textAnchor="end"
          fontFamily="DejaVu Serif, serif"
          opacity={fade(frame, 55 + partials.length * 18)}
        >
          3,843,099,072
        </text>
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

/** 01-c 纸堆越堆越高 + 计数器 */
const PaperPile: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const count = Math.floor(interpolate(frame, [10, durationInFrames - 10], [1, 12], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  }));
  return (
    <AbsoluteFill>
      <MathGrid />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: count }).map((_, i) => (
          <rect key={i} x={760 + (i % 3) * 8} y={820 - i * 24} width={400} height={20} rx={3}
            fill="rgba(248,250,252,0.08)" stroke="rgba(248,250,252,0.28)" strokeWidth={1.5} />
        ))}
        <text x={1300} y={420} fill={MATH_PALETTE.coral} fontSize={64} textAnchor="middle" fontFamily="DejaVu Serif, serif">
          ×{count * 100}
        </text>
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

/** 01-d 问号 + 乘法→加法 */
const Question: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const blink = 0.6 + 0.4 * Math.sin(frame / 8);
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 24 }}>
        <div style={{ fontSize: 120, color: MATH_PALETTE.amber, opacity: fade(frame, 16), fontFamily: "DejaVu Serif, serif" }}>?</div>
        <div style={{ fontSize: 52, color: MATH_PALETTE.text, opacity: fade(frame, 28), fontFamily: "Noto Sans CJK SC, sans-serif" }}>
          乘法 <span style={{ color: MATH_PALETTE.amber }}>→</span> 加法？
        </div>
      </AbsoluteFill>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

/** 01-e 左右分屏对比 */
const SplitCompare: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const addP = spring({ frame, fps: 30, config: { damping: 18 } });
  const mulP = interpolate(frame, [30, durationInFrames - 10], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill>
      <MathGrid />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <line x1={960} y1={200} x2={960} y2={880} stroke="rgba(255,255,255,0.12)" strokeWidth={2} />
        <text x={480} y={300} fill={MATH_PALETTE.green} fontSize={40} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">加法</text>
        <text x={1440} y={300} fill={MATH_PALETTE.coral} fontSize={40} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">乘法</text>
        <text x={480} y={440} fill={MATH_PALETTE.text} fontSize={48} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={addP}>
          +  +  +  +
        </text>
        <text x={1440} y={440} fill={MATH_PALETTE.text} fontSize={44} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={mulP}>
          ×  ×  ×  ×
        </text>
        <rect x={300} y={560} width={360} height={24} rx={12} fill="rgba(255,255,255,0.08)" />
        <rect x={300} y={560} width={360 * addP} height={24} rx={12} fill={MATH_PALETTE.green} />
        <rect x={1260} y={560} width={360} height={24} rx={12} fill="rgba(255,255,255,0.08)" />
        <rect x={1260} y={560} width={360 * mulP} height={24} rx={12} fill={MATH_PALETTE.coral} />
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

/**
 * 01-f × 引向 +，卡住冒问号（参考原视频 19s 的手绘弧线动画）：
 * 红色 × 先出现 → 灰色弧线从 × 向 + 画出 → 顶点冒出橙色 ? → 绿色 + 出现 → 底部示例对照。
 */
const MulToAddArrow: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const total = durationInFrames;
  const mulOp = fade(frame, 12);
  const arcP = interpolate(frame, [18, total * 0.6], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const qOp = interpolate(frame, [total * 0.45, total * 0.6], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const plusOp = interpolate(frame, [total * 0.55, total * 0.7], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const exOp = interpolate(frame, [total * 0.72, total * 0.9], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

  const cx = 760;   // × 中心
  const plusX = 1160;
  const y = 520;    // 符号所在行
  const apexY = 380;
  const mx = (cx + plusX) / 2;
  // 手绘感：二次贝塞尔，从左端画到右端
  const d = `M ${cx + 70} ${y} Q ${mx} ${apexY - 90} ${plusX - 70} ${y}`;
  const approxLen = Math.hypot(plusX - cx - 140, 110) * 1.25;

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* 红色 × */}
        <text x={cx} y={y} fill="#f0523a" fontSize={140} textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif" opacity={mulOp}>×</text>
        {/* 灰色手绘弧线，随进度画出 */}
        <path d={d} fill="none" stroke="#b7bcc6" strokeWidth={4} strokeLinecap="round"
          strokeDasharray={approxLen} strokeDashoffset={approxLen * (1 - arcP)} opacity={arcP} />
        {/* 顶点问号 */}
        <text x={mx} y={apexY} fill={MATH_PALETTE.amber} fontSize={64} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={qOp}>?</text>
        {/* 绿色 + */}
        <text x={plusX} y={y} fill="#8fd66f" fontSize={140} textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif" opacity={plusOp}>+</text>
        {/* 底部示例对照 */}
        <text x={cx} y={y + 140} fill="#f0523a" fontSize={40} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={exOp}>48 × 37 = ? ✗</text>
        <text x={plusX} y={y + 140} fill="#8fd66f" fontSize={40} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={exOp}>48 + 37 = 85 ✓</text>
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

/** 01-g 标题轮廓点亮 */
const TitleReveal: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const op = fade(frame, 20);
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ fontSize: 96, color: MATH_PALETTE.text, opacity: op, fontFamily: "Noto Sans CJK SC, sans-serif", letterSpacing: "0.12em", textShadow: "0 0 30px rgba(56,189,248,0.5)" }}>
          对数的故事
        </div>
      </AbsoluteFill>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

const POWERS = [
  { val: 2, exp: 1 }, { val: 4, exp: 2 }, { val: 8, exp: 3 },
  { val: 16, exp: 4 }, { val: 32, exp: 5 }, { val: 64, exp: 6 },
];
const XS = POWERS.map((_, i) => 290 + i * 268);
const TOP_Y = 420;
const BOT_Y = 590;

/** 02-a 空桌面 + 只有卡片 2（×2 印章留到 02-b 第一道弧线出现时） */
const PowersIntro: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const op = fade(frame, 16);
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <Card x={XS[0]} y={TOP_Y} value={2} opacity={op} />
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

/** 02-b 从 2 出发 ×2 盖章，卡片依次滑入 */
const PowersGrow: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {POWERS.map((p, i) => {
          if (i === 0) return <Card key={p.val} x={XS[0]} y={TOP_Y} value={p.val} />;
          const t = spring({ frame: frame - (i - 1) * 18, fps: 30, config: { damping: 16 } });
          return (
            <g key={p.val}>
              <Card x={XS[i]} y={TOP_Y} value={p.val} opacity={t} scale={0.6 + 0.4 * t} />
              <g opacity={t}>
                <JumpArc x1={XS[i - 1] + 40} x2={XS[i] - 40} y={TOP_Y - 70} arcHeight={60} label="×2" color={MATH_PALETTE.amber} progress={t} />
              </g>
            </g>
          );
        })}
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

/** 02-c 对齐 + 横线；02-d 下垂小尺写 1..6；02-e/f 翻面；02-g 拉远两行 */
const PowersGeneric: React.FC<SceneProps & { mode: "align" | "count" | "flip-a" | "flip-b" | "full" }> = ({ beat, durationInFrames, mode }) => {
  const frame = useCurrentFrame();
  const lineOp = mode === "align" ? fade(frame, 20) : 1;
  // 计数依次出现且保留：02-d 写 1；02-e 写 2、3；02-f 写 4、5、6（2、3 仍在）。
  // 每个 beat 内新出现的按卡片逐个错开，避免「先 2、3 再 4、5、6」成组跳出。
  const revealIdx: number[] =
    mode === "count" ? [0] :
    mode === "flip-a" ? [0, 1, 2] :
    mode === "flip-b" ? [0, 1, 2, 3, 4, 5] :
    mode === "full" ? [0, 1, 2, 3, 4, 5] : [];
  const newIdx: number[] =
    mode === "count" ? [0] :
    mode === "flip-a" ? [1, 2] :
    mode === "flip-b" ? [3, 4, 5] :
    mode === "full" ? [0, 1, 2, 3, 4, 5] : [];
  const flipTarget = mode === "flip-a" ? [1, 2] : mode === "flip-b" ? [3, 4, 5] : [];
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {lineOp > 0 && <line x1={180} y1={TOP_Y + 60} x2={1740} y2={TOP_Y + 60} stroke="rgba(255,255,255,0.35)" strokeWidth={3} />}
        {POWERS.map((p, i) => {
          const flipped = flipTarget.includes(i);
          const newOrder = newIdx.indexOf(i);
          const countOpacity = revealIdx.indexOf(i) < 0
            ? 0
            : newOrder < 0
              ? 1 // 之前已出现的计数保持显示
              : fade(frame, 12 + newOrder * 20);
          return (
            <g key={p.val}>
              <Card x={XS[i]} y={TOP_Y} value={p.val} />
              {flipped && (
                <text x={XS[i]} y={TOP_Y - 80} fill={MATH_PALETTE.cyan} fontSize={30} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={countOpacity}>
                  {"2×".repeat(p.exp - 1) + "2"}
                </text>
              )}
              <text x={XS[i]} y={BOT_Y} fill={flipped ? MATH_PALETTE.green : MATH_PALETTE.amber} fontSize={50} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={countOpacity}>
                {p.exp}
              </text>
            </g>
          );
        })}
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

/** 03 复用幂表布局，按 beat 高亮不同元素 */
const PickPair: React.FC<SceneProps> = ({ beat, durationInFrames }) => (
  <PowersGeneric beat={beat} durationInFrames={durationInFrames} mode="full" />
);

const MergePair: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {POWERS.map((p, i) => (
          <Card key={p.val} x={XS[i]} y={TOP_Y} value={p.val} opacity={p.val === 4 || p.val === 8 ? 1 : 0.3} highlight={p.val === 4 || p.val === 8 ? MATH_PALETTE.cyan : undefined} />
        ))}
        <text x={960} y={TOP_Y} fill={MATH_PALETTE.amber} fontSize={80} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={fade(frame, 30)}>×</text>
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

const ResultDrop: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const drop = interpolate(frame, [10, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {POWERS.map((p, i) => <Card key={p.val} x={XS[i]} y={TOP_Y} value={p.val} opacity={p.val === 32 ? 0.35 : 0.7} />)}
        <Card x={XS[4]} y={TOP_Y} value={32} scale={1.3} opacity={drop} highlight={MATH_PALETTE.green} />
        <text x={960} y={200} fill={MATH_PALETTE.green} fontSize={48} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={fade(frame, 40)}>4 × 8 = 32</text>
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

const FocusCounts: React.FC<SceneProps> = ({ beat, durationInFrames }) => (
  <PowersGeneric beat={beat} durationInFrames={durationInFrames} mode="full" />
);

const CountsMerge: React.FC<SceneProps & { sum?: boolean }> = ({ beat, durationInFrames, sum }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <Card x={XS[1]} y={BOT_Y} value={2} highlight={MATH_PALETTE.cyan} />
        <Card x={XS[2]} y={BOT_Y} value={3} highlight={MATH_PALETTE.cyan} />
        <text x={960} y={BOT_Y} fill={MATH_PALETTE.amber} fontSize={72} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={fade(frame, 20)}>+</text>
        {sum && (
          <text x={960} y={780} fill={MATH_PALETTE.green} fontSize={90} textAnchor="middle" fontFamily="DejaVu Serif, serif" opacity={fade(frame, 30)}>= 5</text>
        )}
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

const VerticalLink: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <Card x={XS[4]} y={TOP_Y} value={32} opacity={0.6} />
        <Card x={XS[4]} y={BOT_Y} value={5} highlight={MATH_PALETTE.green} />
        <line x1={XS[4]} y1={TOP_Y + 60} x2={XS[4]} y2={BOT_Y - 60} stroke={MATH_PALETTE.green} strokeWidth={3} strokeDasharray="10 10" opacity={fade(frame, 20)} />
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

const TwoPaths: React.FC<SceneProps> = ({ beat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const op = fade(frame, 24);
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <g opacity={op}>
          <text x={960} y={420} fill={MATH_PALETTE.cyan} fontSize={64} textAnchor="middle" fontFamily="DejaVu Serif, serif">上排 4 × 8 = 32</text>
          <text x={960} y={640} fill={MATH_PALETTE.amber} fontSize={64} textAnchor="middle" fontFamily="DejaVu Serif, serif">下排 2 + 3 = 5</text>
          <text x={960} y={820} fill={MATH_PALETTE.green} fontSize={140} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">✓</text>
        </g>
      </svg>
      <Caption text={beat.caption} frame={frame} total={durationInFrames} />
    </AbsoluteFill>
  );
};

const RENDERERS: Record<BeatKind, React.FC<SceneProps>> = {
  "mul-formula": MulFormula,
  "hand-calc": HandCalc,
  "paper-pile": PaperPile,
  "question": Question,
  "split-compare": SplitCompare,
  "mul-to-add-arrow": MulToAddArrow,
  "title-reveal": TitleReveal,
  "powers-intro": PowersIntro,
  "powers-grow": PowersGrow,
  "powers-align": (p) => <PowersGeneric {...p} mode="align" />,
  "powers-count": (p) => <PowersGeneric {...p} mode="count" />,
  "card-flip": (p) => <PowersGeneric {...p} mode={p.beat.id === "02-e" ? "flip-a" : "flip-b"} />,
  "powers-full": (p) => <PowersGeneric {...p} mode="full" />,
  "pick-pair": PickPair,
  "merge-pair": MergePair,
  "result-drop": ResultDrop,
  "focus-counts": FocusCounts,
  "counts-merge": (p) => <CountsMerge {...p} sum={p.beat.id === "03-f"} />,
  "sum-to-count": VerticalLink,
  "vertical-link": VerticalLink,
  "two-paths": TwoPaths,
};

export const BeatScene: React.FC<SceneProps> = (props) => {
  const Renderer = RENDERERS[props.beat.kind];
  return <Renderer {...props} />;
};
