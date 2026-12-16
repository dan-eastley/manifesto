/**
 * Cadence & "due" (§2.9, §2.12). Pure functions — unit tested.
 *
 *  - Due is computed from the last check-in at a level + the manifesto's Rhythm.
 *    No schedule is pre-generated, so a Rhythm change only moves the *next*
 *    check-in closer or further out (forward-only).
 *  - A level with no live nodes has no check-in at all.
 *  - Never checked in: ready from the day the layer was first planted.
 *  - Overdue: a full cadence has passed beyond the due date (gentle, app-open only).
 */
import { RHYTHM_CADENCE, type Cadence } from "../../config/cadence";
import type { Level, Rhythm } from "../../config/constants";
import { addDays, addMonths, compareDates, daysBetween, startOfIsoWeek, startOfMonth, type IsoDate } from "./time";

const EPOCH_MONDAY: IsoDate = "1970-01-05";

export function cadenceFor(rhythm: Rhythm, level: Level): Cadence {
  return RHYTHM_CADENCE[rhythm][level];
}

export function addCadence(d: IsoDate, c: Cadence): IsoDate {
  switch (c.unit) {
    case "day":
      return addDays(d, c.every);
    case "week":
      return addDays(d, 7 * c.every);
    case "month":
      return addMonths(d, c.every);
  }
}

/** Calendar-aligned bucket a check-in belongs to (used for "same period" comparisons). */
export function periodStart(d: IsoDate, c: Cadence): IsoDate {
  switch (c.unit) {
    case "day":
      return d;
    case "week": {
      const monday = startOfIsoWeek(d);
      if (c.every === 1) return monday;
      const weeks = Math.floor(daysBetween(EPOCH_MONDAY, monday) / 7);
      return addDays(EPOCH_MONDAY, (weeks - (((weeks % c.every) + c.every) % c.every)) * 7);
    }
    case "month": {
      const first = startOfMonth(d);
      if (c.every === 1) return first;
      const month = Number(first.slice(5, 7)) - 1;
      return addMonths(first, -(month % c.every));
    }
  }
}

export type DueState = {
  available: boolean;
  /** Local date the level becomes (or became) ready. */
  dueDate: IsoDate | null;
  ready: boolean;
  overdue: boolean;
  lastDate: IsoDate | null;
};

export function dueState(args: {
  rhythm: Rhythm;
  level: Level;
  today: IsoDate;
  /** Local date of the most recent check-in at this level (any author), if any. */
  lastCheckinDate: IsoDate | null;
  /** Local date the earliest live node of this layer was planted; null = layer not set up. */
  firstNodeDate: IsoDate | null;
}): DueState {
  const { rhythm, level, today, lastCheckinDate, firstNodeDate } = args;
  if (!firstNodeDate) return { available: false, dueDate: null, ready: false, overdue: false, lastDate: lastCheckinDate };
  const c = cadenceFor(rhythm, level);
  const dueDate = lastCheckinDate ? addCadence(lastCheckinDate, c) : firstNodeDate;
  const ready = compareDates(today, dueDate) >= 0;
  const overdue = compareDates(today, addCadence(dueDate, c)) >= 0;
  return { available: true, dueDate, ready, overdue, lastDate: lastCheckinDate };
}
