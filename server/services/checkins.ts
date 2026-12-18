/**
 * Check-ins (§2.6–§2.12): Reflections (Roots), Retrospectives (Paths), Seasonals (Horizons).
 *
 * Who reviews what (see DECISIONS.md):
 *  - a member reviews Together entries + their own Personal entries;
 *  - Together reviews Together entries.
 * A period is never "forced" complete; mismatch/divergence only fire with two voices.
 */
import { and, desc, eq, gte, inArray, isNull, min, ne, sql } from "drizzle-orm";
import { ACTIVITY_PAGE_SIZE, AUTHORS, LEVELS, LEVEL_NODE_TYPE, type Author, type Level } from "../../config/constants";
import { QUESTIONS } from "../../config/questions";
import { activity, checkins, nodes } from "../../db/schema";
import { fail } from "../errors";
import type { DomainEvent } from "../events";
import { listActivity, recordActivity } from "./activity";
import { cadenceFor, dueState, periodStart, type DueState } from "./cadence";
import { listLiveNodes, type NodeView } from "./nodes";
import { derivePrompts, type Prompt } from "./prompts";
import { buildTrends, isDivergent, TREND_LOOKBACK_DAYS, weightedScore } from "./scoring";
import { assertAuthor, getSettings, isPaired, type Scope } from "./scope";
import { isValidTimeZone, localDate } from "./time";

function assertTz(tz: string) {
  if (!isValidTimeZone(tz)) fail("INVALID_INPUT", "Unknown time zone");
}

export function eligibleFor(author: Author, n: Pick<NodeView, "ownership" | "ownerRef">) {
  if (n.ownership === "shared") return true;
  return author !== "together" && n.ownerRef === author;
}

export type LevelStatus = DueState & {
  level: Level;
  daysUntil: number | null;
  /** Check-Ins completed at this level, per voice (one per period, however many entries it covered). */
  sessions: Record<Author, number>;
};

export async function hub(scope: Scope, timeZone: string): Promise<LevelStatus[]> {
  assertTz(timeZone);
  const { rhythm } = await getSettings(scope.db, scope.manifestoId);
  const now = scope.now();
  const today = localDate(now, timeZone);

  const firsts = await scope.db
    .select({ type: nodes.type, first: min(nodes.createdAt) })
    .from(nodes)
    .where(and(eq(nodes.manifestoId, scope.manifestoId), isNull(nodes.removedAt)))
    .groupBy(nodes.type);
  // Per level and voice: the latest Check-In and how many there have been.
  const done = await scope.db
    .select({
      level: checkins.level,
      author: checkins.author,
      last: sql<Date>`max(${checkins.createdAt})`,
      sessions: sql<number>`count(distinct ${checkins.periodStart})::int`,
    })
    .from(checkins)
    .where(eq(checkins.manifestoId, scope.manifestoId))
    .groupBy(checkins.level, checkins.author);

  return LEVELS.map((level) => {
    const first = firsts.find((f) => f.type === LEVEL_NODE_TYPE[level])?.first ?? null;
    const atLevel = done.filter((d) => d.level === level);
    const last = atLevel.reduce<Date | null>((a, d) => {
      const at = new Date(d.last);
      return !a || at > a ? at : a;
    }, null);
    const sessions = Object.fromEntries(AUTHORS.map((a) => [a, Number(atLevel.find((d) => d.author === a)?.sessions ?? 0)])) as Record<
      Author,
      number
    >;
    const state = dueState({
      rhythm,
      level,
      today,
      lastCheckinDate: last ? localDate(last, timeZone) : null,
      firstNodeDate: first ? localDate(new Date(first), timeZone) : null,
    });
    const daysUntil = state.dueDate ? Math.max(0, Math.round((Date.parse(state.dueDate) - Date.parse(today)) / 86_400_000)) : null;
    return { level, ...state, daysUntil, sessions };
  });
}

