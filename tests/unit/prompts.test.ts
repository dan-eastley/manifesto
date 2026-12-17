import { describe, expect, it } from "vitest";
import { derivePrompts } from "../../server/services/prompts";

const e = (growth: number, answers?: Record<string, string>) => ({ nodeId: "n1", nodeName: "Protect Time Together", growth, answers });

describe("conversation prompts (§2.10)", () => {
  it("mismatch when partners rate the same entry differently", () => {
    const p = derivePrompts({
      level: "reflection",
      author: "member_one",
      entries: [e(1)],
      partnerEntries: [{ nodeId: "n1", author: "member_two", growth: -1 }],
      divergent: false,
    });
    expect(p.map((x) => x.key)).toContain("mismatch");
  });
  it("no mismatch for Together entries or when they agree", () => {
    expect(
      derivePrompts({
        level: "reflection",
        author: "together",
        entries: [e(1)],
        partnerEntries: [{ nodeId: "n1", author: "member_two", growth: -1 }],
        divergent: false,
      }),
    ).toEqual([]);
    expect(
      derivePrompts({
        level: "reflection",
        author: "member_one",
        entries: [e(1)],
        partnerEntries: [{ nodeId: "n1", author: "member_two", growth: 1 }],
        divergent: false,
      }),
    ).toEqual([]);
  });
  it("wilting (≤ −1) tends, thriving (+2) celebrates", () => {
    expect(
      derivePrompts({ level: "reflection", author: "member_one", entries: [e(-1)], partnerEntries: [], divergent: false })[0],
    ).toMatchObject({ key: "wilting", tone: "tend" });
    expect(
      derivePrompts({ level: "reflection", author: "member_one", entries: [e(2)], partnerEntries: [], divergent: false })[0],
    ).toMatchObject({ key: "thriving", tone: "celebrate" });
  });
  it("question answers trigger their prompts", () => {
    const keys = derivePrompts({
      level: "seasonal",
      author: "together",
      entries: [
        e(0, {
          still_true: "no_longer",
          balance: "one_carrying_more",
          tension: "noticeable",
          next_season: "be_retired",
          change_paths: "rethink",
        }),
      ],
      partnerEntries: [],
      divergent: false,
    }).map((x) => x.key);
    expect(keys.length).toBe(5);
    expect(
      derivePrompts({
        level: "retrospective",
        author: "member_two",
        entries: [e(0, { blocker: "motivation" })],
        partnerEntries: [],
        divergent: false,
      }).length,
    ).toBe(0); // blockers never raise a prompt — not a blame culture (v1.3)
    expect(
      derivePrompts({
        level: "seasonal",
        author: "together",
        entries: [e(0, { tension: "a_little" })],
        partnerEntries: [],
        divergent: false,
      }),
    ).toEqual([]);
  });
  it("divergence is a manifesto-level prompt", () => {
    expect(derivePrompts({ level: "reflection", author: "member_one", entries: [e(0)], partnerEntries: [], divergent: true })).toEqual([
      { key: "divergence", nodeId: null, nodeName: null, tone: "tend" },
    ]);
  });
});
