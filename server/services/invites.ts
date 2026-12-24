/**
 * Pairing (§7): short code + QR (same token), single-use, 5-day expiry,
 * regenerable/revocable, unguessable (CSPRNG, ~40 bits, uniform alphabet).
 */
import { randomInt } from "node:crypto";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { INVITE_ALPHABET, INVITE_CODE_LENGTH, INVITE_TTL_DAYS, MAX_MEMBERS, MEMBER_REFS } from "../../config/constants";
import type { Db } from "../../db/client";
import { activity, invites, manifestoMembers, manifestos, users } from "../../db/schema";
import { fail, isUniqueViolation } from "../errors";
import type { DomainEvent, Emitter } from "../events";
import { findMembership, getSettings, isPaired, loadMembers, ONE_PER_USER, type Scope } from "./scope";

export function generateCode(): string {
  let s = "";
  for (let i = 0; i < INVITE_CODE_LENGTH; i++) s += INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)];
  return s;
}

export const formatCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

const activeWhere = (now: Date) => and(isNull(invites.usedAt), isNull(invites.revokedAt), gt(invites.expiresAt, now));

async function insertInvite(db: Db, manifestoId: string, now: Date) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const rows = await db
      .insert(invites)
      .values({ manifestoId, code, expiresAt: new Date(now.getTime() + INVITE_TTL_DAYS * 86_400_000) })
      .onConflictDoNothing({ target: invites.code })
      .returning();
    if (rows[0]) return rows[0];
  }
  throw new Error("Could not allocate invite code");
}

/** The current invite for a solo manifesto (created on demand). Null once paired. */
export async function currentInvite(scope: Scope) {
  if (isPaired(scope)) return null;
  const now = scope.now();
  const [existing] = await scope.db
    .select()
    .from(invites)
    .where(and(eq(invites.manifestoId, scope.manifestoId), activeWhere(now)))
    .orderBy(sql`${invites.createdAt} desc`)
    .limit(1);
  const invite = existing ?? (await insertInvite(scope.db, scope.manifestoId, now));
  return { code: formatCode(invite.code), expiresAt: invite.expiresAt };
}

/** Revokes any active invite and issues a fresh one. */
export async function regenerateInvite(scope: Scope) {
  if (isPaired(scope)) fail("MANIFESTO_FULL");
  const now = scope.now();
  const invite = await scope.db.transaction(async (tx) => {
    // Serialise concurrent regenerations so only one code is ever live.
    await tx.select({ id: manifestos.id }).from(manifestos).where(eq(manifestos.id, scope.manifestoId)).for("update");
    await tx
      .update(invites)
      .set({ revokedAt: now })
      .where(and(eq(invites.manifestoId, scope.manifestoId), activeWhere(now)));
    return insertInvite(tx as unknown as Db, scope.manifestoId, now);
  });
  return { code: formatCode(invite.code), expiresAt: invite.expiresAt };
}

async function resolveInvite(db: Db, userId: string, code: string, now: Date) {
  const [invite] = await db
    .select()
    .from(invites)
    .where(and(eq(invites.code, code), activeWhere(now)));
  if (!invite) return fail("INVITE_INVALID");
  const mine = await findMembership(db, userId);
  if (mine?.manifestoId === invite.manifestoId) fail("OWN_INVITE");
  if (mine) fail("ALREADY_MEMBER");
  return invite;
}

/** Join → confirm: show who and what they're joining before committing. */
export async function previewInvite(db: Db, userId: string, code: string, now = new Date()) {
  const invite = await resolveInvite(db, userId, code, now);
  const [members, settings] = await Promise.all([loadMembers(db, invite.manifestoId), getSettings(db, invite.manifestoId)]);
  if (members.length >= MAX_MEMBERS) fail("MANIFESTO_FULL");
  return { manifestoName: settings.name, partnerName: members[0]?.displayName ?? "" };
}

export async function redeemInvite(db: Db, userId: string, code: string, emit: Emitter, now = new Date()) {
  const events: DomainEvent[] = [];
  let result: Awaited<ReturnType<typeof joinOnce>>;
  try {
    result = await joinOnce(db, userId, code, events, now);
  } catch (e) {
    // Lost a race with this person's own Start/Join: the unique user index rolled it back.
    if (isUniqueViolation(e, ONE_PER_USER)) return fail("ALREADY_MEMBER");
    throw e;
  }
  await emit(events);
  return result;
}

async function joinOnce(db: Db, userId: string, code: string, events: DomainEvent[], now: Date) {
  return db.transaction(async (tx) => {
    const [u] = await tx.select().from(users).where(eq(users.id, userId));
    if (!u?.displayName) fail("NEEDS_DISPLAY_NAME");
    const invite = await resolveInvite(tx as unknown as Db, userId, code, now);
    // Serialise concurrent joins on the same manifesto.
    await tx.select({ id: manifestos.id }).from(manifestos).where(eq(manifestos.id, invite.manifestoId)).for("update");
    const existing = await tx
      .select({ ref: manifestoMembers.memberRef })
      .from(manifestoMembers)
      .where(eq(manifestoMembers.manifestoId, invite.manifestoId));
    if (existing.length >= MAX_MEMBERS) fail("MANIFESTO_FULL");
    const ref = MEMBER_REFS.find((r) => !existing.some((e) => e.ref === r));
    if (!ref) return fail("MANIFESTO_FULL");
    // Re-check under the manifesto lock: a code revoked or used since we read it is no longer valid.
    const used = await tx
      .update(invites)
      .set({ usedAt: now, usedBy: userId })
      .where(and(eq(invites.id, invite.id), activeWhere(now)))
      .returning();
    if (used.length === 0) fail("INVITE_INVALID");
    await tx.insert(manifestoMembers).values({ manifestoId: invite.manifestoId, userId, memberRef: ref });
    await tx.insert(activity).values({ manifestoId: invite.manifestoId, action: "joined", author: ref, createdAt: now });
    events.push({
      type: "member.joined",
      payload: { manifestoId: invite.manifestoId, memberRef: ref, displayName: u!.displayName!, at: now.toISOString() },
    });
    return { manifestoId: invite.manifestoId, memberRef: ref };
  });
}
