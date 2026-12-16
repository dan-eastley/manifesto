"use client";
/**
 * Quiet header: manifesto name + "You're here as…" (two members only, UC-06).
 * Never reads "Editing as"; switching never changes the login.
 */
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Author } from "@/config/constants";
import { t } from "@/config/i18n";
import { Sheet } from "../components/Sheet";
import { Body, RadioGroup } from "../components/primitives";
import { authorLabel } from "../lib/copy";
import { useSession } from "./session";

export function AuthorSwitch() {
  const s = useSession();
  const [open, setOpen] = useState(false);
  if (!s.paired) return null;
  const current = authorLabel(s.members, s.activeAuthor);
  const options = [
    ...s.members.map((m) => ({ value: m.memberRef as Author, label: m.displayName })),
    { value: "together" as Author, label: t("author.together") },
  ];
  return (
    <>
      <Pressable
        role="button"
        aria-label={t("activeAuthor.switchA11y", { name: current })}
        onPress={() => setOpen(true)}
        className="min-h-[44px] flex-row items-center"
      >
        <Text className="font-sans text-sm text-muted">{t("activeAuthor.label")}: </Text>
        <Text className="font-sans text-sm font-semibold text-ink">{current} ▾</Text>
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("activeAuthor.chooseTitle")}>
        <Body muted className="mt-2">
          {t("activeAuthor.chooseBody")}
        </Body>
        <RadioGroup
          label={t("activeAuthor.chooseTitle")}
          options={options}
          value={s.activeAuthor}
          onChange={(a) => {
            s.setActiveAuthor(a);
            setOpen(false);
          }}
        />
      </Sheet>
    </>
  );
}

export function Header() {
  const s = useSession();
  return (
    <View className="w-full max-w-content self-center flex-row items-center justify-between px-5 pt-4">
      <Text numberOfLines={1} className="flex-1 font-serif text-base text-moss-deep">
        {s.membership.manifestoName || t("app.defaultManifestoName")}
      </Text>
      <AuthorSwitch />
    </View>
  );
}
