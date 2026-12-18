"use client";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { C } from "@/ui/palette";
import { useLink } from "../../platform/nav";
import { Carat, type IconName } from "../icons";

type ButtonProps = {
  label: string;
  /** An action. For navigation, pass `href` instead so it's a real link. */
  onPress?: () => void;
  /** Navigates: rendered as a link (new-tab, prefetch, announced as a link). */
  href?: string;
  variant?: "primary" | "secondary" | "ghost" | "soft" | "danger";
  disabled?: boolean;
  busy?: boolean;
  a11yLabel?: string;
  /** Leading icon element. */
  icon?: ReactNode;
  /** Trailing carat (e.g. "arrow"). */
  carat?: IconName;
  /** Leading carat (e.g. "back", "pencil", "plus"). */
  leadingCarat?: IconName;
  className?: string;
};

const VARIANT = {
  primary: "bg-moss hover:bg-moss-deep",
  secondary: "bg-sage hover:bg-sage-deep",
  ghost: "bg-transparent px-2 hover:bg-sage-soft",
  soft: "bg-sage-soft hover:bg-sage",
  danger: "bg-earth-soft hover:opacity-90",
} as const;

/**
 * ≥48px touch target, keyboard-focusable, labelled. One primary per view: deep moss, so the
 * next step is never in doubt. Secondary and soft are the quieter landscape greens; danger
 * is reserved for removing things. Hover deepens the fill one step (pointer devices only).
 */
export function Button({
  label,
  onPress,
  href,
  variant = "primary",
  disabled,
  busy,
  a11yLabel,
  icon,
  carat,
  leadingCarat,
  className = "",
}: ButtonProps) {
  const link = useLink();
  const base = "min-h-[48px] flex-row items-center justify-center rounded-full px-4 transition-colors active:opacity-80";
  const text = { primary: "text-surface", ghost: "text-moss-deep", danger: "text-earth" }[variant as string] ?? "text-ink";
  const caratColor = variant === "primary" ? C.surface : variant === "danger" ? C.earth : undefined;
  const off = disabled || busy;
  const action = href && !off ? link(href) : { role: "button" as const, onPress };
  return (
    <Pressable
      {...action}
      aria-label={a11yLabel ?? label}
      aria-disabled={off}
      aria-busy={busy || undefined}
      disabled={off}
      className={`${base} ${VARIANT[variant]} ${off ? "opacity-50" : ""} ${className}`}
    >
      {icon ? <View className="mr-2">{icon}</View> : null}
      {leadingCarat ? (
        <View className="mr-2">
          <Carat name={leadingCarat} color={caratColor} />
        </View>
      ) : null}
      <Text className={`font-sans text-sm font-semibold ${text}`}>{label}</Text>
      {carat ? (
        <View className="ml-2">
          <Carat name={carat} color={caratColor} />
        </View>
      ) : null}
    </Pressable>
  );
}
