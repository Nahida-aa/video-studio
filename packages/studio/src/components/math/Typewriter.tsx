import React from "react";
import { interpolate } from "remotion";
import { MATH_PALETTE } from "./MathGrid";

export type CursorStyle = "block" | "line" | "none";
export type TrailMode = "smear" | "echo" | "none";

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
  /** 拖尾模式：smear=Zed 式光标四角弹簧形变；echo=光标位置残影渐隐；none=无 */
  trailMode?: TrailMode;
  /** 拖尾长度倍率：越大尾巴越明显 */
  trailStrength?: number;
  /** 残影层数（echo 模式），默认 5 */
  echoCount?: number;
  /** 打字开始/结束时刻（秒），用于推导每次击键时刻与拖尾回弹 */
  typeStartSec?: number;
  typeEndSec?: number;
  /** 打字结束后拖尾回弹时长（秒），默认 0.3 */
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
 * Zed 阻尼弹簧的剩余滞后量：(1 + w*t) * exp(-w*t)，w = 4 / length。
 * 对应 cursor_animation.rs 的 DampedSpringAnimation::update（v0=0, p0=1）。
 */
const springLag = (elapsed: number, length: number): number => {
  if (elapsed < 0 || elapsed >= length) return 0;
  const w = 4.0 / length;
  return (1 + w * elapsed) * Math.exp(-w * elapsed);
};

const ZED_RANK_FACTORS = [1.0, 0.9, 0.5, 0.3];
const SLOT_RATIO = 0.62;

/**
 * 参数化打字机组件：
 * - 等宽槽位排布（参考 video-shotcraft）：打字过程左缘锚定、整体居中不漂移
 * - trailMode="smear"：Zed 式 4 角弹簧形变，领先角先到位、落后角慢慢追上
 * - trailMode="echo"：光标经过位置留下一串渐隐残影，形成明确的速度感拖尾
 * - 光标形状（block/line/none）与颜色均可配
 */
export const Typewriter: React.FC<TypewriterProps> = ({
  text,
  progress,
  cursor = "block",
  cursorColor = MATH_PALETTE.emerald,
  blinkHz = 0,
  timeSec = 0,
  trailMode = "echo",
  trailStrength = 1.0,
  echoCount = 5,
  typeStartSec = 0,
  typeEndSec,
  trailFadeSec = 0.3,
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

  const endDecay = typeEndSec === undefined ? 1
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
  // 与 DejaVu Sans Mono 数字字形对齐（lineHeight:1 + verticalAlign:top 时字形约在 0.11em..0.86em）
  const topBaseline = fontSize * 0.09;
  const boxH = fontSize * 0.80;
  const boxW = cursor === "line" ? Math.max(4, fontSize * 0.05) : slotW * 0.92;
  const targetX = left + typed * slotW + (slotW - boxW) / 2;

  const typeSpan = (typeEndSec ?? 1) - typeStartSec;
  const stepDt = typeSpan / Math.max(1, chars.length);

  // echo 模式：最近 N 次击键的光标位置，越旧越淡越窄，形成拖在后面的尾巴
  const echoAlpha = trailMode === "echo"
    ? Array.from({ length: echoCount }, (_, i) => {
        const age = i + 1;
        const keyTime = typeStartSec + stepDt * (typed - age);
        if (typed - age < 0 || keyTime > timeSec) return 0;
        const since = timeSec - keyTime;
        const life = stepDt * echoCount * trailStrength;
        if (since > life) return 0;
        return (1 - since / life) ** 1.6 * 0.45 * endDecay;
      })
    : [];

  // smear 模式：Zed 四角弹簧。向右移动时右边缘领先(0.02s snap)，左边缘落后
  const baseLen = 0.05 * trailStrength;
  const corners = [0, 1, 2, 3].map((rank) => {
    if (trailMode !== "smear") return 0;
    const len = Math.max(0.02, baseLen * ZED_RANK_FACTORS[rank]);
    let lag = 0;
    for (let k = 1; k <= typed; k++) {
      const keyTime = typeStartSec + stepDt * k;
      const elapsed = timeSec - keyTime;
      if (elapsed >= 0) lag += springLag(elapsed, len);
    }
    return lag * endDecay;
  });
  // [TL, TR, BR, BL]：右边缘为领先角，左边缘为落后角
  const [lagTL, lagTR, lagBR, lagBL] = [
    corners[0], corners[3], corners[2], corners[1],
  ];
  const xTL = targetX - lagTL * slotW;
  const xTR = targetX + boxW - lagTR * slotW;
  const xBR = targetX + boxW - lagBR * slotW;
  const xBL = targetX - lagBL * slotW;

  return (
    <div style={{ position: "relative", width: 1920, height: fontSize * 1.5 }}>
      <svg
        width={1920}
        height={fontSize * 1.5}
        viewBox={`0 0 1920 ${fontSize * 1.5}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: blinkOpacity }}
      >
        {showCursor && trailMode === "echo" && echoAlpha.map((a, i) => {
          if (a <= 0.002) return null;
          const age = i + 1;
          const x = left + (typed - age) * slotW + (slotW - boxW) / 2;
          const h = boxH * (1 - age * 0.08);
          const y = topBaseline + (boxH - h) / 2;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={boxW}
              height={h}
              rx={cursor === "line" ? 1 : 4}
              fill={cursorColor}
              fillOpacity={a}
            />
          );
        })}
        {showCursor && trailMode === "smear" && (
          <polygon
            points={`${xTL},${topBaseline} ${xTR},${topBaseline} ${xBR},${topBaseline + boxH} ${xBL},${topBaseline + boxH}`}
            fill={cursorColor}
            fillOpacity={0.72}
          />
        )}
        {showCursor && trailMode === "none" && (
          <rect
            x={targetX}
            y={topBaseline}
            width={boxW}
            height={boxH}
            fill={cursorColor}
            fillOpacity={0.72}
          />
        )}
      </svg>
      {/* 已打/未打字符 + 答案，固定在等宽槽位 */}
      <div style={{ position: "absolute", left, top: 0, height: fontSize * 1.5, lineHeight: 1, fontFamily, whiteSpace: "pre" }}>
        {chars.map((ch, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              width: slotW,
              textAlign: "center",
              fontSize,
              lineHeight: 1,
              verticalAlign: "top",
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
