"use client";
import { createContext, useContext, type ReactNode } from "react";
import { Text, View } from "react-native";

export function Heading({ children, level = 1 }: { children: ReactNode; level?: 1 | 2 | 3 }) {
  const size = level === 1 ? "text-3xl" : level === 2 ? "text-xl" : "text-lg";
  return (
    <Text role="heading" aria-level={level} className={`font-serif ${size} text-ink`}>
      {children}
    </Text>
  );
}

/** Page title (h1) with its motivational tagline — every page has one. */
export function PageTitle({ title, tagline, right }: { title: string; tagline?: string; right?: ReactNode }) {
  return (
    <View className="mb-2 flex-row items-start justify-between">
      <View className="flex-1 pr-2">
        <Heading>{title}</Heading>
        {tagline ? <Text className="mt-2 font-sans text-sm text-muted">{tagline}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/**
 * True inside a tinted surface (the lime activity sections). Muted text there would miss 4.5:1,
 * so secondary text steps up to the deep moss instead.
 */
export const OnTint = createContext(false);

/** True inside a dark data card (v1.6): text steps up to cream, secondary text to sage. */
export const OnNight = createContext(false);

function useMutedClass() {
  const night = useContext(OnNight);
  const tint = useContext(OnTint);
  return night ? "text-night-muted" : tint ? "text-moss-deep" : "text-muted";
}
function useInkClass() {
  return useContext(OnNight) ? "text-paper" : "text-ink";
}

export function Body({ children, muted, className = "" }: { children: ReactNode; muted?: boolean; className?: string }) {
  const mutedClass = useMutedClass();
  const inkClass = useInkClass();
  return <Text className={`font-sans text-base ${muted ? mutedClass : inkClass} ${className}`}>{children}</Text>;
}

export function Small({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Text className={`font-sans text-sm ${useMutedClass()} ${className}`}>{children}</Text>;
}

/** Section label: small caps above grouped content. */
export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Text className={`font-sans text-xs font-semibold ${useMutedClass()} ${className}`}>{children}</Text>;
}
