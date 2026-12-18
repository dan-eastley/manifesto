"use client";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type ComponentRef, type Ref } from "react";
import { Platform, Text, TextInput, View, type TextInputProps } from "react-native";
import { C } from "@/ui/palette";

/** A TextInput instance (works with both class and function-component react-native typings). */
export type TextInputRef = ComponentRef<typeof TextInput>;

const hasFinePointer = () => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: fine)").matches;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** On web, grow a multiline input to fit its content (native does this itself). */
export function useAutoGrow(ref: React.RefObject<TextInputRef | null>, value: unknown, enabled: boolean) {
  useIsoLayoutEffect(() => {
    if (!enabled || Platform.OS !== "web") return;
    const node = ref.current as unknown as HTMLTextAreaElement | null;
    if (!node?.style) return;
    node.style.height = "auto";
    const chrome = node.offsetHeight - node.clientHeight;
    node.style.height = `${Math.max(48, node.scrollHeight + chrome)}px`;
  }, [value, enabled]);
}

const inputClass = (error?: string | null) =>
  `min-h-[48px] rounded-2xl border bg-surface px-4 py-3 font-sans text-base text-ink ${error ? "border-earth" : "border-transparent"}`;

type FieldProps = TextInputProps & {
  label: string;
  helper?: string;
  error?: string | null;
  example?: string;
  /** Hide the visible label when a surrounding title already says it (a11y name is kept). */
  hideLabel?: boolean;
  /** Start as one line and grow as the text wraps. */
  autoGrow?: boolean;
  /**
   * Focus on mount — on devices with a fine pointer only. On phones it would throw the
   * keyboard up over the page before the person has seen it.
   */
  autoFocus?: boolean;
  /** React 19: ref is a plain prop. */
  ref?: Ref<TextInputRef>;
};

export function TextField({ label, helper, error, example, hideLabel, autoGrow, autoFocus, ref, ...input }: FieldProps) {
  const inner = useRef<TextInputRef>(null);
  useImperativeHandle(ref, () => inner.current as TextInputRef);
  useAutoGrow(inner, input.value, !!autoGrow);
  useEffect(() => {
    if (autoFocus && hasFinePointer()) inner.current?.focus();
    // Mount only, like the native prop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View className="mt-4">
      {hideLabel ? null : <Text className="mb-2 font-sans text-sm font-semibold text-ink">{label}</Text>}
      <TextInput
        ref={inner}
        aria-label={label}
        aria-invalid={!!error}
        placeholderTextColor={C.placeholder}
        placeholder={input.placeholder ?? example}
        className={inputClass(error)}
        {...(autoGrow ? { multiline: true, numberOfLines: 1, submitBehavior: "submit" as const } : null)}
        {...input}
      />
      {error ? (
        <Text role="alert" className="mt-2 font-sans text-sm text-earth">
          {error}
        </Text>
      ) : helper ? (
        <Text className="mt-2 font-sans text-sm text-muted">{helper}</Text>
      ) : null}
    </View>
  );
}
