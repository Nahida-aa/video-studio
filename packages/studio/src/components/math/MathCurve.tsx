import React from "react";
import { interpolate } from "remotion";
import { mapX, mapY, PlotRegion } from "./MathAxes";

type MathCurveProps = {
  plot: PlotRegion;
  fn: (x: number) => number;
  xStart: number;
  xEnd: number;
  samples?: number;
  stroke: string;
  strokeWidth?: number;
  progress?: number;
  glow?: string;
  dashed?: boolean;
};

export const MathCurve: React.FC<MathCurveProps> = ({
  plot,
  fn,
  xStart,
  xEnd,
  samples = 160,
  stroke,
  strokeWidth = 4.5,
  progress = 1,
  glow,
  dashed = false,
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const curEnd = interpolate(clamped, [0, 1], [xStart, xEnd]);
  const steps = Math.max(2, Math.round(samples * clamped));

  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = xStart + ((curEnd - xStart) * i) / steps;
    const y = fn(x);
    if (!Number.isFinite(y) || y < plot.yMin - 5 || y > plot.yMax + 5) {
      continue;
    }
    const px = mapX(plot, x).toFixed(2);
    const py = mapY(plot, y).toFixed(2);
    points.push(`${points.length === 0 ? "M" : "L"} ${px} ${py}`);
  }

  if (points.length < 2) {
    return null;
  }

  return (
    <path
      d={points.join(" ")}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dashed ? "10 10" : undefined}
      style={
        glow ? { filter: `drop-shadow(0 0 10px ${glow})` } : undefined
      }
    />
  );
};
