"use client";
/**
 * B4 Manifesto / Tree: empty · populated · large (collapse with counts). Simple vertical connectors, not an org chart.
 * v1.2: "+" adds directly (Horizon → Path, Path → Root; top Add → Horizon), "Manifesto Harmony"
 * stats, and the activity feed as a collapsible section at the foot.
 */
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { usePersistentState } from "../lib/persist";
import { Pressable, Text, View } from "react-native";
import type { MemberRef, NodeType } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { ActivityFeed } from "../components/ActivityFeed";
import { Icon, NODE_ICON } from "../components/icons";
import { Body, Button, Card, Collapsible, Page, PageTitle, Segmented, Small } from "../components/primitives";
import { ShareBar, ShareSwatch, type ShareKind } from "../components/ShareBar";
import { EmptyState, QueryState } from "../components/states";
import { ownershipLabel, termOf, termsOf, timePhrase } from "../lib/copy";
import { routes, useNav, useSearchParam } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";
import type { AppRouter } from "@/server/routers";
import type { inferRouterOutputs } from "@trpc/server";
import { C } from "@/ui/palette";

type Tree = inferRouterOutputs<AppRouter>["manifesto"]["tree"];
type TNode = Tree[number];
type Filter = "all" | "together" | "personal";

const CHILD_TYPE: Record<NodeType, NodeType | null> = { strategy: "principle", principle: "guardrail", guardrail: null };

function matches(n: TNode, f: Filter) {
  return f === "all" || (f === "together" ? n.ownership === "shared" : n.ownership === "individual");
}
/** Keep a node if it matches, or something beneath it does (so context is never lost). */
function prune(list: TNode[], f: Filter): TNode[] {
  if (f === "all") return list;
  return list.flatMap((n) => {
    const children = prune(n.children, f);
    return matches(n, f) || children.length ? [{ ...n, children }] : [];
  });
}
const countAll = (n: TNode): number => n.children.reduce((a, c) => a + 1 + countAll(c), 0);
const flatten = (list: TNode[]): TNode[] => list.flatMap((n) => [n, ...flatten(n.children)]);

export function TreeScreen() {
  const trpc = useTRPC();
  const nav = useNav();
  const s = useSession();
  const q = useQuery(trpc.manifesto.tree.queryOptions());
  const section = useSearchParam("section");
  const [filter, setFilter] = useState<Filter>("all");
  // Each Horizon/Path remembers whether it was open (v1.3), across visits on this device.
  const [collapsed, setCollapsed] = usePersistentState<Record<string, boolean>>("tree-collapsed", {});

  const tree = useMemo(() => prune(q.data ?? [], filter), [q.data, filter]);
  const all = useMemo(() => flatten(q.data ?? []), [q.data]);
  // Large manifestos start with Horizons collapsed beyond the first two.
  const isCollapsed = (n: TNode, depth: number) => collapsed[n.id] ?? (depth === 0 && all.length > 30 && tree.indexOf(n) > 1);

  // Deep link (old /activity route): open and scroll to the activity section.
  useEffect(() => {
    if (section !== "activity" || !q.data) return;
    document.getElementById("manifesto-activity")?.scrollIntoView({ block: "start" });
  }, [section, q.data]);

  const renderNode = (n: TNode, depth: number) => {
    const shut = isCollapsed(n, depth);
    const childType = CHILD_TYPE[n.type];
    const dim = filter !== "all" && !matches(n, filter);
    return (
      <View key={n.id} className={depth === 0 ? "mt-4 rounded-3xl bg-surface p-2" : "ml-4 border-l-2 border-sage pl-2 pt-2"}>
        <View className="flex-row items-center">
          {n.children.length ? (
            <Pressable
              role="button"
              aria-expanded={!shut}
              aria-label={shut ? t("tree.expandA11y", { name: n.name }) : t("tree.collapseA11y", { name: n.name })}
              onPress={() => setCollapsed((c) => ({ ...c, [n.id]: !shut }))}
              className="h-12 w-8 items-center justify-center"
            >
              <Icon name={shut ? "chevronRight" : "chevronDown"} size={16} color={C.muted} />
            </Pressable>
          ) : (
            <View className="w-8" />
          )}
          <Pressable
            role="link"
            onPress={() => nav.push(routes.node(n.id))}
            className={`min-h-[48px] flex-1 flex-row items-center ${dim ? "opacity-60" : ""}`}
          >
            <Icon name={NODE_ICON[n.type]} size={depth === 0 ? 24 : 16} />
            <View className="ml-2 flex-1">
              <Text className={`font-serif text-ink ${depth === 0 ? "text-lg" : "text-base"}`}>
                {n.name}
                {shut && n.children.length ? (
                  <Text className="font-sans text-sm text-muted"> {t("tree.collapsedCount", { count: countAll(n) })}</Text>
                ) : null}
              </Text>
              {depth === 0 ? (
                <Small>{`${ownershipLabel(s.members, n.ownership, n.ownerRef, s.paired)} · ${timePhrase(n.type, n.horizonValue)}`}</Small>
              ) : null}
            </View>
          </Pressable>
          {childType ? (
            <Pressable
              role="button"
              aria-label={t(n.type === "strategy" ? "tree.addPathA11y" : "tree.addRootA11y", { parent: n.name })}
              onPress={() => nav.push(routes.newNode(childType, n.id))}
              className="h-12 w-12 items-center justify-center"
            >
              <View className="h-8 w-8 items-center justify-center rounded-full bg-sage-soft">
                <Icon name="plus" size={16} />
              </View>
            </Pressable>
          ) : null}
        </View>
        {!shut ? n.children.map((c) => renderNode(c, depth + 1)) : null}
      </View>
    );
  };

  return (
    <Page>
      <PageTitle
        title={s.membership.manifestoName || t("tree.title")}
        tagline={t("tree.tagline")}
        right={
          all.length ? (
            <Button
              variant="primary"
              label={t("tree.add")}
              a11yLabel={t("tree.addHorizonA11y")}
              leadingCarat="plus"
              onPress={() => nav.push(routes.newNode("strategy"))}
            />
          ) : null
        }
      />
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={6}>
        {all.length === 0 ? (
          <EmptyState
            title={t("empty.treeTitle")}
            body={t("empty.tree")}
            cta={t("empty.treeCta")}
            onCta={() => nav.push(routes.newNode("strategy"))}
          />
        ) : (
          <>
            <Segmented
              label={t("tree.filterA11y", { filter: "" })}
              value={filter}
              onChange={setFilter}
              options={(["all", "together", "personal"] as const).map((f) => ({ value: f, label: t(`tree.filter.${f}`) }))}
            />
            {tree.length ? (
              tree.map((n) => renderNode(n, 0))
            ) : (
              <Body muted className="mt-6 text-center">
                {t("tree.noMatch")}
              </Body>
            )}
            <Harmony nodes={all} />
          </>
        )}
      </QueryState>
      <Collapsible
        id="manifesto-activity"
        persistKey="manifesto-activity"
        title={t("tree.activity")}
        openNow={section === "activity"}
        tone="lime"
      >
        <ActivityFeed />
      </Collapsible>
    </Page>
  );
}

