"use client";
/** B7 Check-Ins hub: levels without nodes are hidden; "Check in early" always available for set-up levels. */
import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import type { Level } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { Icon, LEVEL_ICON } from "../components/icons";
import { Body, Button, Card, Page, PageTitle } from "../components/primitives";
import { EmptyState, QueryState } from "../components/states";
import { levelName, whenPhrase } from "../lib/copy";
import { timeZone } from "../lib/time";
import { routes, useNav } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";

const SECTION: Record<Level, "checkins.today" | "checkins.thisWeek" | "checkins.thisSeason"> = {
  reflection: "checkins.today",
  retrospective: "checkins.thisWeek",
  seasonal: "checkins.thisSeason",
};

export function CheckinsHubScreen() {
  const trpc = useTRPC();
  const nav = useNav();
  const s = useSession();
  const q = useQuery(trpc.checkin.hub.queryOptions({ timeZone: timeZone() }));
  const levels = (q.data ?? []).filter((l) => l.available);

  const begin = (level: Level) => {
    // Seasonals are a moment together (§2.9): default the voice to Together when paired.
    if (level === "seasonal" && s.paired) s.setActiveAuthor("together");
    nav.push(routes.checkin(level));
  };

  return (
    <Page>
      <PageTitle title={t("checkins.title")} tagline={t("checkins.subtitle")} />
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()}>
        {levels.length === 0 ? (
          <EmptyState
            title={t("checkins.title")}
            body={t("empty.checkins")}
            cta={t("empty.checkinsCta")}
            onCta={() => nav.push(routes.manifesto)}
          />
        ) : (
          <>
            {levels.map((l) => (
              <Card key={l.level} title={t(SECTION[l.level])}>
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
                    <Body muted>{tx(`checkins.levelDesc.${l.level}`)}</Body>
                  </View>
                  {l.ready ? <Button label={t("checkins.begin")} carat="arrow" onPress={() => begin(l.level)} /> : null}
                </View>
                {!l.ready ? (
                  <Button
                    className="mt-2 self-start"
                    variant="ghost"
                    leadingCarat="calendar"
                    label={t("checkins.early")}
                    onPress={() => begin(l.level)}
                  />
                ) : null}
              </Card>
            ))}
          </>
        )}
      </QueryState>
    </Page>
  );
}
