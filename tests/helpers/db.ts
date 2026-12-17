/** Real Postgres (PGlite, in-process) with the real migrations — no mocks for invariants. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "../../db/client";
import * as schema from "../../db/schema";
import { memoryEmitter } from "../../server/events";
import { redeemInvite, currentInvite } from "../../server/services/invites";
import { ensureUser, setDisplayName, startManifesto } from "../../server/services/orientation";
import { loadScope, type Scope } from "../../server/services/scope";

export async function testDb(): Promise<Db> {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: "db/migrations" });
  return db as unknown as Db;
}

let n = 0;
export async function makeUser(db: Db, name = "Sam") {
  const id = `user_${++n}_${Math.random().toString(36).slice(2, 8)}`;
  await ensureUser(db, { id, email: `${id}@example.com` });
  await setDisplayName(db, id, name);
  return id;
}

export type Clock = { at: Date };

export async function scopeFor(db: Db, userId: string, clock?: Clock): Promise<Scope & { emitted: ReturnType<typeof memoryEmitter> }> {
  const emitted = memoryEmitter();
  const scope = await loadScope(db, userId, emitted, clock ? () => clock.at : undefined);
  return { ...scope, emitted };
}

export async function makeSolo(db: Db, clock?: Clock) {
  const one = await makeUser(db, "Sam");
  await startManifesto(db, one, {});
  return { one, s1: await scopeFor(db, one, clock) };
}

export async function makePair(db: Db, clock?: Clock) {
  const { one, s1: solo } = await makeSolo(db, clock);
  const two = await makeUser(db, "Jo");
  const invite = await currentInvite(solo);
  await redeemInvite(db, two, invite!.code.replace("-", ""), memoryEmitter(), clock?.at ?? new Date());
  return { one, two, s1: await scopeFor(db, one, clock), s2: await scopeFor(db, two, clock) };
}
