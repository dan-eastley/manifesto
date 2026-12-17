/**
 * Acceptance gaps not covered elsewhere (see docs/ACCEPTANCE.md):
 * UC-07 / UC-16 (the story), UC-18 (two devices: signals + presence), UC-06 (attribution).
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../db/client";
import { DomainError } from "../../server/errors";
import { toSignal } from "../../server/events";
import { listActivity } from "../../server/services/activity";
import { recordSession } from "../../server/services/checkins";
import { createNode, getNode, removeNode, updateNode } from "../../server/services/nodes";
import { signalEditing } from "../../server/services/settings";
import { makePair, testDb } from "../helpers/db";

let db: Db;
beforeAll(async () => {
  db = await testDb();
});

const base = { statement: "", implication: "", rationale: "", ownership: "shared" as const, ownerRef: null };

describe("UC-06 / UC-07 / UC-16 — who changed what", () => {
  it("every change, join and check-in is in the story with snapshots that survive removal", async () => {
    const clock = { at: new Date("2026-06-01T09:00:00Z") };
    const tick = () => (clock.at = new Date(clock.at.getTime() + 60_000));
    const { s1, s2 } = await makePair(db, clock);
    tick();
    const h = await createNode(s1, {
      ...base,
      author: "together",
      type: "strategy",
      parentId: null,
      name: "Strong Marriage",
      horizonValue: 10,
    });
    tick();
    const p = await createNode(s2, {
      ...base,
      author: "member_two",
      type: "principle",
      parentId: h.id,
      name: "Protect Time",
      horizonValue: 6,
    });
    tick();
    await updateNode(s2, { author: "member_two", nodeId: p.id, patch: { rationale: "Busy weeks" } });
    tick();
    await recordSession(s1, {
      level: "retrospective",
      author: "member_one",
      timeZone: "Europe/London",
      entries: [{ nodeId: p.id, growth: 1 }],
    });
    tick();
    await removeNode(s1, { author: "member_one", nodeId: p.id });

    const { items } = await listActivity(s1, {});
    const story = items.map((i) => [i.action, i.author, i.nodeName]);
    expect(story).toEqual([
      ["removed", "member_one", "Protect Time"],
      ["checked_in", "member_one", null],
      ["updated", "member_two", "Protect Time"],
      ["created", "member_two", "Protect Time"],
      ["created", "together", "Strong Marriage"],
      ["joined", "member_two", null],
    ]);
    // Filter by person (B11).
    const jo = await listActivity(s1, { author: "member_two" });
    expect(jo.items.every((i) => i.author === "member_two")).toBe(true);
    // The removed entry is gone from detail, but its story stays.
    await expect(getNode(s1, p.id)).rejects.toBeInstanceOf(DomainError);
  });
});

describe("UC-18 — two devices, one manifesto", () => {
  it("edits emit change signals; presence is advisory; nothing intimate leaves in a signal", async () => {
    const { s1, s2 } = await makePair(db);
    const h = await createNode(s1, {
      ...base,
      author: "member_one",
      type: "strategy",
      parentId: null,
      name: "Be Healthy",
      horizonValue: 5,
    });

    await signalEditing(s2, { nodeId: h.id, author: "member_two", editing: true });
    // Presence never locks: member one can still save meanwhile.
    await updateNode(s1, { author: "member_one", nodeId: h.id, patch: { statement: "Feel strong" } });
    await updateNode(s2, { author: "member_two", nodeId: h.id, patch: { rationale: "For the long run" } });
    await signalEditing(s2, { nodeId: h.id, author: "member_two", editing: false });

    // Field-level last-write-wins: both edits kept.
    const { node } = await getNode(s1, h.id);
    expect(node.statement).toBe("Feel strong");
    expect(node.rationale).toBe("For the long run");

    const types = [...s1.emitted.events, ...s2.emitted.events].map((e) => e.type);
    expect(types).toEqual(expect.arrayContaining(["node.created", "node.updated", "node.editing.started", "node.editing.stopped"]));

    for (const e of [...s1.emitted.events, ...s2.emitted.events]) {
      const signal = JSON.stringify(toSignal(e));
      expect(signal).not.toContain("Be Healthy");
      expect(signal).not.toContain("Feel strong");
      expect(signal).not.toMatch(/growth|weightedScore|nodeName/);
    }
  });
});
