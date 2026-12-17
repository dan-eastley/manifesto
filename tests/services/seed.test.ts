import { describe, expect, it } from "vitest";
import { seedDemo } from "../../db/seed-data";
import { overview } from "../../server/services/home";
import { getTree } from "../../server/services/nodes";
import { scopeFor, testDb } from "../helpers/db";

describe("Appendix A seed", () => {
  it("plants the paired couple's manifesto with history and trends", async () => {
    const db = await testDb();
    const now = new Date("2026-06-01T12:00:00Z");
    await seedDemo(db, { now });
    const s = await scopeFor(db, "seed_member_one", { at: now });
    const tree = await getTree(s);
    expect(tree.map((h) => h.name)).toEqual([
      "Strong Marriage",
      "Raise Grounded Children",
      "Build Financial Security Together",
      "Be Healthy",
      "Grow Professionally",
      "Cultivate Inner Calm",
    ]);
    expect(tree.every((h) => h.children.length === 2 && h.children.every((p) => p.children.length === 1))).toBe(true);
    expect(tree.find((h) => h.name === "Cultivate Inner Calm")).toMatchObject({
      ownership: "individual",
      ownerRef: "member_two",
      horizonValue: 5,
    });
    expect(tree[0]).toMatchObject({ ownership: "shared", horizonValue: 10 });
    const o = await overview(s, "Europe/London");
    expect(o.counts).toMatchObject({ strategy: 6, principle: 12, guardrail: 12 });
    expect(o.trends.map((t) => t.key)).toEqual(["overall", "member_one", "member_two", "together"]);
    expect(o.trends[0]!.shape.filter((v) => v !== null).length).toBeGreaterThan(3);
    // Re-seeding is idempotent.
    await seedDemo(db, { now });
    expect((await getTree(await scopeFor(db, "seed_member_one", { at: now }))).length).toBe(6);
  });
});
