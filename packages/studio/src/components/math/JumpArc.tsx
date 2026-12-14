import React from "react";
import { interpolate } from "remotion";

type JumpArcProps = {
  x1: number;
  x2: number;
  y: number;
  arcHeight?: number;
  label: string;
  color: string;
  progress: number;
};

export const JumpArc: React.FC<JumpArcProps> = ({
  x1,
  x2,
  y,
  arcHeight = 68,
  label,
  color,
  progress,
}) => {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.01) return null;

  const mx = (x1 + x2) / 2;
  const cy = y - arcHeight;
  const d = `M ${x1} ${y} Q ${mx} ${cy} ${x2} ${y}`;
  const approxLen = Math.hypot(x2 - x1, arcHeight * 1.4) * 1.15;

  const labelOpacity = interpolate(p, [0.5, 0.95], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Quadratic Bezier tangent at t=1 is (x2 - mx, y - cy)
  const angle = Math.atan2(y - cy, x2 - mx) * (180 / Math.PI);

  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={3.2}
        strokeDasharray={approxLen}
        strokeDashoffset={approxLen * (1 - p)}
        strokeLinecap="round"
      />
      <g
        transform={`translate(${x2}, ${y}) rotate(${angle})`}
        opacity={p > 0.88 ? 1 : 0}
      >
        <polygon points="-14,-7 2,0 -14,7" fill={color} />
      </g>
      <text
        x={mx}
        y={y - arcHeight * 0.62 - 10}
        fill={color}
        fontSize={28}
        textAnchor="middle"
        opacity={labelOpacity}
        fontFamily="DejaVu Serif, Noto Serif CJK SC, serif"
      >
        {label}
      </text>
    </g>
  );
};
