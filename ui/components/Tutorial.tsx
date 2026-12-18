"use client";
/**
 * Swipe-through primer: Horizons → Paths → Roots → Check-Ins. Shown once after orientation
 * and any time from Settings. Swipe, or use Next / Back; Skip leaves at any point.
 */
import { useRef, useState, type ComponentRef } from "react";
import { ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { t, tx } from "@/config/i18n";
import { Icon, type IconName } from "./icons";
import { Button, ButtonRow } from "./primitives";

/** Each slide: one sentence, then three statements with an icon each, like the welcome page (v1.5). */
const SLIDES: { key: string; icon: IconName; points: [string, IconName][] }[] = [
  {
    key: "horizons",
    icon: "horizon",
    points: [
      ["years", "years"],
      ["together", "together"],
      ["personal", "person"],
    ],
  },
  {
    key: "paths",
    icon: "path",
    points: [
      ["months", "retrospective"],
      ["horizon", "horizon"],
      ["several", "path"],
    ],
  },
  {
    key: "roots",
    icon: "root",
    points: [
      ["small", "root"],
      ["grounded", "repeat"],
      ["tap", "reflection"],
    ],
  },
  {
    key: "checkins",
    icon: "checkins",
    points: [
      ["reflection", "reflection"],
      ["retrospective", "retrospective"],
      ["seasonal", "seasonal"],
    ],
  },
];

export function Tutorial({ onDone }: { onDone: () => void }) {
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;

  // While Next/Back animates the scroll, its in-between scroll events mustn't pull the
  // index back to the slide we're leaving. Swipes (no target) update it as they settle.
  const target = useRef<number | null>(null);

  const go = (i: number) => {
    target.current = i;
    setIndex(i);
    scroller.current?.scrollTo({ x: i * width, animated: true });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const x = e.nativeEvent.contentOffset.x;
    if (target.current !== null) {
      if (Math.abs(x - target.current * width) < 2) target.current = null;
      return;
    }
    const i = Math.round(x / width);
    if (i !== index && i >= 0 && i < SLIDES.length) setIndex(i);
  };

  return (
    <View role="region" aria-label={t("tutorial.a11y")}>
      <View className="flex-row justify-end">
        <Button variant="ghost" label={t("tutorial.skip")} onPress={onDone} />
      </View>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={32}
        >
          {SLIDES.map((slide, i) => (
            <View
              key={slide.key}
              aria-hidden={i !== index}
              style={{ width: width || undefined }}
              className="items-center rounded-3xl bg-surface px-6 py-8 shadow-card"
            >
              <View className="h-24 w-24 items-center justify-center rounded-full bg-sage-soft">
                <Icon name={slide.icon} size={40} />
              </View>
              <Text role="heading" aria-level={1} className="mt-6 font-serif text-3xl text-ink">
                {tx(`tutorial.slides.${slide.key}.title`)}
              </Text>
              <Text className="mt-4 text-center font-sans text-base text-ink">{tx(`tutorial.slides.${slide.key}.body`)}</Text>
              <View role="list" className="mt-4 w-full">
                {slide.points.map(([point, icon]) => (
                  <View key={point} role="listitem" className="mt-3 flex-row items-start">
                    <View className="mr-3 mt-0.5">
                      <Icon name={icon} size={20} />
                    </View>
                    <Text className="flex-1 font-sans text-base text-ink">{tx(`tutorial.slides.${slide.key}.points.${point}`)}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
      <View
        className="mt-4 flex-row items-center justify-center"
        aria-label={t("tutorial.step", { current: index + 1, total: SLIDES.length })}
      >
        {SLIDES.map((s, i) => (
          <View key={s.key} className={`mx-1 h-2 rounded-full ${i === index ? "w-6 bg-moss" : "w-2 bg-sage"}`} />
        ))}
      </View>
      <Text className="mt-2 text-center font-sans text-xs text-muted">
        {t("tutorial.step", { current: index + 1, total: SLIDES.length })}
      </Text>
      <ButtonRow>
        {index > 0 ? (
          <Button className="flex-1" variant="secondary" label={t("tutorial.back")} leadingCarat="back" onPress={() => go(index - 1)} />
        ) : null}
        <Button
          className="flex-1"
          label={last ? t("tutorial.done") : t("tutorial.next")}
          carat="arrow"
          onPress={() => (last ? onDone() : go(index + 1))}
        />
      </ButtonRow>
    </View>
  );
}
