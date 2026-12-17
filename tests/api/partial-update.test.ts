/**
 * SIT: node.update is a true partial patch through the real router + zod layer.
 * Regression: zod 4 `.partial()` keeps `.default()`s, so a name-only patch used to
 * arrive with statement/rationale = "" and ownerRef = null — wiping text
 * and failing every edit to a Personal entry with INVALID_OWNER.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../db/client";
import { updateNodeSchema } from "../../config/validation";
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

const text = { statement: "What we mean\nIn daily life", rationale: "Why it matters" };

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
    expect(node).toMatchObject({ ...text, name: "Grow Closer", ownership: "shared" });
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
      ...text,
      name: "Run a Half Marathon",
      ownership: "individual",
      ownerRef: "member_two",
      horizonValue: 3,
    });
  });
});