/** The items to review in a session, in tree order, with their parent's name for context. */
export async function sessionItems(scope: Scope, input: { level: Level; author: Author }) {
  const author = assertAuthor(scope, input.author);
  const type = LEVEL_NODE_TYPE[input.level];
  const all = await listLiveNodes(scope);
  const layer = all.filter((n) => n.type === type);
  if (layer.length === 0) fail("NO_LAYER");
  const byId = new Map(all.map((n) => [n.id, n]));
  const items = layer
    .filter((n) => eligibleFor(author, n))
    .map((n) => {
      const parent = n.parentId ? byId.get(n.parentId) : undefined;
      return {
        id: n.id,
        type: n.type,
        name: n.name,
        statement: n.statement,
        rationale: n.rationale,
        horizonValue: n.horizonValue,
        ownership: n.ownership,
        ownerRef: n.ownerRef,
        parentName: parent?.name ?? null,
        parentType: parent?.type ?? null,
      };
    });
  return {
    level: input.level,
    author,
    items,
    questions: QUESTIONS[input.level].map((q) => ({ key: q.key, options: q.options.map((o) => o.key) })),
  };
}

function validateAnswers(level: Level, answers: Record<string, string> | undefined) {
  if (!answers) return null;
  const clean: Record<string, string> = {};
  for (const [q, o] of Object.entries(answers)) {
    const question = QUESTIONS[level].find((x) => x.key === q);
    if (!question || !question.options.some((x) => x.key === o)) fail("INVALID_INPUT", "Unknown answer");
    clean[q] = o;
  }
  return Object.keys(clean).length ? clean : null;
}

export async function recordSession(
  scope: Scope,
  input: {
    level: Level;
    author: Author;
    timeZone: string;
    entries: { nodeId: string; growth: number; answers?: Record<string, string> }[];
  },
): Promise<{ recorded: number; prompts: Prompt[] }> {
  const author = assertAuthor(scope, input.author);
  assertTz(input.timeZone);
  const type = LEVEL_NODE_TYPE[input.level];
  const layer = await listLiveNodes(scope, type);
  if (layer.length === 0) fail("NO_LAYER"); // §4.5: only for a level with ≥1 node
  const eligible = new Map(layer.filter((n) => eligibleFor(author, n)).map((n) => [n.id, n]));

  const entries = new Map<string, { node: NodeView; growth: number; answers: Record<string, string> | null }>();
  for (const e of input.entries) {
    const node = eligible.get(e.nodeId);
    if (!node) fail("INVALID_INPUT", "Entry not part of this check-in");
    if (!Number.isInteger(e.growth) || e.growth < -2 || e.growth > 2) fail("INVALID_INPUT");
    entries.set(e.nodeId, { node: node!, growth: e.growth, answers: validateAnswers(input.level, e.answers) });
  }

  const { rhythm } = await getSettings(scope.db, scope.manifestoId);
  const now = scope.now();
  const period = periodStart(localDate(now, input.timeZone), cadenceFor(rhythm, input.level));
  const events: DomainEvent[] = [];

  await scope.db.transaction(async (tx) => {
    for (const { node, growth, answers } of entries.values()) {
      const ws = weightedScore(growth, type);
      await tx
        .insert(checkins)
        .values({
          manifestoId: scope.manifestoId,
          level: input.level,
          nodeId: node.id,
          author,
          growth,
          weightedScore: ws,
          answers,
          periodStart: period,
          createdAt: now,
        })
        .onConflictDoUpdate({
          target: [checkins.nodeId, checkins.level, checkins.author, checkins.periodStart],
          set: { growth, weightedScore: ws, answers, createdAt: now },
        });
      events.push({
        type: "checkin.recorded",
        payload: {
          manifestoId: scope.manifestoId,
          level: input.level,
          nodeId: node.id,
          author,
          growth,
          weightedScore: ws,
          at: now.toISOString(),
        },
      });
    }
    await recordActivity(tx, {
      manifestoId: scope.manifestoId,
      action: "checked_in",
      author,
      nodeType: type,
      changes: { level: input.level, count: entries.size },
      createdAt: now,
    });
  });
  await scope.emit(events);

  const partnerEntries =
    author === "together" || !isPaired(scope)
      ? []
      : await scope.db
          .select({ nodeId: checkins.nodeId, author: checkins.author, growth: checkins.growth })
          .from(checkins)
          .where(
            and(
              eq(checkins.manifestoId, scope.manifestoId),
              eq(checkins.level, input.level),
              eq(checkins.periodStart, period),
              ne(checkins.author, author),
              inArray(checkins.nodeId, [...entries.keys()]),
            ),
          );

  const trends = isPaired(scope) ? buildTrends(await recentScored(scope), now, true) : [];
  const prompts = derivePrompts({
    level: input.level,
    author,
    entries: [...entries.values()].map((e) => ({
      nodeId: e.node.id,
      nodeName: e.node.name,
      growth: e.growth,
      answers: e.answers ?? undefined,
    })),
    partnerEntries,
    divergent: isPaired(scope) && isDivergent(trends),
  });
  return { recorded: entries.size, prompts };
}

