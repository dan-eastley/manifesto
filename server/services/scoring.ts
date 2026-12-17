/**
 * Scoring & trends (§2.8). Pure functions — unit tested.
 *
 *  - weighted_score = growth × layer multiplier (Root ×1, Path ×3, Horizon ×5).
 *  - A series' value is the weight-normalised mean: Σweighted / Σmultiplier, so it
 *    stays on the −2…+2 growth scale and Sprouting (0) is the baseline.
 *  - Series: each member, Together entries, and the relationship overall.
 *  - Trend = rolling comparison of the current window vs the previous equivalent
 *    window → rising / steady / softening. Shown as a *shape only* (no arrows,
 *    no numbers, never a scoreboard); direction is used internally for prompts.
 *  - Shape (v1.3): one point per Check-In session — each session's normalised mean,
 *    oldest → newest, the most recent TREND.points of them.
 */
import { LAYERS, LEVEL_NODE_TYPE, TREND, type Author, type Level, type NodeType } from "../../config/constants";

export function multiplierFor(type: NodeType): number {
  return LAYERS[type].multiplier;
}

export function weightedScore(growth: number, type: NodeType): number {
  if (!Number.isInteger(growth) || growth < -2 || growth > 2) throw new Error("growth must be an integer in −2..+2");
  return growth * multiplierFor(type);
}

export type ScoredCheckin = { author: Author; level: Level; weightedScore: number; createdAt: Date };

export type Position = "above" | "on" | "below" | "none";
export type Direction = "rising" | "steady" | "softening" | "none";
export type SeriesKey = Author | "overall";

export type Series = {
  key: SeriesKey;
  /** Oldest → newest normalised value of each Check-In session. */
  shape: number[];
  position: Position;
  direction: Direction;
};

function normalisedMean(rows: ScoredCheckin[]): number | null {
  if (rows.length === 0) return null;
  let sum = 0;
  let weight = 0;
  for (const r of rows) {
    sum += r.weightedScore;
    weight += multiplierFor(LEVEL_NODE_TYPE[r.level]);
  }
  return weight === 0 ? null : sum / weight;
}

export function positionOf(value: number | null): Position {
  if (value === null) return "none";
  if (value > TREND.deadband) return "above";
  if (value < -TREND.deadband) return "below";
  return "on";
}

export function directionOf(current: number | null, previous: number | null): Direction {
  if (current === null || previous === null) return "none";
  const delta = current - previous;
  if (delta > TREND.deadband) return "rising";
  if (delta < -TREND.deadband) return "softening";
  return "steady";
}

const DAY = 86_400_000;

export function buildSeries(key: SeriesKey, rows: ScoredCheckin[], now: Date): Series {
  const mine = key === "overall" ? rows : rows.filter((r) => r.author === key);
  const t = now.getTime();
  const inRange = (r: ScoredCheckin, fromDaysAgo: number, toDaysAgo: number) => {
    const age = t - r.createdAt.getTime();
    return age >= toDaysAgo * DAY && age < fromDaysAgo * DAY;
  };
  const current = normalisedMean(mine.filter((r) => inRange(r, TREND.windowDays, 0)));
  const previous = normalisedMean(mine.filter((r) => inRange(r, TREND.windowDays * 2, TREND.windowDays)));
  // A session = one submitted Check-In: entries share author, level and timestamp.
  const sessions = new Map<string, ScoredCheckin[]>();
  for (const r of mine) {
    const k = `${r.createdAt.getTime()}|${r.author}|${r.level}`;
    const list = sessions.get(k);
    if (list) list.push(r);
    else sessions.set(k, [r]);
  }
  const shape = [...sessions.values()]
    .sort((a, b) => a[0]!.createdAt.getTime() - b[0]!.createdAt.getTime())
    .map((s) => normalisedMean(s))
    .filter((v): v is number => v !== null)
    .slice(-TREND.points);
  return { key, shape, position: positionOf(current), direction: directionOf(current, previous) };
}

export function buildTrends(rows: ScoredCheckin[], now: Date, paired: boolean): Series[] {
  const keys: SeriesKey[] = paired ? ["overall", "member_one", "member_two", "together"] : ["overall"];
  return keys.map((k) => buildSeries(k, rows, now));
}

/** Divergent trend (§2.10): one member softening while the other rises. */
export function isDivergent(series: Series[]): boolean {
  const a = series.find((s) => s.key === "member_one")?.direction;
  const b = series.find((s) => s.key === "member_two")?.direction;
  return (a === "rising" && b === "softening") || (a === "softening" && b === "rising");
}

/** How far back trend computation needs to read. */
export const TREND_LOOKBACK_DAYS = Math.max(TREND.windowDays * 2, TREND.lookbackDays);
