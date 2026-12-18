"use client";
import { Pressable, Text, View } from "react-native";
import { useLink } from "../../platform/nav";
import { Carat, type IconName } from "../icons";

/** Back-to-parent breadcrumb with a back carat. A real link. */
export function Breadcrumb({ label, href, a11yLabel }: { label: string; href: string; a11yLabel?: string }) {
  const link = useLink();
  return (
    <Pressable
      {...link(href)}
      aria-label={a11yLabel ?? label}
      className="min-h-[32px] flex-row items-center self-start rounded-lg hover:opacity-80"
    >
      <Carat name="back" />
      <Text numberOfLines={1} className="ml-1 font-sans text-sm text-muted">
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * A full-width row (Settings, lists). `href` makes it a link (it goes somewhere);
 * `onPress` makes it a button (it opens or does something here). `carat` defaults
 * to an arrow when it's interactive.
 */
export function RowLink({
  label,
  value,
  href,
  onPress,
  a11yLabel,
  carat,
}: {
  label: string;
  value?: string;
  href?: string;
  onPress?: () => void;
  a11yLabel?: string;
  carat?: IconName;
}) {
  const link = useLink();
  const interactive = !!(href || onPress);
  const action = href ? link(href) : onPress ? { role: "button" as const, onPress } : {};
  return (
    <Pressable
      {...action}
      // Named by its visible text unless overridden, so voice control can target what's on
      // screen (WCAG 2.5.3, label in name).
      aria-label={a11yLabel}
      disabled={!interactive}
      className={`-mx-2 min-h-[48px] flex-row items-center justify-between rounded-xl px-2 py-2 ${interactive ? "hover:bg-paper" : ""}`}
    >
      <Text className="font-sans text-base text-ink">{label}</Text>
      <View className="ml-4 flex-1 flex-row items-center justify-end">
        {value ? (
          <Text numberOfLines={1} className="flex-shrink font-sans text-base text-muted">
            {value}
          </Text>
        ) : null}
        {interactive ? (
          <View className="ml-2">
            <Carat name={carat ?? "arrow"} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
