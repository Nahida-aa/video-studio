import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";
import { CursorStyle, TrailMode, Typewriter } from "../../components/math/Typewriter";

/**
 * 打字效果对照镜：同一个 Typewriter 组件，只换参数。
 * 光标拖尾按 Zed cursor_animation 的 4 角弹簧形变实现（非文字辉光）。
 */
const TYPE_TEXT = "372 × 845 = ";
const RESULT_TEXT = "314,340";
const FPS = 30;
const SEG_SEC = 4;
const DURATION = 4 * SEG_SEC * FPS;

type Demo = {
  label: string;
  note: string;
  cursor: CursorStyle;
  cursorColor: string;
  blinkHz: number;
  trailMode: TrailMode;
  trailStrength: number;
  paced: boolean;
};

const DEMOS: Demo[] = [
  {
    label: "A · 方块光标（rosewater）+ Zed 四角弹簧 ×2.0",
    note: "短跳 0.05s × 2，领先角 snap、落后角弹簧收回；不闪烁",
    cursor: "block", cursorColor: MATH_PALETTE.rosewater, blinkHz: 0,
    trailMode: "zed", trailStrength: 2.0, paced: false,
  },
  {
    label: "B · 竖线光标（rosewater）+ Zed 长跳弹簧 ×1.0",
    note: "bar 宽 2px，跳 1 字符是长跳 0.125s，拉出楔形尾巴；完稿 2Hz 闪烁",
    cursor: "line", cursorColor: MATH_PALETTE.rosewater, blinkHz: 2,
    trailMode: "zed", trailStrength: 1.0, paced: false,
  },
  {
    label: "C · 方块光标（amber）+ 残影拖尾 echo ×1.0",
    note: "旧版残影对照：光标经过位置留渐隐方块，打字结束淡出",
    cursor: "block", cursorColor: MATH_PALETTE.amber, blinkHz: 0,
    trailMode: "echo", trailStrength: 1.0, paced: false,
  },
  {
    label: "D · 方块光标（rosewater）+ 无拖尾（对照）",
    note: "trailMode=none，硬切光标，用来对比",
    cursor: "block", cursorColor: MATH_PALETTE.rosewater, blinkHz: 0,
    trailMode: "none", trailStrength: 0, paced: false,
  },
];

function progressOf(t: number, paced: boolean): number {
  const end = 1.234;
  if (!paced) return interpolate(t, [0.2, end], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const weights = TYPE_TEXT.split("").map((ch) => /[0-9]/.test(ch) ? 1 : ch === " " ? 1.5 : 2.2);
  const total = weights.reduce((a, b) => a + b, 0);
  const p = interpolate(t, [0.2, end], [0, total], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (p < acc) return i / weights.length;
  }
  return 1;
}

const DemoRow: React.FC<{ demo: Demo; idx: number; localT: number }> = ({
  demo, idx, localT,
}) => {
  const progress = progressOf(localT, demo.paced);
  const resultP = interpolate(localT, [2.2, 2.45], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: idx * 240,
        width: 1920,
        height: 240,
        borderBottom: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div style={{ position: "absolute", left: 60, top: 24, fontSize: 26, color: MATH_PALETTE.cyan, fontFamily: "Noto Sans CJK SC, sans-serif" }}>
        {demo.label}
      </div>
      <div style={{ position: "absolute", left: 60, top: 62, fontSize: 18, color: MATH_PALETTE.muted, fontFamily: "Noto Sans CJK SC, sans-serif" }}>
        {demo.note}
      </div>
      <div style={{ position: "absolute", left: 0, top: 125, width: 1920 }}>
        <Typewriter
          text={TYPE_TEXT}
          progress={progress}
          cursor={demo.cursor}
          cursorColor={demo.cursorColor}
          blinkHz={demo.blinkHz}
          timeSec={localT}
          trailMode={demo.trailMode}
          trailStrength={demo.trailStrength}
          typeStartSec={0.2}
          typeEndSec={1.234}
          trailFadeSec={0.25}
          fontSize={72}
          result={RESULT_TEXT}
          resultColor={MATH_PALETTE.amber}
          resultFontSize={84}
          resultOpacity={resultP}
        />
      </div>
    </div>
  );
};

export const TypingCompare: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill>
      <MathGrid showGrid={false} />
      {DEMOS.map((d, i) => (
        <DemoRow key={d.label} demo={d} idx={i} localT={t - i * SEG_SEC} />
      ))}
    </AbsoluteFill>
  );
};

export const TYPING_COMPARE_DURATION = DURATION;
