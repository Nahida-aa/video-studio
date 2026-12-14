import React from "react";
import { interpolate } from "remotion";
import { MATH_PALETTE } from "./MathGrid";

export type PlotRegion = {
  x0: number;
  y0: number;
  width: number;
  height: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
};

export const mapX = (plot: PlotRegion, x: number): number =>
  plot.x0 + ((x - plot.xMin) / (plot.xMax - plot.xMin)) * plot.width;

export const mapY = (plot: PlotRegion, y: number): number =>
  plot.y0 + plot.height - ((y - plot.yMin) / (plot.yMax - plot.yMin)) * plot.height;

type MathAxesProps = {
  plot: PlotRegion;
  xLabel?: string;
  yLabel?: string;
  xTicks?: number[];
  yTicks?: number[];
  progress?: number;
};

export const MathAxes: React.FC<MathAxesProps> = ({
  plot,
  xLabel,
  yLabel,
  xTicks = [],
  yTicks = [],
  progress = 1,
}) => {
  const originX = mapX(plot, Math.max(plot.xMin, 0));
  const originY = mapY(plot, Math.max(plot.yMin, 0));
  const xEnd = mapX(plot, plot.xMax);
  const yEnd = mapY(plot, plot.yMax);

  const curX = interpolate(progress, [0, 1], [originX, xEnd]);
  const curY = interpolate(progress, [0, 1], [originY, yEnd]);
  const labelOpacity = interpolate(progress, [0.55, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <g>
      <line
        x1={originX}
        y1={originY}
        x2={curX}
        y2={originY}
        stroke={MATH_PALETTE.axis}
        strokeWidth={3}
      />
      <polygon
        points={`${curX},${originY - 9} ${curX + 18},${originY} ${curX},${originY + 9}`}
        fill={MATH_PALETTE.axis}
        opacity={labelOpacity}
      />
      <line
        x1={originX}
        y1={originY}
        x2={originX}
        y2={curY}
        stroke={MATH_PALETTE.axis}
        strokeWidth={3}
      />
      <polygon
        points={`${originX - 9},${curY} ${originX},${curY - 18} ${originX + 9},${curY}`}
        fill={MATH_PALETTE.axis}
        opacity={labelOpacity}
      />

      {xTicks.map((t) => {
        const px = mapX(plot, t);
        return (
          <g key={`xt-${t}`} opacity={labelOpacity}>
            <line
              x1={px}
              y1={originY - 7}
              x2={px}
              y2={originY + 7}
              stroke={MATH_PALETTE.axis}
              strokeWidth={2}
            />
            <text
              x={px}
              y={originY + 34}
              fill={MATH_PALETTE.muted}
              fontSize={24}
              textAnchor="middle"
              fontFamily="DejaVu Serif, Noto Serif CJK SC, serif"
            >
              {t}
            </text>
          </g>
        );
      })}

      {yTicks.map((t) => {
        const py = mapY(plot, t);
        return (
          <g key={`yt-${t}`} opacity={labelOpacity}>
            <line
              x1={originX - 7}
              y1={py}
              x2={originX + 7}
              y2={py}
              stroke={MATH_PALETTE.axis}
              strokeWidth={2}
            />
            <text
              x={originX - 20}
              y={py + 8}
              fill={MATH_PALETTE.muted}
              fontSize={24}
              textAnchor="end"
              fontFamily="DejaVu Serif, Noto Serif CJK SC, serif"
            >
              {t}
            </text>
          </g>
        );
      })}

      {xLabel && (
        <text
          x={xEnd + 24}
          y={originY + 8}
          fill={MATH_PALETTE.muted}
          fontSize={26}
          opacity={labelOpacity}
          fontFamily="Noto Sans CJK SC, Inter, sans-serif"
        >
          {xLabel}
        </text>
      )}
      {yLabel && (
        <text
          x={originX}
          y={yEnd - 30}
          fill={MATH_PALETTE.muted}
          fontSize={26}
          textAnchor="middle"
          opacity={labelOpacity}
          fontFamily="Noto Sans CJK SC, Inter, sans-serif"
        >
          {yLabel}
        </text>
      )}
    </g>
  );
};
