"use client";
/** B5 Node Detail (+ advisory presence; soft remove with cascade note). */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { t, tx } from "@/config/i18n";
import { Icon, NODE_ICON } from "../components/icons";
import { Body, Button, Card, Heading, Small } from "../components/primitives";
import { Sheet } from "../components/Sheet";
import { EmptyState, QueryState } from "../components/states";
import { useToast } from "../components/Toast";
import { authorLabel, ownershipLabel, shortDate, termOf, timePhrase, traceLine } from "../lib/copy";
import { domainCode, friendly } from "../lib/errors";
import { useOnline } from "../providers/online";
import { routes, useNav, useParam } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";

export function NodeDetailScreen() {
  const id = useParam("id") ?? "";
  const trpc = useTRPC();
  const qc = useQueryClient();
  const nav = useNav();
  const s = useSession();
  const toast = useToast();
  const online = useOnline();
  const q = useQuery({ ...trpc.node.get.queryOptions({ nodeId: id }), retry: (n, e) => domainCode(e) !== "NOT_FOUND" && n < 2 });
  const [confirm, setConfirm] = useState(false);
  const remove = useMutation(trpc.node.remove.mutationOptions());

  if (q.isError && domainCode(q.error) === "NOT_FOUND") {
    return (
      <View className="w-full max-w-content self-center px-5 pt-4">
        <EmptyState
          title={t("states.errorTitle")}
          body={t("node.notFound")}
          cta={t("empty.checkinsCta")}
          onCta={() => nav.replace(routes.manifesto)}
        />
      </View>
    );
  }

  const d = q.data;
  const presence = d ? s.presence[d.node.id] : undefined;
  const term = d ? termOf(d.node.type) : "";

  return (
    <View className="w-full max-w-content self-center px-5 pb-28 pt-2">
      <View className="flex-row items-center justify-between">
        <Button variant="ghost" label={`‹ ${t("node.back")}`} onPress={() => nav.back(routes.manifesto)} />
        {d ? (
          <View className="flex-row">
            <Button
              variant="secondary"
              label={t("node.edit")}
              disabled={!online}
              onPress={() => nav.push(routes.editNode(d.node.id))}
              className="mr-2"
            />
            <Button variant="ghost" label={t("node.remove")} disabled={!online} onPress={() => setConfirm(true)} />
          </View>
        ) : null}
      </View>
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={6}>
        {d ? (
          <>
            {d.parent ? (
              <Pressable role="link" onPress={() => nav.push(routes.node(d.parent!.id))} className="min-h-[32px] justify-center">
                <Small>{`${termOf(d.parent.type)} · ${d.parent.name}`}</Small>
              </Pressable>
            ) : null}
            <View className="mt-2 flex-row items-center">
              <Icon name={NODE_ICON[d.node.type]} />
              <Small className="ml-2">{ownershipLabel(s.members, d.node.ownership, d.node.ownerRef, s.paired)}</Small>
            </View>
            <View className="mt-1">
              <Heading>{d.node.name}</Heading>
            </View>
            <Body muted>{timePhrase(d.node.type, d.node.horizonValue)}</Body>

            {presence ? (
              <View role="status" className="mt-3 rounded-xl bg-sage-soft px-3 py-2">
                <Small className="text-ink">{t("node.tending", { name: authorLabel(s.members, presence.author), term })}</Small>
              </View>
            ) : null}

            {(["statement", "implication", "rationale"] as const).map((f) => (
              <View key={f} className="mt-4">
                <Text role="heading" aria-level={3} className="font-sans text-sm font-semibold text-muted">
                  {tx(`fields.${f}.label`)}
                </Text>
                <Body muted={!d.node[f]} className="mt-1">
                  {d.node[f] || t("node.emptyField")}
                </Body>
              </View>
            ))}

            {d.node.type !== "guardrail" ? (
              <Card title={tx(`node.within.${d.node.type}`)}>
                {d.children.length === 0 ? <Body muted>{tx(`empty.children.${d.node.type}`)}</Body> : null}
                {d.children.map((c) => (
                  <Pressable
                    key={c.id}
                    role="link"
                    onPress={() => nav.push(routes.node(c.id))}
                    className="min-h-[44px] flex-row items-center"
                  >
                    <Icon name={NODE_ICON[c.type]} size={18} />
                    <Body className="ml-2 flex-1">{c.name}</Body>
                    <Text className="text-muted">→</Text>
                  </Pressable>
                ))}
                <Button
                  className="mt-2"
                  variant="soft"
                  disabled={!online}
                  label={tx(`node.addChild.${d.node.type}`)}
                  onPress={() => nav.push(routes.newNode(d.node.type === "strategy" ? "principle" : "guardrail", d.node.id))}
                />
              </Card>
            ) : null}

            <Card title={t("node.history")}>
              {d.history.length === 0 ? <Body muted>{t("node.historyEmpty")}</Body> : null}
              {d.history.map((h) => (
                <Small key={h.id} className="mb-1 text-ink">
                  {`${traceLine(s.members, h, s.activeAuthor)} · ${shortDate(new Date(h.at))}`}
                </Small>
              ))}
            </Card>
          </>
        ) : null}
      </QueryState>

      {d ? (
        <Sheet open={confirm} onClose={() => setConfirm(false)} title={t("remove.confirm", { term })}>
          <Body className="mt-2">{t("remove.body")}</Body>
          {d.descendantCount ? <Body className="mt-2">{t("remove.cascadeNote", { count: d.descendantCount })}</Body> : null}
          <Small className="mt-2">{t("remove.keepNote")}</Small>
          <View className="mt-4 flex-row">
            <Button
              label={t("remove.cta")}
              busy={remove.isPending}
              className="mr-2"
              onPress={async () => {
                try {
                  await remove.mutateAsync({ nodeId: d.node.id, author: s.activeAuthor });
                  setConfirm(false);
                  await qc.invalidateQueries();
                  toast(t("remove.done"));
                  nav.replace(d.parent ? routes.node(d.parent.id) : routes.manifesto);
                } catch (e) {
                  toast(friendly(e));
                }
              }}
            />
            <Button variant="secondary" label={t("remove.keep")} onPress={() => setConfirm(false)} />
          </View>
        </Sheet>
      ) : null}
    </View>
  );
}
