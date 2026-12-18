import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { Db } from "../../db/client";
import { checkins } from "../../db/schema";
import { DomainError } from "../../server/errors";
import { checkinHistory, checkinHistoryDetail, hub, recordSession, sessionItems } from "../../server/services/checkins";
import { overview } from "../../server/services/home";
import { createNode, removeNode } from "../../server/services/nodes";
import { updateRhythm } from "../../server/services/settings";
import { makePair, makeSolo, scopeFor, testDb, type Clock } from "../helpers/db";

let db: Db;
beforeAll(async () => {
  db = await testDb();
});
const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return null;
  } catch (e) {
    return e instanceof DomainError ? e.code : String(e);
  }
};
const TZ = "Europe/London";
const blank = { statement: "", rationale: "" };

async function garden(clock: Clock) {
  const pair = await makePair(db, clock);
  const s = pair.s1;
  const h = await createNode(s, {
    ...blank,
    author: "together",
    type: "strategy",
    parentId: null,
    name: "Strong Marriage",
    ownership: "shared",
    ownerRef: null,
    horizonValue: 10,
  });
  const p = await createNode(s, {
    ...blank,
    author: "together",
    type: "principle",
    parentId: h.id,
    name: "Communicate Openly",
    ownership: "shared",
    ownerRef: null,
    horizonValue: 6,
  });
  const shared = await createNode(s, {
    ...blank,
    author: "together",
    type: "guardrail",
    parentId: p.id,
    name: "No unresolved arguments",
    ownership: "shared",
    ownerRef: null,
    horizonValue: 1,
  });
  const mine = await createNode(s, {
    ...blank,
    author: "member_one",
    type: "guardrail",
    parentId: p.id,
    name: "Run 3x",
    ownership: "individual",
    ownerRef: "member_one",
    horizonValue: 7,
  });
  const theirs = await createNode(s, {
    ...blank,
    author: "member_two",
    type: "guardrail",
    parentId: p.id,
    name: "Mindfulness",
    ownership: "individual",
    ownerRef: "member_two",
    horizonValue: 1,
  });
  return { ...pair, h, p, shared, mine, theirs };
}

describe("check-in history (v1.3)", () => {
  it("lists past Check-Ins and replays their results and talking points", async () => {
    const clock = { at: new Date("2026-03-10T20:00:00Z") };
    const g = await garden(clock);
    await recordSession(g.s2, { level: "reflection", author: "member_two", timeZone: TZ, entries: [{ nodeId: g.shared.id, growth: 1 }] });
    clock.at = new Date("2026-03-10T21:00:00Z");
    await recordSession(g.s1, {
      level: "reflection",
      author: "member_one",
      timeZone: TZ,
      entries: [
        { nodeId: g.shared.id, growth: -1 },
        { nodeId: g.mine.id, growth: 2 },
      ],
    });
    await createNode(g.s1, {
      ...blank,
      author: "member_one",
      type: "guardrail",
      parentId: g.p.id,
      name: "Not a check-in",
      ownership: "shared",
      ownerRef: null,
      horizonValue: 1,
    });

    const list = await checkinHistory(g.s2, {});
    expect(list.items.map((i) => [i.action, i.author])).toEqual([
      ["checked_in", "member_one"],
      ["checked_in", "member_two"],
    ]);
    const detail = await checkinHistoryDetail(g.s2, list.items[0]!.id);
    expect(detail.level).toBe("reflection");
    expect(detail.entries.map((e) => [e.nodeName, e.growth]).sort()).toEqual([
      ["No unresolved arguments", -1],
      ["Run 3x", 2],
    ]);
    expect(detail.prompts.map((p) => p.key).sort()).toEqual(["mismatch", "thriving", "wilting"]);

    // Scoped to the manifesto: another couple can't read it.
    const other = await makeSolo(db);
    expect(await code(checkinHistoryDetail(other.s1, list.items[0]!.id))).toBe("NOT_FOUND");
  });
});

