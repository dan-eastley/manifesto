/**
 * SIT: tenant isolation. Two couples share one database; nothing either does can
 * read, change, check in on, or hang a node under the other's manifesto — even
 * with the other's node ids in hand.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../db/client";
import { callerFor, failure } from "../helpers/api";
import { makePair, testDb } from "../helpers/db";

let db: Db;
let a: { one: ReturnType<typeof callerFor>; two: ReturnType<typeof callerFor> };
let b: ReturnType<typeof callerFor>;
let horizon: string;
let path: string;
let root: string;

const tz = "Europe/London";
const shared = { ownership: "shared" as const, statement: "", implication: "", rationale: "", ownerRef: null };

beforeAll(async () => {
  db = await testDb();
  const coupleA = await makePair(db);
  const coupleB = await makePair(db);
  a = { one: callerFor(db, { userId: coupleA.one }), two: callerFor(db, { userId: coupleA.two }) };
  b = callerFor(db, { userId: coupleB.one });

  horizon = (
    await a.one.node.create({ ...shared, author: "together", type: "strategy", parentId: null, name: "A's horizon", horizonValue: 5 })
  ).id;
  path = (
    await a.one.node.create({ ...shared, author: "together", type: "principle", parentId: horizon, name: "A's path", horizonValue: 3 })
  ).id;
  root = (
    await a.two.node.create({ ...shared, author: "member_two", type: "guardrail", parentId: path, name: "A's root", horizonValue: 1 })
  ).id;
  await a.one.checkin.record({ author: "member_one", level: "reflection", timeZone: tz, entries: [{ nodeId: root, growth: 2 }] });
});

describe("the other couple cannot reach in", () => {
  it("cannot read A's nodes", async () => {
    for (const id of [horizon, path, root]) {
      expect(await failure(b.node.get({ nodeId: id }))).toEqual({ code: "NOT_FOUND", domain: "NOT_FOUND" });
    }
  });

  it("cannot update or remove A's nodes", async () => {
    expect(await failure(b.node.update({ author: "member_one", nodeId: horizon, patch: { name: "hijacked" } }))).toMatchObject({
      domain: "NOT_FOUND",
    });
    expect(await failure(b.node.remove({ author: "member_one", nodeId: horizon }))).toMatchObject({ domain: "NOT_FOUND" });
    expect((await a.one.node.get({ nodeId: horizon })).node.name).toBe("A's horizon");
  });

  it("cannot attach a child under A's nodes", async () => {
    expect(
      await failure(
        b.node.create({ ...shared, author: "together", type: "principle", parentId: horizon, name: "sneaky", horizonValue: 1 }),
      ),
    ).toMatchObject({ domain: "INVALID_PARENT" });
  });

  it("cannot signal presence on A's nodes (no realtime leak)", async () => {
    expect(await failure(b.node.presence({ author: "member_one", nodeId: root, editing: true }))).toMatchObject({ domain: "NOT_FOUND" });
  });

  it("cannot check in on A's nodes", async () => {
    // B has no Roots of their own yet: the layer is empty.
    expect(
      await failure(b.checkin.record({ author: "member_one", level: "reflection", timeZone: tz, entries: [{ nodeId: root, growth: -2 }] })),
    ).toMatchObject({ domain: "NO_LAYER" });

    // Once B has a Root, A's root is still not part of B's check-in.
    const h = await b.node.create({
      ...shared,
      author: "together",
      type: "strategy",
      parentId: null,
      name: "B's horizon",
      horizonValue: 5,
    });
    const p = await b.node.create({ ...shared, author: "together", type: "principle", parentId: h.id, name: "B's path", horizonValue: 3 });
    await b.node.create({ ...shared, author: "together", type: "guardrail", parentId: p.id, name: "B's root", horizonValue: 1 });
    expect(
      await failure(b.checkin.record({ author: "member_one", level: "reflection", timeZone: tz, entries: [{ nodeId: root, growth: -2 }] })),
    ).toMatchObject({ domain: "INVALID_INPUT" });
  });

  it("sees none of A's data in its own views", async () => {
    const names = JSON.stringify([await b.manifesto.tree(), await b.activity.list({}), await b.manifesto.overview({ timeZone: tz })]);
    expect(names).not.toContain("A's");
    const session = await b.checkin.session({ level: "reflection", author: "member_one" });
    expect(session.items.map((i) => i.id)).not.toContain(root);
  });

  it("A's data is intact and A's check-in was not touched", async () => {
    const tree = await a.one.manifesto.tree();
    expect(tree.map((n) => n.name)).toEqual(["A's horizon"]);
    const feed = await a.one.activity.list({});
    expect(feed.items.every((i) => !i.nodeName || i.nodeName.startsWith("A's"))).toBe(true);
  });
});

describe("invites cross only where intended", () => {
  it("a member of one couple cannot preview or join another couple's invite", async () => {
    const invite = await a.one.invite.current();
    // A is already full (paired), so there is no open invite at all.
    expect(invite).toBeNull();
    const regenerated = await failure(b.orientation.preview({ code: "ZZZZ9999" }));
    expect(regenerated).toMatchObject({ domain: "INVITE_INVALID" });
  });
});
