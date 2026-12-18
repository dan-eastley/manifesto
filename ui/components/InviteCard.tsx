"use client";
/**
 * B10 Invite card — code + QR (same token), single-use, 5 days, regenerable.
 * "full" (Settings, Orientation) shows everything; "compact" (Home, R14) leads with the code and
 * keeps the QR one tap away, so the card doesn't take over the page.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Image, Text, View } from "react-native";
import { t } from "@/config/i18n";
import { useOnline } from "../providers/online";
import { useTRPC } from "../trpc";
import { Body, Button, Card, Small } from "./primitives";
import { QueryState } from "./states";
import { shortDate } from "../lib/copy";
import { useToast } from "./Toast";

export function InviteCard({
  members,
  title,
  layout = "full",
}: {
  members?: { displayName: string }[];
  title?: string;
  layout?: "full" | "compact";
}) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const toast = useToast();
  const online = useOnline();
  const q = useQuery(trpc.invite.current.queryOptions());
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(layout === "full");
  const regen = useMutation(
    trpc.invite.regenerate.mutationOptions({
      onSuccess: async () => {
        await qc.invalidateQueries({ queryKey: trpc.invite.current.queryKey() });
        toast(t("invite.newCodeDone"));
      },
    }),
  );

  const invite = q.data;
  const copy = async () => {
    if (!invite) return;
    await navigator.clipboard?.writeText(invite.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const share = async () => {
    if (!invite) return;
    const text = t("invite.shareText", { code: invite.code });
    if (navigator.share) await navigator.share({ text }).catch(() => {});
    else await copy();
  };

  return (
    <Card title={title} tagline={title ? t("invite.tagline") : undefined}>
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()}>
        {invite ? (
          <View className="items-center">
            <Body muted className="text-center">
              {t("invite.body")}
            </Body>
            {qrOpen ? (
              <Image
                source={{ uri: invite.qr }}
                alt={t("invite.qrA11y", { code: invite.code })}
                accessibilityLabel={t("invite.qrA11y", { code: invite.code })}
                style={{ width: 200, height: 200, marginTop: 12 }}
              />
            ) : null}
            <Small className="mt-3">{t("invite.code")}</Small>
            <Text selectable className="font-serif text-3xl tracking-widest text-ink">
              {invite.code}
            </Text>
            <Small className="mt-1">{t("invite.meta", { date: shortDate(new Date(invite.expiresAt)) })}</Small>
            <View className="mt-4 flex-row">
              <Button variant="secondary" label={copied ? t("invite.copied") : t("invite.copy")} onPress={copy} className="mr-2" />
              <Button variant="secondary" label={t("invite.share")} carat="arrow" onPress={share} />
            </View>
            {layout === "compact" ? (
              <Button
                className="mt-2"
                variant="ghost"
                label={qrOpen ? t("invite.hideQr") : t("invite.showQr")}
                onPress={() => setQrOpen((v) => !v)}
              />
            ) : (
              <Button
                className="mt-2"
                variant="ghost"
                label={t("invite.newCode")}
                busy={regen.isPending}
                disabled={!online}
                onPress={() => regen.mutate()}
              />
            )}
          </View>
        ) : (
          <View>
            <Body>{t("invite.paired")}</Body>
            {members && members.length >= 2 ? (
              <Body muted>{t("invite.pairedBody", { a: members[0]!.displayName, b: members[1]!.displayName })}</Body>
            ) : null}
          </View>
        )}
      </QueryState>
    </Card>
  );
}
