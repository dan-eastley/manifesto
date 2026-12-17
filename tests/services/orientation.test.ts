import { beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { INVITE_ALPHABET } from "../../config/constants";
import { inviteCodeSchema } from "../../config/validation";
import type { Db } from "../../db/client";
import { invites } from "../../db/schema";
import { DomainError } from "../../server/errors";
import { memoryEmitter } from "../../server/events";
import { listActivity } from "../../server/services/activity";
import { createNode } from "../../server/services/nodes";
import { currentInvite, generateCode, previewInvite, redeemInvite, regenerateInvite } from "../../server/services/invites";
import { ensureUser, me, startManifesto } from "../../server/services/orientation";
import { makeSolo, makeUser, scopeFor, testDb } from "../helpers/db";

let db: Db;
beforeAll(async () => {
  db = await testDb();
});
const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return null;
  } catch (e) {
    return e instanceof DomainError ? e.code : String(e);
  }
};
const raw = (c: string) => inviteCodeSchema.parse(c);

describe("orientation (§7)", () => {
  it("needs a display name before starting; one manifesto per person", async () => {
    await ensureUser(db, { id: "nameless", email: "n@example.com" });
    expect(await code(startManifesto(db, "nameless", {}))).toBe("NEEDS_DISPLAY_NAME");
    const u = await makeUser(db);
    await startManifesto(db, u, { name: "Ours", rhythm: "gentle" });
    expect(await code(startManifesto(db, u, {}))).toBe("ALREADY_MEMBER");
    const m = await me(db, u);
    expect(m.membership).toMatchObject({ memberRef: "member_one", manifestoName: "Ours", rhythm: "gentle" });
    expect(m.membership?.members).toEqual([{ memberRef: "member_one", displayName: "Sam", isMe: true }]);
  });
});

describe("invites (§7, §9)", () => {
  it("codes are 8 chars from the unambiguous alphabet, shown as XXXX-XXXX", async () => {
    const c = generateCode();
    expect(c).toHaveLength(8);
    expect([...c].every((ch) => INVITE_ALPHABET.includes(ch))).toBe(true);
    const { s1 } = await makeSolo(db);
    expect((await currentInvite(s1))!.code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(raw("ab12-cd34")).toBe("AB12CD34");
  });

  it("preview → join: solo becomes paired, earlier entries keep their attribution, Together appears", async () => {
    const clock = { at: new Date() };
    const { one, s1 } = await makeSolo(db, clock);
    const n = await createNode(s1, {
      author: "member_one",
      type: "strategy",
      parentId: null,
      name: "Be Healthy",
      statement: "",
      implication: "",
      rationale: "",
      ownership: "individual",
      ownerRef: "member_one",
      horizonValue: 5,
    });
    const invite = (await currentInvite(s1))!;
    const two = await makeUser(db, "Jo");
    expect(await previewInvite(db, two, raw(invite.code))).toEqual({ manifestoName: null, partnerName: "Sam" });
    const emit = memoryEmitter();
    expect(await redeemInvite(db, two, raw(invite.code), emit)).toMatchObject({ memberRef: "member_two" });
    expect(emit.events[0]).toMatchObject({ type: "member.joined", payload: { memberRef: "member_two", displayName: "Jo" } });

    const paired = await scopeFor(db, one);
    expect(paired.members.map((m) => m.memberRef)).toEqual(["member_one", "member_two"]);
    expect(await currentInvite(paired)).toBeNull();
    await createNode(paired, {
      author: "together",
      type: "strategy",
      parentId: null,
      name: "Us",
      statement: "",
      implication: "",
      rationale: "",
      ownership: "shared",
      ownerRef: null,
      horizonValue: 10,
    });
    const { items } = await listActivity(paired, {});
    expect(items.map((i) => [i.action, i.author])).toEqual([
      ["created", "together"],
      ["joined", "member_two"],
      ["created", "member_one"],
    ]);
    expect(items.find((i) => i.nodeId === n.id)?.author).toBe("member_one");
  });

  it("single-use, not your own, never a third member", async () => {
    const { one, s1 } = await makeSolo(db);
    const c = raw((await currentInvite(s1))!.code);
    expect(await code(previewInvite(db, one, c))).toBe("OWN_INVITE");
    const two = await makeUser(db);
    await redeemInvite(db, two, c, memoryEmitter());
    const three = await makeUser(db);
    expect(await code(redeemInvite(db, three, c, memoryEmitter()))).toBe("INVITE_INVALID");
    expect(await code(regenerateInvite(await scopeFor(db, one)))).toBe("MANIFESTO_FULL");
  });

  it("expires after 5 days; regenerate revokes the old code", async () => {
    const { s1 } = await makeSolo(db);
    const first = raw((await currentInvite(s1))!.code);
    const later = new Date(Date.now() + 5 * 86_400_000 + 1000);
    const joiner = await makeUser(db);
    expect(await code(previewInvite(db, joiner, first, later))).toBe("INVITE_INVALID");

    const second = raw((await regenerateInvite(s1)).code);
    expect(second).not.toBe(first);
    expect(await code(previewInvite(db, joiner, first))).toBe("INVITE_INVALID");
    expect(await previewInvite(db, joiner, second)).toMatchObject({ partnerName: "Sam" });
    const [row] = await db
      .select()
      .from(invites)
      .where(and(eq(invites.code, first)));
    expect(row?.revokedAt).not.toBeNull();
  });

  it("someone already in a manifesto can't join another", async () => {
    const a = await makeSolo(db);
    const b = await makeSolo(db);
    expect(await code(redeemInvite(db, b.one, raw((await currentInvite(a.s1))!.code), memoryEmitter()))).toBe("ALREADY_MEMBER");
  });
});
