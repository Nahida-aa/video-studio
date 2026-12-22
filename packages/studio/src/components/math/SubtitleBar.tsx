import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { MATH_PALETTE } from "./MathGrid";

export type CaptionLine = {
  startFrame: number;
  endFrame: number;
  text: string;
};

export const SubtitleBar: React.FC<{ lines: CaptionLine[] }> = ({ lines }) => {
  const frame = useCurrentFrame();
  const active = lines.find(
    (l) => frame >= l.startFrame && frame < l.endFrame,
  );
  if (!active) return null;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 56,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: "transparent",
          padding: "14px 32px",
          fontSize: 34,
          fontWeight: 500,
          color: MATH_PALETTE.text,
          fontFamily: "Noto Sans CJK SC, Inter, sans-serif",
          letterSpacing: "0.02em",
          maxWidth: "82%",
          textAlign: "center",
          textShadow: "0 2px 12px rgba(0,0,0,0.95), 0 0 5px rgba(0,0,0,0.95)",
        }}
      >
        {active.text}
      </div>
    </AbsoluteFill>
  );
};
