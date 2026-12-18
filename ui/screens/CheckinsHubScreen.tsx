"use client";
/**
 * B7 Check-Ins hub: levels without nodes are hidden; "Check in early" always available for set-up levels.
 * v1.3: when paired, asks how you're checking in (Together, or just one of you) — that sets the
 * voice the Check-In is recorded in. Below, a collapsible Check-In History.
 */
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Text, View } from "react-native";
import type { Level } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import type { Author, MemberRef } from "@/config/constants";
import { ActivityRow } from "../components/ActivityFeed";
import { Icon, LEVEL_ICON } from "../components/icons";
import { ActivitySection, Body, Button, Card, Page, PageTitle, Segmented, Small } from "../components/primitives";
import { ShareTable, type ShareColumn } from "../components/ShareTable";
import { voiceColour } from "../components/series";
import { EmptyState, QueryState } from "../components/states";
import { levelName, whenPhrase } from "../lib/copy";
import { timeZone } from "../lib/time";
import { routes } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";
import type { AppRouter } from "@/server/routers";
import type { inferRouterOutputs } from "@trpc/server";

const SECTION: Record<Level, "checkins.today" | "checkins.thisWeek" | "checkins.thisSeason"> = {
  reflection: "checkins.today",
  retrospective: "checkins.thisWeek",
  seasonal: "checkins.thisSeason",
};

export function CheckinsHubScreen() {
  const trpc = useTRPC();
  const s = useSession();
  const q = useQuery(trpc.checkin.hub.queryOptions({ timeZone: timeZone() }));
  const levels = (q.data ?? []).filter((l) => l.available);

  return (
    <Page>
      <PageTitle title={t("checkins.title")} tagline={t("checkins.subtitle")} />
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()}>
        {levels.length === 0 ? (
          <EmptyState title={t("empty.checkinsTitle")} body={t("empty.checkins")} cta={t("empty.checkinsCta")} ctaHref={routes.manifesto} />
        ) : (
          <>
            {s.paired ? (
              <View className="mt-4">
                <Text role="heading" aria-level={2} className="font-serif text-lg text-ink">
                  {t("checkins.voiceTitle")}
                </Text>
                <Segmented<Author>
                  label={t("checkins.voiceTitle")}
                  value={s.activeAuthor}
                  onChange={(v) => s.setActiveAuthor(v)}
                  options={[
                    { value: "together", label: t("checkins.voiceTogether") },
                    ...s.members.map((m) => ({ value: m.memberRef as Author, label: t("checkins.voiceMe", { name: m.displayName }) })),
                  ]}
                />
                <Small className="mt-2 px-2">
                  {s.activeAuthor === "together" ? t("checkins.voiceTogetherDesc") : t("checkins.voiceMeDesc")}
                </Small>
              </View>
            ) : null}
            {levels.map((l) => (
              <Card key={l.level} title={t(SECTION[l.level])} tagline={tx(`checkins.levelDesc.${l.level}`)}>
                <View className="flex-row items-center">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-sage-soft">
                    <Icon name={LEVEL_ICON[l.level]} />
                  </View>
                  <View className="ml-4 flex-1">
                    <Body>
                      {l.ready
                        ? t("checkins.readyNow", { level: levelName(l.level) })
                        : t("checkins.dueIn", { level: levelName(l.level), when: whenPhrase(l.daysUntil) })}
                    </Body>
                  </View>
                  {l.ready ? <Button label={t("checkins.begin")} carat="arrow" href={routes.checkin(l.level)} /> : null}
                </View>
                {!l.ready ? (
                  // The card's action sits at its right edge, like Begin and Home's Open (v1.6).
                  <Button
                    className="mt-3 self-end"
                    variant="secondary"
                    leadingCarat="calendar"
                    label={t("checkins.early")}
                    href={routes.checkin(l.level)}
                  />
                ) : null}
              </Card>
            ))}
            <CheckinHarmony levels={levels} />
          </>
        )}
      </QueryState>
      <History />
    </Page>
  );
}

type HubLevel = inferRouterOutputs<AppRouter>["checkin"]["hub"][number];

/** "Our Check-In harmony": per level, how many Check-Ins each voice has done. Same table as the Manifesto's. */
function CheckinHarmony({ levels }: { levels: HubLevel[] }) {
  const s = useSession();
  const cols: ShareColumn[] = [
    { key: "together", colour: voiceColour("together"), label: t("tree.harmonyTogether"), a11y: t("tree.harmonyTogether") },
    ...s.members.map((m) => ({
      key: m.memberRef,
      colour: voiceColour(m.memberRef as MemberRef),
      kicker: t("tree.harmonyPersonal"),
      label: m.displayName,
      a11y: t("ownership.personalOf", { name: m.displayName }),
    })),
  ];
  const byLevel = new Map(levels.map((l) => [l.level as string, l]));
  return (
    <ShareTable
      title={t("checkins.harmony")}
      tagline={t("checkins.harmonyTagline")}
      rows={levels.map((l) => ({ key: l.level, icon: LEVEL_ICON[l.level], label: levelName(l.level) }))}
      cols={cols}
      count={(level, col) => byLevel.get(level)?.sessions[col as Author] ?? 0}
      cellA11y={(level, c, n) => tx("checkins.harmonyA11y", { level: levelName(level as Level), count: n, owner: c.a11y })}
    />
  );
}

function History() {
  const trpc = useTRPC();
  const q = useInfiniteQuery(trpc.checkin.history.infiniteQueryOptions({}, { getNextPageParam: (p) => p.nextCursor ?? undefined }));
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <ActivitySection persistKey="checkin-history" title={t("checkins.history.title")} tagline={t("checkins.history.subtitle")}>
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={3}>
        {items.length === 0 ? (
          <Body muted className="mt-3">
            {t("checkins.history.empty")}
          </Body>
        ) : (
          <View role="list" className="mt-2">
            {items.map((item) => (
              <View key={item.id} role="listitem">
                <ActivityRow item={item} />
              </View>
            ))}
          </View>
        )}
        {q.hasNextPage ? (
          <Button
            className="mt-3"
            variant="secondary"
            label={t("checkins.history.more")}
            busy={q.isFetchingNextPage}
            onPress={() => void q.fetchNextPage()}
          />
        ) : null}
      </QueryState>
    </ActivitySection>
  );
}
