import React from "react";
import { interpolate } from "remotion";
import { MATH_PALETTE } from "./MathGrid";

export type CursorStyle = "block" | "line" | "none";
export type TrailMode = "zed" | "echo" | "none";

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
  /** 拖尾模式：zed=Zed 式四角弹簧形变；echo=光标残影渐隐；none=无 */
  trailMode?: TrailMode;
  /** 拖尾时长倍率：1 = Zed 默认（0.125s 长跳弹簧），越大尾巴越长 */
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
 * Zed cursor_animation.rs 的阻尼弹簧响应：
 *   position = (p0 + (p0 * w + v0) * t) * exp(-w * t)
 * 取 v0 = 0、p0 = 1，返回剩余滞后量 0..1；w = 4 / animation_length。
 */
const springLag = (elapsed: number, length: number): number => {
  if (elapsed < 0 || elapsed >= length) return 0;
  const w = 4.0 / length;
  return (1 + w * elapsed) * Math.exp(-w * elapsed);
};

const ZED_RANK_FACTORS = [1.0, 0.9, 0.5, 0.3];
const ZED_LONG_ANIMATION = 0.125;
const ZED_SNAP_ANIMATION = 0.02;
const SLOT_RATIO = 0.62; // DejaVu Sans Mono 近似字宽/em
// 参考 video-shotcraft TypewriterErrorRetype：flex align-items:center +
// 光标高度 ≈ 1.0em（行盒 1.2em），避免手写字形 em 偏移随字体/字号失效
const CURSOR_HEIGHT_RATIO = 0.98;
const LINE_BOX_RATIO = 1.2;

/**
 * 参数化打字机组件：
 * - 等宽槽位排布（参考 video-shotcraft）：打字过程左缘锚定、整体居中不漂移
 * - 光标与文本共用 0..lineH 行盒，高度天然对齐（对应 Zed 的 size(w, line_height)）
 * - trailMode="zed"：按 Zed 真实参数，四角各自弹簧追赶；bar 光标每次跳键
 *   相对自身宽度是长跳（>8 倍），因此会拉出明显的楔形尾巴
 * - trailMode="echo"：光标经过位置留渐隐残影
 * - 光标形状（block/line/none）与颜色均可配
 */
