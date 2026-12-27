import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";
import { Typewriter } from "../../components/math/Typewriter";

const F = 30;
const at = (sec: number) => sec * F;

/**
 * 01 章舞台：按叙事设计切换舞台（不是靠标题切换），舞台之间做短交叉淡入淡出。
 * 每个舞台内部元素出现后保留、连续演化；舞台切换由设计边界决定，边界对齐旁白句子。
 * 关键数字统一用 372 × 845 = 314,340（与原视频一致）。
 */
const STAGES = [
  { id: "modern", start: 0, end: 7.09 },          // 我们每天都在做乘法 / 输入两个数答案立刻出来
  { id: "manual", start: 7.09, end: 16.37 },      // 四百年前手算大半天 / 成千上万道
  { id: "question", start: 16.37, end: 24.0 },    // 开始问：能否把乘法变加法
  { id: "compare", start: 24.0, end: 29.27 },     // 举个例子：加法轻松、乘法痛苦
  { id: "arc", start: 29.27, end: 33.37 },        // 那么一个怎么变成另一个
  { id: "title", start: 33.37, end: 35.25 },      // 我们来一探究竟
] as const;

type StageId = (typeof STAGES)[number]["id"];

const XFADE = 0.45; // 舞台交叉淡入淡出秒数

export const Chapter01Scene: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / F;

  /** 舞台可见度：在 start 附近淡入、end 附近淡出，中间为 1。 */
  const stageOpacity = (id: StageId): number => {
    const st = STAGES.find((s) => s.id === id)!;
    const inOp = interpolate(t, [st.start, st.start + XFADE], [0, 1], {
      extrapolateLeft: "clamp", extrapolateRight: "clamp",
    });
    const outOp = interpolate(t, [st.end - XFADE, st.end], [1, 0], {
      extrapolateLeft: "clamp", extrapolateRight: "clamp",
    });
    return Math.min(inOp, outOp);
  };

  const stageT = (id: StageId) => {
    const st = STAGES.find((s) => s.id === id)!;
    return Math.max(0, t - st.start);
  };

  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      {/* ===== 舞台 1：现代乘法，中心直接得到答案（0–7.09s） ===== */}
      <div style={{ position: "absolute", inset: 0, opacity: stageOpacity("modern") }}>
        <ModernStage t={stageT("modern")} />
      </div>

      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {/* ===== 舞台 2：1614 手算竖式（7.09–16.37s） ===== */}
        <g opacity={stageOpacity("manual")}>
          <ManualStage t={stageT("manual")} />
        </g>

        {/* ===== 舞台 3：问号（16.37–24s） ===== */}
        <g opacity={stageOpacity("question")}>
          <QuestionStage t={stageT("question")} />
        </g>

        {/* ===== 舞台 4：加法 vs 乘法分屏（24–29.27s） ===== */}
        <g opacity={stageOpacity("compare")}>
          <CompareStage t={stageT("compare")} />
        </g>

        {/* ===== 舞台 5：×→+ 手绘弧线（29.27–33.37s） ===== */}
        <g opacity={stageOpacity("arc")}>
          <ArcStage t={stageT("arc")} />
        </g>

        {/* ===== 舞台 6：标题（33.37–35.25s） ===== */}
        <g opacity={stageOpacity("title")}>
          <text x={960} y={540} fill={MATH_PALETTE.text} fontSize={96} textAnchor="middle"
            fontFamily="Noto Sans CJK SC, sans-serif" letterSpacing="0.12em"
            style={{ filter: "drop-shadow(0 0 30px rgba(56,189,248,0.5))" }}>
            对数的故事
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/**
 * 舞台 1：中心一行演示 372 × 845 = 314,340。
 * 答案在字幕「答案立刻」发音时（≈4.30s）唰地跳出，用黄色；
 * 同时左上角出现青绿色 t = 0.01s（现代计算，对比舞台 2 的 1614 年单题 ~40s）。
 */
const RESULT_AT = 4.30;

const TYPE_TEXT = "372 × 845 = ";
const TYPE_START = 0.2;
// 打字速度对齐「输入两个数」发音：相对 0→1.234s（逗号静音起点），字符逐个出现。
const TYPE_END = 1.234;

