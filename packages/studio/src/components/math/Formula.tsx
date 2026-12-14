import katex from "katex";
import React, { useMemo } from "react";
import { MATH_PALETTE } from "./MathGrid";

type FormulaProps = {
  tex: string;
  fontSize?: number;
  color?: string;
  displayMode?: boolean;
  opacity?: number;
  glow?: string;
  style?: React.CSSProperties;
};

export const Formula: React.FC<FormulaProps> = ({
  tex,
  fontSize = 56,
  color = MATH_PALETTE.text,
  displayMode = true,
  opacity = 1,
  glow,
  style,
}) => {
  const html = useMemo(
    () =>
      katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: false,
      }),
    [tex, displayMode],
  );

  return (
    <span
      style={{
        display: "inline-block",
        fontSize,
        color,
        opacity,
        filter: glow ? `drop-shadow(0 0 14px ${glow})` : undefined,
        lineHeight: 1.15,
        ...style,
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
