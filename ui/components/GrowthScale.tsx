"use client";
/**
 * Five-point growth scale (§2.7) — every icon is paired with its text label, always.
 * v1.3: a radio indicator on each option; icons are neutral placeholders until the
 * on-brand set lands (the old emoji were off brand). No borders — selection is a soft fill.
 */
import { Pressable, Text, View } from "react-native";
import { GROWTH_SCORE, GROWTH_STATES, type GrowthState } from "@/config/constants";
import { tx } from "@/config/i18n";
import { IconPlaceholder } from "./primitives";

export function GrowthScale({
  label,
  value,
  onChange,
  together,
}: {
  label: string;
  value: number | null | undefined;
  onChange: (score: number) => void;
  together?: boolean;
}) {
  return (
    <View role="radiogroup" aria-label={label} className="mt-3 flex-row justify-between">
      {GROWTH_STATES.map((s: GrowthState) => {
        const score = GROWTH_SCORE[s];
        const on = value === score;
        const name = tx(`growth.${s}.label`);
        const hint = tx(`growth.${s}.${together ? "together" : "solo"}`);
        return (
          <Pressable
            key={s}
            role="radio"
            aria-checked={on}
            aria-label={`${name} — ${hint}`}
            onPress={() => onChange(score)}
            className={`mx-0.5 min-h-[96px] flex-1 items-center justify-between rounded-2xl px-1 py-3 ${on ? "bg-sage-soft" : "bg-surface"}`}
          >
            <IconPlaceholder size={32} />
            <Text className={`mt-1 text-center font-sans text-xs ${on ? "font-semibold text-ink" : "text-muted"}`}>{name}</Text>
            <View
              aria-hidden
              className={`mt-2 h-5 w-5 items-center justify-center rounded-full border-2 ${on ? "border-moss" : "border-line"}`}
            >
              {on ? <View className="h-2.5 w-2.5 rounded-full bg-moss" /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
