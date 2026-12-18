"use client";
/** B12 Settings: you · manifesto · rhythm (future-only) · about/privacy · sign out. */
import { useClerk, useUser } from "@clerk/nextjs";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { RHYTHMS, type Rhythm } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { LIMITS, checkDisplayName, checkManifestoName } from "@/config/limits";
import { Body, Button, ButtonRow, Card, Divider, Page, PageTitle, RadioGroup, RowLink, TextField } from "../components/primitives";
import { Icon } from "../components/icons";
import { LazyTutorial as Tutorial } from "../components/LazyTutorial";
import { Sheet } from "../components/Sheet";
import { useToast } from "../components/Toast";
import { friendly } from "../lib/errors";
import { useOnline } from "../providers/online";
import { routes } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";

type EditTarget = "displayName" | "manifestoName" | "about" | "privacy" | "tutorial" | null;

export function SettingsScreen() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const s = useSession();
  const toast = useToast();
  const online = useOnline();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [editing, setEditing] = useState<EditTarget>(null);
  // What the sheet shows. It keeps the last target while the sheet fades out, so closing
  // About or How it works never flashes the name field (and its keyboard) on the way out.
  const [shown, setShown] = useState<EditTarget>(null);
  if (editing !== null && editing !== shown) setShown(editing);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [rhythm, setRhythm] = useState<Rhythm>(s.membership.rhythm);

  const refresh = () => qc.invalidateQueries({ queryKey: trpc.me.queryKey() });
  const setName = useMutation(trpc.manifesto.setDisplayName.mutationOptions({ onSuccess: refresh }));
  const rename = useMutation(trpc.manifesto.rename.mutationOptions({ onSuccess: refresh }));
  const setRhythmM = useMutation(trpc.manifesto.setRhythm.mutationOptions({ onSuccess: () => qc.invalidateQueries() }));

  const open = (target: EditTarget, value = "") => {
    setDraft(value);
    setError(null);
    setEditing(target);
  };

  const saveText = async () => {
    try {
      if (editing === "displayName") {
        const v = checkDisplayName(draft);
        if (!v.success) return setError(t("orientation.displayNameRequired"));
        await setName.mutateAsync({ displayName: v.data });
      } else if (editing === "manifestoName") {
        const v = checkManifestoName(draft);
        if (!v.success) return setError(t("editor.tooLong"));
        await rename.mutateAsync({ name: v.data });
      }
      setEditing(null);
      toast(t("settings.saved"));
    } catch (e) {
      setError(friendly(e));
    }
  };

  const email = user?.primaryEmailAddress?.emailAddress ?? s.email;

  return (
    <Page>
      <PageTitle title={t("settings.title")} tagline={t("settings.tagline")} />

      <Card title={t("settings.you")} tagline={t("settings.youTagline")}>
        <RowLink
          label={t("settings.displayName")}
          value={s.displayName}
          carat="pencil"
          onPress={online ? () => open("displayName", s.displayName) : undefined}
        />
        <Divider />
        <RowLink label={t("settings.email")} value={email} />
      </Card>

      <Card title={t("settings.manifesto")} tagline={t("settings.manifestoTagline")}>
        <RowLink
          label={t("settings.manifestoName")}
          value={s.membership.manifestoName || t("app.defaultManifestoName")}
          carat="pencil"
          onPress={online ? () => open("manifestoName", s.membership.manifestoName ?? "") : undefined}
        />
        <Divider />
        <RowLink label={t("settings.members")} value={s.members.map((m) => m.displayName).join(", ")} />
        {!s.paired ? (
          <>
            <Divider />
            <RowLink label={t("settings.invite")} href={routes.invite} />
          </>
        ) : null}
      </Card>

      <Card title={t("settings.rhythm")} tagline={t("settings.rhythmTagline")}>
        <RadioGroup
          label={t("settings.rhythm")}
          value={rhythm}
          disabled={!online || setRhythmM.isPending}
          onChange={async (v) => {
            const prev = rhythm;
            setRhythm(v);
            try {
              await setRhythmM.mutateAsync({ rhythm: v });
              toast(t("settings.saved"));
            } catch {
              setRhythm(prev); // optimistic rollback
              toast(t("states.updateFailed"));
            }
          }}
          options={RHYTHMS.map((r) => ({
            value: r,
            label: tx(`rhythm.${r}.label`),
            description: tx(`rhythm.${r}.desc`),
            icon: <Icon name="rhythm" size={24} />,
          }))}
        />
      </Card>

      <Card>
        <RowLink label={t("settings.howItWorks")} onPress={() => open("tutorial")} />
        <Divider />
        <RowLink label={t("settings.about")} onPress={() => open("about")} />
        <Divider />
        <RowLink label={t("settings.privacy")} onPress={() => open("privacy")} />
      </Card>

      <Button
        className="mt-6 self-center"
        variant="ghost"
        label={t("settings.signOut")}
        onPress={() => void signOut({ redirectUrl: routes.welcome })}
      />

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={
          shown === "displayName"
            ? t("settings.displayName")
            : shown === "manifestoName"
              ? t("settings.manifestoName")
              : shown === "about"
                ? t("settings.about")
                : shown === "tutorial"
                  ? t("settings.howItWorks")
                  : t("settings.privacy")
        }
      >
        {shown === "tutorial" ? (
          <View className="mt-2">
            <Tutorial onDone={() => setEditing(null)} />
          </View>
        ) : shown === "about" || shown === "privacy" ? (
          <>
            <Body className="mt-3">{shown === "about" ? t("settings.aboutBody") : t("settings.privacyBody")}</Body>
            <Button className="mt-4" leadingCarat="close" label={t("common.close")} onPress={() => setEditing(null)} />
          </>
        ) : (
          <View className="mt-2">
            <TextField
              label={shown === "displayName" ? t("settings.displayName") : t("settings.manifestoName")}
              hideLabel
              maxLength={shown === "displayName" ? LIMITS.displayName : LIMITS.manifestoName}
              value={draft}
              onChangeText={(v) => {
                setDraft(v);
                setError(null);
              }}
              error={error}
              autoFocus
              onSubmitEditing={() => void saveText()}
            />
            <ButtonRow>
              <Button className="flex-1" variant="secondary" label={t("common.cancel")} onPress={() => setEditing(null)} />
              <Button
                className="flex-1"
                label={t("settings.save")}
                busy={setName.isPending || rename.isPending}
                onPress={() => void saveText()}
              />
            </ButtonRow>
          </View>
        )}
      </Sheet>
    </Page>
  );
}
