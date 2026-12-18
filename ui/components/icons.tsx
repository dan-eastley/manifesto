"use client";
/**
 * App icons — Lucide (lucide-react-native), the one standard pack (Blueprint v1.4).
 * Callers use our semantic names; this map is the single place a name meets a Lucide glyph.
 * Always paired with visible text or an a11y label by callers (§9), so glyphs are aria-hidden.
 */
import { useContext } from "react";
import { OnNight } from "./primitives/text";
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleCheck,
  CircleHelp,
  DropletOff,
  Flower2,
  Heart,
  History,
  House,
  Leaf,
  LogOut,
  Mountain,
  MessageCircleHeart,
  Pencil,
  Repeat,
  Plus,
  Route,
  Settings,
  Sparkles,
  Sprout,
  Sunrise,
  TreeDeciduous,
  Trees,
  UserPlus,
  UserRound,
  Users,
  Wind,
  X,
  type LucideIcon,
} from "lucide-react-native";
import { View } from "react-native";
import { C } from "@/ui/palette";

const GLYPHS = {
  // Navigation
  home: House,
  tree: TreeDeciduous,
  checkins: CircleCheck,
  cog: Settings,
  activity: History,
  // The three layers
  horizon: Sunrise,
  path: Route,
  root: Sprout,
  // Check-in levels
  reflection: Leaf,
  retrospective: CalendarDays,
  seasonal: Trees,
  // Carats: small inline accents (bullets, button arrows, breadcrumbs, edit)
  plus: Plus,
  pencil: Pencil,
  arrow: ArrowRight,
  back: ChevronLeft,
  bullet: Leaf,
  calendar: CalendarClock,
  heart: Heart,
  chevronDown: ChevronDown,
  chevronUp: ChevronUp,
  chevronRight: ChevronRight,
  help: CircleHelp,
  close: X,
  // Growth scale
  thriving: Flower2,
  growing: Leaf,
  sprouting: Sprout,
  wilting: DropletOff,
  perishing: Wind,
  // Option & prompt accents
  prompt: MessageCircleHeart,
  start: Sparkles,
  join: UserPlus,
  rhythm: CalendarRange,
  years: Mountain,
  together: Users,
  person: UserRound,
  repeat: Repeat,
  signOut: LogOut,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof GLYPHS;

/** Dark green sampled from the landscape; used for every icon and carat. */
export const CARAT_COLOR = C.mossDeep;

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const Glyph = GLYPHS[name];
  // On a dark data card (v1.6) icons step up to the card's sage.
  const night = useContext(OnNight);
  return (
    <View aria-hidden>
      <Glyph size={size} color={color ?? (night ? C.nightMuted : CARAT_COLOR)} strokeWidth={1.8} />
    </View>
  );
}

/** A small carat (16px by default, on the 8px grid). */
export function Carat({ name, size = 16, color }: { name: IconName; size?: number; color?: string }) {
  return <Icon name={name} size={size} color={color} />;
}

export const NODE_ICON = { strategy: "horizon", principle: "path", guardrail: "root" } as const;
export const LEVEL_ICON = { reflection: "reflection", retrospective: "retrospective", seasonal: "seasonal" } as const;
