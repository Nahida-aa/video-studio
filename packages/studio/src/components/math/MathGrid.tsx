import React from "react";
import { AbsoluteFill } from "remotion";

export const MATH_PALETTE = {
  bg: "#0b0d12",
  gridMinor: "rgba(255, 255, 255, 0.035)",
  gridMajor: "rgba(255, 255, 255, 0.08)",
  axis: "#cbd5e1",
  text: "#f8fafc",
  muted: "#94a3b8",
  amber: "#f9e2af", // Catppuccin Yellow（统一黄色）
  cyan: "#38bdf8",
  green: "#86efac",
  emerald: "oklch(76.5% 0.177 163.223)",
  coral: "#fb7185",
  rosewater: "#f5e0dc",
  sky200: "oklch(90.1% 0.058 230.902)", // tailwind sky-200
  blue400: "oklch(70.7% 0.165 254.624)", // tailwind blue-400
  expFill: "rgba(56, 189, 248, 0.16)",
} as const;

export const MathGrid: React.FC<{ showGrid?: boolean }> = ({
  showGrid = true,
}) => {
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(circle at 50% 45%, #121722 0%, #0b0d12 72%)",
      }}
    >
      {showGrid && (
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{ position: "absolute", inset: 0 }}
        >
          <defs>
            <pattern
              id="math-grid-minor"
              width={60}
              height={60}
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 60 0 L 0 0 0 60"
                fill="none"
                stroke={MATH_PALETTE.gridMinor}
                strokeWidth={1}
              />
            </pattern>
            <pattern
              id="math-grid-major"
              width={240}
              height={240}
              patternUnits="userSpaceOnUse"
            >
              <rect width={240} height={240} fill="url(#math-grid-minor)" />
              <path
                d="M 240 0 L 0 0 0 240"
                fill="none"
                stroke={MATH_PALETTE.gridMajor}
                strokeWidth={1.2}
              />
            </pattern>
          </defs>
          <rect width={1920} height={1080} fill="url(#math-grid-major)" />
        </svg>
      )}
    </AbsoluteFill>
  );
};
