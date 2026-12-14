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
          background: "rgba(11, 13, 18, 0.78)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          borderRadius: 12,
          padding: "14px 32px",
          fontSize: 34,
          fontWeight: 500,
          color: MATH_PALETTE.text,
          fontFamily: "Noto Sans CJK SC, Inter, sans-serif",
          letterSpacing: "0.02em",
          maxWidth: "82%",
          textAlign: "center",
          boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
        }}
      >
        {active.text}
      </div>
    </AbsoluteFill>
  );
};
