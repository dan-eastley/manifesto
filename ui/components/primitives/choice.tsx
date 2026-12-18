"use client";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { IconPlaceholder } from "./Card";

export type Option<V extends string> = { value: V; label: string; description?: string; icon?: ReactNode };

/**
 * Single-choice group, rendered as choice cards — the standard selection pattern.
 * `layout="row"` puts cards side by side (title, icon, short description, radio);
 * `layout="stack"` lists them vertically.
 */
export function RadioGroup<V extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
  layout = "stack",
}: {
  label: string;
  options: Option<V>[];
  value: V | null | undefined;
  onChange: (v: V) => void;
  disabled?: boolean;
  layout?: "stack" | "row";
}) {
  const row = layout === "row";
  return (
    <View role="radiogroup" aria-label={label} className={`mt-4 ${row ? "flex-row gap-2" : "gap-2"}`}>
      {options.map((o) => {
        const on = o.value === value;
        const radio = (
          <View className={`h-6 w-6 items-center justify-center rounded-full border-2 ${on ? "border-moss" : "border-line"}`}>
            {on ? <View className="h-3 w-3 rounded-full bg-moss" /> : null}
          </View>
        );
        return (
          <Pressable
            key={o.value}
            role="radio"
            aria-checked={on}
            aria-label={o.label}
            disabled={disabled}
            onPress={() => onChange(o.value)}
            className={`rounded-2xl p-4 transition-colors ${row ? "flex-1" : "min-h-[56px] flex-row items-center"} ${on ? "bg-sage-soft" : "bg-surface hover:bg-paper"}`}
          >
            {row ? (
              <>
                <View className="flex-row items-start justify-between">
                  {o.icon ?? <IconPlaceholder size={32} />}
                  {radio}
                </View>
                <Text className="mt-4 font-sans text-base font-semibold text-ink">{o.label}</Text>
                {o.description ? <Text className="mt-1 font-sans text-sm text-muted">{o.description}</Text> : null}
              </>
            ) : (
              <>
                {o.icon ? <View className="mr-3">{o.icon}</View> : null}
                <View className="flex-1">
                  <Text className="font-sans text-base font-semibold text-ink">{o.label}</Text>
                  {o.description ? <Text className="mt-1 font-sans text-sm text-muted">{o.description}</Text> : null}
                </View>
                <View className="ml-4">{radio}</View>
              </>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Compact segmented control (filters). */
export function Segmented<V extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option<V>[];
  value: V;
  onChange: (v: V) => void;
}) {
  return (
    <View role="radiogroup" aria-label={label} className="mt-4 flex-row flex-wrap rounded-full bg-surface p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            role="radio"
            aria-checked={on}
            aria-label={o.label}
            onPress={() => onChange(o.value)}
            className={`min-h-[40px] flex-1 items-center justify-center rounded-full px-4 transition-colors ${on ? "bg-sage" : "hover:bg-paper"}`}
          >
            <Text className={`font-sans text-sm ${on ? "font-semibold text-ink" : "text-muted"}`}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
