"use client";
/** Universal states (B0): calm skeletons, warm empty, human error, gentle offline. */
import { Text, View } from "react-native";
import { t } from "@/config/i18n";
import { useOnline } from "../providers/online";
import { Icon } from "./icons";
import { Body, Button, Heading } from "./primitives";

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <View aria-busy aria-label={t("states.loading")} className="mt-4">
      {Array.from({ length: lines }).map((_, i) => (
        <View key={i} className="mb-2 h-4 rounded-lg bg-line" style={{ width: `${90 - ((i * 23) % 40)}%` }} />
      ))}
      <View className="mt-2 h-24 rounded-3xl bg-surface" />
    </View>
  );
}

export function EmptyState({
  title,
  body,
  cta,
  onCta,
  ctaHref,
  ctaKind = "go",
}: {
  title: string;
  body: string;
  cta?: string;
  onCta?: () => void;
  /** Where the call to action goes, when it navigates. Prefer this to `onCta` for navigation. */
  ctaHref?: string;
  /** "add" plants something new (leading +); "go" takes you somewhere (trailing arrow). */
  ctaKind?: "add" | "go";
}) {
  return (
    <View className="mt-6 items-center rounded-3xl bg-surface px-6 py-8">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-sage-soft">
        <Icon name="sprouting" size={32} />
      </View>
      <View className="mt-4">
        <Heading level={2}>{title}</Heading>
      </View>
      <Body muted className="mt-2 text-center">
        {body}
      </Body>
      {cta && (onCta || ctaHref) ? (
        <Button
          className="mt-6"
          label={cta}
          leadingCarat={ctaKind === "add" ? "plus" : undefined}
          carat={ctaKind === "go" ? "arrow" : undefined}
          href={ctaHref}
          onPress={onCta}
        />
      ) : null}
    </View>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <View role="alert" className="mt-10 items-center px-4">
      <Icon name="growing" size={40} />
      <View className="mt-3">
        <Heading level={2}>{t("states.errorTitle")}</Heading>
      </View>
      <Body muted className="mt-2 text-center">
        {t("states.errorBody")}
      </Body>
      {onRetry ? <Button className="mt-5" variant="secondary" label={t("states.retry")} onPress={onRetry} /> : null}
    </View>
  );
}

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <View role="status" className="bg-earth-soft px-4 py-2">
      <Text className="text-center font-sans text-sm text-ink">
        {t("states.offline")} {t("states.writesPaused")}
      </Text>
    </View>
  );
}

/** Wraps query states so every screen handles loading / error consistently. */
export function QueryState({
  isPending,
  isError,
  refetch,
  children,
  lines,
}: {
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
  children: React.ReactNode;
  lines?: number;
}) {
  if (isPending) return <Skeleton lines={lines} />;
  if (isError) return <ErrorState onRetry={refetch} />;
  return <>{children}</>;
}
