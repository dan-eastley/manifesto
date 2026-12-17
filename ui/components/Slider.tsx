"use client";
/**
 * Left-to-right slider with min/max labels. On web this is a native range input
 * (keyboard, screen-reader and pointer support for free). A native build would swap
 * in @react-native-community/slider behind the same props.
 */
import { Text, View } from "react-native";

export function Slider({
  label,
  value,
  min,
  max,
  onChange,
  valueText,
  minLabel,
  maxLabel,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  /** Human reading of the current value, e.g. "5 years". */
  valueText: string;
  minLabel: string;
  maxLabel: string;
}) {
  return (
    <View className="mt-4">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-sans text-sm font-semibold text-ink">{label}</Text>
        <Text className="font-serif text-lg text-ink">{valueText}</Text>
      </View>
      <View className="mt-2 rounded-2xl bg-surface px-4 py-2">
        <input
          type="range"
          className="mf-slider"
          aria-label={label}
          aria-valuetext={valueText}
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.currentTarget.value))}
        />
        <View className="flex-row justify-between">
          <Text className="font-sans text-xs text-muted">{minLabel}</Text>
          <Text className="font-sans text-xs text-muted">{maxLabel}</Text>
        </View>
      </View>
    </View>
  );
}
