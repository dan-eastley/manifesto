"use client";
/**
 * Manifesto Harmony's share bar (polish round, DECISIONS P-7): one rounded bar split by how much
 * is Together and how much is Personal. Counts only, never a score. Colour marks the kind
 * (Together: pine to moss, Personal: sunset to coral), never a person: both partners' Personal
 * segments share one colour and are told apart by order and the column names beside them.
 * Decorative: the table next to it carries the numbers for screen readers.
 */
import { useId, useState } from "react";
import { View } from "react-native";
import Svg, { ClipPath, Defs, G, LinearGradient, Rect, Stop } from "react-native-svg";
import { C } from "@/ui/palette";

export type ShareKind = "together" | "personal";

export const SHARE_FILL: Record<ShareKind, [string, string]> = {
  together: [C.pine, C.mossDeep],
  personal: [C.sunset, C.coral],
};

export function ShareBar({ parts, height = 20 }: { parts: { key: string; kind: ShareKind; count: number }[]; height?: number }) {
  const [width, setWidth] = useState(0);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const total = parts.reduce((a, p) => a + p.count, 0);
  const shown = parts.filter((p) => p.count > 0);
  const gap = 3;
  const usable = Math.max(0, width - gap * Math.max(0, shown.length - 1));
  let at = 0;
  const segs = shown.map((p) => {
    const w = (p.count / total) * usable;
    const seg = { ...p, x: at, w };
    at += w + gap;
    return seg;
  });
  const r = height / 2;
  return (
    <View aria-hidden style={{ width: "100%", height }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Defs>
            <ClipPath id={`bar${uid}`}>
              <Rect x={0} y={0} width={width} height={height} rx={r} />
            </ClipPath>
            {(Object.keys(SHARE_FILL) as ShareKind[]).map((k) => (
              <LinearGradient key={k} id={`${k}${uid}`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={SHARE_FILL[k][0]} />
                <Stop offset="1" stopColor={SHARE_FILL[k][1]} />
              </LinearGradient>
            ))}
          </Defs>
          <G clipPath={`url(#bar${uid})`}>
            <Rect x={0} y={0} width={width} height={height} fill={C.line} />
            {segs.map((s) => (
              <Rect key={s.key} x={s.x} y={0} width={s.w} height={height} fill={`url(#${s.kind}${uid})`} />
            ))}
          </G>
        </Svg>
      ) : null}
    </View>
  );
}

/** A small swatch matching a ShareBar segment, for column headers and legends. */
export function ShareSwatch({ kind }: { kind: ShareKind }) {
  return <View aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: SHARE_FILL[kind][1] }} />;
}
