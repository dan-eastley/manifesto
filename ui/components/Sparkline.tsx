"use client";
/**
 * Trend SHAPE only (§2.8): a soft line against the Sprouting baseline. No arrows,
 * no numbers, no axes — never a scoreboard. v1.3: one point per Check-In, so the
 * line goes up or down with each one. Drawn at the measured pixel width (no
 * stretched viewBox) so the line and its points stay crisp at any size.
 */
import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { C } from "@/ui/palette";

export function Sparkline({ shape, height = 56, a11yLabel }: { shape: number[]; height?: number; a11yLabel: string }) {
  const [width, setWidth] = useState(0);
  const pad = 6;
  const n = Math.max(shape.length - 1, 1);
  const x = (i: number) => (shape.length === 1 ? width / 2 : pad + (i * (width - pad * 2)) / n);
  const y = (v: number) => height / 2 - (Math.max(-2, Math.min(2, v)) / 2) * (height / 2 - pad);
  const d = shape.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <View
      role="img"
      aria-label={a11yLabel}
      style={{ width: "100%", height }}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
    >
      {width > 0 ? (
        <Svg width={width} height={height} aria-hidden>
          <Line x1={0} x2={width} y1={height / 2} y2={height / 2} stroke={C.sageDeep} strokeWidth={1} strokeDasharray="3 4" />
          {shape.length > 1 ? (
            <Path d={d} stroke={C.moss} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ) : null}
          {shape.map((v, i) => (
            <Circle key={i} cx={x(i)} cy={y(v)} r={i === shape.length - 1 ? 4 : 2.5} fill={C.moss} />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}