describe("check-ins (§2.6–§2.12)", () => {
  it("no check-in for a level with no entries (NO_LAYER) and the hub says so", async () => {
    const { s1 } = await makeSolo(db);
    expect(await code(sessionItems(s1, { level: "reflection", author: "member_one" }))).toBe("NO_LAYER");
    expect((await hub(s1, TZ)).every((l) => !l.available)).toBe(true);
  });

  it("each voice reviews Together + their own Personal; Together reviews Together only", async () => {
    const g = await garden({ at: new Date("2026-03-10T09:00:00Z") });
    const names = async (author: "member_one" | "member_two" | "together") =>
      (await sessionItems(g.s1, { level: "reflection", author })).items.map((i) => i.name).sort();
    expect(await names("member_one")).toEqual(["No unresolved arguments", "Run 3x"]);
    expect(await names("member_two")).toEqual(["Mindfulness", "No unresolved arguments"]);
    expect(await names("together")).toEqual(["No unresolved arguments"]);
    expect(
      await code(
        recordSession(g.s1, { level: "reflection", author: "member_one", timeZone: TZ, entries: [{ nodeId: g.theirs.id, growth: 1 }] }),
      ),
    ).toBe("INVALID_INPUT");
  });

  it("records weighted scores, upserts within a period, writes one trace, and becomes not-ready", async () => {
    const clock = { at: new Date("2026-03-10T09:00:00Z") };
    const g = await garden(clock);
    expect((await hub(g.s1, TZ)).find((l) => l.level === "reflection")).toMatchObject({ available: true, ready: true });

    await recordSession(g.s1, {
      level: "retrospective",
      author: "member_one",
      timeZone: TZ,
      entries: [{ nodeId: g.p.id, growth: -1, answers: { blocker: "time" } }],
    });
    await recordSession(g.s1, { level: "retrospective", author: "member_one", timeZone: TZ, entries: [{ nodeId: g.p.id, growth: 1 }] });
    const rows = await db.select().from(checkins).where(eq(checkins.nodeId, g.p.id));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ growth: 1, weightedScore: 3, periodStart: "2026-03-09" });

    const retro = (await hub(g.s1, TZ)).find((l) => l.level === "retrospective")!;
    expect(retro).toMatchObject({ ready: false, dueDate: "2026-03-17", daysUntil: 7 });
    // Two saves in one period are one Check-In, counted against the voice that made it.
    expect(retro.sessions).toEqual({ member_one: 1, member_two: 0, together: 0 });
    expect(
      await code(
        recordSession(g.s1, {
          level: "retrospective",
          author: "member_one",
          timeZone: TZ,
          entries: [{ nodeId: g.p.id, growth: 0, answers: { nope: "x" } }],
        }),
      ),
    ).toBe("INVALID_INPUT");
  });

  it("partner mismatch, wilting and thriving prompts on completion", async () => {
    const g = await garden({ at: new Date("2026-03-10T20:00:00Z") });
    await recordSession(g.s2, { level: "reflection", author: "member_two", timeZone: TZ, entries: [{ nodeId: g.shared.id, growth: -1 }] });
    const res = await recordSession(g.s1, {
      level: "reflection",
      author: "member_one",
      timeZone: TZ,
      entries: [
        { nodeId: g.shared.id, growth: 1 },
        { nodeId: g.mine.id, growth: 2 },
      ],
    });
    expect(res.recorded).toBe(2);
    expect(res.prompts.map((p) => [p.key, p.nodeName, p.tone])).toEqual([
      ["mismatch", "No unresolved arguments", "tend"],
      ["thriving", "Run 3x", "celebrate"],
    ]);
    expect(g.s1.emitted.events.filter((e) => e.type === "checkin.recorded")).toHaveLength(2);
  });

  it("removed entries leave scoring and sessions", async () => {
    const g = await garden({ at: new Date("2026-03-10T09:00:00Z") });
    await recordSession(g.s1, { level: "reflection", author: "member_one", timeZone: TZ, entries: [{ nodeId: g.mine.id, growth: -2 }] });
    expect((await overview(g.s1, TZ)).trends[0]!.position).toBe("below");
    await removeNode(g.s1, { author: "member_one", nodeId: g.mine.id });
    expect((await sessionItems(g.s1, { level: "reflection", author: "member_one" })).items.map((i) => i.name)).toEqual([
      "No unresolved arguments",
    ]);
    expect((await overview(g.s1, TZ)).trends).toEqual([]);
  });

  it("home overview: counts, next check-in, gentle overdue, recent story", async () => {
    const clock = { at: new Date("2026-03-01T09:00:00Z") };
    const g = await garden(clock);
    await recordSession(g.s1, { level: "reflection", author: "member_one", timeZone: TZ, entries: [{ nodeId: g.shared.id, growth: 0 }] });
    clock.at = new Date("2026-03-20T09:00:00Z");
    const s = await scopeFor(db, g.one, clock);
    const o = await overview(s, TZ);
    expect(o.counts).toMatchObject({ strategy: 1, principle: 1, guardrail: 3, together: 3, personal: 2 });
    expect(o.paired).toBe(true);
    expect(o.overdue).toBe(true);
    expect(o.checkin.ready.length).toBeGreaterThan(0);
    expect(o.recent.length).toBe(5);
  });

  it("rhythm changes are forward-only and signal settings.updated", async () => {
    const clock = { at: new Date("2026-03-10T09:00:00Z") };
    const g = await garden(clock);
    await recordSession(g.s1, { level: "reflection", author: "member_one", timeZone: TZ, entries: [{ nodeId: g.shared.id, growth: 0 }] });
    await updateRhythm(g.s1, "gentle");
    expect((await hub(g.s1, TZ)).find((l) => l.level === "reflection")!.dueDate).toBe("2026-03-17");
    expect(g.s1.emitted.events.at(-1)?.type).toBe("settings.updated");
  });
});
