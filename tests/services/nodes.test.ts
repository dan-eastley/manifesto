import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../db/client";
import { DomainError } from "../../server/errors";
import { listActivity } from "../../server/services/activity";
import { createNode, getNode, getTree, removeNode, updateNode } from "../../server/services/nodes";
import { makePair, makeSolo, testDb } from "../helpers/db";

let db: Db;
beforeAll(async () => {
  db = await testDb();
});

const fields = { statement: "", implication: "", rationale: "", ownership: "shared" as const, ownerRef: null };
const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return null;
  } catch (e) {
    return e instanceof DomainError ? e.code : String(e);
  }
};

describe("parent rules & invariants (§4.5)", () => {
  it("Horizon has no parent; Path under Horizon; Root under Path", async () => {
    const { s1 } = await makePair(db);
    const h = await createNode(s1, {
      ...fields,
      author: "together",
      type: "strategy",
      parentId: null,
      name: "Strong Marriage",
      horizonValue: 10,
    });
    expect(h.horizonUnit).toBe("year");
    const p = await createNode(s1, {
      ...fields,
      author: "together",
      type: "principle",
      parentId: h.id,
      name: "Communicate Openly",
      horizonValue: 6,
    });
    expect(p.horizonUnit).toBe("month");
    const r = await createNode(s1, {
      ...fields,
      author: "member_one",
      type: "guardrail",
      parentId: p.id,
      name: "No unresolved arguments",
      horizonValue: 1,
    });
    expect(r.horizonUnit).toBe("day");

    expect(
      await code(createNode(s1, { ...fields, author: "together", type: "strategy", parentId: h.id, name: "x", horizonValue: 1 })),
    ).toBe("INVALID_PARENT");
    expect(
      await code(createNode(s1, { ...fields, author: "together", type: "principle", parentId: null, name: "x", horizonValue: 1 })),
    ).toBe("INVALID_PARENT");
    expect(
      await code(createNode(s1, { ...fields, author: "together", type: "guardrail", parentId: h.id, name: "x", horizonValue: 1 })),
    ).toBe("INVALID_PARENT");
    expect(
      await code(createNode(s1, { ...fields, author: "together", type: "principle", parentId: r.id, name: "x", horizonValue: 1 })),
    ).toBe("INVALID_PARENT");
  });

  it("time value must be in the layer's range; unit cannot be changed", async () => {
    const { s1 } = await makeSolo(db);
    expect(
      await code(createNode(s1, { ...fields, author: "member_one", type: "strategy", parentId: null, name: "x", horizonValue: 11 })),
    ).toBe("INVALID_INPUT");
    const h = await createNode(s1, { ...fields, author: "member_one", type: "strategy", parentId: null, name: "x", horizonValue: 3 });
    expect(await code(updateNode(s1, { author: "member_one", nodeId: h.id, patch: { horizonValue: 0 } }))).toBe("INVALID_INPUT");
  });

  it("Personal needs a member owner; Together has none", async () => {
    const { s1 } = await makePair(db);
    expect(
      await code(
        createNode(s1, {
          ...fields,
          ownership: "individual",
          ownerRef: null,
          author: "member_one",
          type: "strategy",
          parentId: null,
          name: "x",
          horizonValue: 5,
        }),
      ),
    ).toBe("INVALID_OWNER");
    const n = await createNode(s1, {
      ...fields,
      ownership: "individual",
      ownerRef: "member_two",
      author: "member_one",
      type: "strategy",
      parentId: null,
      name: "Calm",
      horizonValue: 5,
    });
    expect(n.ownerRef).toBe("member_two");
    const shared = await updateNode(s1, { author: "member_one", nodeId: n.id, patch: { ownership: "shared" } });
    expect(shared.ownerRef).toBeNull();
  });

  it("author must be a member, and Together only once paired (UC solo)", async () => {
    const { s1 } = await makeSolo(db);
    expect(
      await code(createNode(s1, { ...fields, author: "together", type: "strategy", parentId: null, name: "x", horizonValue: 5 })),
    ).toBe("INVALID_AUTHOR");
    expect(
      await code(createNode(s1, { ...fields, author: "member_two", type: "strategy", parentId: null, name: "x", horizonValue: 5 })),
    ).toBe("INVALID_AUTHOR");
  });

  it("ownership never gates edits — either partner can edit a Personal entry (equality)", async () => {
    const { s1, s2 } = await makePair(db);
    const n = await createNode(s1, {
      ...fields,
      ownership: "individual",
      ownerRef: "member_one",
      author: "member_one",
      type: "strategy",
      parentId: null,
      name: "Be Healthy",
      horizonValue: 5,
    });
    const edited = await updateNode(s2, { author: "member_two", nodeId: n.id, patch: { statement: "Run more" } });
    expect(edited.statement).toBe("Run more");
  });

  it("manifestos are isolated: another couple's node is NOT_FOUND", async () => {
    const a = await makeSolo(db);
    const b = await makeSolo(db);
    const n = await createNode(a.s1, { ...fields, author: "member_one", type: "strategy", parentId: null, name: "Mine", horizonValue: 5 });
    expect(await code(getNode(b.s1, n.id))).toBe("NOT_FOUND");
    expect(await code(updateNode(b.s1, { author: "member_one", nodeId: n.id, patch: { name: "Hijack" } }))).toBe("NOT_FOUND");
  });
});

