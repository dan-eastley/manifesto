"use client";
/** B10 Invite (from Settings / Home while solo). */
import { View } from "react-native";
import { t } from "@/config/i18n";
import { InviteCard } from "../components/InviteCard";
import { Button, PageTitle } from "../components/primitives";
import { routes, useNav } from "../platform/nav";
import { useSession } from "../shell/session";

export function InviteScreen() {
  const nav = useNav();
  const s = useSession();
  return (
    <View className="w-full max-w-content self-center px-4 pb-64 pt-4">
      <Button
        variant="ghost"
        className="self-start"
        leadingCarat="back"
        label={t("common.back")}
        onPress={() => nav.back(routes.settings)}
      />
      <PageTitle title={t("invite.title")} tagline={t("orientation.inviteTagline")} />
      <InviteCard members={s.members} />
    </View>
  );
}
