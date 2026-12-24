"use client";
/**
 * B8 Reflection (one tap → auto-advance; back one; undo) and B9 Retrospective / Seasonal
 * (resume-safe). Drafts live on this device until submitted. The summary of optional
 * conversation prompts is the emotional payoff (§2.10) — celebrations as prominent as concerns.
 *
 * v1.3: always says whose Check-In it is (Together / Personal) and which Manifesto each
 * item belongs to; a "?" explains the level; "View details" shows the item in a sheet;
 * every step change scrolls to the top; a Seasonal takes one Horizon at a time, asking
 * before starting the next (and "Finish for now" saves what's done).
 *
 * The steps, summary and dialogs live in ./checkin; this screen holds the session state.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { LEVELS, type Level } from "@/config/constants";
import { t } from "@/config/i18n";
import { Icon } from "../components/icons";
import { Button, Card, Small } from "../components/primitives";
import { EmptyState, QueryState } from "../components/states";
import { authorLabel, levelName, termOf } from "../lib/copy";
import { timeZone } from "../lib/time";
import { useOnline } from "../providers/online";
import { routes, useNav, useParam } from "../platform/nav";
import { useSession } from "../shell/session";
import { useTRPC } from "../trpc";
import { BetweenStep } from "./checkin/BetweenStep";
import { ItemStep } from "./checkin/ItemStep";
import { liveEntries, loadDraft, removeDraft, saveDraft } from "../lib/drafts";
import { buildSteps, draftKey, type Draft, type Entry, type Prompts } from "./checkin/model";
import { Wrap } from "./checkin/parts";
import { DetailsSheet, HelpSheet, LeaveSheet } from "./checkin/sheets";
import { Summary } from "./checkin/Summary";

/** Reflection moves on by itself this long after a tap, so the choice registers first. */
const AUTO_ADVANCE_MS = 280;

