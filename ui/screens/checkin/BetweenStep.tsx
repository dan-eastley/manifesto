"use client";
/** Seasonal: between two Horizons, ask before starting the next (or finish for now). */
import { View } from "react-native";
import { t } from "@/config/i18n";
import { Body, Button, Heading } from "../../components/primitives";
import { termOf, termsOf } from "../../lib/copy";
import type { Item } from "./model";
import { SaveFailed } from "./parts";

export function BetweenStep({
  item,
  remaining,
  failed,
  saving,
  canFinish,
  onNext,
  onFinish,
  onBack,
}: {
  item: Item;
  /** Horizons still to come after this one. */
  remaining: number;
  failed: boolean;
  saving: boolean;
  canFinish: boolean;
  onNext: () => void;
  onFinish: () => void;
  onBack: () => void;
}) {
  return (
    <View className="mt-4">
      <Heading level={2}>{t("checkins.betweenTitle", { name: item.name })}</Heading>
      <Body muted className="mt-2">
        {t("checkins.betweenBody", { count: remaining, term: remaining === 1 ? termOf(item.type) : termsOf(item.type) })}
      </Body>
      {failed ? <SaveFailed /> : null}
      <Button className="mt-6" label={t("checkins.startNext", { term: termOf(item.type) })} onPress={onNext} />
      <Button
        className="mt-2"
        variant="secondary"
        label={t("checkins.finishForNow")}
        busy={saving}
        disabled={!canFinish}
        onPress={onFinish}
      />
      <Button className="mt-2" variant="ghost" label={t("checkins.backOne")} onPress={onBack} />
    </View>
  );
}
