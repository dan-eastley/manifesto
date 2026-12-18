"use client";
/**
 * Trend SHAPE only (§2.8, v1.3): no arrows, no numbers, no axes, never a scoreboard. One point
 * per Check-In, so the line goes up or down with each one.
 *
 * v1.6 (DECISIONS D-4): drawn flat on the dark data panel in the voice's own colour. "The line"
 * (Sprouting) is a dashed hairline across the middle; the shape is a 2px line with a faint flat
 * band between it and the line, and the latest Check-In is a dot. No gradients.
 *
 * Drawn at the measured pixel width (no stretched viewBox) so lines stay crisp at any size.
 */
import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { C } from "@/ui/palette";

type Pt = [number, number];

/** A smooth (Catmull-Rom → Bézier) path through points, control points kept inside [lo, hi]. */
function smooth(pts: Pt[], lo: number, hi: number) {
  const clamp = (v: number) => Math.max(lo, Math.min(hi, v));
  const p00 = pts[0]!;
  let d = `${p00[0].toFixed(1)},${p00[1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = (pts[i - 1] ?? pts[i])!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = clamp(p1[1] + (p2[1] - p0[1]) / 6);
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = clamp(p2[1] - (p3[1] - p1[1]) / 6);
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

export function Sparkline({
  shape,
  colour,
  height = 48,
  a11yLabel,
}: {
  shape: number[];
  colour: string;
  height?: number;
  a11yLabel: string;
}) {
  const h = height;
  const [width, setWidth] = useState(0);
  const padX = 6;
  const padY = 6;
  const mid = h / 2;
  const n = Math.max(shape.length - 1, 1);
  const y = (v: number) => mid - (Math.max(-2, Math.min(2, v)) / 2) * (mid - padY);
  const x = (i: number) => padX + (i * (width - padX * 2)) / n;

  // A single Check-In draws as a level line at its height, its dot in the middle.
  const single = shape.length === 1;
  const pts: Pt[] = single
    ? [
        [padX, y(shape[0]!)],
        [width - padX, y(shape[0]!)],
      ]
    : shape.map((v, i) => [x(i), y(v)]);
  const latest: Pt = single ? [width / 2, y(shape[0]!)] : pts[pts.length - 1]!;
  const ridge = shape.length ? smooth(pts, padY / 2, h - padY / 2) : "";
  const first = pts[0];
  const last = pts[pts.length - 1];
  // The band between the shape and "the line": above it when flourishing, below when not.
  const band = `M${first?.[0].toFixed(1)},${mid} L${ridge} L${last?.[0].toFixed(1)},${mid} Z`;

  return (
    <View
      role="img"
      aria-label={a11yLabel}
      style={{ width: "100%", height: h }}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
    >
      {width > 0 && shape.length ? (
        <Svg width={width} height={h} aria-hidden>
          <Path d={band} fill={colour} fillOpacity={0.18} />
          <Line x1={0} x2={width} y1={mid} y2={mid} stroke={C.nightMuted} strokeOpacity={0.5} strokeWidth={1} strokeDasharray="3 4" />
          <Path d={`M${ridge}`} stroke={colour} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={latest[0]} cy={latest[1]} r={4} fill={colour} stroke={C.night} strokeWidth={2} />
        </Svg>
      ) : null}
    </View>
  );
}
