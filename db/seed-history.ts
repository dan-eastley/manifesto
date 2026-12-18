/**
 * Sample Check-In history for a real Manifesto, so the charts and tables can be judged with a
 * year of data behind them (v1.6). Reversible.
 *
 *   npm run db:seed-history                    seed the only Manifesto in DATABASE_URL
 *   npm run db:seed-history -- --manifesto <id>
 *   npm run db:seed-history -- --remove        take every sample Check-In back out
 *
 * Writes through recordSession (the same path as the app), one session per level per voice per
 * period of the Manifesto's Rhythm, over the last year up to yesterday. Some periods are skipped
 * and growth drifts per entry, so the shapes vary. Periods that already hold a real Check-In are
 * left alone. Every sample row is stamped with a createdAt whose milliseconds are MARK_MS, which
 * is how --remove finds them again; real rows are untouched.
 */
import "dotenv/config";
import { and, eq, sql } from "drizzle-orm";
import { LEVELS, type Author, type Level } from "../config/constants";
import { QUESTIONS } from "../config/questions";
import { memoryEmitter } from "../server/events";
import { cadenceFor, addCadence, periodStart } from "../server/services/cadence";
import { recordSession, sessionItems } from "../server/services/checkins";
import { getSettings, loadScope, type Scope } from "../server/services/scope";
import { localDate } from "../server/services/time";
import { getDb } from "./client";
import { activity, checkins, manifestoMembers, manifestos } from "./schema";

const MARK_MS = 777;
const DAY = 86_400_000;
const TIME_ZONE = process.env.SEED_TIME_ZONE ?? "Europe/London";
/** Chance a period is skipped, per level: daily reflections are missed more often. */
const SKIP: Record<Level, number> = { reflection: 0.35, retrospective: 0.15, seasonal: 0.1 };

const args = process.argv.slice(2);
const remove = args.includes("--remove");
const idArg = args[args.indexOf("--manifesto") + 1];
const db = getDb();

const isMarked = (col: typeof checkins.createdAt | typeof activity.createdAt) =>
  sql`(floor(extract(milliseconds from ${col}))::int % 1000) = ${MARK_MS}`;

async function pickManifesto(): Promise<string> {
  if (args.includes("--manifesto")) return idArg!;
  const rows = await db.select({ id: manifestos.id }).from(manifestos);
  if (rows.length !== 1) throw new Error(`Expected one Manifesto, found ${rows.length}: pass --manifesto <id>`);
  return rows[0]!.id;
}

/** A small seeded PRNG (mulberry32), so a re-run draws the same history. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function main() {
  const manifestoId = await pickManifesto();

  if (remove) {
    const c = await db
      .delete(checkins)
      .where(and(eq(checkins.manifestoId, manifestoId), isMarked(checkins.createdAt)))
      .returning({ id: checkins.id });
    const a = await db
      .delete(activity)
      .where(and(eq(activity.manifestoId, manifestoId), eq(activity.action, "checked_in"), isMarked(activity.createdAt)))
      .returning({ id: activity.id });
    console.log(`Removed ${c.length} sample Check-In entries and ${a.length} sessions.`);
    return;
  }

  const members = await db
    .select({ userId: manifestoMembers.userId, memberRef: manifestoMembers.memberRef })
    .from(manifestoMembers)
    .where(eq(manifestoMembers.manifestoId, manifestoId))
    .orderBy(manifestoMembers.memberRef);
  if (members.length === 0) throw new Error("This Manifesto has no members");
  const { rhythm } = await getSettings(db, manifestoId);
  const emit = memoryEmitter(); // no live events for history
  const scopeAt = async (userId: string, at: Date): Promise<Scope> => ({ ...(await loadScope(db, userId, emit)), now: () => at });

  // Periods that already hold a real Check-In, per level and voice: never overwritten.
  const taken = new Set(
    (
      await db
        .select({ level: checkins.level, author: checkins.author, period: checkins.periodStart })
        .from(checkins)
        .where(and(eq(checkins.manifestoId, manifestoId), sql`not ${isMarked(checkins.createdAt)}`))
    ).map((r) => `${r.level}|${r.author}|${r.period}`),
  );

  const voices: { author: Author; userId: string }[] = [
    ...members.map((m) => ({ author: m.memberRef as Author, userId: m.userId })),
    ...(members.length >= 2 ? [{ author: "together" as Author, userId: members[0]!.userId }] : []),
  ];
  const today = localDate(new Date(), TIME_ZONE);
  const yearAgo = localDate(new Date(Date.now() - 365 * DAY), TIME_ZONE);
  let sessions = 0;
  let entries = 0;

  for (const level of LEVELS) {
    const cadence = cadenceFor(rhythm, level);
    for (const [vi, voice] of voices.entries()) {
      const rand = rng(LEVELS.indexOf(level) * 97 + vi * 13 + 1);
      let items: Awaited<ReturnType<typeof sessionItems>>["items"];
      try {
        items = (await sessionItems(await scopeAt(voice.userId, new Date()), { level, author: voice.author })).items;
      } catch {
        continue; // no layer for this level yet
      }
      if (items.length === 0) continue;
      // Each entry drifts on its own walk, with a slow shared tide so the voice's shape has a story.
      const walk = new Map(items.map((n) => [n.id, Math.round(rand() * 2 - 0.5)]));
      let i = 0;
      for (let p = periodStart(yearAgo, cadence); p < today; p = addCadence(p, cadence), i++) {
        if (taken.has(`${level}|${voice.author}|${p}`) || rand() < SKIP[level]) continue;
        const tide = 0.3 + Math.sin(i / 6 + vi) * 0.8;
        const entriesFor = items.map((n) => {
          const prev = walk.get(n.id)!;
          const next = Math.max(-2, Math.min(2, Math.round(prev * 0.6 + tide + (rand() * 2.4 - 1.2))));
          walk.set(n.id, next);
          const answers = Object.fromEntries(
            QUESTIONS[level].filter(() => rand() < 0.8).map((q) => [q.key, q.options[Math.floor(rand() * q.options.length)]!.key]),
          );
          return { nodeId: n.id, growth: next, answers: Object.keys(answers).length ? answers : undefined };
        });
        // An evening within the period's first days; milliseconds mark it as sample data.
        const day = new Date(`${p}T00:00:00Z`).getTime() + (cadence.unit === "day" ? 0 : Math.floor(rand() * 2) * DAY);
        const at = new Date(day + (18 + Math.floor(rand() * 4)) * 3_600_000 + Math.floor(rand() * 3600) * 1000 + MARK_MS);
        if (at.getTime() >= Date.now() - DAY) continue;
        await recordSession(await scopeAt(voice.userId, at), { level, author: voice.author, timeZone: TIME_ZONE, entries: entriesFor });
        sessions++;
        entries += entriesFor.length;
      }
    }
  }
  console.log(`Seeded ${sessions} sample sessions (${entries} entries) on rhythm "${rhythm}". Undo with --remove.`);
}

await main();
process.exit(0);
