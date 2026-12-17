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
import { HeartHandshake, Sprout, Sunrise } from "lucide-react-native";
import { C } from "@/ui/palette";
import { Logo } from "../components/Logo";
import { Body, Button, Heading, Small, TextField } from "../components/primitives";
import { routes, useNav } from "../platform/nav";

/** What Manifesto is, in three lines — each with its Lucide carat. */
const WELCOME_POINTS = [
  { key: "aim", Glyph: Sunrise },
  { key: "tend", Glyph: Sprout },
  { key: "talk", Glyph: HeartHandshake },
] as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_SECONDS = 30;

/** Clerk's machine-readable error code, from either an API response error or a plain ClerkError. */
function clerkCode(err: unknown): string {
  if (isClerkAPIResponseError(err)) return err.errors[0]?.code ?? "";
  if (err && typeof err === "object" && "code" in err && typeof err.code === "string") return err.code;
  return "";
}

/** Friendly copy for the person; the real cause goes to the console for debugging. */
function messageFor(err: unknown, stage: string): string {
  if (isClerkAPIResponseError(err)) {
    console.error(`[welcome] ${stage} failed (Clerk ${err.status}):`, err.errors, err);
  } else {
    console.error(`[welcome] ${stage} failed:`, err);
  }
  const code = clerkCode(err);
  if (code === "form_code_incorrect") return t("welcome.codeMismatch");
  if (code === "verification_expired") return t("welcome.codeExpired");
  if (code.includes("too_many") || (isClerkAPIResponseError(err) && err.status === 429)) return t("welcome.tooMany");
  if (code === "form_param_format_invalid" || code === "form_identifier_invalid") return t("welcome.invalidEmail");
  return t("welcome.generic");
}

/** Core 3 methods resolve to `{ error }` instead of throwing; turn that back into a throw. */
async function ok(call: Promise<{ error: unknown }>) {
  const { error } = await call;
  if (error) throw error;
}

export function WelcomeScreen() {
  const nav = useNav();
  const { isSignedIn, isLoaded } = useAuth();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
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

  const ready = isLoaded;

  async function sendCode() {
    if (!ready) return;
    const address = email.trim();
    if (!EMAIL.test(address)) return setError(t("welcome.invalidEmail"));
    setBusy(true);
    setError(null);
    try {
      try {
        await ok(signIn.emailCode.sendCode({ emailAddress: address }));
        setMode("signIn");
      } catch (err) {
        if (clerkCode(err) !== "form_identifier_not_found") throw err;
        await ok(signUp.create({ emailAddress: address }));
        await ok(signUp.verifications.sendEmailCode());
        setMode("signUp");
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
    if (!ready) return;
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) return setError(t("welcome.codeMismatch"));
    setBusy(true);
    setError(null);
    try {
      if (mode === "signIn") {
        await ok(signIn.emailCode.verifyCode({ code: digits }));
        if (signIn.status !== "complete") throw new Error(`sign-in ${signIn.status ?? "incomplete"}`);
        await ok(signIn.finalize());
      } else {
        await ok(signUp.verifications.verifyEmailCode({ code: digits }));
        if (signUp.status !== "complete") {
          throw new Error(
            `sign-up ${signUp.status ?? "incomplete"}; missing=${JSON.stringify(signUp.missingFields)} unverified=${JSON.stringify(signUp.unverifiedFields)}`,
          );
        }
        await ok(signUp.finalize());
      }
      nav.replace(routes.home);
    } catch (err) {
      setError(messageFor(err, "verify code"));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (cooldown > 0 || !ready) return;
    setError(null);
    try {
      if (mode === "signIn") await ok(signIn.emailCode.sendCode());
      else await ok(signUp.verifications.sendEmailCode());
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(messageFor(err, "resend code"));
    }
  }

  return (
    <View className="w-full flex-1 px-4 pb-16 pt-16">
      <View className="w-full max-w-[480px] self-center">
        {step === "email" ? (
          <>
            <View className="items-center">
              <Logo size={56} />
              <View className="mt-3">
                <Heading>{t("welcome.title")}</Heading>
              </View>
              <Body className="mt-3 text-center">{t("welcome.tagline")}</Body>
            </View>
            <View role="list" className="mt-6">
              {WELCOME_POINTS.map(({ key, Glyph }) => (
                <View key={key} role="listitem" className="mt-3 flex-row items-start">
                  <View aria-hidden className="mr-3 mt-0.5">
                    <Glyph size={20} color={C.mossDeep} strokeWidth={1.8} />
                  </View>
                  <Body className="flex-1">{t(`welcome.points.${key}`)}</Body>
                </View>
              ))}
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
            <Button className="mt-6" label={t("welcome.continue")} carat="arrow" onPress={sendCode} busy={busy} disabled={!ready} />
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
            <Button className="mt-6" label={t("welcome.verify")} carat="arrow" onPress={verify} busy={busy} />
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
