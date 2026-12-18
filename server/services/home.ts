/**
 * Home (B3): the manifesto at a glance, how we're growing (trend shape only),
 * the next check-in, recent activity, and an invite nudge while solo.
 */
import { listActivity } from "./activity";
import { hub, recentScored } from "./checkins";
import { layerCounts } from "./nodes";
import { buildTrends } from "./scoring";
import { isPaired, type Scope } from "./scope";

export async function overview(scope: Scope, timeZone: string) {
  const paired = isPaired(scope);
  const [counts, levels, recent, scored] = await Promise.all([
    layerCounts(scope),
    hub(scope, timeZone),
    listActivity(scope, { limit: 5 }),
    recentScored(scope),
  ]);
  /** Every level that's ready now, in rhythm order (Reflection, Retrospective, Seasonal). */
  const ready = levels.filter((l) => l.available && l.ready).map((l) => l.level);
  const upcoming = levels.filter((l) => l.available && !l.ready).sort((a, b) => (a.daysUntil ?? 0) - (b.daysUntil ?? 0))[0] ?? null;
  return {
    paired,
    counts,
    trends: scored.length ? buildTrends(scored, scope.now(), paired) : [],
    checkin: { ready, upcoming: upcoming ? { level: upcoming.level, daysUntil: upcoming.daysUntil } : null },
    /** Shown only on app open, never as pressure (§2.11, UC-19). */
    overdue: levels.some((l) => l.available && l.overdue),
    recent: recent.items,
  };
}
