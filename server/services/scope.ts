/**
 * Manifesto scoping (§4.3): every member-facing operation runs inside a Scope
 * resolved from the signed-in user's membership. The active author is a
 * request parameter validated against membership — decoupled from login.
 */
import { asc, eq, inArray } from "drizzle-orm";
import type { Author, MemberRef } from "../../config/constants";
import type { Db } from "../../db/client";
import { manifestoMembers, manifestoSettings, manifestos, users } from "../../db/schema";
import { fail } from "../errors";
import type { Emitter } from "../events";

export type MemberInfo = { id: string; memberRef: MemberRef; userId: string; displayName: string };

export type Scope = {
  db: Db;
  userId: string;
  manifestoId: string;
  members: MemberInfo[];
  emit: Emitter;
  now: () => Date;
};

export async function loadMembers(db: Db, manifestoId: string): Promise<MemberInfo[]> {
  const rows = await db
    .select({
      id: manifestoMembers.id,
      memberRef: manifestoMembers.memberRef,
      userId: manifestoMembers.userId,
      displayName: users.displayName,
    })
    .from(manifestoMembers)
    .innerJoin(users, eq(users.id, manifestoMembers.userId))
    .where(eq(manifestoMembers.manifestoId, manifestoId))
    .orderBy(asc(manifestoMembers.memberRef));
  return rows.map((r) => ({ ...r, displayName: r.displayName ?? "" }));
}

/** The unique index that makes "one Manifesto per person" race-proof (db/schema.ts). */
export const ONE_PER_USER = "manifesto_members_user_uq";

/** Resolves the single manifesto a user belongs to (one per user for MVP), or null. */
export async function findMembership(db: Db, userId: string) {
  const [row] = await db
    .select({ manifestoId: manifestoMembers.manifestoId, memberRef: manifestoMembers.memberRef })
    .from(manifestoMembers)
    .where(eq(manifestoMembers.userId, userId))
    .limit(1);
  return row ?? null;
}

/**
 * Every member of the manifesto `userId` belongs to, in one round trip
 * (membership lookup as a subquery). Empty when the user has no manifesto.
 */
export async function membersOfUser(db: Db, userId: string): Promise<(MemberInfo & { manifestoId: string })[]> {
  const mine = db
    .select({ manifestoId: manifestoMembers.manifestoId })
    .from(manifestoMembers)
    .where(eq(manifestoMembers.userId, userId))
    .limit(1);
  const rows = await db
    .select({
      id: manifestoMembers.id,
      manifestoId: manifestoMembers.manifestoId,
      memberRef: manifestoMembers.memberRef,
      userId: manifestoMembers.userId,
      displayName: users.displayName,
    })
    .from(manifestoMembers)
    .innerJoin(users, eq(users.id, manifestoMembers.userId))
    .where(inArray(manifestoMembers.manifestoId, mine))
    .orderBy(asc(manifestoMembers.memberRef));
  return rows.map((r) => ({ ...r, displayName: r.displayName ?? "" }));
}

export async function loadScope(db: Db, userId: string, emit: Emitter, now: () => Date = () => new Date()): Promise<Scope> {
  const rows = await membersOfUser(db, userId);
  const manifestoId = rows[0]?.manifestoId;
  if (!manifestoId) return fail("NO_MANIFESTO");
  const members = rows.map(({ manifestoId: _m, ...m }) => m);
  return { db, userId, manifestoId, members, emit, now };
}

export const isPaired = (scope: Pick<Scope, "members">) => scope.members.length >= 2;

/**
 * Validates the active author (§4.5): a member of this manifesto, or `together`
 * — and `together` only once two members exist (solo copy says "You").
 */
export function assertAuthor(scope: Pick<Scope, "members">, author: Author): Author {
  if (author === "together") {
    if (!isPaired(scope)) fail("INVALID_AUTHOR", "Together requires two members");
    return author;
  }
  if (!scope.members.some((m) => m.memberRef === author)) fail("INVALID_AUTHOR");
  return author;
}

export function memberByRef(scope: Pick<Scope, "members">, ref: MemberRef) {
  return scope.members.find((m) => m.memberRef === ref);
}

export async function getSettings(db: Db, manifestoId: string) {
  const [row] = await db
    .select({ rhythm: manifestoSettings.rhythm, name: manifestos.name })
    .from(manifestos)
    .innerJoin(manifestoSettings, eq(manifestoSettings.manifestoId, manifestos.id))
    .where(eq(manifestos.id, manifestoId));
  if (!row) return fail("NOT_FOUND");
  return row;
}

/** Settings for the manifesto `userId` belongs to (null without one), in one round trip. */
export async function settingsOfUser(db: Db, userId: string) {
  const mine = db
    .select({ manifestoId: manifestoMembers.manifestoId })
    .from(manifestoMembers)
    .where(eq(manifestoMembers.userId, userId))
    .limit(1);
  const [row] = await db
    .select({ rhythm: manifestoSettings.rhythm, name: manifestos.name })
    .from(manifestos)
    .innerJoin(manifestoSettings, eq(manifestoSettings.manifestoId, manifestos.id))
    .where(inArray(manifestos.id, mine));
  return row ?? null;
}
