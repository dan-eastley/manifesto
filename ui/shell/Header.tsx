"use client";
/**
 * Sticky full-width top bar on every screen (a quiet surface band, like the tab bar): logo mark + Manifesto name (one line, ellipsis) +
 * "You're here as…" (two members only, UC-06); "You're here: Together" when it's both of you. Never reads "Editing as"; switching
 * never changes the login. Sign out lives in the "You're here" menu; with no menu (solo), the pill is Sign out itself (v1.8).
 */
import { useClerk } from "@clerk/nextjs";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import type { Author } from "@/config/constants";
import { t } from "@/config/i18n";
import { Sheet } from "../components/Sheet";
import { Icon } from "../components/icons";
import { Logo } from "../components/Logo";
import { Body, Button, Divider, RadioGroup } from "../components/primitives";
import { authorLabel } from "../lib/copy";
import { clearDrafts } from "../lib/drafts";
import { routes } from "../platform/nav";
import { C } from "../palette";
import { useSession } from "./session";

/** The header's pill: "You're here as…" when paired, Sign out when solo. */
function HeaderPill({ a11y, onPress, children }: { a11y: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      role="button"
      aria-label={a11y}
      onPress={onPress}
      className="ml-2 min-h-[40px] flex-row items-center rounded-full bg-paper px-4"
    >
      {children}
    </Pressable>
  );
}

export function AuthorSwitch() {
  const s = useSession();
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const leave = () => {
    try {
      clearDrafts();
    } catch {
      // Storage unavailable (private mode): nothing was kept, so nothing to clear.
    }
    void signOut({ redirectUrl: routes.welcome });
  };
  if (!s.paired)
    return (
      <HeaderPill a11y={t("settings.signOut")} onPress={leave}>
        <Text className="font-sans text-xs font-semibold text-ink">{t("settings.signOut")}</Text>
        <View className="ml-1">
          <Icon name="signOut" size={16} />
        </View>
      </HeaderPill>
    );
  const current = authorLabel(s.members, s.activeAuthor);
  const options = [
    ...s.members.map((m) => ({ value: m.memberRef as Author, label: m.displayName })),
    { value: "together" as Author, label: t("author.together") },
  ];
  return (
    <>
      <HeaderPill a11y={t("activeAuthor.switchA11y", { name: current })} onPress={() => setOpen(true)}>
        {/* "You're here as Dan", but simply "You're here: Together" (v1.5). */}
        <Text className="font-sans text-xs text-muted">
          {s.activeAuthor === "together" ? t("activeAuthor.labelTogether") : t("activeAuthor.label")}:{" "}
        </Text>
        <Text className="font-sans text-xs font-semibold text-ink">{current}</Text>
        <View className="ml-1">
          <Icon name="chevronDown" size={16} />
        </View>
      </HeaderPill>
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
        <Divider className="my-4" />
        <Button
          className="self-center"
          variant="ghost"
          icon={<Icon name="signOut" size={16} color={C.mossDeep} />}
          label={t("settings.signOut")}
          onPress={leave}
        />
      </Sheet>
    </>
  );
}

export function Header() {
  const s = useSession();
  return (
    <View className="sticky top-0 z-10 w-full border-b border-line bg-surface">
      <View className="w-full max-w-content self-center min-h-[56px] flex-row items-center px-4 py-2">
        <Logo size={32} />
        <Text numberOfLines={1} className="ml-2 flex-1 font-serif text-lg text-ink">
          {s.membership.manifestoName || t("app.defaultManifestoName")}
        </Text>
        <AuthorSwitch />
      </View>
    </View>
  );
}
