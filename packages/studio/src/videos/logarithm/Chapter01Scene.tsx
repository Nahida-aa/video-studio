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
  { id: "modern", start: 0, end: 5.59 },          // 我们一直在做乘法 / 输入两个数答案就显示出来
  { id: "manual", start: 5.59, end: 15.67 },      // 四百年前手算大半天 / 成千上万道
  { id: "bridge", start: 15.67, end: 34.81 },     // 同一个 ×→+ 基础画面：问号 → 进度条对比 → 箭头卡住
  { id: "title", start: 34.81, end: 36.53 },      // 我们来一探究竟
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
        {/* ===== 舞台 2：1614 手算竖式（5.59–15.67s） ===== */}
        <g opacity={stageOpacity("manual")}>
          <ManualStage t={stageT("manual")} />
        </g>

        {/* ===== 舞台 3：×→+ 连续基础画面（15.67–34.81s） ===== */}
        <g opacity={stageOpacity("bridge")}>
          <BridgeStage t={stageT("bridge")} />
        </g>

        {/* ===== 舞台 4：标题（34.81–36.53s） ===== */}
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
 * 答案在字幕「答案就显示出来了」发音时（≈3.35s）唰地跳出，用黄色；
 * 同时左上角出现青绿色 t = 0.01s（现代计算，对比舞台 2 的 1614 年单题 ~40s）。
 */
const RESULT_AT = 3.35;

const TYPE_TEXT = "372 × 845 = ";
const TYPE_START = 0.5;
// 打字对齐「输入两个数」（2.04s 起）逐个出现。
const TYPE_END = 2.4;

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
  const RESULT_AT_LOCAL = 4.96;   // 绝对 10.79s，结果出现
  const RESULT_DONE = 5.65;
  const N_START = 6.19;           // 绝对 12.02s，字幕「成千上万道」开始
  const N_END = 10.08;            // 舞台结束 15.91s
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

/**
 * 连续基础画面：左栏 ×、右栏 +，一条弧线箭头从左引向右。
 * 三个阶段在同一画布叠加，不切舞台：
 *   0–9.15s「问号」：纸堆升起问号 + 中央「乘法 → 加法？」闪烁；
 *   9.15–15.66s「对比」：进度条画到对应符号下面（+ 瞬间走完，× 慢慢挪）；
 *   15.66–19.14s「卡住」：箭头走到一半停住，前端冒出问号。
 */
