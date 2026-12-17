"use client";
/**
 * Check-In History entry (v1.3): the results of one past Check-In — how each item was
 * growing and what was noted — plus its talking points, so a couple can come back to
 * them later. Read-only; never a scoreboard.
 */
import { useQuery } from "@tanstack/react-query";
import { Pressable, Text, View } from "react-native";
import { growthStateFromScore } from "@/config/constants";
import { findOption } from "@/config/questions";
import { t, tx } from "@/config/i18n";
import { Carat, Icon, LEVEL_ICON } from "../components/icons";
import { Body, Button, Card, Heading, Page, Small } from "../components/primitives";
import { EmptyState, QueryState } from "../components/states";
import { authorLabel, levelName, promptText } from "../lib/copy";
import { domainCode } from "../lib/errors";
import { routes, useNav, useParam } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";

export function CheckinHistoryScreen() {
  const id = useParam("id") ?? "";
  const trpc = useTRPC();
  const nav = useNav();
  const s = useSession();
  const q = useQuery({
    ...trpc.checkin.historyDetail.queryOptions({ id }),
    retry: (n, e) => domainCode(e) !== "NOT_FOUND" && n < 2,
  });

  if (q.isError && domainCode(q.error) === "NOT_FOUND") {
    return (
      <Page>
        <EmptyState
          title={t("states.errorTitle")}
          body={t("checkins.history.notFound")}
          cta={t("checkins.history.back")}
          onCta={() => nav.replace(routes.checkins)}
        />
      </Page>
    );
  }

  const d = q.data;
  return (
    <Page>
      <Button
        className="self-start"
        variant="ghost"
        leadingCarat="back"
        label={t("checkins.history.back")}
        onPress={() => nav.back(routes.checkins)}
      />
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={6}>
        {d ? (
          <>
            <View className="mt-2 flex-row items-center">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-sage-soft">
                <Icon name={LEVEL_ICON[d.level]} />
              </View>
              <View className="ml-3 flex-1">
                <Heading>{t("checkins.history.entry", { level: levelName(d.level) })}</Heading>
              </View>
            </View>
            <Small className="mt-2">
              {`${d.author === "together" ? t("checkins.voiceChipTogether") : t("checkins.voiceChipPersonal", { name: authorLabel(s.members, d.author) })} · ${new Date(
                d.at,
              ).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`}
            </Small>

            <Card title={t("checkins.history.results")}>
              {d.entries.length === 0 ? <Body muted>{t("checkins.history.noEntries")}</Body> : null}
              {d.entries.map((e) => {
                const notes = Object.entries(e.answers).flatMap(([qk, ok]) =>
                  findOption(d.level, qk, ok) ? [`${tx(`questions.${qk}.text`)} ${tx(`questions.${qk}.options.${ok}`)}`] : [],
                );
                return (
                  <View key={e.nodeId} className="py-2">
                    <Pressable
                      role={e.removed ? undefined : "link"}
                      disabled={e.removed}
                      onPress={() => nav.push(routes.node(e.nodeId))}
                      className="min-h-[44px] flex-row items-center"
                    >
                      <View className="flex-1">
                        <Body className="font-semibold">{e.nodeName}</Body>
                        {e.removed ? <Small>{t("checkins.history.removed")}</Small> : null}
                      </View>
                      <View className="ml-3 rounded-full bg-sage-soft px-3 py-1">
                        <Text className="font-sans text-sm text-ink">{tx(`growth.${growthStateFromScore(e.growth)}.label`)}</Text>
                      </View>
                    </Pressable>
                    {notes.map((n) => (
                      <View key={n} className="mt-1 flex-row items-start">
                        <View className="mr-2 pt-1">
                          <Carat name="bullet" />
                        </View>
                        <Small className="flex-1">{n}</Small>
                      </View>
                    ))}
                  </View>
                );
              })}
            </Card>

            <Card title={t("checkins.history.talkingPoints")}>
              {d.prompts.length === 0 ? <Body muted>{t("checkins.history.noTalkingPoints")}</Body> : null}
              {d.prompts.map((p, i) => (
                <View
                  key={i}
                  className={`mt-2 flex-row items-start rounded-2xl p-3 ${p.tone === "celebrate" ? "bg-sage-soft" : "bg-paper"}`}
                >
                  <View className="mr-3">
                    <Icon name="prompt" size={24} />
                  </View>
                  <Body className="flex-1">{promptText(p, d.author)}</Body>
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </QueryState>
    </Page>
  );
}
