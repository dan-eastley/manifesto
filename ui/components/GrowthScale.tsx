"use client";
/** Five-point growth scale (§2.7) — every icon is paired with its text label, always. */
import { Pressable, Text, View } from "react-native";
import { GROWTH_ICON, GROWTH_SCORE, GROWTH_STATES, type GrowthState } from "@/config/constants";
import { tx } from "@/config/i18n";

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
            className={`mx-0.5 min-h-[76px] flex-1 items-center justify-center rounded-2xl border px-1 py-2 ${on ? "border-moss bg-sage-soft" : "border-line bg-surface"}`}
          >
            <Text className="text-2xl" aria-hidden>
              {GROWTH_ICON[s]}
            </Text>
            <Text className={`mt-1 text-center font-sans text-xs ${on ? "font-semibold text-ink" : "text-muted"}`}>{name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
