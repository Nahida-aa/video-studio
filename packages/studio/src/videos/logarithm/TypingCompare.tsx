import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";
import { CursorStyle, Typewriter } from "../../components/math/Typewriter";

/**
 * 打字效果对照镜：同一个 Typewriter 组件，只换参数。
 * 用于人工选定 光标样式/颜色、拖尾长度/颜色、打字节奏。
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
  trailLength: number;
  trailColor: string;
  paced: boolean;
};

const DEMOS: Demo[] = [
  {
    label: "A · 方块光标（emerald）+ 拖尾 4 字",
    note: "video-shotcraft 方块光标 + 余晖拖尾；不闪烁、不占额外宽度",
    cursor: "block", cursorColor: MATH_PALETTE.emerald, blinkHz: 0,
    trailLength: 4, trailColor: MATH_PALETTE.emerald, paced: false,
  },
  {
    label: "B · 竖线光标（emerald）+ 拖尾 4 字",
    note: "覆盖式竖线（不占宽度）+ 2Hz 闪烁 + 余晖拖尾",
    cursor: "line", cursorColor: MATH_PALETTE.emerald, blinkHz: 2,
    trailLength: 4, trailColor: MATH_PALETTE.emerald, paced: false,
  },
  {
    label: "C · 方块光标（amber）+ 拖尾 6 字（长余晖）",
    note: "只改颜色与拖尾长度参数，验证参数化效果",
    cursor: "block", cursorColor: MATH_PALETTE.amber, blinkHz: 0,
    trailLength: 6, trailColor: MATH_PALETTE.amber, paced: false,
  },
  {
    label: "D · 方块光标 + 变速节奏 + 拖尾 4 字",
    note: "参考 typewriter-video：数字快、运算符慢，拖尾 emerald",
    cursor: "block", cursorColor: MATH_PALETTE.emerald, blinkHz: 0,
    trailLength: 4, trailColor: MATH_PALETTE.emerald, paced: true,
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
      <div style={{ position: "absolute", left: 0, top: 125, width: 1920, textAlign: "center" }}>
        <Typewriter
          text={TYPE_TEXT}
          progress={progress}
          cursor={demo.cursor}
          cursorColor={demo.cursorColor}
          blinkHz={demo.blinkHz}
          timeSec={localT}
          trailLength={demo.trailLength}
          trailColor={demo.trailColor}
          typeEndSec={1.234}
          trailFadeSec={0.45}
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
