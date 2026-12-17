"use client";
/**
 * Plant illustrations (ui/svg/plants), used sparingly as quiet accents: the Together /
 * Personal choice, Home's cards and the app mark. Always decorative — the text beside
 * them carries the meaning, so they're hidden from assistive tech.
 */
import { Image, View } from "react-native";
import cheese from "../svg/plants/22_3_mcm_plant.svg";
import leafy from "../svg/plants/3_6_mcm_plant.svg";
import potted from "../svg/plants/1_6_mcm_plant.svg";
import pair from "../svg/plants/2_6_mcm_plant.svg";
import personal from "../svg/plants/5_6_mcm_plant.svg";
import snake from "../svg/plants/7_6_mcm_plant.svg";
import together from "../svg/plants/13_4_mcm_plant.svg";

/** Next's static import gives `{ src, width, height }`; other bundlers may give the URL string. */
type Asset = string | { src: string; width?: number; height?: number };

const PLANTS = {
  together,
  personal,
  manifesto: cheese,
  growing: leafy,
  checkins: potted,
  invite: pair,
  mark: snake,
} satisfies Record<string, Asset>;

export type PlantName = keyof typeof PLANTS;

const srcOf = (a: Asset) => (typeof a === "string" ? a : a.src);

export function Plant({ name, size = 40, className = "" }: { name: PlantName; size?: number; className?: string }) {
  return (
    <View aria-hidden className={className} style={{ width: size, height: size }}>
      <Image source={{ uri: srcOf(PLANTS[name]) }} resizeMode="contain" style={{ width: size, height: size }} />
    </View>
  );
}
