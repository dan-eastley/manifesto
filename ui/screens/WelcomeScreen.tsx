"use client";
/**
 * B1 Welcome / Auth — email OTP via Clerk (custom flow, no passwords).
 * Sign-in first; an unknown email falls through to sign-up with the same code UX.
 */
import { useAuth, useSignIn, useSignUp } from "@clerk/nextjs";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { t } from "@/config/i18n";
import { Icon } from "../components/icons";
import { Body, Button, Heading, Small, TextField } from "../components/primitives";
import { routes, useNav } from "../platform/nav";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_SECONDS = 30;

/** Friendly copy for the person; the real cause goes to the console for debugging. */
function messageFor(err: unknown, stage: string): string {
  if (isClerkAPIResponseError(err)) {
    console.error(`[welcome] ${stage} failed (Clerk ${err.status}):`, err.errors, err);
  } else {
    console.error(`[welcome] ${stage} failed:`, err);
  }
  if (isClerkAPIResponseError(err)) {
    const code = err.errors[0]?.code ?? "";
    if (code === "form_code_incorrect") return t("welcome.codeMismatch");
    if (code === "verification_expired") return t("welcome.codeExpired");
    if (code.includes("too_many") || err.status === 429) return t("welcome.tooMany");
    if (code === "form_param_format_invalid" || code === "form_identifier_invalid") return t("welcome.invalidEmail");
  }
  return t("welcome.generic");
}

export function WelcomeScreen() {
  const nav = useNav();
  const { isSignedIn } = useAuth();
  const signIn = useSignIn();
  const signUp = useSignUp();
  const [step, setStep] = useState<"email" | "code">("email");
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (isSignedIn) nav.replace(routes.home);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const ready = signIn.isLoaded && signUp.isLoaded;

  async function sendCode() {
    if (!signIn.isLoaded || !signUp.isLoaded) return;
    const address = email.trim();
    if (!EMAIL.test(address)) return setError(t("welcome.invalidEmail"));
    setBusy(true);
    setError(null);
    try {
      try {
        const res = await signIn.signIn.create({ identifier: address });
        const factor = res.supportedFirstFactors?.find((f) => f.strategy === "email_code");
        if (!factor || !("emailAddressId" in factor)) throw new Error("email_code not enabled");
        await signIn.signIn.prepareFirstFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
        setMode("signIn");
      } catch (err) {
        if (isClerkAPIResponseError(err) && err.errors[0]?.code === "form_identifier_not_found") {
          await signUp.signUp.create({ emailAddress: address });
          await signUp.signUp.prepareEmailAddressVerification({ strategy: "email_code" });
          setMode("signUp");
        } else throw err;
      }
      setStep("code");
      setCode("");
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(messageFor(err, "send code"));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!signIn.isLoaded || !signUp.isLoaded) return;
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) return setError(t("welcome.codeMismatch"));
    setBusy(true);
    setError(null);
    try {
      if (mode === "signIn") {
        const res = await signIn.signIn.attemptFirstFactor({ strategy: "email_code", code: digits });
        if (res.status !== "complete") throw new Error(`sign-in ${res.status ?? "incomplete"}`);
        await signIn.setActive({ session: res.createdSessionId });
      } else {
        const res = await signUp.signUp.attemptEmailAddressVerification({ code: digits });
        if (res.status !== "complete") {
          throw new Error(
            `sign-up ${res.status ?? "incomplete"}; missing=${JSON.stringify(res.missingFields)} unverified=${JSON.stringify(res.unverifiedFields)}`,
          );
        }
        await signUp.setActive({ session: res.createdSessionId });
      }
      nav.replace(routes.home);
    } catch (err) {
      setError(messageFor(err, "verify code"));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (cooldown > 0 || !signIn.isLoaded || !signUp.isLoaded) return;
    setError(null);
    try {
      if (mode === "signIn") {
        const factor = signIn.signIn.supportedFirstFactors?.find((f) => f.strategy === "email_code");
        if (factor && "emailAddressId" in factor) await signIn.signIn.prepareFirstFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
      } else {
        await signUp.signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      }
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(messageFor(err, "resend code"));
    }
  }

  return (
    <View className="min-h-screen flex-1 items-center justify-center bg-paper px-6 py-10">
      <View className="w-full max-w-[420px]">
        {step === "email" ? (
          <>
            <View className="items-center">
              <Icon name="root" size={44} />
              <View className="mt-3">
                <Heading>{t("welcome.title")}</Heading>
              </View>
              <Body className="mt-3 text-center">{t("welcome.tagline")}</Body>
              <Body muted className="text-center">
                {t("welcome.privacy")}
              </Body>
            </View>
            <TextField
              label={t("welcome.emailLabel")}
              placeholder={t("welcome.emailPlaceholder")}
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                setError(null);
              }}
              autoCapitalize="none"
              autoComplete="email"
              inputMode="email"
              keyboardType="email-address"
              onSubmitEditing={sendCode}
              error={error}
            />
            <Button className="mt-5" label={t("welcome.continue")} onPress={sendCode} busy={busy} disabled={!ready} />
            <Small className="mt-3 text-center">{t("welcome.weEmail")}</Small>
            {/* Clerk bot protection mounts here when enabled. */}
            <View nativeID="clerk-captcha" />
          </>
        ) : (
          <>
            <Heading>{t("welcome.checkEmail")}</Heading>
            <Body muted className="mt-2">
              {t("welcome.sentTo", { email: email.trim() })}
            </Body>
            <TextField
              label={t("welcome.codeLabel")}
              value={code}
              onChangeText={(v) => {
                setCode(v.replace(/\D/g, "").slice(0, 6));
                setError(null);
              }}
              autoComplete="one-time-code"
              inputMode="numeric"
              keyboardType="number-pad"
              maxLength={6}
              onSubmitEditing={verify}
              placeholder="••••••"
              error={error}
              style={{ letterSpacing: 8, fontSize: 22, textAlign: "center" }}
            />
            <Button className="mt-5" label={t("welcome.verify")} onPress={verify} busy={busy} />
            <Button
              className="mt-2"
              variant="ghost"
              label={cooldown > 0 ? t("welcome.resendIn", { seconds: cooldown }) : t("welcome.resend")}
              disabled={cooldown > 0}
              onPress={resend}
            />
            <Small className="mt-1 text-center">{t("welcome.didntArrive")}</Small>
            <Button
              className="mt-4"
              variant="ghost"
              label={t("welcome.useDifferentEmail")}
              onPress={() => {
                setStep("email");
                setError(null);
              }}
            />
            <Text className="sr-only" aria-live="polite">
              {error ?? ""}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}
