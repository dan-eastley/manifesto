"use client";
import { useEffect, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { usePersistentState } from "../../lib/persist";
import { Icon } from "../icons";
import { Plant, type PlantName } from "../Plant";
import { Divider } from "./layout";
import { OnTint } from "./text";

/**
 * An expand/collapse card section. The toggle is a button with aria-expanded. The open/closed
 * choice is remembered on this device under `persistKey` (v1.3); `openNow` forces it open
 * (e.g. a deep link to the section).
 */
export function Collapsible({
  title,
  tagline,
  children,
  defaultOpen = false,
  openNow = false,
  persistKey,
  id,
  plant,
  tone = "surface",
}: {
  title: string;
  /** One line under the title, set tight to it (shown open or closed). */
  tagline?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  openNow?: boolean;
  persistKey: string;
  id?: string;
  plant?: PlantName;
  /** "lime": the activity sections (Recent, Manifesto and Check-In Activity) share the landscape's pale green. */
  tone?: "surface" | "lime";
}) {
  const [open, setOpen] = usePersistentState(`collapsible:${persistKey}`, defaultOpen);
  useEffect(() => {
    if (openNow) setOpen(true);
  }, [openNow, setOpen]);
  return (
    <View nativeID={id} className={`mt-4 rounded-3xl px-4 shadow-card ${tone === "lime" ? "bg-lime" : "bg-surface"}`}>
      <Pressable
        role="button"
        aria-expanded={open}
        aria-label={title}
        onPress={() => setOpen((v) => !v)}
        className="min-h-[56px] flex-row items-center justify-between hover:opacity-80"
      >
        <View className="flex-1 flex-row items-center">
          {plant ? <Plant name={plant} size={40} className="mr-4" /> : null}
          <Text role="heading" aria-level={2} className="font-serif text-lg leading-tight text-ink">
            {title}
          </Text>
        </View>
        <Icon name={open ? "chevronUp" : "chevronDown"} size={16} />
      </Pressable>
      {/* Outside the button, so the button's name stays its title (WCAG 2.5.3). */}
      {tagline ? (
        <Text className={`-mt-3 mb-3 font-sans text-sm ${plant ? "ml-14" : ""} ${tone === "lime" ? "text-moss-deep" : "text-muted"}`}>
          {tagline}
        </Text>
      ) : null}
      {open ? (
        <OnTint.Provider value={tone !== "surface"}>
          <View className="pb-4">{children}</View>
        </OnTint.Provider>
      ) : null}
    </View>
  );
}

/**
 * The activity section at the foot of Home, the Manifesto and Check-Ins (v1.6): the same rule
 * above it and the same pale green section on all three, with no illustration.
 */
export function ActivitySection(props: Omit<Parameters<typeof Collapsible>[0], "tone" | "plant">) {
  return (
    <>
      <Divider className="mb-2 mt-6" />
      <Collapsible {...props} tone="lime" />
    </>
  );
}
