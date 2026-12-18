"use client";
/**
 * Presentational primitives (RN → web via RNW + NativeWind). No domain copy here —
 * callers pass strings from the locale layer.
 *
 * Visual language (Blueprint v1.2, re-coloured in v1.3): warm cream canvas over the landscape,
 * cream rounded cards, two landscape greens for buttons, no hairline borders on items,
 * sentence-case buttons, small olive "carats", and an 8px spacing grid
 * (spacing classes are even steps: 2 = 8px, 4 = 16px, 6 = 24px…).
 */
import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";

import { Platform, Pressable, ScrollView, Text, TextInput, View, type TextInputProps } from "react-native";
import { Carat, Icon, type IconName } from "./icons";
import { Plant, type PlantName } from "./Plant";
import { usePersistentState } from "../lib/persist";
import { C } from "@/ui/palette";

/** A TextInput instance (works with both class and function-component react-native typings). */
type TextInputRef = ComponentRef<typeof TextInput>;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <View className="flex-1">
      <ScrollView className="flex-1" contentContainerClassName="w-full max-w-content self-center px-4 pb-64 pt-4">
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

/** Standard page container: top-aligned, centred column. The deep bottom padding clears the tab bar and leaves room to see the landscape at the end of the page. */
export function Page({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <View className={`w-full max-w-content self-center px-4 pb-64 pt-4 ${className}`}>{children}</View>;
}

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
const OnTint = createContext(false);
function useMutedClass() {
  return useContext(OnTint) ? "text-moss-deep" : "text-muted";
}

export function Body({ children, muted, className = "" }: { children: ReactNode; muted?: boolean; className?: string }) {
  const mutedClass = useMutedClass();
  return <Text className={`font-sans text-base ${muted ? mutedClass : "text-ink"} ${className}`}>{children}</Text>;
}

export function Small({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Text className={`font-sans text-sm ${useMutedClass()} ${className}`}>{children}</Text>;
}

/** Section label: small caps above grouped content. */
export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <Text className={`font-sans text-xs font-semibold ${useMutedClass()} ${className}`}>{children}</Text>;
}

/** A cream card. `plant` adds a small illustration, aligned left, beside the title and content. */
export function Card({
  title,
  children,
  className = "",
  plant,
  footer,
  tone = "surface",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  plant?: PlantName;
  /** Full-width content under the plant row (e.g. a chart that needs the card's whole width). */
  footer?: ReactNode;
  /** "data": the two chart cards (How we're growing, Our Manifesto harmony) share one soft sage (v1.5). */
  tone?: "surface" | "data";
}) {
  const body = (
    <>
      {title ? (
        <Text role="heading" aria-level={2} className="mb-2 font-serif text-lg text-ink">
          {title}
        </Text>
      ) : null}
      {children}
    </>
  );
  return (
    <View className={`mt-4 rounded-3xl p-4 ${tone === "data" ? "bg-sage-soft" : "bg-surface"} ${className}`}>
      {plant ? (
        <View className="flex-row items-start">
          <Plant name={plant} size={48} className="mr-4" />
          <View className="flex-1">{body}</View>
        </View>
      ) : (
        body
      )}
      {footer}
    </View>
  );
}

/** A square placeholder for illustrations/icons still to come (24 or 32px). */
export function IconPlaceholder({ size = 24, className = "" }: { size?: 24 | 32 | 40; className?: string }) {
  return <View aria-hidden className={`rounded-lg bg-sage ${className}`} style={{ width: size, height: size }} />;
}

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "soft" | "danger";
  disabled?: boolean;
  busy?: boolean;
  a11yLabel?: string;
  /** Leading icon element. */
  icon?: ReactNode;
  /** Trailing carat (e.g. "arrow"). */
  carat?: IconName;
  /** Leading carat (e.g. "back", "pencil", "plus"). */
  leadingCarat?: IconName;
  className?: string;
};

/**
 * ≥48px touch target, keyboard-focusable, labelled. One primary per view: deep moss, so the
 * next step is never in doubt. Secondary and soft are the quieter landscape greens; danger
 * is reserved for removing things.
 */
export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  busy,
  a11yLabel,
  icon,
  carat,
  leadingCarat,
  className = "",
}: ButtonProps) {
  const base = "min-h-[48px] flex-row items-center justify-center rounded-full px-4 transition-opacity active:opacity-80";
  const styles = {
    primary: "bg-moss",
    secondary: "bg-sage",
    ghost: "bg-transparent px-2",
    soft: "bg-sage-soft",
    danger: "bg-earth-soft",
  }[variant];
  const text = { primary: "text-surface", ghost: "text-moss-deep", danger: "text-earth" }[variant as string] ?? "text-ink";
  const caratColor = variant === "primary" ? C.surface : variant === "danger" ? C.earth : undefined;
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
      {leadingCarat ? (
        <View className="mr-2">
          <Carat name={leadingCarat} color={caratColor} />
        </View>
      ) : null}
      <Text className={`font-sans text-sm font-semibold ${text}`}>{label}</Text>
      {carat ? (
        <View className="ml-2">
          <Carat name={carat} color={caratColor} />
        </View>
      ) : null}
    </Pressable>
  );
}

/** Two actions side by side, equal width. */
export function ButtonRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <View className={`mt-6 flex-row gap-2 ${className}`}>{children}</View>;
}

/** Back-to-parent breadcrumb with a back carat. */
export function Breadcrumb({ label, onPress, a11yLabel }: { label: string; onPress: () => void; a11yLabel?: string }) {
  return (
    <Pressable role="link" aria-label={a11yLabel ?? label} onPress={onPress} className="min-h-[32px] flex-row items-center self-start">
      <Carat name="back" />
      <Text numberOfLines={1} className="ml-1 font-sans text-sm text-muted">
        {label}
      </Text>
    </Pressable>
  );
}

