"use client";
/** Small presentational pieces of the Check-In flow. */
import { Pressable, Text, View } from "react-native";
import { t, tx } from "@/config/i18n";
import { Carat, Icon, NODE_ICON } from "../../components/icons";
import { Body, Heading, RadioGroup, Small, toBullets } from "../../components/primitives";
import { nameOf, termOf, timePhrase } from "../../lib/copy";
import { useSession } from "../../shell/session";
import type { Item } from "./model";

/** The flow sits on a surface card so it stays readable over the landscape. */
export const Wrap = ({ children }: { children: React.ReactNode }) => (
  <View className="w-full max-w-content self-center px-4 pb-[32rem] pt-4">
    <View className="rounded-3xl bg-paper/95 p-4 shadow-card md:p-6">{children}</View>
  </View>
);

export function SaveFailed() {
  return (
    <View role="alert">
      <Body className="mt-3 text-earth">{t("checkins.saveFailed")}</Body>
    </View>
  );
}

const ownerTag = (item: Item, members: ReturnType<typeof useSession>["members"]) =>
  item.ownership === "shared" ? t("checkins.tagTogether") : t("checkins.tagPersonal", { name: nameOf(members, item.ownerRef) });

/** Whose it is, what it sits under, its name, and a way to see the rest of it. */
export function ItemHeading({ item, onDetails }: { item: Item; onDetails: () => void }) {
  const s = useSession();
  return (
    <>
      <View className="mt-3 flex-row flex-wrap items-center">
        <Small className="text-moss-deep">{ownerTag(item, s.members)}</Small>
        {item.parentName ? <Small className="ml-1">· {item.parentName}</Small> : null}
      </View>
      <View className="mt-1 flex-row items-center">
        <Icon name={NODE_ICON[item.type]} />
        <View className="ml-2 flex-1">
          <Heading level={2}>{item.name}</Heading>
        </View>
      </View>
      <Pressable
        role="button"
        onPress={onDetails}
        className="-mx-2 mt-1 min-h-[44px] flex-row items-center self-start rounded-xl px-2 hover:bg-sage-soft"
      >
        <Small className="text-moss-deep">{t("checkins.details")}</Small>
        <View className="ml-1">
          <Carat name="arrow" />
        </View>
      </Pressable>
    </>
  );
}

/** One check-in question: its text, a short description, and carat-marked options. */
export function Question({
  qKey,
  options,
  value,
  onChange,
}: {
  qKey: string;
  options: string[];
  value: string | undefined;
  onChange: (v: string) => void;
}) {
  return (
    <View className="mt-5">
      <Body className="font-semibold">{tx(`questions.${qKey}.text`)}</Body>
      <Small className="mt-1">{tx(`questions.${qKey}.desc`)}</Small>
      <RadioGroup
        label={tx(`questions.${qKey}.text`)}
        value={value ?? ""}
        onChange={onChange}
        options={options.map((o) => ({ value: o, label: tx(`questions.${qKey}.options.${o}`), icon: <Carat name="bullet" /> }))}
      />
    </View>
  );
}

/** The item's details, for the "View details" sheet. */
export function ItemDetails({ item }: { item: Item }) {
  const s = useSession();
  return (
    <View className="mt-2">
      <View className="flex-row flex-wrap items-center">
        <Icon name={NODE_ICON[item.type]} size={16} />
        <Small className="ml-2">
          {ownerTag(item, s.members)}
          {" · "}
          {timePhrase(item.type, item.horizonValue)}
        </Small>
      </View>
      {item.parentName && item.parentType ? <Small className="mt-1">{`${termOf(item.parentType)} · ${item.parentName}`}</Small> : null}
      {(["statement", "rationale"] as const).map((f) => {
        const bullets = toBullets(item[f]);
        return (
          <View key={f} className="mt-4">
            <Text role="heading" aria-level={3} className="font-sans text-xs font-semibold text-muted">
              {tx(`fields.${f}.label.${item.ownership === "individual" ? "individual" : "shared"}`)}
            </Text>
            {bullets.length ? (
              <View role="list" className="mt-2">
                {bullets.map((b, j) => (
                  <View key={j} role="listitem" className="mb-1 flex-row items-start">
                    <View className="mr-2 pt-1">
                      <Carat name="bullet" />
                    </View>
                    <Body className="flex-1">{b}</Body>
                  </View>
                ))}
              </View>
            ) : (
              <Body muted className="mt-2">
                {t("node.emptyField")}
              </Body>
            )}
          </View>
        );
      })}
    </View>
  );
}
