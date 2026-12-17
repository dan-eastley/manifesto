import { describe, expect, it } from "vitest";
import { addCadence, dueState, periodStart } from "../../server/services/cadence";
import { addMonths, localDate } from "../../server/services/time";

describe("cadence & due (§2.9, §2.12)", () => {
  it("a level with no nodes has no check-in", () => {
    expect(
      dueState({ rhythm: "steady", level: "seasonal", today: "2026-03-10", lastCheckinDate: null, firstNodeDate: null }).available,
    ).toBe(false);
  });
  it("never checked in → ready from the day the layer was planted", () => {
    const s = dueState({ rhythm: "steady", level: "reflection", today: "2026-03-10", lastCheckinDate: null, firstNodeDate: "2026-03-10" });
    expect(s).toMatchObject({ available: true, ready: true, dueDate: "2026-03-10", overdue: false });
  });
  it("due = last check-in + cadence; not ready before then", () => {
    const s = dueState({
      rhythm: "steady",
      level: "retrospective",
      today: "2026-03-12",
      lastCheckinDate: "2026-03-09",
      firstNodeDate: "2026-01-01",
    });
    expect(s.dueDate).toBe("2026-03-16");
    expect(s.ready).toBe(false);
  });
  it("overdue only after a further full cadence", () => {
    const base = { rhythm: "steady" as const, level: "retrospective" as const, lastCheckinDate: "2026-03-01", firstNodeDate: "2026-01-01" };
    expect(dueState({ ...base, today: "2026-03-14" }).overdue).toBe(false);
    expect(dueState({ ...base, today: "2026-03-15" }).overdue).toBe(true);
  });
  it("rhythm change is forward-only: it only moves the next due date", () => {
    const g = dueState({
      rhythm: "gentle",
      level: "reflection",
      today: "2026-03-03",
      lastCheckinDate: "2026-03-02",
      firstNodeDate: "2026-01-01",
    });
    const a = dueState({
      rhythm: "active",
      level: "reflection",
      today: "2026-03-03",
      lastCheckinDate: "2026-03-02",
      firstNodeDate: "2026-01-01",
    });
    expect(g.dueDate).toBe("2026-03-09");
    expect(a.dueDate).toBe("2026-03-03");
  });
  it("period buckets are calendar-aligned", () => {
    expect(periodStart("2026-03-12", { unit: "week", every: 1 })).toBe("2026-03-09");
    expect(periodStart("2026-03-12", { unit: "month", every: 1 })).toBe("2026-03-01");
    expect(periodStart("2026-05-20", { unit: "month", every: 3 })).toBe("2026-04-01");
    const fortnight = periodStart("2026-03-12", { unit: "week", every: 2 });
    expect(periodStart("2026-03-12", { unit: "week", every: 2 })).toBe(fortnight);
    expect(["2026-03-02", "2026-03-09"]).toContain(fortnight);
  });
  it("month arithmetic clamps to month end", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addCadence("2026-01-31", { unit: "month", every: 1 })).toBe("2026-02-28");
  });
  it("local dates follow the person's time zone", () => {
    const at = new Date("2026-03-10T23:30:00Z");
    expect(localDate(at, "Europe/London")).toBe("2026-03-10");
    expect(localDate(at, "Australia/Sydney")).toBe("2026-03-11");
  });
});
