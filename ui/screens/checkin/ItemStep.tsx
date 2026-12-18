"use client";
/**
 * One step on one item: how it's growing (the growth scale), its questions, then the
 * step controls — back, undo (Reflection), skip, next, and finish on the last step.
 */
import { View } from "react-native";
import type { Level } from "@/config/constants";
import { t } from "@/config/i18n";
import { GrowthScale } from "../../components/GrowthScale";
import { Body, Button, Small } from "../../components/primitives";
import type { Entry, Item, SessionData, Step } from "./model";
import { ItemHeading, Question, SaveFailed } from "./parts";

const GROWTH_PROMPT = {
  reflection: "checkins.howFeeling",
  retrospective: "checkins.overall",
  seasonal: "checkins.stillTrue",
} as const satisfies Record<Level, string>;

export function ItemStep({
  level,
  data,
  item,
  step,
  stepIndex,
  stepCount,
  dots,
  online,
  entry,
  together,
  canUndo,
  failed,
  saving,
  canFinish,
  onDetails,
  onGrowth,
  onAnswer,
  onBack,
  onNext,
  onUndo,
  onFinish,
}: {
  level: Level;
  data: SessionData;
  item: Item;
  step: Step;
  stepIndex: number;
  stepCount: number;
  /** Progress dots for this stretch: the current Horizon's questions in a Seasonal, every step otherwise. */
  dots: { index: number; count: number };
  online: boolean;
  entry: Entry;
  together: boolean;
  canUndo: boolean;
  failed: boolean;
  saving: boolean;
  canFinish: boolean;
  onDetails: () => void;
  onGrowth: (growth: number) => void;
  onAnswer: (question: string, option: string) => void;
  onBack: () => void;
  onNext: () => void;
  onUndo: () => void;
  onFinish: () => void;
}) {
  const atEnd = stepIndex >= stepCount - 1;
  const needsGrowth = step.kind !== "question" && entry.growth === undefined;
  const hasPrimary = atEnd || level !== "reflection";
  // Say why the main button is waiting, rather than leaving it silently disabled.
  const blocked = !hasPrimary
    ? null
    : needsGrowth
      ? t("checkins.needsGrowth")
      : atEnd && !canFinish && !online
        ? t("checkins.offlineHint")
        : null;
  const question = step.kind === "question" ? data.questions.find((x) => x.key === step.question) : undefined;
  return (
    <View>
      {level === "seasonal" && step.kind === "growth" ? (
        <Body muted className="mt-3">
          {t("checkins.seasonalIntro")}
        </Body>
      ) : null}
      <ItemHeading item={item} onDetails={onDetails} />

      {step.kind !== "question" ? (
        <>
          <Body className="mt-4 font-semibold">{t(GROWTH_PROMPT[level])}</Body>
          <GrowthScale label={item.name} together={together} value={entry.growth} onChange={onGrowth} />
        </>
      ) : null}

      {step.kind === "retro"
        ? data.questions.map((qq) => (
            <Question key={qq.key} qKey={qq.key} options={qq.options} value={entry.answers[qq.key]} onChange={(v) => onAnswer(qq.key, v)} />
          ))
        : null}

      {question ? (
        <Question
          qKey={question.key}
          options={question.options}
          value={entry.answers[question.key]}
          onChange={(v) => onAnswer(question.key, v)}
        />
      ) : null}

      {/* Progress dots */}
      <View className="mt-5 flex-row flex-wrap justify-center" aria-hidden>
        {Array.from({ length: dots.count }, (_, i) => (
          <View key={i} className={`m-0.5 h-2 w-2 rounded-full ${i <= dots.index ? "bg-moss" : "bg-line"}`} />
        ))}
      </View>

      {/* One primary action, always full width and in the same place (R2). Reflection moves on by itself until the last Root. */}
      {atEnd ? (
        <>
          {failed ? <SaveFailed /> : null}
          <Button
            className="mt-4 w-full"
            label={failed ? t("states.retry") : t("checkins.finish")}
            busy={saving}
            disabled={!canFinish || needsGrowth}
            onPress={onFinish}
          />
        </>
      ) : level !== "reflection" ? (
        <Button className="mt-4 w-full" label={t("checkins.next")} disabled={needsGrowth} onPress={onNext} />
      ) : null}
      {blocked ? <Small className="mt-2 text-center">{blocked}</Small> : null}

      <View className="mt-2 flex-row flex-wrap items-center justify-between">
        {stepIndex > 0 ? <Button variant="ghost" leadingCarat="back" label={t("checkins.backOne")} onPress={onBack} /> : <View />}
        {canUndo ? <Button variant="ghost" label={t("checkins.undo")} onPress={onUndo} /> : null}
        {step.kind === "question" && !atEnd ? <Button variant="ghost" label={t("checkins.skip")} onPress={onNext} /> : null}
      </View>
    </View>
  );
}
