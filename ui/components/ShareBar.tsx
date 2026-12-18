"use client";
/**
 * The harmony share bar (v1.6, DECISIONS D-2): one bar split by how much belongs to each voice,
 * Together and each member, in that voice's colour. Flat blocks with a small gap between them,
 * on the dark data panel. Counts only, never a score. Decorative: the table beside it carries
 * the numbers for screen readers.
 */
import { useState } from "react";
import { View } from "react-native";
import Svg, { Rect } from "react-native-svg";
import { C } from "@/ui/palette";

export function ShareBar({ parts, height = 12 }: { parts: { key: string; colour: string; count: number }[]; height?: number }) {
  const [width, setWidth] = useState(0);
  const total = parts.reduce((a, p) => a + p.count, 0);
  const shown = parts.filter((p) => p.count > 0);
  const gap = 2;
  const usable = Math.max(0, width - gap * Math.max(0, shown.length - 1));
  let at = 0;
  const segs = shown.map((p) => {
    const w = (p.count / total) * usable;
    const seg = { ...p, x: at, w };
    at += w + gap;
    return seg;
  });
  return (
    <View aria-hidden style={{ width: "100%", height }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {segs.length ? null : <Rect x={0} y={0} width={width} height={height} rx={2} fill={C.nightLine} />}
          {segs.map((s) => (
            <Rect key={s.key} x={s.x} y={0} width={Math.max(s.w, 1)} height={height} rx={2} fill={s.colour} />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

/** A small swatch matching a voice's colour, for column headers and legends. */
export function Swatch({ colour }: { colour: string }) {
  return <View aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: colour }} />;
}
