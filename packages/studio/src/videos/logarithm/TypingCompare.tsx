import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { MATH_PALETTE, MathGrid } from "../../components/math/MathGrid";

/**
 * 打字效果对照镜（参考 GitHub 两个开源实现 + 当前实现），
 * 用同一个算式 372 × 845 = 314,340 展示 4 种光标/打字手法，供人工选型。
 *
 * 参考：
 * - video-shotcraft/TypingCodeBlock.tsx：方块光标=下一个待打字符的背景块，不闪烁
 * - Watermelon4000/typewriter-video：burst/normal/deliberate 分档节奏
 */
const TYPE_TEXT = "372 × 845 = ";
const RESULT_TEXT = "314,340";
const FPS = 30;
const SEG_SEC = 4;
const DURATION = 4 * SEG_SEC * FPS;

type Variant = {
  label: string;
  note: string;
  cursor: "bar-tspan" | "block-next" | "overlay-line" | "block-paced";
};

const VARIANTS: Variant[] = [
  { label: "A · 当前：竖线 tspan + 2Hz 闪烁", note: "插在已打字符后，占 1 字符宽（轻微影响居中）", cursor: "bar-tspan" },
  { label: "B · video-shotcraft：方块光标", note: "下一个待打字符位加背景块，不闪烁、不占额外宽度", cursor: "block-next" },
  { label: "C · 覆盖式竖线光标", note: "绝对定位在下一个字符位，不占宽度、2Hz 闪烁", cursor: "overlay-line" },
  { label: "D · 方块光标 + 变速打字节奏", note: "参考 typewriter-video 的 burst/normal/deliberate 分档", cursor: "block-paced" },
];

/** 变速打字：按字符位置给不同权重，模拟 burst/normal/deliberate。 */
function progressiveTyped(t: number, variant: Variant): number {
  const TYPE_END = 1.234;
  if (variant.cursor !== "block-paced") {
    return Math.floor(interpolate(t, [0.2, TYPE_END], [0, TYPE_TEXT.length], {
      extrapolateLeft: "clamp", extrapolateRight: "clamp",
    }));
  }
  const weights = TYPE_TEXT.split("").map((ch) =>
    /[0-9]/.test(ch) ? 1 : ch === " " ? 1.5 : 2.2,
  );
  const total = weights.reduce((a, b) => a + b, 0);
  const p = interpolate(t, [0.2, TYPE_END], [0, total], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (p < acc) return i;
  }
  return TYPE_TEXT.length;
}

const DemoRow: React.FC<{ variant: Variant; idx: number; localT: number }> = ({
  variant, idx, localT,
}) => {
  const chars = TYPE_TEXT.split("");
  const typed = progressiveTyped(localT, variant);
  const resultP = interpolate(localT, [2.2, 2.45], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const blink = Math.floor(localT * 2) % 2 === 0 ? 1 : 0;
  const isBlock = variant.cursor === "block-next" || variant.cursor === "block-paced";
  const isOverlayLine = variant.cursor === "overlay-line";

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
        {variant.label}
      </div>
      <div style={{ position: "absolute", left: 60, top: 62, fontSize: 18, color: MATH_PALETTE.muted, fontFamily: "Noto Sans CJK SC, sans-serif" }}>
        {variant.note}
      </div>
      {/* 用 HTML span 渲染，方块光标用 CSS background（SVG tspan 不支持 background） */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 125,
          width: 1920,
          textAlign: "center",
          fontSize: 72,
          fontFamily: "DejaVu Serif, serif",
          whiteSpace: "pre",
        }}
      >
        {chars.map((ch, i) => {
          const isCursorPos = isBlock && i === typed && typed < chars.length;
          return (
            <span
              key={i}
              style={{
                color: i < typed ? MATH_PALETTE.text : "transparent",
                background: isCursorPos ? MATH_PALETTE.emerald : "transparent",
                borderRadius: isCursorPos ? 4 : 0,
                position: "relative",
              }}
            >
              {ch}
              {/* C：覆盖式竖线，绝对定位在当前字符左缘，不占宽度 */}
              {isOverlayLine && i === typed && typed < chars.length && (
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    top: "0.12em",
                    height: "0.86em",
                    width: 4,
                    background: MATH_PALETTE.text,
                    opacity: blink,
                  }}
                />
              )}
            </span>
          );
        })}
        <span style={{ color: MATH_PALETTE.amber, fontSize: 84, opacity: resultP }}>
          {RESULT_TEXT}
        </span>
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
      {VARIANTS.map((v, i) => (
        <DemoRow key={v.label} variant={v} idx={i} localT={t - i * SEG_SEC} />
      ))}
    </AbsoluteFill>
  );
};

export const TYPING_COMPARE_DURATION = DURATION;
