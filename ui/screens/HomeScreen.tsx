"use client";
/** B3 Home: populated · solo · first-run. Trend SHAPE only; overdue is a calm line, on app-open only. */
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { t, tx } from "@/config/i18n";
import { InviteCard } from "../components/InviteCard";
import { Icon, LEVEL_ICON } from "../components/icons";
import { Body, Button, Card, Heading, Small } from "../components/primitives";
import { Sparkline } from "../components/Sparkline";
import { EmptyState, QueryState } from "../components/states";
import { levelName, nameOf, termsOf, traceLine, whenPhrase } from "../lib/copy";
import { timeZone } from "../lib/time";
import { routes, useNav } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";

const OVERDUE_SEEN = "manifesto:overdue-seen";

export function HomeScreen() {
  const trpc = useTRPC();
  const nav = useNav();
  const s = useSession();
  const q = useQuery(trpc.manifesto.overview.queryOptions({ timeZone: timeZone() }));
  const [showOverdue, setShowOverdue] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  // "On app open only": once per browser session, never re-nagged on navigation.
  useEffect(() => {
    if (!q.data?.overdue) return;
    if (sessionStorage.getItem(OVERDUE_SEEN)) return;
    sessionStorage.setItem(OVERDUE_SEEN, "1");
    setShowOverdue(true);
  }, [q.data?.overdue]);

  const d = q.data;
  const total = d ? d.counts.strategy + d.counts.principle + d.counts.guardrail : 0;
  const count = (n: number, type: "strategy" | "principle" | "guardrail") => `${n} ${termsOf(type)}`;

  const seriesLabel = (key: string) =>
    key === "overall" ? t("home.seriesOverall") : key === "together" ? t("home.seriesTogether") : nameOf(s.members, key as "member_one");

  return (
    <View className="w-full max-w-content self-center px-5 pb-28 pt-4">
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={5}>
        {d && total === 0 ? (
          <>
            <Heading>{t("home.firstRunTitle")}</Heading>
            <EmptyState
              title={t("empty.treeTitle")}
              body={t("home.firstRunBody")}
              cta={t("home.firstHorizon")}
              onCta={() => nav.push(routes.newNode("strategy"))}
            />
            {!s.paired ? <InviteCard /> : null}
          </>
        ) : d ? (
          <>
            {showOverdue ? (
              <View role="status" className="mb-3 flex-row items-center rounded-xl bg-earth-soft px-3 py-2">
                <Small className="flex-1 text-ink">{t("home.overdue")}</Small>
                <Button variant="ghost" label={t("home.dismiss")} onPress={() => setShowOverdue(false)} />
              </View>
            ) : null}
            <Heading>{s.paired ? t("home.welcomeBack") : t("home.welcome")}</Heading>
            <Body muted>{s.paired ? t("home.subtitle") : t("home.soloSubtitle")}</Body>

            <Card title={t("home.yourManifesto")}>
              <View className="flex-row items-center justify-between">
                <Body>
                  {t("home.counts", {
                    h: count(d.counts.strategy, "strategy"),
                    p: count(d.counts.principle, "principle"),
                    r: count(d.counts.guardrail, "guardrail"),
                  })}
                </Body>
                <Button variant="secondary" label={t("home.open")} onPress={() => nav.push(routes.manifesto)} />
              </View>
            </Card>

            {!s.paired ? (
              <Card title={t("home.inviteTitle")}>
                <Pressable role="button" onPress={() => setInviteOpen((v) => !v)} className="min-h-[44px] justify-center">
                  <Body className="text-moss-deep">{t("home.inviteBody")}</Body>
                </Pressable>
                {inviteOpen ? <InviteCard /> : null}
              </Card>
            ) : null}

            {d.trends.length ? (
              <Card title={t("home.growingTitle")}>
                {d.trends.map((series) => (
                  <View key={series.key} className="mb-3">
                    <View className="flex-row justify-between">
                      <Small className="font-semibold text-ink">{seriesLabel(series.key)}</Small>
                      <Small>{tx(`home.position.${series.position}`)}</Small>
                    </View>
                    <Sparkline shape={series.shape} a11yLabel={`${seriesLabel(series.key)}: ${tx(`home.position.${series.position}`)}`} />
                  </View>
                ))}
              </Card>
            ) : (
              <Card title={t("home.growingTitle")}>
                <Body muted>{t("home.growingEmpty")}</Body>
              </Card>
            )}

            <Card title={t("home.checkinsTitle")}>
              {d.checkin.ready ? (
                <View className="flex-row items-center">
                  <Icon name={LEVEL_ICON[d.checkin.ready]} />
                  <Body className="ml-2 flex-1">{t("home.ready", { level: levelName(d.checkin.ready) })}</Body>
                  <Button label={t("home.begin")} onPress={() => nav.push(routes.checkin(d.checkin.ready!))} />
                </View>
              ) : d.checkin.upcoming ? (
                <Body muted>
                  {t("home.allTended", { level: levelName(d.checkin.upcoming.level), when: whenPhrase(d.checkin.upcoming.daysUntil) })}
                </Body>
              ) : (
                <Body muted>{t("empty.checkins")}</Body>
              )}
            </Card>

            {d.recent.length ? (
              <Card title={t("home.recently")}>
                {d.recent.map((r) => (
                  <Pressable
                    key={r.id}
                    role={r.nodeId && r.action !== "removed" ? "link" : undefined}
                    disabled={!r.nodeId || r.action === "removed"}
                    onPress={() => r.nodeId && nav.push(routes.node(r.nodeId))}
                    className="min-h-[36px] justify-center"
                  >
                    <Body>{traceLine(s.members, r, s.activeAuthor)}</Body>
                  </Pressable>
                ))}
              </Card>
            ) : null}
          </>
        ) : null}
      </QueryState>
    </View>
  );
}
