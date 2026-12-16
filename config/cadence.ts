import type { Level, Rhythm } from "./constants";

/** A cadence is a calendar-aligned interval. Daily is the ceiling (§2.9). */
export type Cadence = { unit: "day" | "week" | "month"; every: number };

export const RHYTHM_CADENCE: Record<Rhythm, Record<Level, Cadence>> = {
  gentle: {
    reflection: { unit: "week", every: 1 },
    retrospective: { unit: "month", every: 1 },
    seasonal: { unit: "month", every: 3 },
  },
  steady: {
    reflection: { unit: "day", every: 1 },
    retrospective: { unit: "week", every: 1 },
    seasonal: { unit: "month", every: 1 },
  },
  active: {
    reflection: { unit: "day", every: 1 },
    retrospective: { unit: "week", every: 2 },
    seasonal: { unit: "month", every: 1 },
  },
};
