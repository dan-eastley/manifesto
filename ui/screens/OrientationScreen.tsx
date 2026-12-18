"use client";
/**
 * B2 Orientation: name → Start or Join. Start: name it + Rhythm → invite card (solo is fine).
 * Join: code → confirm who/what → in. Both end with the swipe-through primer (v1.2).
 * No creator/admin language anywhere (UC-01).
 */
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { RHYTHMS, type Rhythm } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { LIMITS, checkDisplayName, normaliseInviteCode } from "@/config/limits";
import { InviteCard } from "../components/InviteCard";
import { Icon } from "../components/icons";
import { Body, Button, PageTitle, RadioGroup, Small, TextField } from "../components/primitives";
import { Skeleton } from "../components/states";
import { LazyTutorial as Tutorial } from "../components/LazyTutorial";
import { friendly } from "../lib/errors";
import { routes, useNav, useSearchParam } from "../platform/nav";
import { useTRPC } from "../trpc";

type Step = "name" | "begin" | "start" | "invite" | "join" | "confirm" | "tutorial";

export function OrientationScreen() {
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
  const saveName = useMutation(trpc.orientation.setDisplayName.mutationOptions());
  const start = useMutation(trpc.orientation.start.mutationOptions());
  const join = useMutation(trpc.orientation.join.mutationOptions());
  const preview = useQuery({
    ...trpc.orientation.preview.queryOptions({ code: normaliseInviteCode(code) }),
    enabled: step === "confirm",
    retry: false,
  });

  // Each step starts at the top of the page (the invite card leaves you scrolled down).
  useEffect(() => {
    if (step && typeof window !== "undefined") window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    if (step === "confirm" && preview.isError) {
      setError(friendly(preview.error));
      setStep("join");
    }
  }, [step, preview.isError, preview.error]);

  if (!step) return <OrientationLoading />;

  const rhythmOptions = RHYTHMS.map((r) => ({
    value: r,
    label: tx(`rhythm.${r}.label`),
    description: tx(`rhythm.${r}.desc`),
    icon: <Icon name="rhythm" size={24} />,
  }));

  return (
    <View className="w-full flex-1 px-4 pb-[26rem] pt-8">
      <View className="w-full max-w-[480px] self-center">
        {step === "name" && (
          <>
            <PageTitle title={t("orientation.helloTitle")} tagline={t("orientation.helloTagline")} />
            <TextField
              label={t("orientation.displayNamePrompt")}
              placeholder={t("orientation.displayNamePlaceholder")}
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
              className="mt-6"
              label={t("common.continue")}
              carat="arrow"
              busy={saveName.isPending}
              onPress={async () => {
                const parsed = checkDisplayName(name);
                if (!parsed.success) return setError(t("orientation.displayNameRequired"));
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
            <PageTitle title={t("orientation.beginTitle")} tagline={t("orientation.beginTagline")} />
            <RadioGroup
              layout="row"
              label={t("orientation.beginTitle")}
              value={choice}
              onChange={setChoice}
              options={[
                {
                  value: "start",
                  label: t("orientation.start"),
                  description: t("orientation.startDesc"),
                  icon: <Icon name="start" size={32} />,
                },
                {
                  value: "join",
                  label: t("orientation.join"),
                  description: t("orientation.joinDesc"),
                  icon: <Icon name="join" size={32} />,
                },
              ]}
            />
            <Button className="mt-6" label={t("common.continue")} carat="arrow" onPress={() => setStep(choice)} />
          </>
        )}

        {step === "start" && (
          <>
            <PageTitle title={t("orientation.startTitle")} tagline={t("orientation.startTagline")} />
            <TextField
              label={t("orientation.nameIt")}
              helper={t("orientation.nameItHelper", { max: LIMITS.manifestoName })}
              value={manifestoName}
              onChangeText={setManifestoName}
              maxLength={LIMITS.manifestoName}
            />
            <View className="mt-6">
              <Text role="heading" aria-level={2} className="font-serif text-lg text-ink">
                {t("orientation.chooseRhythm")}
              </Text>
              <Small className="mt-1">{t("orientation.rhythmHelper")}</Small>
            </View>
            <RadioGroup label={t("orientation.chooseRhythm")} options={rhythmOptions} value={rhythm} onChange={setRhythm} />
            {error ? <Body className="mt-2 text-earth">{error}</Body> : null}
            <Button
              className="mt-6"
              label={t("orientation.create")}
              carat="arrow"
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
            <Button className="mt-2" variant="ghost" leadingCarat="back" label={t("orientation.back")} onPress={() => setStep("begin")} />
          </>
        )}

        {step === "invite" && (
          <>
            <PageTitle title={t("orientation.inviteNow")} tagline={t("orientation.inviteTagline")} />
            <InviteCard />
            <Button className="mt-6" label={t("common.continue")} carat="arrow" onPress={() => setStep("tutorial")} />
          </>
        )}

        {step === "join" && (
          <>
            <PageTitle title={t("orientation.joinTitle")} tagline={t("orientation.joinTagline")} />
            <TextField
              label={t("orientation.enterCode")}
              placeholder={t("orientation.codePlaceholder")}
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
            <Small className="mt-3">{t("orientation.scanUnavailable")}</Small>
            <Button
              className="mt-6"
              label={t("orientation.joinCta")}
              carat="arrow"
              onPress={() => {
                if (normaliseInviteCode(code).length !== 8) return setError(t("orientation.invalidCode"));
                setError(null);
                setStep("confirm");
              }}
            />
            <Button className="mt-2" variant="ghost" leadingCarat="back" label={t("orientation.back")} onPress={() => setStep("begin")} />
          </>
        )}

        {step === "confirm" && (
          <>
            <PageTitle title={t("orientation.confirmTitle")} tagline={t("orientation.confirmTagline")} />
            {preview.isPending ? (
              <Skeleton lines={2} />
            ) : preview.data ? (
              <>
                <Body className="mt-3">
                  {t("orientation.confirmBody", {
                    manifesto: preview.data.manifestoName || t("app.defaultManifestoName"),
                    partner: preview.data.partnerName,
                  })}
                </Body>
                {error ? <Body className="mt-2 text-earth">{error}</Body> : null}
                <Button
                  className="mt-6"
                  label={t("orientation.confirmCta")}
                  carat="arrow"
                  busy={join.isPending}
                  onPress={async () => {
                    try {
                      await join.mutateAsync({ code: normaliseInviteCode(code) });
                      setStep("tutorial");
                    } catch (e) {
                      setError(friendly(e));
                    }
                  }}
                />
                <Button
                  className="mt-2"
                  variant="ghost"
                  leadingCarat="back"
                  label={t("orientation.back")}
                  onPress={() => setStep("join")}
                />
              </>
            ) : null}
          </>
        )}

        {step === "tutorial" && (
          <Tutorial
            onDone={async () => {
              await refreshMe();
              nav.replace(routes.home);
            }}
          />
        )}
      </View>
    </View>
  );
}

/** Shown while sign-in settles: a calm skeleton rather than a blank page. */
export function OrientationLoading() {
  return (
    <View className="w-full flex-1 px-4 pt-8">
      <View className="w-full max-w-[480px] self-center">
        <Skeleton />
      </View>
    </View>
  );
}
