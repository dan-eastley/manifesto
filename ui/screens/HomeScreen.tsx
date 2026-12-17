"use client";
/**
 * B3 Home: populated · solo · first-run. Trend SHAPE only; overdue is a calm line, on app-open only.
 * v1.3: plant accents on the cards; the trend is one point per Check-In; "Recently" is collapsible
 * and shares the Manifesto Activity row format; the invite toggle remembers its state.
 */
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { usePersistentState } from "../lib/persist";
import { Pressable, View } from "react-native";
import { t, tx } from "@/config/i18n";
import { InviteCard } from "../components/InviteCard";
import { ActivityRow } from "../components/ActivityFeed";
import { Carat, Icon, LEVEL_ICON } from "../components/icons";
import { Body, Button, Card, Collapsible, Page, PageTitle, Small } from "../components/primitives";
import { Sparkline } from "../components/Sparkline";
import { EmptyState, QueryState } from "../components/states";
import { levelName, nameOf, termOf, termsOf, whenPhrase } from "../lib/copy";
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
  const [inviteOpen, setInviteOpen] = usePersistentState("home-invite-open", false);

  // "On app open only": once per browser session, never re-nagged on navigation.
  useEffect(() => {
    if (!q.data?.overdue) return;
    if (sessionStorage.getItem(OVERDUE_SEEN)) return;
    sessionStorage.setItem(OVERDUE_SEEN, "1");
    setShowOverdue(true);
  }, [q.data?.overdue]);

  const d = q.data;
  const total = d ? d.counts.strategy + d.counts.principle + d.counts.guardrail : 0;
  const count = (n: number, type: "strategy" | "principle" | "guardrail") => `${n}\u00a0${n === 1 ? termOf(type) : termsOf(type)}`;

  const seriesLabel = (key: string) =>
    key === "overall" ? t("home.seriesOverall") : key === "together" ? t("home.seriesTogether") : nameOf(s.members, key as "member_one");

  return (
    <Page>
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={5}>
        {d && total === 0 ? (
          <>
            <PageTitle title={t("home.firstRunTitle")} tagline={t("home.firstRunTagline")} />
            <EmptyState
              title={t("empty.treeTitle")}
              body={t("home.firstRunBody")}
              cta={t("home.firstHorizon")}
              onCta={() => nav.push(routes.newNode("strategy"))}
            />
            {!s.paired ? <InviteCard title={t("invite.title")} /> : null}
          </>
        ) : d ? (
          <>
            {showOverdue ? (
              <View role="status" className="mb-4 flex-row items-center rounded-2xl bg-earth-soft px-4 py-2">
                <Small className="flex-1 text-ink">{t("home.overdue")}</Small>
                <Button variant="ghost" label={t("home.dismiss")} onPress={() => setShowOverdue(false)} />
              </View>
            ) : null}
            <PageTitle
              title={new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
              tagline={s.paired ? t("home.subtitle") : t("home.soloSubtitle")}
            />

            <Card title={t("home.yourManifesto")} plant="manifesto">
              <View className="flex-row items-center justify-between">
                <Body className="mr-3 flex-1">
                  {t("home.counts", {
                    h: count(d.counts.strategy, "strategy"),
                    p: count(d.counts.principle, "principle"),
                    r: count(d.counts.guardrail, "guardrail"),
                  })}
                </Body>
                <Button variant="secondary" label={t("home.open")} carat="arrow" onPress={() => nav.push(routes.manifesto)} />
              </View>
            </Card>

            {!s.paired ? (
              <Card title={t("home.inviteTitle")} plant="invite">
                <Pressable
                  role="button"
                  aria-expanded={inviteOpen}
                  onPress={() => setInviteOpen((v) => !v)}
                  className="min-h-[48px] flex-row items-center justify-between"
                >
                  <Body className="text-moss-deep">{t("home.inviteBody")}</Body>
                  <Carat name={inviteOpen ? "chevronUp" : "arrow"} />
                </Pressable>
                {inviteOpen ? <InviteCard /> : null}
              </Card>
            ) : null}

            {d.trends.length ? (
              <GrowingCard trends={d.trends} label={seriesLabel} />
            ) : (
              <Card title={t("home.growingTitle")} plant="growing">
                <Body muted>{t("home.growingEmpty")}</Body>
              </Card>
            )}

            <Card title={t("home.checkinsTitle")} plant="checkins">
              {d.checkin.ready ? (
                <View className="flex-row items-center">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-sage-soft">
                    <Icon name={LEVEL_ICON[d.checkin.ready]} />
                  </View>
                  <Body className="ml-4 flex-1">{t("home.ready", { level: levelName(d.checkin.ready) })}</Body>
                  <Button label={t("home.begin")} carat="arrow" onPress={() => nav.push(routes.checkin(d.checkin.ready!))} />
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
              <Collapsible persistKey="home-recently" defaultOpen title={t("home.recently")}>
                {d.recent.map((r) => (
                  <ActivityRow key={r.id} item={r} />
                ))}
              </Collapsible>
            ) : null}
          </>
        ) : null}
      </QueryState>
    </Page>
  );
}

type Trend = { key: string; shape: number[]; position: string };

/**
 * "How we're growing": the Home page's one rich moment (DECISIONS P-6). "Us" is drawn as a small
 * landscape across the card; Together and each person follow as quieter hills. Shape only.
 */
function GrowingCard({ trends, label }: { trends: Trend[]; label: (key: string) => string }) {
  const [lead, ...rest] = trends;
  if (!lead) return null;
  const position = (s: Trend) => tx(`home.position.${s.position}`);
  return (
    <Card
      title={t("home.growingTitle")}
      plant="growing"
      footer={
        <>
          <View className="mt-4">
            <Sparkline variant="hero" shape={lead.shape} a11yLabel={`${label(lead.key)}: ${position(lead)}`} />
          </View>
          {rest.map((series) => (
            <View key={series.key} className="mt-4 border-t border-line pt-4">
              <View className="flex-row items-baseline justify-between">
                <Small className="font-semibold text-ink">{label(series.key)}</Small>
                <Small>{position(series)}</Small>
              </View>
              <View className="mt-2">
                <Sparkline
                  shape={series.shape}
                  tone={series.key === "together" ? "together" : "personal"}
                  a11yLabel={`${label(series.key)}: ${position(series)}`}
                />
              </View>
            </View>
          ))}
        </>
      }
    >
      <Body className="text-ink">{label(lead.key)}</Body>
      <Small>{position(lead)}</Small>
    </Card>
  );
}
