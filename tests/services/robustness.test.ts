/**
 * Races and lost updates: double-submits and concurrent edits must leave the
 * data consistent, and the loser must get the same warm error as the up-front check.
 *
 * Caveat: PGlite is a single connection, so transactions never truly interleave
 * here. The "one Manifesto per person" cases do exercise the real failure (the
 * service check runs outside the transaction); the cascade/invite cases are
 * invariant guards — the row locks that make them hold on Neon (many connections)
 * can't be proven in-process.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { Db } from "../../db/client";
import { manifestoMembers, nodes } from "../../db/schema";
import { DomainError, isUniqueViolation } from "../../server/errors";
import { memoryEmitter } from "../../server/events";
import { currentInvite, redeemInvite, regenerateInvite } from "../../server/services/invites";
import { createNode, removeNode, updateNode } from "../../server/services/nodes";
import { startManifesto } from "../../server/services/orientation";
import { ONE_PER_USER } from "../../server/services/scope";
import { makeSolo, makeUser, testDb } from "../helpers/db";

let db: Db;
beforeAll(async () => {
  db = await testDb();
});

const settle = async (p: Promise<unknown>) => {
  try {
    await p;
    return "ok";
  } catch (e) {
    return e instanceof DomainError ? e.code : String(e);
  }
};
const membershipsOf = async (userId: string) =>
  (await db.select().from(manifestoMembers).where(eq(manifestoMembers.userId, userId))).length;

const horizon = { author: "member_one", type: "strategy", parentId: null, name: "Be Healthy", statement: "", rationale: "" } as const;
const fields = { ownership: "shared", ownerRef: null, horizonValue: 5 } as const;

describe("one Manifesto per person", () => {
  it("a double-submitted Start creates one Manifesto; the loser hears ALREADY_MEMBER", async () => {
    const u = await makeUser(db);
    const results = await Promise.all([startManifesto(db, u, {}), startManifesto(db, u, {})].map(settle));
    expect(results.sort()).toEqual(["ALREADY_MEMBER", "ok"]);
    expect(await membershipsOf(u)).toBe(1);
  });

  it("Start racing Join leaves the person in exactly one Manifesto", async () => {
    const { s1 } = await makeSolo(db);
    const invite = (await currentInvite(s1))!.code.replace("-", "");
    const u = await makeUser(db, "Jo");
    const results = await Promise.all([startManifesto(db, u, {}), redeemInvite(db, u, invite, memoryEmitter())].map(settle));
    expect(results).toContain("ok");
    expect(results.filter((r) => r !== "ok")).toEqual(["ALREADY_MEMBER"]);
    expect(await membershipsOf(u)).toBe(1);
  });

  it("the database refuses a second membership even without the service check", async () => {
    const { one } = await makeSolo(db);
    const { s1: other } = await makeSolo(db);
    let err: unknown;
    try {
      await db.insert(manifestoMembers).values({ manifestoId: other.manifestoId, userId: one, memberRef: "member_two" });
    } catch (e) {
      err = e;
    }
    expect(isUniqueViolation(err, ONE_PER_USER)).toBe(true);
  });
});

describe("invites", () => {
  it("concurrent regenerations leave exactly one live code", async () => {
    const { s1 } = await makeSolo(db);
    const [a, b] = await Promise.all([regenerateInvite(s1), regenerateInvite(s1)]);
    const live = (await currentInvite(s1))!.code;
    expect([a.code, b.code]).toContain(live);
    const stale = a.code === live ? b.code : a.code;
    const joiner = await makeUser(db, "Jo");
    expect(await settle(redeemInvite(db, joiner, stale.replace("-", ""), memoryEmitter()))).toBe("INVITE_INVALID");
  });

  it("two people racing for the same code: one joins, the other is told it's gone", async () => {
    const { s1 } = await makeSolo(db);
    const code = (await currentInvite(s1))!.code.replace("-", "");
    const [x, y] = [await makeUser(db, "Jo"), await makeUser(db, "Al")];
    const results = await Promise.all([redeemInvite(db, x, code, memoryEmitter()), redeemInvite(db, y, code, memoryEmitter())].map(settle));
    expect(results.filter((r) => r === "ok")).toHaveLength(1);
    expect(results.filter((r) => r !== "ok")[0]).toMatch(/INVITE_INVALID|MANIFESTO_FULL/);
  });
});

describe("cascade under concurrency", () => {
  it("adding a Path while its Horizon is removed never leaves a live child under a removed parent", async () => {
    const { s1 } = await makeSolo(db);
    const h = await createNode(s1, { ...horizon, ...fields });
    const p = await createNode(s1, { ...horizon, type: "principle", parentId: h.id, name: "Move daily", ...fields, horizonValue: 3 });
    await Promise.all([
      settle(removeNode(s1, { author: "member_one", nodeId: h.id })),
      settle(createNode(s1, { ...horizon, type: "principle", parentId: h.id, name: "Sleep well", ...fields, horizonValue: 3 })),
      settle(createNode(s1, { ...horizon, type: "guardrail", parentId: p.id, name: "No screens", ...fields, horizonValue: 2 })),
    ]);
    const parent = alias(nodes, "parent");
    const orphans = await db
      .select({ id: nodes.id })
      .from(nodes)
      .innerJoin(parent, eq(parent.id, nodes.parentId))
      .where(and(eq(nodes.manifestoId, s1.manifestoId), isNull(nodes.removedAt), isNotNull(parent.removedAt)));
    expect(orphans).toEqual([]);
  });

  it("an edit racing a remove never revives or edits the removed node", async () => {
    const { s1 } = await makeSolo(db);
    const h = await createNode(s1, { ...horizon, ...fields });
    const [, edit] = await Promise.all([
      settle(removeNode(s1, { author: "member_one", nodeId: h.id })),
      settle(updateNode(s1, { author: "member_one", nodeId: h.id, patch: { name: "Be Strong" } })),
    ]);
    const [row] = await db.select().from(nodes).where(eq(nodes.id, h.id));
    expect(row!.removedAt).not.toBeNull();
    if (edit !== "ok") expect(edit).toBe("NOT_FOUND");
  });
});

describe("isUniqueViolation", () => {
  it("recognises the driver error directly or wrapped in cause, optionally by constraint", () => {
    const pg = { code: "23505", constraint: "x_uq" };
    expect(isUniqueViolation(pg)).toBe(true);
    expect(isUniqueViolation(new Error("wrapped", { cause: pg }), "x_uq")).toBe(true);
    expect(isUniqueViolation(pg, "other_uq")).toBe(false);
    expect(isUniqueViolation({ code: "23503" })).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
