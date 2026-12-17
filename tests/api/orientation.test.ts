/**
 * SIT: the orientation journey over the API — sign-in → name → start → invite →
 * partner preview → join — and every way a join can be refused.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../../db/client";
import { callerFor, failure } from "../helpers/api";
import { testDb } from "../helpers/db";

let db: Db;
beforeAll(async () => {
  db = await testDb();
});

let n = 0;
async function newUser(name?: string) {
  const id = `user_api_${++n}`;
  const c = callerFor(db, { userId: id });
  await c.me();
  if (name) await c.orientation.setDisplayName({ displayName: name });
  return c;
}

describe("start → invite → join", () => {
  it("runs end to end and both partners see the same manifesto", async () => {
    const sam = await newUser("Sam");
    await sam.orientation.start({ name: "Our manifesto", rhythm: "gentle" });
    const me = await sam.me();
    expect(me.membership).toMatchObject({ memberRef: "member_one", manifestoName: "Our manifesto", rhythm: "gentle" });

    const invite = await sam.invite.current();
    expect(invite?.code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(invite?.qr).toMatch(/^data:image\/png;base64,/);

    const jo = await newUser("Jo");
    // Codes are forgiving: case and separators don't matter.
    const loose = invite!.code.toLowerCase().replace("-", " ");
    expect(await jo.orientation.preview({ code: loose })).toEqual({ manifestoName: "Our manifesto", partnerName: "Sam" });
    expect(await jo.orientation.join({ code: loose })).toMatchObject({ memberRef: "member_two" });

    const both = (await jo.me()).membership!.members.map((m) => m.displayName).sort();
    expect(both).toEqual(["Jo", "Sam"]);
    expect((await sam.me()).membership!.manifestoId).toBe((await jo.me()).membership!.manifestoId);
    // Paired: no further invite is offered.
    expect(await sam.invite.current()).toBeNull();
  });
});

describe("refusals", () => {
  it("a join needs a display name first", async () => {
    const owner = await newUser("Owner");
    await owner.orientation.start({});
    const code = (await owner.invite.current())!.code;
    const nameless = await newUser();
    expect(await failure(nameless.orientation.join({ code }))).toEqual({ code: "PRECONDITION_FAILED", domain: "NEEDS_DISPLAY_NAME" });
  });

  it("an unknown code is INVITE_INVALID (404)", async () => {
    const u = await newUser("U");
    expect(await failure(u.orientation.join({ code: "NOPE-NOPE" }))).toEqual({ code: "NOT_FOUND", domain: "INVITE_INVALID" });
  });

  it("your own code is OWN_INVITE", async () => {
    const owner = await newUser("Owner");
    await owner.orientation.start({});
    const code = (await owner.invite.current())!.code;
    expect(await failure(owner.orientation.preview({ code }))).toMatchObject({ domain: "OWN_INVITE" });
  });

  it("someone already in a manifesto is ALREADY_MEMBER", async () => {
    const one = await newUser("One");
    await one.orientation.start({});
    const two = await newUser("Two");
    await two.orientation.start({});
    const code = (await one.invite.current())!.code;
    expect(await failure(two.orientation.join({ code }))).toMatchObject({ domain: "ALREADY_MEMBER" });
  });

  it("a used code cannot be reused by a third person", async () => {
    const one = await newUser("One");
    await one.orientation.start({});
    const code = (await one.invite.current())!.code;
    await (await newUser("Two")).orientation.join({ code });
    const third = await newUser("Three");
    expect(await failure(third.orientation.join({ code }))).toMatchObject({ domain: "INVITE_INVALID" });
  });

  it("regenerating a code retires the old one", async () => {
    const one = await newUser("One");
    await one.orientation.start({});
    const old = (await one.invite.current())!.code;
    const fresh = (await one.invite.regenerate()).code;
    expect(fresh).not.toBe(old);
    const two = await newUser("Two");
    expect(await failure(two.orientation.preview({ code: old }))).toMatchObject({ domain: "INVITE_INVALID" });
    expect(await two.orientation.preview({ code: fresh })).toMatchObject({ partnerName: "One" });
  });

  it("an expired code (after 5 days) is refused", async () => {
    const one = await newUser("One");
    await one.orientation.start({});
    const code = (await one.invite.current())!.code;
    const later = new Date(Date.now() + 5 * 86_400_000 + 60_000);
    const two = callerFor(db, { userId: "user_api_late", now: () => later });
    await two.me();
    await two.orientation.setDisplayName({ displayName: "Late" });
    expect(await failure(two.orientation.join({ code }))).toMatchObject({ domain: "INVITE_INVALID" });
  });

  it("starting a second manifesto is refused", async () => {
    const one = await newUser("One");
    await one.orientation.start({});
    expect(await failure(one.orientation.start({}))).not.toBeNull();
  });
});
