"use client";
/**
 * B2 Onboarding: name → Start or Join. Start: name it + Rhythm → invite card (solo is fine).
 * Join: code → confirm who/what → in. No creator/admin language anywhere (UC-01).
 */
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { RHYTHMS, type Rhythm } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { displayNameSchema, inviteCodeSchema } from "@/config/validation";
import { InviteCard } from "../components/InviteCard";
import { Body, Button, Heading, RadioGroup, Small, TextField } from "../components/primitives";
import { Skeleton } from "../components/states";
import { friendly } from "../lib/errors";
import { routes, useNav, useSearchParam } from "../platform/nav";
import { useTRPC } from "../trpc";

type Step = "name" | "begin" | "start" | "invite" | "join" | "confirm";

export function OnboardingScreen() {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const nav = useNav();
  const { isLoaded, isSignedIn } = useAuth();
  const me = useQuery({ ...trpc.me.queryOptions(), enabled: isLoaded && !!isSignedIn });
  const initialCode = useSearchParam("code");
  const [step, setStep] = useState<Step | null>(null);
  const [name, setName] = useState("");
  const [choice, setChoice] = useState<"start" | "join">(initialCode ? "join" : "start");
  const [manifestoName, setManifestoName] = useState(t("app.defaultManifestoName"));
  const [rhythm, setRhythm] = useState<Rhythm>("steady");
  const [code, setCode] = useState(initialCode ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoaded && !isSignedIn) nav.replace(routes.welcome);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn]);

  useEffect(() => {
    if (!me.data || step) return;
    if (me.data.membership) return nav.replace(routes.home);
    setStep(me.data.user?.displayName ? "begin" : "name");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.data]);

  const refreshMe = () => qc.invalidateQueries({ queryKey: trpc.me.queryKey() });
  const saveName = useMutation(trpc.onboarding.setDisplayName.mutationOptions());
  const start = useMutation(trpc.onboarding.start.mutationOptions());
  const join = useMutation(trpc.onboarding.join.mutationOptions());
  const preview = useQuery({
    ...trpc.onboarding.preview.queryOptions({ code: inviteCodeSchema.parse(code) }),
    enabled: step === "confirm",
    retry: false,
  });

  useEffect(() => {
    if (step === "confirm" && preview.isError) {
      setError(friendly(preview.error));
      setStep("join");
    }
  }, [step, preview.isError, preview.error]);

  if (!step) {
    return (
      <View className="min-h-screen flex-1 bg-paper px-6 pt-16">
        <View className="w-full max-w-[420px] self-center">
          <Skeleton />
        </View>
      </View>
    );
  }

  const rhythmOptions = RHYTHMS.map((r) => ({ value: r, label: tx(`rhythm.${r}.label`), description: tx(`rhythm.${r}.desc`) }));

  return (
    <View className="min-h-screen flex-1 bg-paper px-6 py-12">
      <View className="w-full max-w-[460px] self-center">
        {step === "name" && (
          <>
            <Heading>{t("onboarding.helloTitle")}</Heading>
            <TextField
              label={t("onboarding.displayNamePrompt")}
              placeholder={t("onboarding.displayNamePlaceholder")}
              value={name}
              onChangeText={(v) => {
                setName(v);
                setError(null);
              }}
              autoComplete="given-name"
              error={error}
              maxLength={40}
            />
            <Button
              className="mt-5"
              label={t("common.continue")}
              busy={saveName.isPending}
              onPress={async () => {
                const parsed = displayNameSchema.safeParse(name);
                if (!parsed.success) return setError(t("onboarding.displayNameRequired"));
                try {
                  await saveName.mutateAsync({ displayName: parsed.data });
                  await refreshMe();
                  setStep("begin");
                } catch (e) {
                  setError(friendly(e));
                }
              }}
            />
          </>
        )}

        {step === "begin" && (
          <>
            <Heading>{t("onboarding.beginTitle")}</Heading>
            <RadioGroup
              label={t("onboarding.beginTitle")}
              value={choice}
              onChange={setChoice}
              options={[
                { value: "start", label: t("onboarding.start") },
                { value: "join", label: t("onboarding.join") },
              ]}
            />
            <Button className="mt-5" label={t("common.continue")} onPress={() => setStep(choice)} />
          </>
        )}

        {step === "start" && (
          <>
            <TextField
              label={t("onboarding.nameIt")}
              helper={t("onboarding.nameItHelper")}
              value={manifestoName}
              onChangeText={setManifestoName}
              maxLength={60}
            />
            <View className="mt-5">
              <Heading level={3}>{t("onboarding.chooseRhythm")}</Heading>
              <Small>{t("onboarding.rhythmHelper")}</Small>
            </View>
            <RadioGroup label={t("onboarding.chooseRhythm")} options={rhythmOptions} value={rhythm} onChange={setRhythm} />
            {error ? <Body className="mt-2 text-earth">{error}</Body> : null}
            <Button
              className="mt-5"
              label={t("onboarding.create")}
              busy={start.isPending}
              onPress={async () => {
                try {
                  await start.mutateAsync({ name: manifestoName.trim(), rhythm });
                  setStep("invite");
                } catch (e) {
                  setError(friendly(e));
                }
              }}
            />
            <Button className="mt-2" variant="ghost" label={t("onboarding.back")} onPress={() => setStep("begin")} />
          </>
        )}

        {step === "invite" && (
          <>
            <Heading>{t("onboarding.inviteNow")}</Heading>
            <InviteCard />
            <Button
              className="mt-5"
              label={t("common.continue")}
              onPress={async () => {
                await refreshMe();
                nav.replace(routes.home);
              }}
            />
          </>
        )}

        {step === "join" && (
          <>
            <Heading>{t("onboarding.joinTitle")}</Heading>
            <TextField
              label={t("onboarding.enterCode")}
              placeholder={t("onboarding.codePlaceholder")}
              value={code}
              onChangeText={(v) => {
                setCode(v.toUpperCase());
                setError(null);
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={9}
              error={error}
            />
            <Small className="mt-3">{t("onboarding.scanUnavailable")}</Small>
            <Button
              className="mt-5"
              label={t("onboarding.joinCta")}
              onPress={() => {
                if (inviteCodeSchema.parse(code).length !== 8) return setError(t("onboarding.invalidCode"));
                setError(null);
                setStep("confirm");
              }}
            />
            <Button className="mt-2" variant="ghost" label={t("onboarding.back")} onPress={() => setStep("begin")} />
          </>
        )}

        {step === "confirm" && (
          <>
            <Heading>{t("onboarding.confirmTitle")}</Heading>
            {preview.isPending ? (
              <Skeleton lines={2} />
            ) : preview.data ? (
              <>
                <Body className="mt-3">
                  {t("onboarding.confirmBody", {
                    manifesto: preview.data.manifestoName || t("app.defaultManifestoName"),
                    partner: preview.data.partnerName,
                  })}
                </Body>
                {error ? <Body className="mt-2 text-earth">{error}</Body> : null}
                <Button
                  className="mt-5"
                  label={t("onboarding.confirmCta")}
                  busy={join.isPending}
                  onPress={async () => {
                    try {
                      await join.mutateAsync({ code: inviteCodeSchema.parse(code) });
                      await refreshMe();
                      nav.replace(routes.home);
                    } catch (e) {
                      setError(friendly(e));
                    }
                  }}
                />
                <Button className="mt-2" variant="ghost" label={t("onboarding.back")} onPress={() => setStep("join")} />
              </>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}