/**
 * Check-In History (v1.3). A past session is identified by its `checked_in`
 * activity row: the entries it wrote share its level, author and timestamp.
 */
export async function checkinHistory(scope: Scope, input: { cursor?: { at: Date; id: string } | null }) {
  return listActivity(scope, { cursor: input.cursor, action: "checked_in", limit: ACTIVITY_PAGE_SIZE });
}

export async function checkinHistoryDetail(scope: Scope, id: string) {
  const [row] = await scope.db
    .select()
    .from(activity)
    .where(and(eq(activity.id, id), eq(activity.manifestoId, scope.manifestoId), eq(activity.action, "checked_in")))
    .limit(1);
  const level = row?.changes?.level;
  if (!row || !level) return fail("NOT_FOUND");

  const entries = await scope.db
    .select({
      nodeId: checkins.nodeId,
      nodeName: nodes.name,
      removed: sql<boolean>`${nodes.removedAt} is not null`,
      growth: checkins.growth,
      answers: checkins.answers,
      periodStart: checkins.periodStart,
    })
    .from(checkins)
    .innerJoin(nodes, eq(nodes.id, checkins.nodeId))
    .where(
      and(
        eq(checkins.manifestoId, scope.manifestoId),
        eq(checkins.level, level),
        eq(checkins.author, row.author),
        eq(checkins.createdAt, row.createdAt),
      ),
    )
    .orderBy(nodes.createdAt);

  const period = entries[0]?.periodStart;
  const partnerEntries =
    row.author === "together" || !isPaired(scope) || !period
      ? []
      : await scope.db
          .select({ nodeId: checkins.nodeId, author: checkins.author, growth: checkins.growth })
          .from(checkins)
          .where(
            and(
              eq(checkins.manifestoId, scope.manifestoId),
              eq(checkins.level, level),
              eq(checkins.periodStart, period),
              ne(checkins.author, row.author),
              inArray(
                checkins.nodeId,
                entries.map((e) => e.nodeId),
              ),
            ),
          );

  // Talking points are re-derived from what was recorded (divergence is a live trend, so not replayed).
  const prompts = derivePrompts({
    level,
    author: row.author,
    entries: entries.map((e) => ({ nodeId: e.nodeId, nodeName: e.nodeName, growth: e.growth, answers: e.answers ?? undefined })),
    partnerEntries,
    divergent: false,
  });
  return {
    id: row.id,
    level,
    author: row.author,
    at: row.createdAt,
    entries: entries.map(({ periodStart: _p, answers, ...e }) => ({ ...e, answers: answers ?? {} })),
    prompts,
  };
}

/** Scored check-ins within the trend lookback, live entries only (removed items leave scoring — §4.10). */
export async function recentScored(scope: Scope) {
  const since = new Date(scope.now().getTime() - TREND_LOOKBACK_DAYS * 86_400_000);
  return scope.db
    .select({
      author: checkins.author,
      level: checkins.level,
      weightedScore: checkins.weightedScore,
      createdAt: checkins.createdAt,
    })
    .from(checkins)
    .innerJoin(nodes, eq(nodes.id, checkins.nodeId))
    .where(and(eq(checkins.manifestoId, scope.manifestoId), gte(checkins.createdAt, since), isNull(nodes.removedAt)))
    .orderBy(desc(checkins.createdAt));
}