const BridgeStage: React.FC<{ t: number }> = ({ t }) => {
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const prog = (a: number, b: number) => interpolate(t, [a, b], [0, 1], clamp);
  const qOut = 1 - prog(8.6, 9.15);
  const cIn = prog(9.15, 9.7), cOut = 1 - prog(15.1, 15.66);
  const compOp = cIn * cOut;
  const arcStageP = prog(15.66, 16.5);

  // 基础弧线：起于 × 右缘、落于 + 左缘，控制点抬高形成舒展的弧
  const P0 = { x: 660, y: 430 }, P1 = { x: 960, y: 250 }, P2 = { x: 1260, y: 430 };
  const bez = (s: number) => ({
    x: (1 - s) ** 2 * P0.x + 2 * (1 - s) * s * P1.x + s ** 2 * P2.x,
    y: (1 - s) ** 2 * P0.y + 2 * (1 - s) * s * P1.y + s ** 2 * P2.y,
  });
  // 问号阶段箭头来回闪烁；对比阶段停在半途；最后走到一半卡住
  const flicker = 0.42 + 0.1 * Math.sin(t * 5.5);
  const arcP = Math.min(0.52, flicker + arcStageP * (0.52 - flicker));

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
  const frac = (targetLen - cum[seg - 1]) / (cum[seg] - cum[seg - 1] || 1);
  const tipX = pts[seg - 1].x + (pts[seg].x - pts[seg - 1].x) * frac;
  const tipY = pts[seg - 1].y + (pts[seg].y - pts[seg - 1].y) * frac;
  const dx = pts[seg].x - pts[seg - 1].x, dy = pts[seg].y - pts[seg - 1].y;
  const dlen = Math.hypot(dx, dy) || 1;
  const ux = dx / dlen, uy = dy / dlen;
  const head = 22, spread = 0.5;
  const wing1X = tipX - ux * head + uy * head * spread;
  const wing1Y = tipY - uy * head - ux * head * spread;
  const wing2X = tipX - ux * head - uy * head * spread;
  const wing2Y = tipY - uy * head + ux * head * spread;

  // 对比进度条：+ 下瞬间走完，× 下慢慢挪
  const addP = prog(9.5, 10.6);
  const mulP = prog(9.8, 15.4);
  // 卡住的问号在箭头前端弹出
  const stuckQ = prog(16.4, 16.9);

  return (
    <g opacity={prog(0, 0.6) * (1 - prog(18.7, 19.14))}>
      {/* 基础：左右两个符号 + 弧线箭头（箭头从一开始就能看见） */}
      <text x={560} y={430} fill="#f0523a" fontSize={150} textAnchor="middle" dominantBaseline="central"
        fontFamily="DejaVu Serif, serif">×</text>
      <text x={1360} y={430} fill="#8fd66f" fontSize={150} textAnchor="middle" dominantBaseline="central"
        fontFamily="DejaVu Serif, serif">+</text>
      <path d="M 660 430 Q 960 250 1260 430" fill="none" stroke="#b7bcc6" strokeWidth={4} strokeLinecap="round"
        strokeDasharray={totalLen} strokeDashoffset={totalLen * (1 - arcP)} />
      <path d={`M ${wing1X} ${wing1Y} L ${tipX} ${tipY} L ${wing2X} ${wing2Y}`}
        fill="none" stroke="#b7bcc6" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />

      {/* 阶段 A：纸堆上方升起问号，中央浮出「乘法 → 加法？」，箭头来回闪烁 */}
      <g opacity={qOut}>
        <g opacity={prog(0.2, 0.8)}>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={860 - i * 10} y={776 - i * 22} width={200 + i * 20} height={20} rx={3}
              fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.22)" strokeWidth={1} />
          ))}
        </g>
        <text x={960} y={780 - 450 * prog(0.3, 1.6)} fill={MATH_PALETTE.amber} fontSize={110}
          textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
          opacity={prog(0.3, 1.1)}>?</text>
        <text x={960} y={170} fill={MATH_PALETTE.text} fontSize={52} textAnchor="middle"
          fontFamily="Noto Sans CJK SC, sans-serif" opacity={prog(1.0, 1.8)}>
          乘法 <tspan fill={MATH_PALETTE.amber} opacity={0.55 + 0.45 * Math.sin(t * 6)}>→</tspan> 加法？
        </text>
      </g>

      {/* 阶段 B：进度条画在对应符号下面，配简短竖式行数对比 */}
      <g opacity={compOp}>
        <text x={1360} y={610} fill={MATH_PALETTE.green} fontSize={32} textAnchor="middle"
          fontFamily="Noto Sans CJK SC, sans-serif">加法 · 几秒</text>
        <rect x={1220} y={640} width={280} height={18} rx={9} fill="rgba(255,255,255,0.08)" />
        <rect x={1220} y={640} width={280 * addP} height={18} rx={9} fill={MATH_PALETTE.green} />
        <text x={1360} y={726} fill={MATH_PALETTE.green} fontSize={34} textAnchor="middle"
          fontFamily="DejaVu Serif, serif" opacity={addP}>372 + 845 = 1,217</text>

        <text x={560} y={610} fill={MATH_PALETTE.coral} fontSize={32} textAnchor="middle"
          fontFamily="Noto Sans CJK SC, sans-serif">乘法 · 大半天</text>
        <rect x={420} y={640} width={280} height={18} rx={9} fill="rgba(255,255,255,0.08)" />
        <rect x={420} y={640} width={280 * mulP} height={18} rx={9} fill={MATH_PALETTE.coral} />
        {["1,860", "1,488", "2,976", "…"].map((row, i) => (
          <text key={row} x={560} y={710 + i * 44} fill={MATH_PALETTE.coral} fontSize={30}
            textAnchor="middle" fontFamily="DejaVu Serif, serif"
            opacity={prog(10.0 + i * 1.3, 10.4 + i * 1.3)}>{row}</text>
        ))}
      </g>

      {/* 阶段 C：箭头走到一半卡住，前端冒出问号 */}
      <text x={tipX + 10} y={tipY - 34} fill={MATH_PALETTE.amber} fontSize={72}
        textAnchor="middle" dominantBaseline="central" fontFamily="DejaVu Serif, serif"
        opacity={stuckQ}>?</text>
    </g>
  );
};
