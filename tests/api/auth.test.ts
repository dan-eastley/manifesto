/**
 * SIT: authentication and membership gates on every procedure.
 * Signed out → UNAUTHORIZED everywhere; signed in without a manifesto → NO_MANIFESTO
 * on every member-only procedure.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../db/client";
import { appRouter } from "../../server/routers";
import { callerFor, failure, http } from "../helpers/api";
import { makeUser, testDb } from "../helpers/db";

let db: Db;
beforeAll(async () => {
  db = await testDb();
});

const UUID = "00000000-0000-4000-8000-000000000000";
const tz = { timeZone: "Europe/London" };

/** A representative valid input for each procedure, so failures are about auth, not validation. */
const INPUTS: Record<string, unknown> = {
  me: undefined,
  "orientation.setDisplayName": { displayName: "Sam" },
  "orientation.start": {},
  "orientation.preview": { code: "ABCD1234" },
  "orientation.join": { code: "ABCD1234" },
  "manifesto.overview": tz,
  "manifesto.tree": undefined,
  "manifesto.rename": { name: "Ours" },
  "manifesto.setRhythm": { rhythm: "gentle" },
  "manifesto.setDisplayName": { displayName: "Sam" },
  "node.get": { nodeId: UUID },
  "node.create": { author: "member_one", type: "strategy", parentId: null, name: "x", ownership: "shared", horizonValue: 1 },
  "node.update": { author: "member_one", nodeId: UUID, patch: { name: "y" } },
  "node.remove": { author: "member_one", nodeId: UUID },
  "node.presence": { author: "member_one", nodeId: UUID, editing: true },
  "activity.list": {},
  "checkin.hub": tz,
  "checkin.session": { level: "reflection", author: "member_one" },
  "checkin.record": { author: "member_one", level: "reflection", ...tz, entries: [{ nodeId: UUID, growth: 1 }] },
  "checkin.history": {},
  "checkin.historyDetail": { id: UUID },
  "invite.current": undefined,
  "invite.regenerate": undefined,
};

const ALL = Object.keys(appRouter._def.procedures) as string[];
const AUTHED_ONLY = ["me", "orientation.setDisplayName", "orientation.start", "orientation.preview", "orientation.join"];
const MEMBER = ALL.filter((p) => !AUTHED_ONLY.includes(p));

function call(c: ReturnType<typeof callerFor>, path: string) {
  const fn = path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], c) as (i: unknown) => Promise<unknown>;
  return fn(INPUTS[path]);
}

describe("every procedure is covered by these tests", () => {
  it("has an input fixture for each procedure (add one when adding a procedure)", () => {
    expect(ALL.sort()).toEqual(Object.keys(INPUTS).sort());
  });
});

describe("signed out", () => {
  it.each(ALL)("%s → UNAUTHORIZED", async (path) => {
    expect(await failure(call(callerFor(db, { userId: null }), path))).toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("is a 401 over HTTP and leaks nothing", async () => {
    const res = await http(db, { userId: null }, "manifesto.tree");
    expect(res.status).toBe(401);
    expect(res.body).toBeUndefined();
    expect(res.error?.data.stack ?? null).toBeNull();
  });
});

describe("signed in, no manifesto yet", () => {
  it.each(MEMBER)("%s → NO_MANIFESTO", async (path) => {
    const userId = await makeUser(db);
    expect(await failure(call(callerFor(db, { userId }), path))).toEqual({ code: "PRECONDITION_FAILED", domain: "NO_MANIFESTO" });
  });
});

describe("me (session bootstrap)", () => {
  it("creates the user row on first sign-in from the Clerk email", async () => {
    const c = callerFor(db, { userId: "user_first_signin" });
    const res = await c.me();
    expect(res.user).toMatchObject({ id: "user_first_signin", email: "user_first_signin@example.com", displayName: null });
    expect(res.membership).toBeNull();
    // Idempotent on the next request.
    expect((await c.me()).user?.id).toBe("user_first_signin");
  });

  it("refuses a first sign-in with no email address", async () => {
    expect(await failure(callerFor(db, { userId: "user_no_email", email: null }).me())).toMatchObject({ code: "UNAUTHORIZED" });
  });
});
