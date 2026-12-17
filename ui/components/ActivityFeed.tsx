"use client";
/**
 * B11 Activity feed — grouped by day, filterable by person when paired, load-more.
 * Shown as the collapsible "Manifesto Activity" section at the foot of the Manifesto page (v1.2).
 * v1.3: `ActivityRow` is shared with Home's "Recently" — Check-Ins use the Check-In icon and
 * open their history entry; Horizon/Path/Root changes use that item's icon.
 */
import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Author } from "@/config/constants";
import { t } from "@/config/i18n";
import { Icon, NODE_ICON, type IconName } from "./icons";
import { Body, Button, Segmented, Small } from "./primitives";
import { QueryState } from "./states";
import { traceLine } from "../lib/copy";
import { routes, useNav } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";
import type { AppRouter } from "@/server/routers";
import type { inferRouterOutputs } from "@trpc/server";

type Item = inferRouterOutputs<AppRouter>["activity"]["list"]["items"][number];

function iconFor(item: Pick<Item, "action" | "nodeType">): IconName {
  if (item.action === "checked_in") return "checkins";
  if (item.action === "joined") return "heart";
  return item.nodeType ? NODE_ICON[item.nodeType] : "activity";
}

/** One line of the story: icon, sentence, when. Links to the item or the Check-In it records. */
export function ActivityRow({ item }: { item: Item }) {
  const nav = useNav();
  const s = useSession();
  const href =
    item.action === "checked_in"
      ? routes.checkinHistory(item.id)
      : item.nodeId && item.action !== "removed"
        ? routes.node(item.nodeId)
        : null;
  return (
    <Pressable
      role={href ? "link" : undefined}
      disabled={!href}
      onPress={() => href && nav.push(href)}
      className="min-h-[48px] flex-row items-center py-2"
    >
      <View className="h-8 w-8 items-center justify-center rounded-full bg-sage-soft">
        <Icon name={iconFor(item)} size={18} />
      </View>
      <View className="ml-3 flex-1">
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
}

function groupOf(at: Date, now: Date) {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(now) - day(at)) / 86_400_000);
  if (diff <= 0) return "activity.today" as const;
  if (diff === 1) return "activity.yesterday" as const;
  if (diff < 7) return "activity.thisWeek" as const;
  return "activity.earlier" as const;
}

export function ActivityFeed() {
  const trpc = useTRPC();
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
    <View>
      <Small>{t("activity.subtitle")}</Small>
      {s.paired ? <Segmented label={t("activity.filterA11y")} value={filter} onChange={setFilter} options={options} /> : null}
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={6}>
        {groups.length === 0 ? (
          <Body muted className="mt-4">
            {t("empty.activity")}
          </Body>
        ) : (
          groups.map((g, gi) => (
            <View key={`${g.key}-${gi}`} className="mt-4">
              <Text role="heading" aria-level={3} className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
                {t(g.key)}
              </Text>
              {g.items.map((item) => (
                <ActivityRow key={item.id} item={item} />
              ))}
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
