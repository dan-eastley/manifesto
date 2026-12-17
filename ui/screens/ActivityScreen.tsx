"use client";
/** B11 Activity: "Your story" — grouped by day, filterable by person when paired, load-more. */
import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Author } from "@/config/constants";
import { t } from "@/config/i18n";
import { Body, Button, Heading, Segmented, Small } from "../components/primitives";
import { EmptyState, QueryState } from "../components/states";
import { traceLine } from "../lib/copy";
import { routes, useNav } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";
import type { AppRouter } from "@/server/routers";
import type { inferRouterOutputs } from "@trpc/server";

type Item = inferRouterOutputs<AppRouter>["activity"]["list"]["items"][number];

const MARK = { created: "+", updated: "~", removed: "–", joined: "+", checked_in: "✓" } as const;

function groupOf(at: Date, now: Date) {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(now) - day(at)) / 86_400_000);
  if (diff <= 0) return "activity.today" as const;
  if (diff === 1) return "activity.yesterday" as const;
  if (diff < 7) return "activity.thisWeek" as const;
  return "activity.earlier" as const;
}

export function ActivityScreen() {
  const trpc = useTRPC();
  const nav = useNav();
  const s = useSession();
  const [filter, setFilter] = useState<"all" | Author>("all");
  const q = useInfiniteQuery(
    trpc.activity.list.infiniteQueryOptions(
      { author: filter === "all" ? null : filter },
      { getNextPageParam: (p) => p.nextCursor ?? undefined },
    ),
  );

  const groups = useMemo(() => {
    const now = new Date();
    const out: { key: ReturnType<typeof groupOf>; items: Item[] }[] = [];
    for (const item of q.data?.pages.flatMap((p) => p.items) ?? []) {
      const key = groupOf(new Date(item.at), now);
      const last = out[out.length - 1];
      if (last?.key === key) last.items.push(item);
      else out.push({ key, items: [item] });
    }
    return out;
  }, [q.data]);

  const options = [
    { value: "all" as const, label: t("activity.filterAll") },
    ...s.members.map((m) => ({ value: m.memberRef as Author, label: m.displayName })),
    { value: "together" as const, label: t("activity.filterUs") },
  ];

  return (
    <View className="w-full max-w-content self-center px-5 pb-28 pt-4">
      <Heading>{t("activity.title")}</Heading>
      <Body muted>{t("activity.subtitle")}</Body>
      {s.paired ? <Segmented label={t("activity.title")} value={filter} onChange={setFilter} options={options} /> : null}
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={6}>
        {groups.length === 0 ? (
          <EmptyState title={t("activity.title")} body={t("empty.activity")} />
        ) : (
          groups.map((g, gi) => (
            <View key={`${g.key}-${gi}`} className="mt-5">
              <Text role="heading" aria-level={2} className="font-sans text-sm font-semibold uppercase tracking-wide text-muted">
                {t(g.key)}
              </Text>
              {g.items.map((item) => {
                const linkable = !!item.nodeId && item.action !== "removed";
                return (
                  <Pressable
                    key={item.id}
                    role={linkable ? "link" : undefined}
                    disabled={!linkable}
                    onPress={() => item.nodeId && nav.push(routes.node(item.nodeId))}
                    className="min-h-[44px] flex-row items-center border-b border-line/60 py-2"
                  >
                    <Text aria-hidden className="w-6 text-center font-sans text-moss">
                      {MARK[item.action]}
                    </Text>
                    <View className="flex-1">
                      <Body>{traceLine(s.members, item, s.activeAuthor)}</Body>
                      <Small>
                        {new Date(item.at).toLocaleString(undefined, {
                          weekday: "short",
                          hour: "numeric",
                          minute: "2-digit",
                          day: "numeric",
                          month: "short",
                        })}
                      </Small>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))
        )}
        {q.hasNextPage ? (
          <Button
            className="mt-4"
            variant="secondary"
            label={t("activity.showMore")}
            busy={q.isFetchingNextPage}
            onPress={() => void q.fetchNextPage()}
          />
        ) : null}
      </QueryState>
    </View>
  );
}
