"use client";
/** B4 Manifesto / Tree: empty · populated · large (collapse with counts). Organic connectors, not an org chart. */
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { NodeType } from "@/config/constants";
import { t } from "@/config/i18n";
import { Icon, NODE_ICON } from "../components/icons";
import { Body, Button, Heading, RadioGroup, Segmented, Small } from "../components/primitives";
import { Sheet } from "../components/Sheet";
import { EmptyState, QueryState } from "../components/states";
import { ownershipLabel, timePhrase } from "../lib/copy";
import { routes, useNav } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";
import type { AppRouter } from "@/server/routers";
import type { inferRouterOutputs } from "@trpc/server";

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
  const [filter, setFilter] = useState<Filter>("all");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [addFor, setAddFor] = useState<TNode | "root" | null>(null);

  const tree = useMemo(() => prune(q.data ?? [], filter), [q.data, filter]);
  const all = useMemo(() => flatten(q.data ?? []), [q.data]);
  // Large manifestos start with Horizons collapsed beyond the first two.
  const isCollapsed = (n: TNode, depth: number) => collapsed[n.id] ?? (depth === 0 && all.length > 30 && tree.indexOf(n) > 1);

  const renderNode = (n: TNode, depth: number) => {
    const shut = isCollapsed(n, depth);
    const childType = CHILD_TYPE[n.type];
    const dim = filter !== "all" && !matches(n, filter);
    return (
      <View
        key={n.id}
        className={depth === 0 ? "mt-4 rounded-2xl border border-line bg-surface p-3" : "ml-4 border-l-2 border-sage pl-3 pt-2"}
        style={depth ? { borderBottomLeftRadius: 14 } : undefined}
      >
        <View className="flex-row items-center">
          {n.children.length ? (
            <Pressable
              role="button"
              aria-expanded={!shut}
              aria-label={shut ? t("tree.expandA11y", { name: n.name }) : t("tree.collapseA11y", { name: n.name })}
              onPress={() => setCollapsed((c) => ({ ...c, [n.id]: !shut }))}
              className="h-11 w-8 items-center justify-center"
            >
              <Text className="text-muted">{shut ? "▸" : "▾"}</Text>
            </Pressable>
          ) : (
            <View className="w-8" />
          )}
          <Pressable
            role="link"
            onPress={() => nav.push(routes.node(n.id))}
            className={`min-h-[44px] flex-1 flex-row items-center ${dim ? "opacity-60" : ""}`}
          >
            <Icon name={NODE_ICON[n.type]} size={20} />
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
              aria-label={t(n.type === "strategy" ? "tree.addPathHere" : "tree.addRootHere")}
              onPress={() => setAddFor(n)}
              className="h-11 w-11 items-center justify-center"
            >
              <Icon name="plus" size={18} />
            </Pressable>
          ) : null}
        </View>
        {!shut ? n.children.map((c) => renderNode(c, depth + 1)) : null}
      </View>
    );
  };

  const together = all.filter((n) => n.ownership === "shared").length;
  const personal = all.length - together;

  return (
    <View className="w-full max-w-content self-center px-5 pb-28 pt-4">
      <View className="flex-row items-center justify-between">
        <Heading>{s.membership.manifestoName || t("tree.title")}</Heading>
        {all.length ? <Button variant="secondary" label={t("tree.add")} onPress={() => setAddFor("root")} /> : null}
      </View>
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
            <Small className="mt-2 text-center">{t("tree.balance", { together, personal })}</Small>
            {tree.length ? (
              tree.map((n) => renderNode(n, 0))
            ) : (
              <Body muted className="mt-6 text-center">
                {t("tree.noMatch")}
              </Body>
            )}
          </>
        )}
      </QueryState>

      <AddSheet
        target={addFor}
        onClose={() => setAddFor(null)}
        onGo={(href) => {
          setAddFor(null);
          nav.push(href);
        }}
      />
    </View>
  );
}

function AddSheet({ target, onClose, onGo }: { target: TNode | "root" | null; onClose: () => void; onGo: (href: string) => void }) {
  const options =
    target === null
      ? []
      : target === "root"
        ? [{ value: "h", label: t("tree.addHorizon") }]
        : [{ value: "c", label: t(target.type === "strategy" ? "tree.addPathHere" : "tree.addRootHere") }];
  const title = target && target !== "root" ? t("tree.addToTitle", { parent: target.name }) : t("tree.add");
  return (
    <Sheet open={target !== null} onClose={onClose} title={title}>
      <RadioGroup label={title} options={options} value={options[0]?.value ?? ""} onChange={() => {}} />
      <Button
        className="mt-4"
        label={t("common.continue")}
        onPress={() => {
          if (target === "root") onGo(routes.newNode("strategy"));
          else if (target) onGo(routes.newNode(CHILD_TYPE[target.type]!, target.id));
        }}
      />
      <Button className="mt-2" variant="ghost" label={t("common.cancel")} onPress={onClose} />
    </Sheet>
  );
}
