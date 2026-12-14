import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Formula } from "../../../components/math/Formula";
import { MathAxes, mapX, mapY, PlotRegion } from "../../../components/math/MathAxes";
import { MathCurve } from "../../../components/math/MathCurve";
import { MATH_PALETTE, MathGrid } from "../../../components/math/MathGrid";

const LEFT_PLOT: PlotRegion = {
  x0: 180,
  y0: 180,
  width: 660,
  height: 460,
  xMin: 0,
  xMax: 8,
  yMin: 0,
  yMax: 100,
};

const RIGHT_PLOT: PlotRegion = {
  x0: 1080,
  y0: 180,
  width: 660,
  height: 460,
  xMin: 0,
  xMax: 8,
  yMin: 0,
  yMax: 8,
};

export const ModernAndEScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const curveProgress = interpolate(frame, [10, 95], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const eReveal = spring({
    frame: frame - 115,
    fps,
    config: { damping: 16 },
  });

  return (
    <AbsoluteFill>
      <MathGrid />
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "relative" }}
      >
        <text
          x={510}
          y={130}
          fill={MATH_PALETTE.coral}
          fontSize={36}
          textAnchor="middle"
          fontFamily="Noto Sans CJK SC, Inter, sans-serif"
        >
          普通刻度：指数增长冲出屏幕
        </text>
        <MathAxes
          plot={LEFT_PLOT}
          xTicks={[2, 4, 6, 8]}
          yTicks={[50, 100]}
        />
        <MathCurve
          plot={LEFT_PLOT}
          fn={(x) => Math.pow(2, x)}
          xStart={0}
          xEnd={6.6}
          stroke={MATH_PALETTE.coral}
          strokeWidth={5}
          progress={curveProgress}
          glow="rgba(251, 113, 133, 0.35)"
        />

        <text
          x={1410}
          y={130}
          fill={MATH_PALETTE.cyan}
          fontSize={36}
          textAnchor="middle"
          fontFamily="Noto Sans CJK SC, Inter, sans-serif"
        >
          对数刻度：拉直成一条直线
        </text>
        <MathAxes
          plot={RIGHT_PLOT}
          xTicks={[2, 4, 6, 8]}
          yTicks={[2, 4, 6, 8]}
        />
        <MathCurve
          plot={RIGHT_PLOT}
          fn={(x) => x}
          xStart={0}
          xEnd={7.8}
          stroke={MATH_PALETTE.cyan}
          strokeWidth={5}
          progress={curveProgress}
          glow="rgba(56, 189, 248, 0.35)"
        />

        {/* 曲线标注：突出「同一条信息，两种刻度」 */}
        <g opacity={curveProgress}>
          <text
            x={mapX(LEFT_PLOT, 1.05)}
            y={mapY(LEFT_PLOT, 62)}
            fill={MATH_PALETTE.coral}
            fontSize={34}
            fontFamily="DejaVu Serif, Georgia, serif"
            style={{ fontStyle: "italic" }}
          >
            y = 2
            <tspan baselineShift="super" fontSize={23}>
              x
            </tspan>
          </text>
          <text
            x={mapX(RIGHT_PLOT, 3.6)}
            y={mapY(RIGHT_PLOT, 6.6)}
            fill={MATH_PALETTE.cyan}
            fontSize={34}
            fontFamily="DejaVu Serif, Georgia, serif"
            style={{ fontStyle: "italic" }}
          >
            log
            <tspan baselineShift="sub" fontSize={23}>
              2
            </tspan>
            <tspan> y = x</tspan>
          </text>
        </g>
      </svg>

      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: 155,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            opacity: eReveal,
            transform: `translateY(${(1 - eReveal) * 22}px)`,
            padding: "20px 44px",
            borderRadius: 16,
            background: "rgba(15, 23, 42, 0.82)",
            border: "1px solid rgba(245, 158, 11, 0.45)",
          }}
        >
          <Formula
            tex="e \approx 2.71828\ldots \quad \longrightarrow \quad \ln(x) \quad (\text{下期再见})"
            fontSize={44}
            color={MATH_PALETTE.amber}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