const ModernStage: React.FC<{ t: number }> = ({ t }) => {
  const resultP = interpolate(t, [RESULT_AT, RESULT_AT + 0.22], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const progress = interpolate(t, [TYPE_START, TYPE_END], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* 整条算式居中：等宽槽位、rosewater 竖线光标 + Zed 长跳弹簧拖尾；答案在「答案立刻」跳出 */}
      <div style={{ position: "absolute", left: 0, top: 540 - 96 * 1.2 / 2 }}>
        <Typewriter
          text={TYPE_TEXT}
          progress={progress}
          cursor="line"
          cursorColor={MATH_PALETTE.rosewater}
          blinkHz={2}
          timeSec={t}
          trailMode="zed"
          trailStrength={1.0}
          typeStartSec={TYPE_START}
          typeEndSec={TYPE_END}
          trailFadeSec={0.3}
          fontSize={96}
          fontFamily="DejaVu Serif, serif"
          result="314,340"
          resultColor={MATH_PALETTE.amber}
          resultFontSize={110}
          resultOpacity={resultP}
        />
      </div>
      {/* 左上角计时：答案出现时同步画出 */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <text x={140} y={130} fill={MATH_PALETTE.emerald} fontSize={44} fontFamily="DejaVu Serif, serif" opacity={resultP}>
          t = 0.01s
        </text>
      </svg>
    </div>
  );
};

/** 舞台 2：1614 年手算竖式（372×845），时钟、t≈xh、逐行部分积、幽灵余像、N。 */
const ManualStage: React.FC<{ t: number }> = ({ t }) => {
  // 单道 372×845 手算约 40 秒；N 出现（字幕「成千上万道」）后累计时间 = 单题耗时 × N。
  const SINGLE_SEC = 40;
  const RESULT_AT_LOCAL = 4.91;   // 绝对 12.0s，结果出现
  const RESULT_DONE = 5.6;
  const N_START = 6.14;           // 绝对 13.23s，字幕「成千上万道」开始
  const N_END = 9.28;             // 舞台结束 16.37s
  const N_FADE_END = N_START + 0.2;
  const nOp = interpolate(t, [N_START, N_FADE_END], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // 淡入期间 N 固定为 1，完全可见后才开始计数，保证第一次看到的就是 N = 1
  const nProgress = Math.min(1, Math.max(0, (t - N_FADE_END) / (N_END - N_FADE_END)));
  const n = Math.max(1, Math.round(nProgress * 10000));
  const totalSec = t < N_FADE_END
    ? Math.min(1, Math.max(0, t / RESULT_DONE)) * SINGLE_SEC
    : SINGLE_SEC * n;
  // 时钟三针均由 totalSec 驱动，与左上角显示的时间严格一致
  const hourAngle = totalSec / (12 * 3600) * 360;
  const minuteAngle = totalSec / 3600 * 360;
  const secondAngle = totalSec / 60 * 360;
  const timeLabel = totalSec < 60
    ? `t ≈ ${Math.round(totalSec)} s`
    : totalSec < 3600
      ? `t ≈ ${(totalSec / 60).toFixed(1)} min`
      : `t ≈ ${(totalSec / 3600).toFixed(1)} h`;
  const partials = [1860, 1488, 2976]; // 372×5, 372×4, 372×8（逐位错位）
  const rightEdge = 1180;
  const topY = 300; // 整体上移，给底部结果和字幕留出间隙
  // 以部分积（中间那几行）为准：全竖式统一字号 52、统一基线网格。
  // 所有数字（372/845/部分积/结果）字号相同、基线等距，横线占一个网格行，
  // 这样「数字之间」「数字与横线之间」的边缘到边缘间距自然完全一致。
  const NUM_FONT = 52;
  // 以部分积为准：所有相邻行的**边缘到边缘**间距统一为 38px。
  // 数字字形上沿≈39、下沿=基线；含逗号的行（1,860 等）下沿=基线+5。
  const GAP = 38;
  const ASC = 39;   // 数字字形上沿
  const DESC = 5;   // 逗号下沿
  const b0 = topY;                          // 372 基线（字形底=基线）
  const b1 = b0 + GAP + ASC;                // 845 基线
  const underlineY = b1 + GAP;              // 第一条横线（845 底与 1,860 顶之间）
  const p0 = underlineY + GAP + ASC;        // 1,860 基线
  const partialY = (i: number) => p0 + i * (ASC + DESC + GAP);
  const underline2Y = partialY(partials.length - 1) + DESC + GAP;
  const resultY = underline2Y + GAP + ASC;  // 最终结果基线

  const resultOp = interpolate(t, [RESULT_AT_LOCAL, RESULT_DONE], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // 幽灵余像：与参考视频一致，结果完成后才出现向右上角层叠的「同一道乘法」淡影
  const ghostOp = interpolate(t, [N_START, N_START + 1.0], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 横线宽度按实际内容算：DejaVu Serif 数字≈0.636em、逗号≈0.318em、×≈0.68em
  const charW = (ch: string) => NUM_FONT * (ch === "," ? 0.318 : ch === "×" ? 0.68 : 0.636);
  const rowLeft = (s: string, right: number) => right - [...s].reduce((w, c) => w + charW(c), 0);
  const mulXRight = rightEdge - 120;
  const upperLeft = Math.min(rowLeft("372", rightEdge), rowLeft("845", rightEdge), rowLeft("×", mulXRight)) - 20;
  const partialLeft = Math.min(...partials.map((v, i) => rowLeft(v.toLocaleString("en-US"), rightEdge - i * 36)));
  const lowerLeft = Math.min(partialLeft, rowLeft("314,340", rightEdge)) - 20;

  /** 完整的竖式（同一道 372×845），既用于主画面，也用于幽灵余像 */
  const stack = (ghost: boolean) => (
    <g>
      <text x={rightEdge} y={b0} fill={ghost ? MATH_PALETTE.muted : MATH_PALETTE.text} fontSize={NUM_FONT} textAnchor="end" fontFamily="DejaVu Serif, serif">372</text>
      <text x={rightEdge} y={b1} fill={ghost ? MATH_PALETTE.muted : MATH_PALETTE.text} fontSize={NUM_FONT} textAnchor="end" fontFamily="DejaVu Serif, serif">845</text>
      <text x={rightEdge - 120} y={b1} fill={ghost ? MATH_PALETTE.muted : MATH_PALETTE.text} fontSize={NUM_FONT} textAnchor="end" fontFamily="DejaVu Serif, serif">×</text>
      <line x1={upperLeft} y1={underlineY} x2={rightEdge + 10} y2={underlineY} stroke={MATH_PALETTE.muted} strokeWidth={3} />
      {partials.map((v, i) => (
        <text key={i} x={rightEdge - i * 36} y={partialY(i)} fill={ghost ? MATH_PALETTE.muted : MATH_PALETTE.text}
          fontSize={NUM_FONT} textAnchor="end" fontFamily="DejaVu Serif, serif"
          opacity={ghost ? 1 : interpolate(t, [0.8 + i * 0.9, 1.5 + i * 0.9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
          {v.toLocaleString("en-US")}
        </text>
      ))}
      <line x1={lowerLeft} y1={underline2Y} x2={rightEdge + 10}
        y2={underline2Y} stroke={MATH_PALETTE.muted} strokeWidth={3}
        opacity={ghost ? 1 : interpolate(t, [RESULT_AT_LOCAL - 0.7, RESULT_AT_LOCAL - 0.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <text x={rightEdge} y={resultY} fill={ghost ? MATH_PALETTE.muted : MATH_PALETTE.amber}
        fontSize={NUM_FONT} textAnchor="end" fontFamily="DejaVu Serif, serif"
        opacity={ghost ? 1 : resultOp}>
        314,340
      </text>
    </g>
  );

  return (
    <g>
      <text x={1780} y={130} fill={MATH_PALETTE.amber} fontSize={44} textAnchor="end" fontFamily="DejaVu Serif, serif">1614</text>
      <text x={140} y={130} fill={MATH_PALETTE.emerald} fontSize={40} fontFamily="DejaVu Serif, serif">{timeLabel}</text>
      <g transform="translate(1740 250)" stroke="#b7bcc6" fill="none">
        <circle r={70} strokeWidth={3} />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = i / 12 * Math.PI * 2;
          return <line key={i} x1={Math.sin(a) * 56} y1={-Math.cos(a) * 56} x2={Math.sin(a) * 66} y2={-Math.cos(a) * 66} strokeWidth={2} />;
        })}
        {/* 三针均由 totalSec 驱动：秒针(60s/圈)、分针(60min/圈)、时针(12h/圈) */}
        <line x1={0} y1={0} x2={Math.sin(hourAngle * Math.PI / 180) * 34} y2={-Math.cos(hourAngle * Math.PI / 180) * 34} strokeWidth={5} strokeLinecap="round" />
        <line x1={0} y1={0} x2={Math.sin(minuteAngle * Math.PI / 180) * 48} y2={-Math.cos(minuteAngle * Math.PI / 180) * 48} strokeWidth={3} strokeLinecap="round" />
        <line x1={0} y1={0} x2={Math.sin(secondAngle * Math.PI / 180) * 54} y2={-Math.cos(secondAngle * Math.PI / 180) * 54} stroke="#86efac" strokeWidth={2} strokeLinecap="round" />
        <circle r={4} fill="#b7bcc6" />
      </g>
      {/* 幽灵余像：结果完成后，同一道乘法向右上层叠，表示重复了成千上万道 */}
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i} opacity={ghostOp * (0.04 + i * 0.012)} transform={`translate(${36 * (i + 1)} ${-26 * (i + 1)})`}>
          {stack(true)}
        </g>
      ))}
      {/* 主竖式 */}
      {stack(false)}
      {/* N 计数：字幕「成千上万道」开始才出现 */}
      <text x={140} y={980} fill={MATH_PALETTE.cyan} fontSize={34} fontFamily="DejaVu Serif, serif" opacity={nOp}>
        N = {n.toLocaleString("en-US")}
      </text>
    </g>
  );
};

const QuestionStage: React.FC<{ t: number }> = ({ t }) => {
  const op = interpolate(t, [0.4, 1.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <g opacity={op}>
      <text x={960} y={420} fill={MATH_PALETTE.amber} fontSize={110} textAnchor="middle" fontFamily="DejaVu Serif, serif">?</text>
      <text x={960} y={520} fill={MATH_PALETTE.text} fontSize={46} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">
        乘法 <tspan fill={MATH_PALETTE.amber}>→</tspan> 加法？
      </text>
    </g>
  );
};

const CompareStage: React.FC<{ t: number }> = ({ t }) => {
  const op = interpolate(t, [0.3, 1.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const addP = interpolate(t, [0.8, 2.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const mulP = interpolate(t, [1.2, 4.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <g opacity={op}>
      <line x1={960} y1={560} x2={960} y2={820} stroke="rgba(255,255,255,0.15)" strokeWidth={2} />
      <text x={480} y={620} fill={MATH_PALETTE.green} fontSize={38} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">加法 · 几秒</text>
      <text x={1440} y={620} fill={MATH_PALETTE.coral} fontSize={38} textAnchor="middle" fontFamily="Noto Sans CJK SC, sans-serif">乘法 · 大半天</text>
      <rect x={300} y={700} width={360} height={20} rx={10} fill="rgba(255,255,255,0.08)" />
      <rect x={300} y={700} width={360 * addP} height={20} rx={10} fill={MATH_PALETTE.green} />
      <rect x={1260} y={700} width={360} height={20} rx={10} fill="rgba(255,255,255,0.08)" />
      <rect x={1260} y={700} width={360 * mulP} height={20} rx={10} fill={MATH_PALETTE.coral} />
    </g>
  );
};

const ArcStage: React.FC<{ t: number }> = ({ t }) => {
  const op = interpolate(t, [0.15, 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const arcP = interpolate(t, [0.2, 2.0], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const plusOp = interpolate(t, [1.9, 2.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 箭头始终贴合 dash 揭示的曲线前端：按弧长采样 Q 曲线，与 strokeDashoffset 用同一进度
  const P0 = { x: 830, y: 520 }, P1 = { x: 960, y: 380 }, P2 = { x: 1090, y: 520 };
  const bez = (s: number) => ({
    x: (1 - s) ** 2 * P0.x + 2 * (1 - s) * s * P1.x + s ** 2 * P2.x,
    y: (1 - s) ** 2 * P0.y + 2 * (1 - s) * s * P1.y + s ** 2 * P2.y,
  });
  const SAMPLES = 100;
  const pts = Array.from({ length: SAMPLES + 1 }, (_, i) => bez(i / SAMPLES));
  const cum = [0];
  for (let i = 1; i <= SAMPLES; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const totalLen = cum[SAMPLES];
  const targetLen = arcP * totalLen;
  let seg = 1;
  while (seg < SAMPLES && cum[seg] < targetLen) seg++;
  const segLen = cum[seg] - cum[seg - 1] || 1;
  const frac = (targetLen - cum[seg - 1]) / segLen;
  const tipX = pts[seg - 1].x + (pts[seg].x - pts[seg - 1].x) * frac;
  const tipY = pts[seg - 1].y + (pts[seg].y - pts[seg - 1].y) * frac;
  const dx = pts[seg].x - pts[seg - 1].x;
  const dy = pts[seg].y - pts[seg - 1].y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const head = 22, spread = 0.5;
  const backX = tipX - ux * head, backY = tipY - uy * head;
  const wing1X = backX + uy * head * spread, wing1Y = backY - ux * head * spread;
  const wing2X = backX - uy * head * spread, wing2Y = backY + ux * head * spread;

  return (
    <g opacity={op}>
      <text x={760} y={520} fill="#f0523a" fontSize={130} textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif">×</text>
      <path d="M 830 520 Q 960 380 1090 520" fill="none" stroke="#b7bcc6" strokeWidth={4} strokeLinecap="round"
        strokeDasharray={totalLen} strokeDashoffset={totalLen * (1 - arcP)} opacity={arcP > 0 ? 1 : 0} />
      {/* 带箭头的曲线从一开始就在射向 +，箭头随弧线前端推进 */}
      <path d={`M ${wing1X} ${wing1Y} L ${tipX} ${tipY} L ${wing2X} ${wing2Y}`}
        fill="none" stroke="#b7bcc6" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"
        opacity={arcP > 0 ? 1 : 0} />
      <text x={960} y={380} fill={MATH_PALETTE.amber} fontSize={60} textAnchor="middle" fontFamily="DejaVu Serif, serif"
        opacity={interpolate(t, [1.4, 2.0], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>?</text>
      <text x={1160} y={520} fill="#8fd66f" fontSize={130} textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif" opacity={plusOp}>+</text>
    </g>
  );
};