/** A full-width tappable row (Settings, lists). `carat` defaults to an arrow when tappable. */
export function RowLink({
  label,
  value,
  onPress,
  a11yLabel,
  carat,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  a11yLabel?: string;
  carat?: IconName;
}) {
  return (
    <Pressable
      role={onPress ? "button" : undefined}
      aria-label={a11yLabel ?? label}
      onPress={onPress}
      disabled={!onPress}
      className="min-h-[48px] flex-row items-center justify-between py-2"
    >
      <Text className="font-sans text-base text-ink">{label}</Text>
      <View className="ml-4 flex-1 flex-row items-center justify-end">
        {value ? (
          <Text numberOfLines={1} className="flex-shrink font-sans text-base text-muted">
            {value}
          </Text>
        ) : null}
        {onPress ? (
          <View className="ml-2">
            <Carat name={carat ?? "arrow"} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/** On web, grow a multiline input to fit its content (native does this itself). */
function useAutoGrow(ref: React.RefObject<TextInputRef | null>, value: unknown, enabled: boolean) {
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
};

export const TextField = forwardRef<TextInputRef, FieldProps>(function TextField(
  { label, helper, error, example, hideLabel, autoGrow, ...input },
  ref,
) {
  const inner = useRef<TextInputRef>(null);
  useImperativeHandle(ref, () => inner.current as TextInputRef);
  useAutoGrow(inner, input.value, !!autoGrow);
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
});

/** Split stored text into bullet lines (stored as newline-separated text). */
export const toBullets = (text: string) =>
  text
    .split("\n")
    .map((l) => l.replace(/^\s*[•\-*]\s*/, "").trim())
    .filter(Boolean);

/**
 * A bulleted list editor. Starts with one bullet; Return adds the next; Backspace on an
 * empty bullet removes it. Each bullet auto-grows. Value is newline-separated text.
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
  const [lines, setLines] = useState<string[]>(() => {
    const l = value.split("\n").map((x) => x.replace(/^\s*[•\-*]\s*/, ""));
    return l.length ? l : [""];
  });
  const refs = useRef<(TextInputRef | null)[]>([]);
  const focusNext = useRef<number | null>(null);

  // Adopt external resets (e.g. "Save & add another" clears the form).
  useEffect(() => {
    if (value === "" && lines.join("\n") !== "") setLines([""]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (focusNext.current === null) return;
    refs.current[focusNext.current]?.focus();
    focusNext.current = null;
  });

  const commit = (next: string[]) => {
    setLines(next);
    onChange(next.join("\n"));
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
        {lines.map((line, i) => (
          <BulletRow
            key={i}
            ref={(r) => {
              refs.current[i] = r;
            }}
            a11yLabel={i === 0 ? label : pointA11y(i + 1)}
            placeholder={i === 0 ? example : undefined}
            value={line}
            onChangeText={(v) => commit(lines.map((l, j) => (j === i ? v.replace(/\n/g, " ") : l)))}
            onEnter={() => {
              focusNext.current = i + 1;
              commit([...lines.slice(0, i + 1), "", ...lines.slice(i + 1)]);
            }}
            onBackspaceEmpty={() => {
              if (lines.length === 1) return;
              focusNext.current = Math.max(0, i - 1);
              commit(lines.filter((_, j) => j !== i));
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

const BulletRow = forwardRef<
  TextInputRef,
  {
    a11yLabel: string;
    placeholder?: string;
    value: string;
    onChangeText: (v: string) => void;
    onEnter: () => void;
    onBackspaceEmpty: () => void;
  }
>(function BulletRow({ a11yLabel, placeholder, value, onChangeText, onEnter, onBackspaceEmpty }, ref) {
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
});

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
            className={`rounded-2xl p-4 ${row ? "flex-1" : "min-h-[56px] flex-row items-center"} ${on ? "bg-sage-soft" : "bg-surface"}`}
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
            className={`min-h-[40px] flex-1 items-center justify-center rounded-full px-4 ${on ? "bg-sage" : ""}`}
          >
            <Text className={`font-sans text-sm ${on ? "font-semibold text-ink" : "text-muted"}`}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * An expand/collapse card section. The toggle is a button with aria-expanded. The open/closed
 * choice is remembered on this device under `persistKey` (v1.3); `openNow` forces it open
 * (e.g. a deep link to the section).
 */
export function Collapsible({
  title,
  children,
  defaultOpen = false,
  openNow = false,
  persistKey,
  id,
  plant,
  tone = "surface",
}: {
  title: string;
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
    <View nativeID={id} className={`mt-4 rounded-3xl px-4 ${tone === "lime" ? "bg-lime" : "bg-surface"}`}>
      <Pressable
        role="button"
        aria-expanded={open}
        aria-label={title}
        onPress={() => setOpen((v) => !v)}
        className="min-h-[56px] flex-row items-center justify-between"
      >
        <View className="flex-1 flex-row items-center">
          {plant ? <Plant name={plant} size={40} className="mr-4" /> : null}
          <Text role="heading" aria-level={2} className="font-serif text-lg text-ink">
            {title}
          </Text>
        </View>
        <Icon name={open ? "chevronUp" : "chevronDown"} size={16} />
      </Pressable>
      {open ? (
        <OnTint.Provider value={tone !== "surface"}>
          <View className="pb-4">{children}</View>
        </OnTint.Provider>
      ) : null}
    </View>
  );
}

/** A small stat tile. */
export function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl bg-paper px-2 py-2">
      <Text className="font-serif text-xl text-ink">{value}</Text>
      <Text className="font-sans text-xs text-muted">{label}</Text>
    </View>
  );
}

export function Divider() {
  return <View className="my-2 h-px bg-line" />;
}
