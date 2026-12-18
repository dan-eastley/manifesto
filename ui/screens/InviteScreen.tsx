"use client";
/** B10 Invite (from Settings / Home while solo). Once paired, it shows who's here instead (R15). */
import { View } from "react-native";
import { t } from "@/config/i18n";
import { InviteCard } from "../components/InviteCard";
import { Body, Button, Card, PageTitle } from "../components/primitives";
import { voiceColour } from "../components/series";
import { Swatch } from "../components/ShareBar";
import { routes, useNav } from "../platform/nav";
import { useSession } from "../shell/session";

export function InviteScreen() {
  const nav = useNav();
  const s = useSession();
  const paired = s.paired && s.members.length >= 2;
  return (
    <View className="w-full max-w-content self-center px-4 pb-[26rem] pt-4">
      <Button
        variant="ghost"
        className="self-start"
        leadingCarat="back"
        label={t("common.back")}
        onPress={() => nav.back(routes.settings)}
      />
      {paired ? (
        <>
          <PageTitle
            title={t("invite.paired")}
            tagline={t("invite.pairedBody", { a: s.members[0]!.displayName, b: s.members[1]!.displayName })}
          />
          <Card>
            <View role="list">
              {s.members.map((m) => (
                <View key={m.memberRef} role="listitem" className="min-h-[44px] flex-row items-center">
                  <Swatch colour={voiceColour(m.memberRef)} />
                  <Body className="ml-3">{m.displayName}</Body>
                </View>
              ))}
            </View>
          </Card>
          <Button className="mt-6" variant="secondary" label={t("invite.backToSettings")} href={routes.settings} />
        </>
      ) : (
        <>
          <PageTitle title={t("invite.title")} tagline={t("orientation.inviteTagline")} />
          <InviteCard members={s.members} />
        </>
      )}
    </View>
  );
}
