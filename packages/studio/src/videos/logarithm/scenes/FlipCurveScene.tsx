import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Formula } from "../../../components/math/Formula";
import { mapX, mapY, MathAxes, PlotRegion } from "../../../components/math/MathAxes";
import { MathCurve } from "../../../components/math/MathCurve";
import { MATH_PALETTE, MathGrid } from "../../../components/math/MathGrid";

const PLOT: PlotRegion = {
  x0: 420,
  y0: 150,
  width: 1080,
  height: 760,
  xMin: 0,
  xMax: 18,
  yMin: 0,
  yMax: 18,
};

export const FlipCurveScene: React.FC = () => {
  const frame = useCurrentFrame();

  const axesProgress = interpolate(frame, [0, 35], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const expProgress = interpolate(frame, [25, 110], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const diagProgress = interpolate(frame, [120, 165], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const logProgress = interpolate(frame, [160, 260], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const calloutOpacity = interpolate(frame, [240, 290], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 演示对称点 (3, 8) ↔ (8, 3)
  const ptX = mapX(PLOT, 3);
  const ptY = mapY(PLOT, 8);
  const flipPtX = mapX(PLOT, 8);
  const flipPtY = mapY(PLOT, 3);

  return (
    <AbsoluteFill>
      <MathGrid />
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "relative" }}
      >
        <MathAxes
          plot={PLOT}
          xLabel="数值 / 指数"
          yLabel="指数 / 数值"
          xTicks={[2, 4, 8, 16]}
          yTicks={[2, 4, 8, 16]}
          progress={axesProgress}
        />

        <MathCurve
          plot={PLOT}
          fn={(x) => Math.pow(2, x)}
          xStart={0}
          xEnd={4.2}
          stroke={MATH_PALETTE.amber}
          strokeWidth={5}
          progress={expProgress}
          glow="rgba(245, 158, 11, 0.35)"
        />

        <MathCurve
          plot={PLOT}
          fn={(x) => x}
          xStart={0}
          xEnd={17.5}
          stroke="rgba(148, 163, 184, 0.55)"
          strokeWidth={2.5}
          dashed
          progress={diagProgress}
        />

        <MathCurve
          plot={PLOT}
          fn={(x) => Math.log2(x)}
          xStart={1}
          xEnd={17.5}
          stroke={MATH_PALETTE.cyan}
          strokeWidth={5.5}
          progress={logProgress}
          glow="rgba(56, 189, 248, 0.45)"
        />

        {expProgress > 0.7 && (
          <g>
            <circle cx={ptX} cy={ptY} r={8} fill={MATH_PALETTE.amber} />
            <text
              x={ptX - 18}
              y={ptY - 14}
              fill={MATH_PALETTE.amber}
              fontSize={26}
              textAnchor="end"
              fontFamily="DejaVu Serif, serif"
            >
              (3, 8)
            </text>
          </g>
        )}

        {logProgress > 0.65 && (
          <g>
            <line
              x1={ptX}
              y1={ptY}
              x2={flipPtX}
              y2={flipPtY}
              stroke="rgba(255,255,255,0.28)"
              strokeDasharray="6 6"
              strokeWidth={2}
            />
            <circle cx={flipPtX} cy={flipPtY} r={9} fill={MATH_PALETTE.cyan} />
            <text
              x={flipPtX + 18}
              y={flipPtY + 32}
              fill={MATH_PALETTE.cyan}
              fontSize={28}
              fontFamily="DejaVu Serif, serif"
            >
              (8, 3) → log₂(8) = 3
            </text>
          </g>
        )}
      </svg>

      <div
        style={{
          position: "absolute",
          top: 90,
          right: 140,
          display: "flex",
          flexDirection: "column",
          gap: 18,
          opacity: calloutOpacity,
          background: "rgba(15, 23, 42, 0.72)",
          border: "1px solid rgba(56, 189, 248, 0.3)",
          borderRadius: 16,
          padding: "22px 32px",
        }}
      >
        <Formula tex="y = 2^x" fontSize={44} color={MATH_PALETTE.amber} />
        <Formula tex="y = \log_2(x)" fontSize={44} color={MATH_PALETTE.cyan} />
      </div>
    </AbsoluteFill>
  );
};
