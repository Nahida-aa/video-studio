import React from "react";
import { interpolate } from "remotion";
import { MATH_PALETTE } from "./MathGrid";

export type CursorStyle = "block" | "line" | "none";

export type TypewriterProps = {
  /** 要逐字打出的文本（不含后半段答案） */
  text: string;
  /** 打字进度 0..1（外部按音频/设计时间计算） */
  progress: number;
  /** 光标样式：block=色块，line=竖线，none=无 */
  cursor?: CursorStyle;
  /** 光标颜色 */
  cursorColor?: string;
  /** 光标是否闪烁（Hz），0 为不闪；打字期间始终常亮 */
  blinkHz?: number;
  /** 当前时间（秒），用于闪烁相位与拖尾衰减 */
  timeSec?: number;
  /** Zed 式光标拖尾开关（4 角弹簧形变，非文字辉光） */
  cursorTrail?: boolean;
  /** 拖尾长度（以字符槽位为单位），默认 1.6 */
  trailSlots?: number;
  /** 打字结束时刻（秒），用于拖尾回弹与光标消失 */
  typeEndSec?: number;
  /** 打字结束后拖尾回弹时长（秒），默认 0.2 */
  trailFadeSec?: number;
  /** 正常文字颜色 */
  textColor?: string;
  /** 字号（px） */
  fontSize?: number;
  /** 后半段答案 */
  result?: string;
  resultColor?: string;
  resultFontSize?: number;
  resultOpacity?: number;
  fontFamily?: string;
};

/**
 * Zed `cursor_animation.rs` 的 4 角弹簧系数 [1.0, 0.9, 0.5, 0.3]：
 * 移动时领先角先到位、落后角慢慢追上，光标矩形被拉成四边形尾巴，停下后弹回。
 */
const RANK_TRAIL_FACTORS = [1.0, 0.9, 0.5, 0.3];
const SLOT_RATIO = 0.62; // DejaVu Sans Mono 近似字宽/em

/**
 * 参数化打字机组件：
 * - 等宽槽位排布（参考 video-shotcraft）：打字过程左缘锚定、整体居中不漂移
 * - Zed 式光标拖尾：光标 4 角按不同滞后量形成水平拉长的四边形，打完回弹
 * - 光标形状（block/line/none）与颜色均可配
 */
export const Typewriter: React.FC<TypewriterProps> = ({
  text,
  progress,
  cursor = "block",
  cursorColor = MATH_PALETTE.emerald,
  blinkHz = 0,
  timeSec = 0,
  cursorTrail = true,
  trailSlots = 1.6,
  typeEndSec,
  trailFadeSec = 0.2,
  textColor = MATH_PALETTE.text,
  fontSize = 96,
  result,
  resultColor = MATH_PALETTE.amber,
  resultFontSize,
  resultOpacity = 1,
  fontFamily = "DejaVu Sans Mono, monospace",
}) => {
  const chars = text.split("");
  const rawTyped = interpolate(progress, [0, 1], [0, chars.length], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const typed = Math.floor(rawTyped);
  const afterEnd = typeEndSec !== undefined && timeSec >= typeEndSec;
  const showCursor = typed < chars.length && cursor !== "none" && !afterEnd;

  // 拖尾强度：打字中=1；打完后在 trailFadeSec 内回弹到 0
  const trailEnergy = !cursorTrail ? 0
    : typeEndSec === undefined ? 1
    : interpolate(timeSec, [typeEndSec, typeEndSec + trailFadeSec], [1, 0], {
        extrapolateLeft: "clamp", extrapolateRight: "clamp",
      });

  const blinkOpacity = blinkHz > 0 && afterEnd
    ? (Math.floor(timeSec * blinkHz) % 2 === 0 ? 1 : 0.15)
    : 1;

  const slotW = fontSize * SLOT_RATIO;
  const resultFontSizeActual = resultFontSize ?? fontSize * 1.14;
  const resultSlotW = resultFontSizeActual * SLOT_RATIO;
  const fullWidth = chars.length * slotW + (result ? result.length * resultSlotW : 0);
  const left = (1920 - fullWidth) / 2;
  const topBaseline = fontSize * 0.22; // 与文字字形顶部对齐
  const boxH = fontSize * 0.78;        // 字形高度
  const boxW = cursor === "line" ? Math.max(4, fontSize * 0.05) : slotW * 0.92;

  // 光标目标左上角（当前待打字符槽位）
  const targetX = left + typed * slotW + (slotW - boxW) / 2;

  // Zed 4 角滞后：系数越大=动画越慢=落后越多；领先角(右)用更小系数，落后角(左)用更大系数
  const [slowest, slow, fast, fastest] = RANK_TRAIL_FACTORS;
  const lag = (rank: number) => rank * trailSlots * slotW * trailEnergy;
  const xTL = targetX - lag(slowest); // 左上角落后最多 → 拖出尾巴
  const xBL = targetX - lag(slow);
  const xTR = targetX + boxW - lag(fastest); // 右上角最先到位
  const xBR = targetX + boxW - lag(fast);

  return (
    <div style={{ position: "relative", width: 1920, height: fontSize * 1.5 }}>
      {/* Zed 式光标拖尾四边形，置于文字下层，避免盖住字符 */}
      {showCursor && (
        <svg
          width={1920}
          height={fontSize * 1.5}
          viewBox={`0 0 1920 ${fontSize * 1.5}`}
          style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: blinkOpacity }}
        >
          <polygon
            points={`${xTL},${topBaseline} ${xTR},${topBaseline} ${xBR},${topBaseline + boxH} ${xBL},${topBaseline + boxH}`}
            fill={cursorColor}
            fillOpacity={0.72}
          />
        </svg>
      )}
      {/* 已打/未打字符 + 答案，固定在等宽槽位 */}
      <div style={{ position: "absolute", left, top: 0, height: fontSize * 1.5, fontFamily, whiteSpace: "pre" }}>
        {chars.map((ch, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              width: slotW,
              textAlign: "center",
              fontSize,
              color: i < typed ? textColor : "transparent",
            }}
          >
            {ch}
          </span>
        ))}
        {result && (
          <span
            style={{
              display: "inline-block",
              fontSize: resultFontSizeActual,
              color: resultColor,
              opacity: resultOpacity,
              textShadow: "0 0 26px rgba(245,158,11,0.4)",
              verticalAlign: "baseline",
            }}
          >
            {result}
          </span>
        )}
      </div>
    </div>
  );
};
