import React from "react";
import { interpolate } from "remotion";
import { MATH_PALETTE } from "./MathGrid";

export type CursorStyle = "block" | "line" | "none";

export type TypewriterProps = {
  /** 要逐字打出的文本（不含后半段答案） */
  text: string;
  /** 打字进度 0..1（外部按音频/设计时间计算） */
  progress: number;
  /** 光标样式：block=下一个字符位色块，line=覆盖式竖线，none=无 */
  cursor?: CursorStyle;
  /** 光标颜色 */
  cursorColor?: string;
  /** 光标是否闪烁（Hz），0 为不闪 */
  blinkHz?: number;
  /** 当前时间（秒），用于闪烁相位 */
  timeSec?: number;
  /** 拖尾字符数（0 表示关闭） */
  trailLength?: number;
  /** 拖尾颜色（渐变目标色） */
  trailColor?: string;
  /** 打字结束时刻（秒）；打字完成后拖尾在此后 trailFadeSec 内淡出 */
  typeEndSec?: number;
  /** 打字完成后拖尾淡出时长（秒），默认 0.4 */
  trailFadeSec?: number;
  /** 正常文字颜色 */
  textColor?: string;
  /** 字号（px） */
  fontSize?: number;
  /** 后半段答案（在打字完成后跳出，可选） */
  result?: string;
  resultColor?: string;
  resultFontSize?: number;
  resultOpacity?: number;
  fontFamily?: string;
};

/**
 * 可配置打字机组件：
 * - 光标形状（block/line/none）与颜色均可配
 * - 拖尾：最近打出的 trailLength 个字符按时间/位置渐变到 trailColor（余晖感）
 * - 未打字符用透明占位，整体宽度稳定、居中不漂移
 *
 * 使用 HTML span（SVG tspan 不支持 CSS background，故方块光标必须走 HTML）。
 */
export const Typewriter: React.FC<TypewriterProps> = ({
  text,
  progress,
  cursor = "block",
  cursorColor = MATH_PALETTE.emerald,
  blinkHz = 0,
  timeSec = 0,
  trailLength = 0,
  trailColor = MATH_PALETTE.emerald,
  typeEndSec,
  trailFadeSec = 0.4,
  textColor = MATH_PALETTE.text,
  fontSize = 96,
  result,
  resultColor = MATH_PALETTE.amber,
  resultFontSize,
  resultOpacity = 1,
  fontFamily = "DejaVu Serif, serif",
}) => {
  const chars = text.split("");
  const typed = Math.floor(interpolate(progress, [0, 1], [0, chars.length], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  }));
  const blinkOpacity = blinkHz > 0
    ? (Math.floor(timeSec * blinkHz) % 2 === 0 ? 1 : 0.15)
    : 1;
  const showCursor = typed < chars.length && cursor !== "none";
  // 打字完成后拖尾随时间衰减，避免光标消失后余晖永久定格
  const trailFade = typeEndSec === undefined
    ? 1
    : interpolate(timeSec, [typeEndSec, typeEndSec + trailFadeSec], [1, 0], {
        extrapolateLeft: "clamp", extrapolateRight: "clamp",
      });

  return (
    <span
      style={{
        fontSize,
        fontFamily,
        whiteSpace: "pre",
        lineHeight: 1.2,
      }}
    >
      {chars.map((ch, i) => {
        const isTyped = i < typed;
        const isCursorPos = showCursor && i === typed;
        // 拖尾：距当前打字位置越近，越偏向 trailColor（0=最亮/最新，1=最旧）
        const trailIdx = typed - 1 - i; // 0=刚打出
        const trailWeight = trailLength > 0 && isTyped && trailIdx < trailLength
          ? (1 - trailIdx / trailLength) * trailFade
          : 0;

        return (
          <span
            key={i}
            style={{
              position: "relative",
              color: isTyped ? textColor : "transparent",
              // 拖尾用 textShadow 做余晖叠加，不改文字本身的字色（避免字形发虚）
              textShadow: trailWeight > 0
                ? `0 0 ${10 + 18 * trailWeight}px ${trailColor}, 0 0 ${4 + 8 * trailWeight}px ${trailColor}`
                : undefined,
              background: isCursorPos && cursor === "block"
                ? cursorColor
                : "transparent",
              borderRadius: isCursorPos && cursor === "block" ? 4 : 0,
              opacity: trailWeight > 0 ? 0.78 + 0.22 * (1 - trailWeight) : 1,
            }}
          >
            {ch}
            {isCursorPos && cursor === "line" && (
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  top: "0.12em",
                  height: "0.86em",
                  width: Math.max(3, fontSize * 0.045),
                  background: cursorColor,
                  opacity: blinkOpacity,
                }}
              />
            )}
          </span>
        );
      })}
      {result && (
        <span
          style={{
            color: resultColor,
            fontSize: resultFontSize ?? fontSize * 1.14,
            opacity: resultOpacity,
            textShadow: `0 0 26px rgba(245,158,11,0.4)`,
          }}
        >
          {result}
        </span>
      )}
    </span>
  );
};
