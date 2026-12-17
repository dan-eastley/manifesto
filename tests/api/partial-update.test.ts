/**
 * SIT: node.update is a true partial patch through the real router + zod layer.
 * Regression: zod 4 `.partial()` keeps `.default()`s, so a name-only patch used to
 * arrive with statement/implication/rationale = "" and ownerRef = null — wiping text
 * and failing every edit to a Personal entry with INVALID_OWNER.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../db/client";
import { eq } from "drizzle-orm";
import { updateNodeSchema } from "../../config/validation";
import { nodes } from "../../db/schema";
import { callerFor } from "../helpers/api";
import { makePair, testDb } from "../helpers/db";

let db: Db;
let one: ReturnType<typeof callerFor>;
let two: ReturnType<typeof callerFor>;

beforeAll(async () => {
  db = await testDb();
  const couple = await makePair(db);
  one = callerFor(db, { userId: couple.one });
  two = callerFor(db, { userId: couple.two });
});

const text = { statement: "What we mean", implication: "In daily life", rationale: "Why it matters" };
/** v1.2: implication is folded into statement as a further bullet line. */
const folded = { statement: "What we mean\nIn daily life", implication: "", rationale: "Why it matters" };

describe("node.update patches only what was sent", () => {
  it("the schema adds no defaults to a patch", () => {
    const parsed = updateNodeSchema.parse({ author: "member_one", nodeId: crypto.randomUUID(), patch: { name: "x" } });
    expect(parsed.patch).toEqual({ name: "x" });
  });

  it("a name-only edit keeps the other text fields", async () => {
    const h = await one.node.create({
      ...text,
      author: "together",
      type: "strategy",
      parentId: null,
      name: "Grow Together",
      ownership: "shared",
      ownerRef: null,
      horizonValue: 5,
    });
    await one.node.update({ author: "together", nodeId: h.id, patch: { name: "Grow Closer" } });
    const { node } = await one.node.get({ nodeId: h.id });
    expect(node).toMatchObject({ ...folded, name: "Grow Closer", ownership: "shared" });
  });

  it("either partner can rename a Personal entry; ownership is untouched (UC-04)", async () => {
    const h = await one.node.create({
      ...text,
      author: "member_one",
      type: "strategy",
      parentId: null,
      name: "Run a Marathon",
      ownership: "individual",
      ownerRef: "member_two",
      horizonValue: 2,
    });
    await two.node.update({ author: "member_two", nodeId: h.id, patch: { name: "Run a Half Marathon" } });
    await one.node.update({ author: "member_one", nodeId: h.id, patch: { horizonValue: 3 } });
    const { node } = await one.node.get({ nodeId: h.id });
    expect(node).toMatchObject({
      ...folded,
      name: "Run a Half Marathon",
      ownership: "individual",
      ownerRef: "member_two",
      horizonValue: 3,
    });
  });
});

describe("v1.2 merged 'What this means' field", () => {
  it("folds a legacy implication into statement on read, and retires it on the next statement edit", async () => {
    const h = await one.node.create({
      ...text,
      implication: "",
      author: "together",
      type: "strategy",
      parentId: null,
      name: "Legacy Horizon",
      ownership: "shared",
      ownerRef: null,
      horizonValue: 5,
    });
    // Simulate a row written before v1.2, with text in the old column.
    await db.update(nodes).set({ implication: "Talk the same day" }).where(eq(nodes.id, h.id));

    const before = await one.node.get({ nodeId: h.id });
    expect(before.node.statement).toBe("What we mean\nTalk the same day");
    expect(before.node.implication).toBe("");

    // A name-only edit leaves the stored columns alone.
    await one.node.update({ author: "together", nodeId: h.id, patch: { name: "Legacy Horizon 2" } });
    let [row] = await db.select().from(nodes).where(eq(nodes.id, h.id));
    expect(row).toMatchObject({ statement: "What we mean", implication: "Talk the same day" });

    // Saving the merged field persists it and clears the old column.
    await one.node.update({
      author: "together",
      nodeId: h.id,
      patch: { statement: "What we mean\nTalk the same day\nNo silent treatment" },
    });
    [row] = await db.select().from(nodes).where(eq(nodes.id, h.id));
    expect(row).toMatchObject({ statement: "What we mean\nTalk the same day\nNo silent treatment", implication: "" });
  });

  it("re-saving the folded text unchanged is not a change", async () => {
    const h = await one.node.create({
      ...text,
      author: "together",
      type: "strategy",
      parentId: null,
      name: "Unchanged",
      ownership: "shared",
      ownerRef: null,
      horizonValue: 5,
    });
    const r = await one.node.update({ author: "together", nodeId: h.id, patch: { statement: folded.statement } });
    expect(r.updatedAt).toEqual(h.updatedAt);
  });
});
