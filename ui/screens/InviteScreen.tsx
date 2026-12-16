"use client";
/** B10 Invite (from Settings / Home while solo). */
import { View } from "react-native";
import { t } from "@/config/i18n";
import { InviteCard } from "../components/InviteCard";
import { Button } from "../components/primitives";
import { routes, useNav } from "../platform/nav";
import { useSession } from "../shell/session";

export function InviteScreen() {
  const nav = useNav();
  const s = useSession();
  return (
    <View className="w-full max-w-content self-center px-5 pb-28 pt-2">
      <Button variant="ghost" className="self-start" label={`‹ ${t("common.back")}`} onPress={() => nav.back(routes.settings)} />
      <InviteCard members={s.members} />
    </View>
  );
}
