"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Text, TextInput, View } from "react-native";
import { C } from "@/ui/palette";
import { Carat } from "../icons";
import { useAutoGrow, type TextInputRef } from "./TextField";

/** Split stored text into bullet lines (stored as newline-separated text). */
export const toBullets = (text: string) =>
  text
    .split("\n")
    .map((l) => l.replace(/^\s*[•\-*]\s*/, "").trim())
    .filter(Boolean);

type Line = { id: number; text: string };

/**
 * A bulleted list editor. Starts with one bullet; Return adds the next; Backspace on an
 * empty bullet removes it. Each bullet auto-grows. Value is newline-separated text.
 * Each line keeps a stable id, so inserting or removing a bullet never moves the
 * cursor or focus to a neighbour.
 */
export function BulletListField({
  label,
  helper,
  example,
  error,
  value,
  onChange,
  pointA11y,
}: {
  label: string;
  helper?: string;
  example?: string;
  error?: string | null;
  value: string;
  onChange: (v: string) => void;
  /** a11y name for bullets after the first, e.g. (n) => `${label}, point ${n}`. */
  pointA11y: (n: number) => string;
}) {
  const nextId = useRef(0);
  const line = (text: string): Line => ({ id: nextId.current++, text });
  const [lines, setLines] = useState<Line[]>(() => {
    const l = value.split("\n").map((x) => line(x.replace(/^\s*[•\-*]\s*/, "")));
    return l.length ? l : [line("")];
  });
  const refs = useRef(new Map<number, TextInputRef | null>());
  const focusNext = useRef<number | null>(null);

  // Adopt external resets (e.g. "Save & add another" clears the form).
  useEffect(() => {
    if (value === "" && lines.some((l) => l.text !== "")) setLines([line("")]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (focusNext.current === null) return;
    refs.current.get(focusNext.current)?.focus();
    focusNext.current = null;
  });

  const commit = (next: Line[]) => {
    setLines(next);
    onChange(next.map((l) => l.text).join("\n"));
  };

  return (
    <View className="mt-4">
      <Text className="mb-1 font-sans text-sm font-semibold text-ink">{label}</Text>
      {helper ? <Text className="mb-2 font-sans text-sm text-muted">{helper}</Text> : null}
      <View
        role="list"
        aria-label={label}
        className={`rounded-2xl border bg-surface px-4 py-2 ${error ? "border-earth" : "border-transparent"}`}
      >
        {lines.map((l, i) => (
          <BulletRow
            key={l.id}
            ref={(r) => {
              refs.current.set(l.id, r);
            }}
            a11yLabel={i === 0 ? label : pointA11y(i + 1)}
            placeholder={i === 0 ? example : undefined}
            value={l.text}
            onChangeText={(v) => commit(lines.map((x) => (x.id === l.id ? { ...x, text: v.replace(/\n/g, " ") } : x)))}
            onEnter={() => {
              const added = line("");
              focusNext.current = added.id;
              commit([...lines.slice(0, i + 1), added, ...lines.slice(i + 1)]);
            }}
            onBackspaceEmpty={() => {
              if (lines.length === 1) return;
              focusNext.current = lines[Math.max(0, i - 1)]!.id;
              refs.current.delete(l.id);
              commit(lines.filter((x) => x.id !== l.id));
            }}
          />
        ))}
      </View>
      {error ? (
        <Text role="alert" className="mt-2 font-sans text-sm text-earth">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function BulletRow({
  a11yLabel,
  placeholder,
  value,
  onChangeText,
  onEnter,
  onBackspaceEmpty,
  ref,
}: {
  a11yLabel: string;
  placeholder?: string;
  value: string;
  onChangeText: (v: string) => void;
  onEnter: () => void;
  onBackspaceEmpty: () => void;
  ref?: Ref<TextInputRef>;
}) {
  const inner = useRef<TextInputRef>(null);
  useImperativeHandle(ref, () => inner.current as TextInputRef);
  useAutoGrow(inner, value, true);
  return (
    <View role="listitem" className="flex-row items-start">
      <View className="mr-2 pt-4">
        <Carat name="bullet" />
      </View>
      <TextInput
        ref={inner}
        aria-label={a11yLabel}
        placeholder={placeholder}
        placeholderTextColor={C.placeholder}
        value={value}
        onChangeText={onChangeText}
        multiline
        numberOfLines={1}
        submitBehavior="submit"
        onSubmitEditing={onEnter}
        onKeyPress={(e) => {
          if (e.nativeEvent.key === "Backspace" && value === "") onBackspaceEmpty();
        }}
        className="min-h-[48px] flex-1 py-3 font-sans text-base text-ink"
      />
    </View>
  );
}
