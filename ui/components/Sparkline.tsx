"use client";
/**
 * Trend SHAPE only (§2.8): a soft line against the baseline. No arrows, no numbers,
 * no axes — never a scoreboard. Gaps (no check-ins that week) break the line.
 */
import Svg, { Line, Path } from "react-native-svg";

export function Sparkline({
  shape,
  width = 240,
  height = 48,
  a11yLabel,
}: {
  shape: (number | null)[];
  width?: number;
  height?: number;
  a11yLabel: string;
}) {
  const pad = 4;
  const n = Math.max(shape.length - 1, 1);
  const x = (i: number) => pad + (i * (width - pad * 2)) / n;
  const y = (v: number) => height / 2 - (Math.max(-2, Math.min(2, v)) / 2) * (height / 2 - pad);
  let d = "";
  let pen = false;
  shape.forEach((v, i) => {
    if (v === null) {
      pen = false;
      return;
    }
    d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
    pen = true;
  });
  const single = shape.filter((v) => v !== null).length === 1;
  const lastIdx = shape.findLastIndex((v) => v !== null);
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={a11yLabel}>
      <Line x1={0} x2={width} y1={height / 2} y2={height / 2} stroke="#DDD6C6" strokeWidth={1} strokeDasharray="3 4" />
      {d ? <Path d={d} stroke="#4F6B47" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
      {single && lastIdx >= 0 ? (
        <Path d={`M${x(lastIdx) - 0.1},${y(shape[lastIdx]!)} l0.2,0`} stroke="#4F6B47" strokeWidth={6} strokeLinecap="round" />
      ) : null}
    </Svg>
  );
}
