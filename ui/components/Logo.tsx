"use client";
/**
 * The Manifesto mark: Lucide's tree-deciduous in white on a landscape gradient
 * (olive → moss deep). Same art as ui/svg/logo.svg, which the app/PWA icons are rendered from.
 * Decorative — the app name beside it carries the meaning.
 */
import { View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { TreeDeciduous } from "lucide-react-native";
import { C } from "@/ui/palette";

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute" }}>
        <Defs>
          <LinearGradient id="manifesto-logo" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={C.olive} />
            <Stop offset="1" stopColor={C.mossDeep} />
          </LinearGradient>
        </Defs>
        <Rect width={24} height={24} rx={6} fill="url(#manifesto-logo)" />
      </Svg>
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <TreeDeciduous size={size * 0.62} color={C.white} strokeWidth={2} />
      </View>
    </View>
  );
}
