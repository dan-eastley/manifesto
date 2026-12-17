import { describe, expect, it } from "vitest";
import { buildTrends, directionOf, isDivergent, positionOf, weightedScore, type ScoredCheckin } from "../../server/services/scoring";

const DAY = 86_400_000;
const now = new Date("2026-06-30T12:00:00Z");
const row = (author: ScoredCheckin["author"], level: ScoredCheckin["level"], growth: number, daysAgo: number): ScoredCheckin => ({
  author,
  level,
  weightedScore: weightedScore(growth, level === "reflection" ? "guardrail" : level === "retrospective" ? "principle" : "strategy"),
  createdAt: new Date(now.getTime() - daysAgo * DAY),
});

describe("weighted scoring (§2.8)", () => {
  it("multiplies growth by the layer multiplier: Root ×1, Path ×3, Horizon ×5", () => {
    expect(weightedScore(2, "guardrail")).toBe(2);
    expect(weightedScore(-1, "principle")).toBe(-3);
    expect(weightedScore(2, "strategy")).toBe(10);
    expect(weightedScore(0, "strategy")).toBe(0);
  });
  it("rejects growth outside −2..+2", () => {
    expect(() => weightedScore(3, "guardrail")).toThrow();
    expect(() => weightedScore(1.5, "guardrail")).toThrow();
  });
});

describe("trends (shape only)", () => {
  it("normalises so the Sprouting baseline is 0 regardless of level mix", () => {
    const [overall] = buildTrends([row("member_one", "seasonal", 0, 1), row("member_one", "reflection", 0, 2)], now, false);
    expect(overall!.position).toBe("on");
  });
  it("Horizons weigh more than Roots", () => {
    // One Horizon at +2 (×5) vs five Roots at −1: (10 − 5) / (5 + 5) = 0.5 → above
    const rows = [row("member_one", "seasonal", 2, 1), ...[1, 2, 3, 4, 5].map((d) => row("member_one", "reflection", -1, d))];
    expect(buildTrends(rows, now, false)[0]!.position).toBe("above");
  });
  it("detects rising / softening against the previous window, with a deadband", () => {
    expect(directionOf(1, 0)).toBe("rising");
    expect(directionOf(-0.5, 0.5)).toBe("softening");
    expect(directionOf(0.1, 0)).toBe("steady");
    expect(directionOf(null, 0)).toBe("none");
    expect(positionOf(-1)).toBe("below");
  });
  it("only shows per-person and Together series when paired", () => {
    expect(buildTrends([], now, false).map((s) => s.key)).toEqual(["overall"]);
    expect(buildTrends([], now, true).map((s) => s.key)).toEqual(["overall", "member_one", "member_two", "together"]);
  });
  it("flags divergence when one rises while the other softens", () => {
    const rows = [
      row("member_one", "reflection", -1, 40),
      row("member_one", "reflection", 2, 5),
      row("member_two", "reflection", 2, 40),
      row("member_two", "reflection", -1, 5),
    ];
    expect(isDivergent(buildTrends(rows, now, true))).toBe(true);
  });
  it("plots one point per Check-In, oldest → newest", () => {
    const rows = [row("member_one", "reflection", 1, 1), row("member_one", "reflection", -1, 3), row("member_one", "reflection", 0, 9)];
    expect(buildTrends(rows, now, false)[0]!.shape).toEqual([0, -1, 1]);
  });
  it("averages the entries of one Check-In into a single point", () => {
    const rows = [row("member_one", "reflection", 2, 1), row("member_one", "reflection", 0, 1)];
    expect(buildTrends(rows, now, false)[0]!.shape).toEqual([1]);
  });
  it("keeps only the most recent points", () => {
    const rows = Array.from({ length: 20 }, (_, i) => row("member_one", "reflection", i % 2, i + 1));
    expect(buildTrends(rows, now, false)[0]!.shape.length).toBe(12);
  });
});
