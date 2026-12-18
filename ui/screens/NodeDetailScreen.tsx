"use client";
/** B5 Node Detail (+ advisory presence; soft remove with cascade note). v1.2: bullet fields, collapsible "{Term} Activity". */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { NodeType } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { Carat, Icon, NODE_ICON } from "../components/icons";
import { Body, Breadcrumb, Button, ActivitySection, Card, Heading, Small, toBullets } from "../components/primitives";
import { Sheet } from "../components/Sheet";
import { EmptyState, QueryState } from "../components/states";
import { useToast } from "../components/Toast";
import { authorLabel, ownershipLabel, shortDate, termOf, timePhrase, traceLine } from "../lib/copy";
import { domainCode, friendly } from "../lib/errors";
import { useOnline } from "../providers/online";
import { routes, useLink, useNav, useParam } from "../platform/nav";
import { usePresence, useSession } from "../shell/session";
import { useTRPC } from "../trpc";

export function NodeDetailScreen() {
  const id = useParam("id") ?? "";
  const trpc = useTRPC();
  const qc = useQueryClient();
  const nav = useNav();
  const link = useLink();
  const s = useSession();
  const toast = useToast();
  const online = useOnline();
  const q = useQuery({ ...trpc.node.get.queryOptions({ nodeId: id }), retry: (n, e) => domainCode(e) !== "NOT_FOUND" && n < 2 });
  const [confirm, setConfirm] = useState(false);
  const remove = useMutation(trpc.node.remove.mutationOptions());
  const presence = usePresence(id);

  if (q.isError && domainCode(q.error) === "NOT_FOUND") {
    return (
      <View className="w-full max-w-content self-center px-4 pt-4">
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
  const term = d ? termOf(d.node.type) : "";

  return (
    <View className="w-full max-w-content self-center px-4 pb-[26rem] pt-4">
      <View className="flex-row items-center justify-between">
        <Button variant="ghost" leadingCarat="back" label={t("node.back")} onPress={() => nav.back(routes.manifesto)} />
        {d ? (
          <View className="flex-row">
            <Button
              variant="secondary"
              leadingCarat="pencil"
              label={t("node.edit")}
              disabled={!online}
              href={routes.editNode(d.node.id)}
              className="mr-2"
            />
            <Button variant="ghost" label={t("node.remove")} disabled={!online} onPress={() => setConfirm(true)} />
          </View>
        ) : null}
      </View>
      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={6}>
        {d ? (
          <>
            {d.parent ? <Breadcrumb label={`${termOf(d.parent.type)} · ${d.parent.name}`} href={routes.node(d.parent.id)} /> : null}
            <View className="mt-2 flex-row items-center">
              <Icon name={NODE_ICON[d.node.type]} />
              <Small className="ml-2">{ownershipLabel(s.members, d.node.ownership, d.node.ownerRef, s.paired)}</Small>
            </View>
            <View className="mt-2">
              <Heading>{d.node.name}</Heading>
            </View>
            <View className="mt-2 flex-row items-center">
              <Carat name="calendar" />
              <Small className="ml-2">{timePhrase(d.node.type, d.node.horizonValue)}</Small>
            </View>

            {presence ? (
              <View role="status" className="mt-4 rounded-2xl bg-sage-soft px-4 py-2">
                <Small className="text-ink">{t("node.tending", { name: authorLabel(s.members, presence.author), term })}</Small>
              </View>
            ) : null}

            <Card>
              {(["statement", "rationale"] as const).map((f, i) => {
                const bullets = toBullets(d.node[f]);
                return (
                  <View key={f} className={i ? "mt-4" : ""}>
                    <Text role="heading" aria-level={2} className="font-sans text-xs font-semibold text-muted">
                      {tx(`fields.${f}.label.${d.node.ownership === "individual" ? "individual" : "shared"}`)}
                    </Text>
                    {bullets.length ? (
                      <View role="list" className="mt-2">
                        {bullets.map((b, j) => (
                          <View key={j} role="listitem" className="mb-1 flex-row items-start">
                            <View className="mr-2 pt-1">
                              <Carat name="bullet" />
                            </View>
                            <Body className="flex-1">{b}</Body>
                          </View>
                        ))}
                      </View>
                    ) : online ? (
                      <Pressable
                        {...link(routes.editNode(d.node.id))}
                        className="-mx-2 mt-1 min-h-[44px] flex-row items-center self-start rounded-xl px-2 hover:bg-paper"
                      >
                        <Carat name="plus" />
                        <Text className="ml-2 font-sans text-base text-moss-deep">{t("node.addField")}</Text>
                      </Pressable>
                    ) : (
                      <Body muted className="mt-2">
                        {t("node.emptyField")}
                      </Body>
                    )}
                  </View>
                );
              })}
            </Card>

            {d.node.type !== "guardrail" ? (
              <Card title={tx(`node.within.${d.node.type}`)} tagline={tx(`node.withinTagline.${d.node.type}`)}>
                {d.children.length === 0 ? <Body muted>{tx(`empty.children.${d.node.type}`)}</Body> : null}
                {d.children.map((c) => (
                  <Pressable
                    key={c.id}
                    {...link(routes.node(c.id))}
                    className="-mx-2 min-h-[48px] flex-row items-center rounded-xl px-2 hover:bg-paper"
                  >
                    <Icon name={NODE_ICON[c.type]} size={16} />
                    <Body className="ml-2 flex-1">{c.name}</Body>
                    <Carat name="arrow" />
                  </Pressable>
                ))}
                <Button
                  className="mt-2"
                  variant="soft"
                  leadingCarat="plus"
                  disabled={!online}
                  label={tx(`node.addChild.${d.node.type}`)}
                  href={routes.newNode(d.node.type === "strategy" ? "principle" : "guardrail", d.node.id)}
                />
              </Card>
            ) : null}

            <ActivitySection persistKey="node-history" title={t("node.history", { term })} tagline={t("node.historyTagline", { term })}>
              {d.history.length === 0 ? <Body muted>{t("node.historyEmpty")}</Body> : null}
              {d.history.map((h) => (
                <View key={h.id} className="mb-2 flex-row items-start">
                  <View className="mr-2 pt-1">
                    <Carat name="bullet" />
                  </View>
                  <Small className="flex-1 text-ink">{`${traceLine(s.members, h, s.activeAuthor)} · ${shortDate(new Date(h.at))}`}</Small>
                </View>
              ))}
            </ActivitySection>
          </>
        ) : null}
      </QueryState>

      {d ? (
        <Sheet open={confirm} onClose={() => setConfirm(false)} title={t("remove.confirm", { term })}>
          <Body className="mt-2">{t("remove.body")}</Body>
          {d.descendantCount ? <Body className="mt-2">{cascadeNote(d.node.type, d.descendantCount)}</Body> : null}
          <Small className="mt-2">{t("remove.keepNote")}</Small>
          <View className="mt-6 flex-row">
            <Button
              variant="danger"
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

/** "The 3 Paths and Roots beneath it go too" / "The Root beneath it goes too" (R6). */
function cascadeNote(type: NodeType, count: number) {
  const kind = type === "strategy" ? "strategy" : "principle";
  return count === 1
    ? t("remove.cascadeNoteOne", { what: tx(`remove.cascadeWhat.${kind}One`) })
    : t("remove.cascadeNote", { count, what: tx(`remove.cascadeWhat.${kind}`) });
}
