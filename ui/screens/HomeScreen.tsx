"use client";
/**
 * B3 Home: populated · solo · first-run. Trend SHAPE only; overdue is a calm line, on app-open only.
 * v1.3: plant accents on the cards; the trend is one point per Check-In; "Recently" is collapsible
 * and shares the Manifesto Activity row format; the invite toggle remembers its state.
 * v1.5: taller cards, icon-led lines with the action on its own row at the bottom; one row per
 * ready Check-In; "Recent Activity" in the landscape's pale green.
 */
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { usePersistentState } from "../lib/persist";
import { Pressable, Text, View } from "react-native";
import { t, tx } from "@/config/i18n";
import { InviteCard } from "../components/InviteCard";
import { ActivityRow } from "../components/ActivityFeed";
import { Carat, Icon, LEVEL_ICON, NODE_ICON, type IconName } from "../components/icons";
import { Body, Button, Card, Collapsible, Divider, Page, PageTitle, Small } from "../components/primitives";
import { Sparkline } from "../components/Sparkline";
import { EmptyState, QueryState } from "../components/states";
import { levelName, longDate, nameOf, termOf, termsOf, whenPhrase } from "../lib/copy";
import { timeZone } from "../lib/time";
import { routes } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";

const OVERDUE_SEEN = "manifesto:overdue-seen";

export function HomeScreen() {
  const trpc = useTRPC();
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
              ctaHref={routes.newNode("strategy")}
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
            <PageTitle title={longDate(new Date())} tagline={s.paired ? t("home.subtitle") : t("home.soloSubtitle")} />

            <Card title={t("home.yourManifesto")} tagline={t("home.yourManifestoTagline")} plant="manifesto">
              {/* Horizons, Paths and Roots side by side, each icon above its count. */}
              <View role="list" className="mt-2 flex-row">
                {TYPES.map((type) => (
                  <View key={type} role="listitem" aria-label={count(d.counts[type], type)} className="flex-1 items-center">
                    <Icon name={NODE_ICON[type]} size={20} />
                    <Text className="mt-1 font-serif text-xl tabular-nums text-ink">{d.counts[type]}</Text>
                    <Small>{d.counts[type] === 1 ? termOf(type) : termsOf(type)}</Small>
                  </View>
                ))}
              </View>
              <CardAction>
                <Button
                  variant="secondary"
                  label={t("home.open")}
                  a11yLabel={t("home.openManifestoA11y")}
                  carat="arrow"
                  href={routes.manifesto}
                />
              </CardAction>
            </Card>

            {!s.paired ? (
              <Card title={t("home.inviteTitle")} tagline={t("home.inviteTagline")} plant="invite">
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
              <Card title={t("home.growingTitle")} tagline={t("home.growingTagline")} plant="growing" tone="data">
                <Body muted>{t("home.growingEmpty")}</Body>
              </Card>
            )}

            <Card title={t("home.checkinsTitle")} tagline={t("home.checkinsTagline")} plant="checkins">
              {d.checkin.ready[0] ? (
                <View role="list">
                  {d.checkin.ready.map((level) => (
                    <IconLine key={level} icon={LEVEL_ICON[level]} text={t("home.ready", { level: levelName(level) })} />
                  ))}
                </View>
              ) : d.checkin.upcoming ? (
                <Body muted>
                  {t("home.allTended", { level: levelName(d.checkin.upcoming.level), when: whenPhrase(d.checkin.upcoming.daysUntil) })}
                </Body>
              ) : (
                <Body muted>{t("empty.checkins")}</Body>
              )}
              {/* Begin starts the most frequent one; the rest wait their turn on the Check-Ins tab. */}
              <CardAction>
                {d.checkin.ready[0] ? (
                  <Button className="mr-2" label={t("home.begin")} carat="arrow" href={routes.checkin(d.checkin.ready[0])} />
                ) : null}
                <Button
                  variant="secondary"
                  label={t("home.open")}
                  a11yLabel={t("home.openCheckinsA11y")}
                  carat="arrow"
                  href={routes.checkins}
                />
              </CardAction>
            </Card>

            {d.recent.length ? (
              <>
                <Divider className="mb-2 mt-6" />
                <Collapsible
                  persistKey="home-recently"
                  defaultOpen
                  title={t("home.recently")}
                  tagline={t("home.recentlyTagline")}
                  tone="lime"
                >
                  {d.recent.map((r) => (
                    <ActivityRow key={r.id} item={r} />
                  ))}
                </Collapsible>
              </>
            ) : null}
          </>
        ) : null}
      </QueryState>
    </Page>
  );
}

const TYPES = ["strategy", "principle", "guardrail"] as const;

/** One icon-led line in a Home card: "A Reflection Check-In is ready". */
function IconLine({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View role="listitem" className="mt-2 flex-row items-center">
      <Icon name={icon} size={20} />
      <Body className="ml-3 flex-1">{text}</Body>
    </View>
  );
}

/** Every Home card ends the same way: its one action, on its own row at the bottom (v1.5). */
function CardAction({ children }: { children: ReactNode }) {
  return <View className="mt-4 flex-row">{children}</View>;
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
      tagline={t("home.growingTagline")}
      plant="growing"
      tone="data"
      footer={
        <>
          <View className="mt-4">
            <Sparkline variant="hero" shape={lead.shape} a11yLabel={`${label(lead.key)}: ${position(lead)}`} />
          </View>
          {rest.map((series) => (
            <View key={series.key} className="mt-4 border-t border-sage pt-4">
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
