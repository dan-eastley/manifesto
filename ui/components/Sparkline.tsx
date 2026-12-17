"use client";
/**
 * Trend SHAPE only (§2.8, v1.3): no arrows, no numbers, no axes, never a scoreboard. One point
 * per Check-In, so the line goes up or down with each one.
 *
 * Drawn as a small piece of the landscape (polish round, DECISIONS P-6). "The line" (Sprouting)
 * is the horizon: golden-hour sky above it, meadow below, and growth rises as a hill. The latest
 * Check-In is a gold sun. Compact rows reuse the hill without the sky. Colour marks the kind of
 * series (Together or Personal), never a person.
 *
 * Drawn at the measured pixel width (no stretched viewBox) so lines stay crisp at any size.
 */
import { useId, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { C } from "@/ui/palette";

export type SparkTone = "together" | "personal";

const TONE: Record<SparkTone, { stroke: string; fill: string }> = {
  together: { stroke: C.moss, fill: C.pine },
  personal: { stroke: C.earth, fill: C.coral },
};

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
  height,
  a11yLabel,
  variant = "row",
  tone = "together",
}: {
  shape: number[];
  height?: number;
  a11yLabel: string;
  variant?: "hero" | "row";
  tone?: SparkTone;
}) {
  const hero = variant === "hero";
  const h = height ?? (hero ? 144 : 48);
  const [width, setWidth] = useState(0);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (s: string) => `${s}${uid}`;
  const padX = hero ? 20 : 6;
  const padY = hero ? 16 : 5;
  const mid = h / 2;
  const n = Math.max(shape.length - 1, 1);
  const y = (v: number) => mid - (Math.max(-2, Math.min(2, v)) / 2) * (mid - padY);
  const x = (i: number) => padX + (i * (width - padX * 2)) / n;

  // A single Check-In still reads as a hill: a level ridge at its height, sun in the middle.
  const single = shape.length === 1;
  const pts: Pt[] = single
    ? [
        [padX, y(shape[0]!)],
        [width - padX, y(shape[0]!)],
      ]
    : shape.map((v, i) => [x(i), y(v)]);
  const sun: Pt = single ? [width / 2, y(shape[0]!)] : pts[pts.length - 1]!;
  const ridgeBody = shape.length ? smooth(pts, padY / 2, h - padY / 2) : "";
  const first = pts[0];
  const last = pts[pts.length - 1];
  // The hill runs edge to edge: level shoulders out to the sides, then down to the ground.
  const hill = `M0,${first?.[1].toFixed(1)} L${ridgeBody} L${width},${last?.[1].toFixed(1)} L${width},${h} L0,${h} Z`;
  const tone_ = TONE[tone];

  return (
    <View
      role="img"
      aria-label={a11yLabel}
      style={{ width: "100%", height: h }}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
    >
      {width > 0 && shape.length ? (
        <Svg width={width} height={h} aria-hidden>
          <Defs>
            <ClipPath id={id("clip")}>
              <Rect x={0} y={0} width={width} height={h} rx={hero ? 16 : 8} />
            </ClipPath>
            <LinearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.sunset} stopOpacity={0.6} />
              <Stop offset="0.6" stopColor={C.gold} stopOpacity={0.25} />
              <Stop offset="1" stopColor={C.earthSoft} stopOpacity={0.3} />
            </LinearGradient>
            <LinearGradient id={id("meadow")} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.meadow} stopOpacity={0.45} />
              <Stop offset="1" stopColor={C.sage} stopOpacity={0.6} />
            </LinearGradient>
            <LinearGradient id={id("hill")} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={hero ? C.pine : tone_.fill} stopOpacity={hero ? 1 : 0.35} />
              <Stop offset="1" stopColor={hero ? C.moss : tone_.fill} stopOpacity={hero ? 1 : 0} />
            </LinearGradient>
          </Defs>

          <G clipPath={`url(#${id("clip")})`}>
            {hero ? (
              <>
                <Rect x={0} y={0} width={width} height={mid} fill={`url(#${id("sky")})`} />
                <Rect x={0} y={mid} width={width} height={h - mid} fill={`url(#${id("meadow")})`} />
              </>
            ) : null}
            <Path d={hill} fill={`url(#${id("hill")})`} />
            {/* "The line": Sprouting, the horizon the hill rises above or sinks below. */}
            <Line
              x1={0}
              x2={width}
              y1={mid}
              y2={mid}
              stroke={hero ? C.surface : C.sageDeep}
              strokeOpacity={hero ? 0.6 : 1}
              strokeWidth={1}
              strokeDasharray="3 4"
            />
            <Path
              d={`M${ridgeBody}`}
              stroke={hero ? C.mossDeep : tone_.stroke}
              strokeWidth={hero ? 1.5 : 2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>

          {single
            ? null
            : pts
                .slice(0, -1)
                .map(([cx, cy], i) => <Circle key={i} cx={cx} cy={cy} r={hero ? 2.5 : 2} fill={hero ? C.surface : tone_.stroke} />)}
          {hero ? (
            <>
              <Circle cx={sun[0]} cy={sun[1]} r={6} fill={C.gold} stroke={C.surface} strokeWidth={2} />
            </>
          ) : (
            <Circle cx={sun[0]} cy={sun[1]} r={3.5} fill={tone_.stroke} stroke={C.surface} strokeWidth={1.5} />
          )}
        </Svg>
      ) : null}
    </View>
  );
}
