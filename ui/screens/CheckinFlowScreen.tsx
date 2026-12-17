"use client";
/**
 * B8 Reflection (one tap → auto-advance; back one; undo) and B9 Retrospective / Seasonal
 * (resume-safe). Drafts live on this device until submitted. The summary of optional
 * conversation prompts is the emotional payoff (§2.10) — celebrations as prominent as concerns.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { LEVELS, type Level } from "@/config/constants";
import { t, tx } from "@/config/i18n";
import { GrowthScale } from "../components/GrowthScale";
import { Icon, NODE_ICON } from "../components/icons";
import { Body, Button, Card, Heading, RadioGroup, Small } from "../components/primitives";
import { Sheet } from "../components/Sheet";
import { EmptyState, QueryState } from "../components/states";
import { authorLabel, levelName, promptText, termOf } from "../lib/copy";
import { timeZone } from "../lib/time";
import { useOnline } from "../providers/online";
import { routes, useNav, useParam } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";
import type { AppRouter } from "@/server/routers";
import type { inferRouterOutputs } from "@trpc/server";

type Out = inferRouterOutputs<AppRouter>;
type SessionData = Out["checkin"]["session"];
type Prompts = Out["checkin"]["record"]["prompts"];
type Entry = { growth?: number; answers: Record<string, string> };
type Draft = { step: number; entries: Record<string, Entry> };
type Step = { item: number; kind: "growth" | "retro" | "question"; question?: string };

const draftKey = (manifestoId: string, level: Level, author: string) => `checkin:${manifestoId}:${level}:${author}`;

function buildSteps(level: Level, data: SessionData): Step[] {
  return data.items.flatMap((_, i): Step[] => {
    if (level === "reflection") return [{ item: i, kind: "growth" }];
    if (level === "retrospective") return [{ item: i, kind: "retro" }];
    return [{ item: i, kind: "growth" }, ...data.questions.map((q) => ({ item: i, kind: "question" as const, question: q.key }))];
  });
}

export function CheckinFlowScreen() {
  const raw = useParam("level");
  const level = (LEVELS as readonly string[]).includes(raw ?? "") ? (raw as Level) : null;
  const nav = useNav();
  if (!level) {
    return (
      <View className="w-full max-w-content self-center px-4 pt-4">
        <EmptyState
          title={t("states.errorTitle")}
          body={t("states.errorBody")}
          cta={t("checkins.close")}
          onCta={() => nav.replace(routes.checkins)}
        />
      </View>
    );
  }
  return <Flow level={level} />;
}

function Flow({ level }: { level: Level }) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const nav = useNav();
  const s = useSession();
  const online = useOnline();
  const author = s.activeAuthor;
  const key = draftKey(s.membership.manifestoId, level, author);
  const q = useQuery(trpc.checkin.session.queryOptions({ level, author }));
  const record = useMutation(trpc.checkin.record.mutationOptions());

  const [draft, setDraft] = useState<Draft>({ step: 0, entries: {} });
  const [resumable, setResumable] = useState<Draft | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [prompts, setPrompts] = useState<Prompts | null>(null);
  const [dismissed, setDismissed] = useState<Set<number>>(new Set());
  const [lastTap, setLastTap] = useState<number | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load any saved draft for this level + voice.
  useEffect(() => {
    setPrompts(null);
    setDraft({ step: 0, entries: {} });
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Draft | null;
      setResumable(saved && Object.keys(saved.entries).length ? saved : null);
    } catch {
      setResumable(null);
    }
  }, [key]);

  // Persist progress as you go (resume-safe).
  useEffect(() => {
    if (resumable || prompts) return;
    if (Object.keys(draft.entries).length) localStorage.setItem(key, JSON.stringify(draft));
  }, [draft, key, resumable, prompts]);

  useEffect(() => () => void (advanceTimer.current && clearTimeout(advanceTimer.current)), []);

  const data = q.data;
  const steps = useMemo(() => (data ? buildSteps(level, data) : []), [data, level]);
  const step = steps[Math.min(draft.step, Math.max(steps.length - 1, 0))];
  const item = step && data ? data.items[step.item] : undefined;
  const entry = item ? (draft.entries[item.id] ?? { answers: {} }) : { answers: {} };
  const together = author === "together";
  const atEnd = draft.step >= steps.length - 1;
  const answered = Object.values(draft.entries).filter((e) => e.growth !== undefined).length;

  const setEntry = (patch: Partial<Entry>) =>
    item && setDraft((d) => ({ ...d, entries: { ...d.entries, [item.id]: { ...(d.entries[item.id] ?? { answers: {} }), ...patch } } }));
  const go = (delta: number) => setDraft((d) => ({ ...d, step: Math.max(0, Math.min(steps.length - 1, d.step + delta)) }));

  const submit = async () => {
    const entries = Object.entries(draft.entries)
      .filter(([, e]) => e.growth !== undefined)
      .map(([nodeId, e]) => ({ nodeId, growth: e.growth!, answers: Object.keys(e.answers).length ? e.answers : undefined }));
    if (!entries.length) return;
    const res = await record.mutateAsync({ level, author, timeZone: timeZone(), entries }).catch(() => null);
    if (!res) return; // saveFailed shown; answers kept
    localStorage.removeItem(key);
    setPrompts(res.prompts);
    void qc.invalidateQueries();
  };

  const close = () => {
    if (answered && !prompts) setLeaving(true);
    else nav.replace(routes.checkins);
  };

  // ── Summary ───────────────────────────────────────────────────────────────
  if (prompts) {
    const visible = prompts.map((p, i) => ({ p, i })).filter(({ i }) => !dismissed.has(i));
    return (
      <Wrap>
        <Heading>{t("prompts.title")}</Heading>
        <Small>{t("prompts.subtitle")}</Small>
        {visible.length === 0 ? <Body className="mt-4">{t("prompts.none")}</Body> : null}
        {visible.map(({ p, i }) => (
          <Card key={i} className={p.tone === "celebrate" ? "border-moss" : ""}>
            <View className="flex-row">
              <Text className="mr-2 text-2xl" aria-hidden>
                {p.tone === "celebrate" ? "🌳" : "🍂"}
              </Text>
              <Body className="flex-1">{promptText(p, author)}</Body>
            </View>
            <View className="mt-3 flex-row">
              <Button
                variant="secondary"
                className="mr-2"
                label={t("prompts.open")}
                onPress={() => nav.push(p.nodeId ? routes.node(p.nodeId) : routes.manifesto)}
              />
              <Button variant="ghost" label={t("prompts.notNow")} onPress={() => setDismissed((d) => new Set(d).add(i))} />
            </View>
          </Card>
        ))}
        <Button className="mt-6" label={t("checkins.done")} onPress={() => nav.replace(routes.checkins)} />
      </Wrap>
    );
  }

  return (
    <Wrap>
      <View className="flex-row items-center justify-between">
        <Button variant="ghost" leadingCarat="back" label={t("checkins.close")} onPress={close} />
        <Text className="font-serif text-lg text-ink">{levelName(level)}</Text>
        <Small>
          {steps.length ? t("checkins.progress", { current: Math.min(draft.step + 1, steps.length), total: steps.length }) : ""}
        </Small>
      </View>

      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={4}>
        {resumable ? (
          <Card title={t("checkins.resumeTitle")}>
            <View className="flex-row">
              <Button
                className="mr-2"
                label={t("checkins.resume")}
                onPress={() => {
                  setDraft(resumable);
                  setResumable(null);
                }}
              />
              <Button
                variant="secondary"
                label={t("checkins.startOver")}
                onPress={() => {
                  localStorage.removeItem(key);
                  setResumable(null);
                }}
              />
            </View>
          </Card>
        ) : data && data.items.length === 0 ? (
          <EmptyState
            title={levelName(level)}
            body={t("checkins.nothingForAuthor", { who: authorLabel(s.members, author) })}
            cta={t("checkins.close")}
            onCta={() => nav.replace(routes.checkins)}
          />
        ) : data && item && step ? (
          <View>
            {level === "seasonal" ? (
              <Body muted className="mt-2">
                {t("checkins.seasonalIntro")}
              </Body>
            ) : null}
            {item.parentName ? <Small className="mt-3">{item.parentName}</Small> : null}
            <View className="mt-1 flex-row items-center">
              <Icon name={NODE_ICON[level === "reflection" ? "guardrail" : level === "retrospective" ? "principle" : "strategy"]} />
              <View className="ml-2 flex-1">
                <Heading level={2}>{item.name}</Heading>
              </View>
            </View>

            {step.kind !== "question" ? (
              <>
                <Body className="mt-4 font-semibold">
                  {level === "reflection"
                    ? t("checkins.howFeeling")
                    : level === "retrospective"
                      ? t("checkins.overall")
                      : t("checkins.stillTrue")}
                </Body>
                <GrowthScale
                  label={item.name}
                  together={together}
                  value={entry.growth}
                  onChange={(g) => {
                    setEntry({ growth: g });
                    if (level === "reflection") {
                      setLastTap(draft.step);
                      if (advanceTimer.current) clearTimeout(advanceTimer.current);
                      if (!atEnd) advanceTimer.current = setTimeout(() => go(1), 280);
                    }
                  }}
                />
              </>
            ) : null}

            {step.kind === "retro"
              ? data.questions.map((qq) => (
                  <View key={qq.key} className="mt-5">
                    <Body className="font-semibold">{tx(`questions.${qq.key}.text`)}</Body>
                    <RadioGroup
                      label={tx(`questions.${qq.key}.text`)}
                      value={entry.answers[qq.key] ?? ""}
                      onChange={(v) => setEntry({ answers: { ...entry.answers, [qq.key]: v } })}
                      options={qq.options.map((o) => ({ value: o, label: tx(`questions.${qq.key}.options.${o}`) }))}
                    />
                  </View>
                ))
              : null}

            {step.kind === "question" && step.question ? (
              <View className="mt-4">
                <Body className="font-semibold">{tx(`questions.${step.question}.text`)}</Body>
                <RadioGroup
                  label={tx(`questions.${step.question}.text`)}
                  value={entry.answers[step.question] ?? ""}
                  onChange={(v) => setEntry({ answers: { ...entry.answers, [step.question!]: v } })}
                  options={(data.questions.find((x) => x.key === step.question)?.options ?? []).map((o) => ({
                    value: o,
                    label: tx(`questions.${step.question}.options.${o}`),
                  }))}
                />
              </View>
            ) : null}

            {level === "seasonal" ? (
              <Pressable role="link" onPress={() => nav.push(routes.node(item.id))} className="mt-3 min-h-[44px] justify-center">
                <Small className="text-moss-deep">{t("checkins.revisit", { term: termOf("strategy") })}</Small>
              </Pressable>
            ) : null}

            {/* Progress dots */}
            <View className="mt-5 flex-row flex-wrap justify-center" aria-hidden>
              {steps.map((_, i) => (
                <View key={i} className={`m-0.5 h-2 w-2 rounded-full ${i <= draft.step ? "bg-moss" : "bg-line"}`} />
              ))}
            </View>

            <View className="mt-4 flex-row items-center justify-between">
              <Button variant="ghost" label={t("checkins.backOne")} disabled={draft.step === 0} onPress={() => go(-1)} />
              {level === "reflection" && lastTap !== null ? (
                <Button
                  variant="ghost"
                  label={t("checkins.undo")}
                  onPress={() => {
                    if (advanceTimer.current) clearTimeout(advanceTimer.current);
                    const target = steps[lastTap];
                    const id = target ? data.items[target.item]?.id : undefined;
                    setDraft((d) => {
                      const entries = { ...d.entries };
                      if (id) delete entries[id];
                      return { step: lastTap, entries };
                    });
                    setLastTap(null);
                  }}
                />
              ) : null}
              {step.kind === "question" && !atEnd ? <Button variant="ghost" label={t("checkins.skip")} onPress={() => go(1)} /> : null}
              {!atEnd && level !== "reflection" ? (
                <Button
                  label={t("checkins.next")}
                  disabled={step.kind !== "question" && entry.growth === undefined}
                  onPress={() => go(1)}
                />
              ) : null}
            </View>

            {atEnd ? (
              <>
                {record.isError ? (
                  <View role="alert">
                    <Body className="mt-3 text-earth">{t("checkins.saveFailed")}</Body>
                  </View>
                ) : null}
                <Button
                  className="mt-4"
                  label={record.isError ? t("states.retry") : t("checkins.finish")}
                  busy={record.isPending}
                  disabled={!online || answered === 0 || (step.kind !== "question" && entry.growth === undefined)}
                  onPress={() => void submit()}
                />
              </>
            ) : null}
          </View>
        ) : null}
      </QueryState>

      <Sheet open={leaving} onClose={() => setLeaving(false)} title={t("checkins.leaveTitle")}>
        <Body className="mt-2">{t("checkins.leaveBody")}</Body>
        <Button
          className="mt-4"
          label={t("checkins.leaveSave")}
          onPress={() => {
            localStorage.setItem(key, JSON.stringify(draft));
            nav.replace(routes.checkins);
          }}
        />
        <Button className="mt-2" variant="secondary" label={t("checkins.leaveStay")} onPress={() => setLeaving(false)} />
        <Button
          className="mt-2"
          variant="ghost"
          label={t("checkins.leaveDiscard")}
          onPress={() => {
            localStorage.removeItem(key);
            nav.replace(routes.checkins);
          }}
        />
      </Sheet>
    </Wrap>
  );
}

const Wrap = ({ children }: { children: React.ReactNode }) => (
  <View className="w-full max-w-content self-center px-4 pb-32 pt-4">{children}</View>
);