describe("field-level last-write-wins & trace", () => {
  it("only changed fields are written and traced", async () => {
    const { s1, s2 } = await makePair(db);
    const n = await createNode(s1, { ...fields, author: "together", type: "strategy", parentId: null, name: "Home", horizonValue: 10 });
    await updateNode(s1, { author: "member_one", nodeId: n.id, patch: { statement: "A" } });
    const after = await updateNode(s2, { author: "member_two", nodeId: n.id, patch: { rationale: "B" } });
    expect(after).toMatchObject({ statement: "A", rationale: "B" });
    const noop = await updateNode(s2, { author: "member_two", nodeId: n.id, patch: { rationale: "B" } });
    expect(noop.rationale).toBe("B");
    const { history } = await getNode(s1, n.id);
    expect(history.map((h) => [h.action, h.author, h.changes?.fields])).toEqual([
      ["updated", "member_two", ["rationale"]],
      ["updated", "member_one", ["statement"]],
      ["created", "together", undefined],
    ]);
    expect(s1.emitted.events.map((e) => e.type)).toEqual(["node.created", "node.updated"]);
  });
});

describe("soft remove (§4.10)", () => {
  it("removes a node and its live descendants in one transaction, traced as one event", async () => {
    const { s1 } = await makePair(db);
    const h = await createNode(s1, { ...fields, author: "together", type: "strategy", parentId: null, name: "Money", horizonValue: 10 });
    const p = await createNode(s1, { ...fields, author: "together", type: "principle", parentId: h.id, name: "Save", horizonValue: 6 });
    await createNode(s1, { ...fields, author: "together", type: "guardrail", parentId: p.id, name: "Monthly transfer", horizonValue: 30 });
    await createNode(s1, { ...fields, author: "together", type: "guardrail", parentId: p.id, name: "Spend check", horizonValue: 1 });
    expect((await getNode(s1, h.id)).descendantCount).toBe(3);

    expect(await removeNode(s1, { author: "member_one", nodeId: h.id })).toEqual({ removed: 4 });
    expect(await getTree(s1)).toEqual([]);
    expect(await code(getNode(s1, p.id))).toBe("NOT_FOUND");

    const { items } = await listActivity(s1, {});
    expect(items[0]).toMatchObject({ action: "removed", nodeName: "Money", nodeType: "strategy", changes: { cascade: 3 } });
    // The story survives: earlier records keep their snapshots.
    expect(items.filter((i) => i.action === "created").map((i) => i.nodeName)).toContain("Monthly transfer");
    expect(await code(removeNode(s1, { author: "member_one", nodeId: h.id }))).toBe("NOT_FOUND");
  });
});
