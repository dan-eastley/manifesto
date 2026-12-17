/**
 * SIT: the HTTP contract the client relies on — validation is enforced server-side,
 * domain errors arrive as `data.domainCode` with the right status, internals never
 * leak, and superjson round-trips dates (activity cursors).
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../db/client";
import { LIMITS } from "../../config/validation";
import { callerFor, failure, http } from "../helpers/api";
import { makePair, testDb } from "../helpers/db";

let db: Db;
let one: string;
const tz = "Europe/London";
const shared = { ownership: "shared" as const };

beforeAll(async () => {
  db = await testDb();
  ({ one } = await makePair(db));
});

describe("validation (the server is authoritative)", () => {
  const bad: [string, string, unknown][] = [
    ["empty node name", "node.create", { ...shared, author: "together", type: "strategy", parentId: null, name: "   ", horizonValue: 1 }],
    [
      "over-long node name",
      "node.create",
      { ...shared, author: "together", type: "strategy", parentId: null, name: "x".repeat(LIMITS.name + 1), horizonValue: 1 },
    ],
    [
      "over-long statement",
      "node.create",
      {
        ...shared,
        author: "together",
        type: "strategy",
        parentId: null,
        name: "ok",
        statement: "x".repeat(LIMITS.text + 1),
        horizonValue: 1,
      },
    ],
    ["unknown author", "node.create", { ...shared, author: "mallory", type: "strategy", parentId: null, name: "ok", horizonValue: 1 }],
    [
      "fractional horizon",
      "node.create",
      { ...shared, author: "together", type: "strategy", parentId: null, name: "ok", horizonValue: 1.5 },
    ],
    ["non-uuid node id", "node.remove", { author: "together", nodeId: "1 OR 1=1" }],
    [
      "growth out of range",
      "checkin.record",
      { author: "together", level: "reflection", timeZone: tz, entries: [{ nodeId: "00000000-0000-4000-8000-000000000000", growth: 3 }] },
    ],
    ["empty check-in", "checkin.record", { author: "together", level: "reflection", timeZone: tz, entries: [] }],
    ["unknown rhythm", "manifesto.setRhythm", { rhythm: "frantic" }],
    ["over-long display name", "manifesto.setDisplayName", { displayName: "x".repeat(LIMITS.displayName + 1) }],
  ];

  it.each(bad)("%s → 400 with zod flag", async (_label, path, input) => {
    const res = await http(db, { userId: one }, path, input, "POST");
    expect(res.status).toBe(400);
    expect(res.error?.data).toMatchObject({ code: "BAD_REQUEST", zod: true });
  });
});

describe("domain errors reach the client as domainCode", () => {
  it("NOT_FOUND → 404 + domainCode", async () => {
    const res = await http(db, { userId: one }, "node.get", { nodeId: "00000000-0000-4000-8000-000000000000" });
    expect(res.status).toBe(404);
    expect(res.error?.data).toMatchObject({ domainCode: "NOT_FOUND" });
  });

  it("an unknown time zone is INVALID_INPUT, not a crash", async () => {
    const res = await http(db, { userId: one }, "checkin.hub", { timeZone: "Mars/Olympus" });
    expect(res.status).toBe(400);
    expect(res.error?.data).toMatchObject({ domainCode: "INVALID_INPUT" });
  });

  it("an unexpected failure is a generic 500 with no internals", async () => {
    const broken = {
      ...db,
      select: () => {
        throw new Error("connection string postgres://secret@host");
      },
    } as unknown as Db;
    const res = await http(broken, { userId: one }, "manifesto.tree");
    expect(res.status).toBe(500);
    expect(res.error?.message).toBe("Something went wrong");
    expect(JSON.stringify(res.error)).not.toContain("secret");
  });
});

describe("serialisation", () => {
  it("activity paginates over HTTP with a Date cursor (superjson)", async () => {
    const c = callerFor(db, { userId: one });
    const h = await c.node.create({
      ...shared,
      author: "together",
      type: "strategy",
      parentId: null,
      name: "Paged",
      horizonValue: 1,
      statement: "",
      implication: "",
      rationale: "",
      ownerRef: null,
    });
    for (let i = 0; i < 25; i++) await c.node.update({ author: "together", nodeId: h.id, patch: { name: `Paged ${i}` } });

    const first = await http(db, { userId: one }, "activity.list", {});
    const page1 = first.body as { items: { id: string; at: Date }[]; nextCursor: { at: Date; id: string } | null };
    expect(page1.items[0]!.at).toBeInstanceOf(Date);
    expect(page1.nextCursor).not.toBeNull();

    const second = await http(db, { userId: one }, "activity.list", { cursor: page1.nextCursor });
    const page2 = second.body as typeof page1;
    const ids = new Set(page1.items.map((i) => i.id));
    expect(page2.items.length).toBeGreaterThan(0);
    expect(page2.items.every((i) => !ids.has(i.id))).toBe(true);
  });

  it("node writes are not possible through GET", async () => {
    const res = await http(db, { userId: one }, "manifesto.rename", { name: "via GET" }, "GET");
    expect(res.status).toBe(405);
    expect(await failure(callerFor(db, { userId: one }).me())).toBeNull();
  });
});
