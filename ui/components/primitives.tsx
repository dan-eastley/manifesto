"use client";
/**
 * Presentational primitives (RN → web via RNW + NativeWind). No domain copy here —
 * callers pass strings from the locale layer.
 */
import { forwardRef, type ReactNode } from "react";
import { Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from "react-native";

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <View className="flex-1 bg-paper">
      <ScrollView className="flex-1" contentContainerClassName="w-full max-w-content self-center px-5 pb-28 pt-4">
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

export function Heading({ children, level = 1 }: { children: ReactNode; level?: 1 | 2 | 3 }) {
  const size = level === 1 ? "text-3xl" : level === 2 ? "text-xl" : "text-lg";
  return (
    <Text role="heading" aria-level={level} className={`font-serif ${size} text-ink`}>
      {children}
    </Text>
  );
}

export function Body({ children, muted, className = "" }: { children: ReactNode; muted?: boolean; className?: string }) {
  return <Text className={`font-sans text-base leading-6 ${muted ? "text-muted" : "text-ink"} ${className}`}>{children}</Text>;
}

export function Small({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Text className={`font-sans text-sm leading-5 text-muted ${className}`}>{children}</Text>;
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <View className={`mt-4 rounded-2xl border border-line bg-surface p-4 ${className}`}>
      {title ? (
        <Text role="heading" aria-level={2} className="mb-2 font-serif text-lg text-ink">
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "soft";
  disabled?: boolean;
  busy?: boolean;
  a11yLabel?: string;
  icon?: ReactNode;
  className?: string;
};

/** ≥44px touch target, keyboard-focusable, labelled. */
export function Button({ label, onPress, variant = "primary", disabled, busy, a11yLabel, icon, className = "" }: ButtonProps) {
  const base = "min-h-[44px] flex-row items-center justify-center rounded-full px-5";
  const styles = {
    primary: "bg-moss",
    secondary: "border border-moss bg-transparent",
    ghost: "bg-transparent px-2",
    soft: "bg-sage-soft",
  }[variant];
  const text = { primary: "text-paper", secondary: "text-moss-deep", ghost: "text-moss-deep underline", soft: "text-moss-deep" }[variant];
  const off = disabled || busy;
  return (
    <Pressable
      role="button"
      aria-label={a11yLabel ?? label}
      aria-disabled={off}
      disabled={off}
      onPress={onPress}
      className={`${base} ${styles} ${off ? "opacity-50" : ""} ${className}`}
    >
      {icon ? <View className="mr-2">{icon}</View> : null}
      <Text className={`font-sans text-base font-semibold ${text}`}>{label}</Text>
    </Pressable>
  );
}

/** A full-width tappable row (Settings, lists). */
export function RowLink({ label, value, onPress, a11yLabel }: { label: string; value?: string; onPress?: () => void; a11yLabel?: string }) {
  return (
    <Pressable
      role={onPress ? "button" : undefined}
      aria-label={a11yLabel ?? label}
      onPress={onPress}
      disabled={!onPress}
      className="min-h-[48px] flex-row items-center justify-between border-b border-line py-2"
    >
      <Text className="font-sans text-base text-ink">{label}</Text>
      <View className="ml-3 flex-1 flex-row items-center justify-end">
        {value ? (
          <Text numberOfLines={1} className="font-sans text-base text-muted">
            {value}
          </Text>
        ) : null}
        {onPress ? <Text className="ml-2 font-sans text-lg text-muted">›</Text> : null}
      </View>
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; helper?: string; error?: string | null; example?: string };

export const TextField = forwardRef<TextInput, FieldProps>(function TextField({ label, helper, error, example, ...input }, ref) {
  return (
    <View className="mt-4">
      <Text className="mb-1 font-sans text-sm font-semibold text-ink">{label}</Text>
      <TextInput
        ref={ref}
        aria-label={label}
        aria-invalid={!!error}
        placeholderTextColor="#8C887B"
        placeholder={input.placeholder ?? example}
        className={`min-h-[48px] rounded-xl border bg-surface px-3 py-2 font-sans text-base text-ink ${error ? "border-earth" : "border-line"}`}
        {...input}
      />
      {error ? (
        <Text role="alert" className="mt-1 font-sans text-sm text-earth">
          {error}
        </Text>
      ) : helper ? (
        <Text className="mt-1 font-sans text-sm text-muted">{helper}</Text>
      ) : null}
    </View>
  );
});

export type Option<V extends string> = { value: V; label: string; description?: string };

/** Single-choice radio group (check-in questions, ownership, rhythm). */
export function RadioGroup<V extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: Option<V>[];
  value: V | null | undefined;
  onChange: (v: V) => void;
  disabled?: boolean;
}) {
  return (
    <View role="radiogroup" aria-label={label} className="mt-3">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            role="radio"
            aria-checked={on}
            aria-label={o.label}
            disabled={disabled}
            onPress={() => onChange(o.value)}
            className={`mb-2 min-h-[48px] flex-row items-center rounded-xl border px-3 py-2 ${on ? "border-moss bg-sage-soft" : "border-line bg-surface"}`}
          >
            <View className={`mr-3 h-5 w-5 items-center justify-center rounded-full border-2 ${on ? "border-moss" : "border-muted"}`}>
              {on ? <View className="h-2.5 w-2.5 rounded-full bg-moss" /> : null}
            </View>
            <View className="flex-1">
              <Text className="font-sans text-base text-ink">{o.label}</Text>
              {o.description ? <Text className="font-sans text-sm text-muted">{o.description}</Text> : null}
            </View>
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
    <View role="radiogroup" aria-label={label} className="mt-3 flex-row flex-wrap rounded-full bg-sage-soft p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            role="radio"
            aria-checked={on}
            aria-label={o.label}
            onPress={() => onChange(o.value)}
            className={`min-h-[44px] flex-1 items-center justify-center rounded-full px-3 ${on ? "bg-surface" : ""}`}
          >
            <Text className={`font-sans text-sm ${on ? "font-semibold text-ink" : "text-muted"}`}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Divider() {
  return <View className="my-3 h-px bg-line" />;
}