export function CheckinFlowScreen() {
  const raw = useParam("level");
  const level = (LEVELS as readonly string[]).includes(raw ?? "") ? (raw as Level) : null;
  if (!level) {
    return (
      <View className="w-full max-w-content self-center px-4 pt-4">
        <EmptyState title={t("states.errorTitle")} body={t("states.errorBody")} cta={t("checkins.close")} ctaHref={routes.checkins} />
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
  const [lastTap, setLastTap] = useState<number | null>(null);
  const [help, setHelp] = useState(false);
  const [details, setDetails] = useState(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load any saved draft for this level + voice.
  useEffect(() => {
    setPrompts(null);
    setDraft({ step: 0, entries: {} });
    setResumable(loadDraft(key));
  }, [key]);

  // Persist progress as you go (resume-safe).
  useEffect(() => {
    if (resumable || prompts) return;
    if (Object.keys(draft.entries).length) saveDraft(key, draft);
  }, [draft, key, resumable, prompts]);

  useEffect(() => () => void (advanceTimer.current && clearTimeout(advanceTimer.current)), []);

  // Every step starts at the top of the page (v1.3).
  useEffect(() => {
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }, [draft.step, prompts]);

  const data = q.data;
  const steps = useMemo(() => (data ? buildSteps(level, data) : []), [data, level]);
  const step = steps[Math.min(draft.step, Math.max(steps.length - 1, 0))];
  const item = step && data ? data.items[step.item] : undefined;
  const entry: Entry = item ? (draft.entries[item.id] ?? { answers: {} }) : { answers: {} };
  const together = author === "together";
  const atEnd = draft.step >= steps.length - 1;
  const voiceChip = together ? t("checkins.voiceChipTogether") : t("checkins.voiceChipPersonal", { name: authorLabel(s.members, author) });
  // Only items still in this Check-In count (a resumed draft may name a since-removed Root).
  const current = useMemo(
    () =>
      data
        ? liveEntries(
            draft,
            data.items.map((i) => i.id),
          )
        : draft.entries,
    [data, draft],
  );
  const answered = Object.values(current).filter((e) => e.growth !== undefined).length;
  const canFinish = online && answered > 0;
  // A Seasonal's dots cover only the Horizon in hand, and start afresh after each pause (R1).
  const dots = useMemo(() => {
    if (level !== "seasonal" || !step) return { index: Math.min(draft.step, steps.length - 1), count: steps.length };
    const own = steps.map((x, i) => ({ x, i })).filter(({ x }) => x.item === step.item && x.kind !== "between");
    return {
      index: Math.max(
        0,
        own.findIndex(({ i }) => i === draft.step),
      ),
      count: own.length,
    };
  }, [level, step, steps, draft.step]);

  const setEntry = (patch: Partial<Entry>) =>
    item && setDraft((d) => ({ ...d, entries: { ...d.entries, [item.id]: { ...(d.entries[item.id] ?? { answers: {} }), ...patch } } }));
  const go = (delta: number) => setDraft((d) => ({ ...d, step: Math.max(0, Math.min(steps.length - 1, d.step + delta)) }));
  const exit = () => nav.replace(routes.checkins);

  const submit = async () => {
    const entries = Object.entries(current)
      .filter(([, e]) => e.growth !== undefined)
      .map(([nodeId, e]) => ({ nodeId, growth: e.growth!, answers: Object.keys(e.answers).length ? e.answers : undefined }));
    if (!entries.length) return;
    const res = await record.mutateAsync({ level, author, timeZone: timeZone(), entries }).catch(() => null);
    if (!res) return; // saveFailed shown; answers kept
    removeDraft(key);
    setPrompts(res.prompts);
    void qc.invalidateQueries();
  };

  const close = () => {
    if (answered && !prompts) setLeaving(true);
    else exit();
  };

  const onGrowth = (growth: number) => {
    setEntry({ growth });
    if (level !== "reflection") return;
    setLastTap(draft.step);
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (!atEnd) advanceTimer.current = setTimeout(() => go(1), AUTO_ADVANCE_MS);
  };

  const undo = () => {
    if (lastTap === null || !data) return;
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    const target = steps[lastTap];
    const id = target ? data.items[target.item]?.id : undefined;
    setDraft((d) => {
      const entries = { ...d.entries };
      if (id) delete entries[id];
      return { step: lastTap, entries };
    });
    setLastTap(null);
  };

  if (prompts) return <Summary prompts={prompts} author={author} />;

  return (
    <Wrap>
      <View className="flex-row items-center justify-between">
        <Button variant="ghost" leadingCarat="close" label={t("checkins.close")} onPress={close} />
        <View className="flex-row items-center">
          <Text className="font-serif text-lg text-ink">{levelName(level)}</Text>
          <Pressable
            role="button"
            aria-label={t("checkins.helpA11y", { level: levelName(level) })}
            onPress={() => setHelp(true)}
            className="ml-2 h-10 w-10 items-center justify-center rounded-full bg-sage-soft hover:bg-sage"
          >
            <Icon name="help" size={20} />
          </Pressable>
        </View>
        <Small className="tabular-nums">
          {data && item && step
            ? t("checkins.progress", { term: termOf(item.type), current: step.item + 1, total: data.items.length })
            : ""}
        </Small>
      </View>

      <View className="mt-2 flex-row">
        <View className={`rounded-full px-3 py-1 ${together ? "bg-sage" : "bg-earth-soft"}`}>
          <Text className="font-sans text-xs font-semibold text-ink">{voiceChip}</Text>
        </View>
      </View>

      <QueryState isPending={q.isPending} isError={q.isError} refetch={() => void q.refetch()} lines={4}>
        {resumable ? (
          <Card title={t("checkins.resumeTitle")} tagline={t("checkins.resumeTagline")}>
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
                  removeDraft(key);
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
            ctaHref={routes.checkins}
          />
        ) : data && item && step?.kind === "between" ? (
          <BetweenStep
            item={item}
            remaining={data.items.length - step.item - 1}
            failed={record.isError}
            saving={record.isPending}
            canFinish={canFinish}
            onNext={() => go(1)}
            onFinish={() => void submit()}
            onBack={() => go(-1)}
          />
        ) : data && item && step ? (
          <ItemStep
            level={level}
            data={data}
            item={item}
            step={step}
            stepIndex={draft.step}
            stepCount={steps.length}
            dots={dots}
            online={online}
            entry={entry}
            together={together}
            canUndo={level === "reflection" && lastTap !== null}
            failed={record.isError}
            saving={record.isPending}
            canFinish={canFinish}
            onDetails={() => setDetails(true)}
            onGrowth={onGrowth}
            onAnswer={(qk, v) => setEntry({ answers: { ...entry.answers, [qk]: v } })}
            onBack={() => go(-1)}
            onNext={() => go(1)}
            onUndo={undo}
            onFinish={() => void submit()}
          />
        ) : null}
      </QueryState>

      <HelpSheet level={level} open={help} onClose={() => setHelp(false)} />
      {item ? <DetailsSheet item={item} open={details} onClose={() => setDetails(false)} /> : null}
      <LeaveSheet
        open={leaving}
        onStay={() => setLeaving(false)}
        onSave={() => {
          saveDraft(key, draft);
          exit();
        }}
        onDiscard={() => {
          removeDraft(key);
          exit();
        }}
      />
    </Wrap>
  );
}
