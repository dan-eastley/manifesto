/**
 * Accounts & onboarding (§7): sign in → display name → Start or Join.
 * Equality: the starter is simply member_one, a neutral anchor — no owner/admin.
 */
import { eq } from "drizzle-orm";
import { DEFAULT_RHYTHM, type Rhythm } from "../../config/constants";
import type { Db } from "../../db/client";
import { manifestoMembers, manifestoSettings, manifestos, users } from "../../db/schema";
import { fail } from "../errors";
import { findMembership, getSettings, loadMembers } from "./scope";

export async function ensureUser(db: Db, input: { id: string; email: string }) {
  await db
    .insert(users)
    .values({ id: input.id, email: input.email })
    .onConflictDoUpdate({ target: users.id, set: { email: input.email } });
}

export async function getUser(db: Db, userId: string) {
  const [u] = await db.select().from(users).where(eq(users.id, userId));
  return u ?? null;
}

export async function setDisplayName(db: Db, userId: string, displayName: string) {
  const [u] = await db.update(users).set({ displayName }).where(eq(users.id, userId)).returning();
  if (!u) fail("NOT_FOUND");
}

/** Session bootstrap: who am I, and where am I in onboarding? */
export async function me(db: Db, userId: string) {
  const user = await getUser(db, userId);
  if (!user) return { user: null, membership: null } as const;
  const membership = await findMembership(db, userId);
  if (!membership) return { user, membership: null } as const;
  const [members, settings] = await Promise.all([
    loadMembers(db, membership.manifestoId),
    getSettings(db, membership.manifestoId),
  ]);
  return {
    user,
    membership: {
      manifestoId: membership.manifestoId,
      memberRef: membership.memberRef,
      manifestoName: settings.name,
      rhythm: settings.rhythm,
      members: members.map((m) => ({ memberRef: m.memberRef, displayName: m.displayName, isMe: m.userId === userId })),
    },
  } as const;
}

export async function startManifesto(db: Db, userId: string, input: { name?: string | null; rhythm?: Rhythm }) {
  const user = await getUser(db, userId);
  if (!user) return fail("NOT_FOUND");
  if (!user.displayName) fail("NEEDS_DISPLAY_NAME");
  if (await findMembership(db, userId)) fail("ALREADY_MEMBER");
  return db.transaction(async (tx) => {
    const [m] = await tx
      .insert(manifestos)
      .values({ name: input.name?.trim() || null })
      .returning();
    if (!m) return fail("NOT_FOUND");
    await tx.insert(manifestoSettings).values({ manifestoId: m.id, rhythm: input.rhythm ?? DEFAULT_RHYTHM });
    await tx.insert(manifestoMembers).values({ manifestoId: m.id, userId, memberRef: "member_one" });
    return { manifestoId: m.id };
  });
}
