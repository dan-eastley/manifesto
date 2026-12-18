"use client";
import { useContext, type ReactNode } from "react";
import { Text, View } from "react-native";
import { Plant, type PlantName } from "../Plant";
import { OnTint } from "./text";

/**
 * A cream card. A title always comes with a one-line tagline under it, set tight to the title.
 * `plant` adds a small illustration, aligned left, beside the title and content.
 */
export function Card({
  title,
  tagline,
  children,
  className = "",
  plant,
  footer,
  tone = "surface",
}: {
  title?: string;
  tagline?: string;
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
      {title ? <CardTitle title={title} tagline={tagline} /> : null}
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

/** A small stat tile. Figures use tabular numerals so they don't jitter as they change. */
export function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl bg-paper px-2 py-2">
      <Text className="font-serif text-xl tabular-nums text-ink">{value}</Text>
      <Text className="font-sans text-xs text-muted">{label}</Text>
    </View>
  );
}

/** A card or section title with its tagline: tight together, then space before the content. */
export function CardTitle({ title, tagline }: { title: string; tagline?: string }) {
  return (
    <View className="mb-2">
      <Text role="heading" aria-level={2} className="font-serif text-lg leading-tight text-ink">
        {title}
      </Text>
      {tagline ? <Tagline>{tagline}</Tagline> : null}
    </View>
  );
}

function Tagline({ children }: { children: string }) {
  return <Text className={`mt-0.5 font-sans text-sm ${useContext(OnTint) ? "text-moss-deep" : "text-muted"}`}>{children}</Text>;
}