export const Typewriter: React.FC<TypewriterProps> = ({
  text,
  progress,
  cursor = "block",
  cursorColor = MATH_PALETTE.rosewater,
  blinkHz = 0,
  timeSec = 0,
  trailMode = "zed",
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
  const showCursor = timeSec >= typeStartSec && typed < chars.length && cursor !== "none" && !afterEnd;

  const endDecay = typeEndSec === undefined ? 1
    : interpolate(timeSec, [typeEndSec, typeEndSec + trailFadeSec], [1, 0], {
        extrapolateLeft: "clamp", extrapolateRight: "clamp",
      });

  const blinkOpacity = blinkHz > 0 && afterEnd
    ? (Math.floor(timeSec * blinkHz) % 2 === 0 ? 1 : 0.15)
    : 1;

  const slotW = fontSize * SLOT_RATIO;
  const lineH = fontSize * LINE_BOX_RATIO;
  const boxH = fontSize * CURSOR_HEIGHT_RATIO;
  const cursorTop = (lineH - boxH) / 2;
  const resultFontSizeActual = resultFontSize ?? fontSize * 1.14;
  const resultSlotW = resultFontSizeActual * SLOT_RATIO;
  const fullWidth = chars.length * slotW + (result ? result.length * resultSlotW : 0);
  const left = (1920 - fullWidth) / 2;
  const boxW = cursor === "line" ? Math.max(3, fontSize * 0.045) : slotW * 0.92;
  const targetX = left + typed * slotW + (slotW - boxW) / 2;

  const typeSpan = (typeEndSec ?? 1) - typeStartSec;
  const stepDt = typeSpan / Math.max(1, chars.length);

  // echo 模式：最近 N 次击键的光标位置，越旧越淡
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

  // Zed 模式：retarget 中 horizontal_jump = 槽位位移 / 光标宽度
  // - block（宽 ~0.92 槽）跳 1 字符 → jump ≈ 1.1，短跳 base=0.05s
  // - line（宽 ~3px）跳 1 字符 → jump ≈ 15，长跳 base=0.125s
  // Zed 的 RELATIVE_POSITIONS 顺序为 [TL, TR, BR, BL]。
  // 纯水平右移时，direction_alignment 使 TR、BR 两个右侧角都满足
  // leading_alignment > 0.5 → 一起 snap 到 0.02s（右边缘保持竖直），
  // 只有左边缘 TL、BL 落后，形成向左拖出的斜边（见 Zed 的
  // long_movement_ranks_leading_corners_ahead_of_trailing_corners 与
  // diagonal_bar_jump_keeps_dimensionally_leading_edge_together 测试）。
  const isLongJump = cursor === "line";
  const baseLen = (isLongJump ? ZED_LONG_ANIMATION : 0.05) * trailStrength;
  const cornerLen = [
    baseLen * ZED_RANK_FACTORS[0], // TL 最慢
    ZED_SNAP_ANIMATION,            // TR 领先角 snap
    ZED_SNAP_ANIMATION,            // BR 领先角 snap（右边缘竖直）
    baseLen * ZED_RANK_FACTORS[1], // BL 次慢
  ];

  const lag = [0, 0, 0, 0];
  if (trailMode === "zed") {
    for (let k = 1; k <= typed; k++) {
      const keyTime = typeStartSec + stepDt * k;
      const elapsed = timeSec - keyTime;
      if (elapsed < 0) continue;
      for (let c = 0; c < 4; c++) lag[c] += springLag(elapsed, cornerLen[c]);
    }
    for (let c = 0; c < 4; c++) lag[c] *= endDecay;
  }

  const xTL = targetX - lag[0] * slotW;
  const xTR = targetX + boxW - lag[1] * slotW;
  const xBR = targetX + boxW - lag[2] * slotW;
  const xBL = targetX - lag[3] * slotW;

  return (
    <div style={{ position: "relative", width: 1920, height: lineH }}>
      <svg
        width={1920}
        height={lineH}
        viewBox={`0 0 1920 ${lineH}`}
        style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: blinkOpacity }}
      >
        {showCursor && trailMode === "echo" && echoAlpha.map((a, i) => {
          if (a <= 0.002) return null;
          const age = i + 1;
          const x = left + (typed - age) * slotW + (slotW - boxW) / 2;
          return (
            <rect key={i} x={x} y={cursorTop} width={boxW} height={boxH} fill={cursorColor} fillOpacity={a} />
          );
        })}
        {showCursor && trailMode === "zed" && (
          <polygon
            points={`${xTL},${cursorTop} ${xTR},${cursorTop} ${xBR},${cursorTop + boxH} ${xBL},${cursorTop + boxH}`}
            fill={cursorColor}
            fillOpacity={0.72}
          />
        )}
        {showCursor && trailMode === "none" && (
          <rect x={targetX} y={cursorTop} width={boxW} height={boxH} fill={cursorColor} fillOpacity={0.72} />
        )}
      </svg>
      {/* 文本行盒与光标同高同中心（flex align-items:center） */}
      <div
        style={{
          position: "absolute", left, top: 0, height: lineH,
          display: "flex", alignItems: "center",
          fontFamily, whiteSpace: "pre",
        }}
      >
        {chars.map((ch, i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              width: slotW,
              textAlign: "center",
              fontSize,
              lineHeight: 1.1,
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
              lineHeight: 1.1,
              color: resultColor,
              opacity: resultOpacity,
              textShadow: "0 0 26px rgba(249,226,175,0.4)",
            }}
          >
            {result}
          </span>
        )}
      </div>
    </div>
  );
};