const TYPES: NodeType[] = ["strategy", "principle", "guardrail"];

/** "Our Manifesto harmony": per layer, how many are Together and how many are each person's own. */
function Harmony({ nodes }: { nodes: TNode[] }) {
  const s = useSession();
  // Together, then Personal broken down per member, each named (v1.3).
  const cols: { key: string; kind: ShareKind; kicker: string; label: string; a11y: string; match: (n: TNode) => boolean }[] = [
    {
      key: "together",
      kind: "together",
      kicker: "",
      label: t("tree.harmonyTogether"),
      a11y: t("tree.harmonyTogether"),
      match: (n) => n.ownership === "shared",
    },
    ...s.members.map((m) => ({
      key: m.memberRef,
      kind: "personal" as const,
      kicker: t("tree.harmonyPersonal"),
      label: m.displayName,
      a11y: t("ownership.personalOf", { name: m.displayName }),
      match: (n: TNode) => n.ownership === "individual" && (n.ownerRef === (m.memberRef as MemberRef) || !s.paired),
    })),
  ];
  return (
    <Card title={t("tree.harmony")} tone="data">
      <Small>{t("tree.harmonyTagline")}</Small>
      <View className="mt-4">
        <ShareBar parts={cols.map((c) => ({ key: c.key, kind: c.kind, count: nodes.filter(c.match).length }))} />
      </View>
      <View role="table" aria-label={t("tree.harmony")} className="mt-4">
        <View role="row" className="flex-row items-end pb-2">
          <View className="w-24" />
          {cols.map((c) => (
            <View key={c.key} role="columnheader" aria-label={c.a11y} className="mx-1 flex-1 items-center">
              {c.kicker ? (
                <Text numberOfLines={1} className="font-sans text-xs text-muted">
                  {c.kicker}
                </Text>
              ) : null}
              <View className="flex-row items-center">
                <ShareSwatch kind={c.kind} />
                <Text numberOfLines={1} className="ml-1 font-sans text-xs font-semibold text-ink">
                  {c.label}
                </Text>
              </View>
            </View>
          ))}
        </View>
        {TYPES.map((type) => (
          <View key={type} role="row" className="h-12 flex-row items-center border-t border-sage">
            <View role="rowheader" className="w-24 flex-row items-center">
              <Icon name={NODE_ICON[type]} size={16} />
              <Text className="ml-2 font-sans text-sm text-ink">{termsOf(type)}</Text>
            </View>
            {cols.map((c) => {
              const count = nodes.filter((n) => n.type === type && c.match(n)).length;
              return (
                <View
                  key={c.key}
                  role="cell"
                  aria-label={tx("tree.harmonyA11y", { count, term: count === 1 ? termOf(type) : termsOf(type), owner: c.a11y })}
                  className="mx-1 flex-1 items-center"
                >
                  <Text className={`font-serif text-lg tabular-nums ${count === 0 ? "text-muted" : "text-ink"}`}>{count}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </Card>
  );
}
