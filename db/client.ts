import { Pool, neonConfig } from "@neondatabase/serverless";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import pg from "pg";
import ws from "ws";
import * as schema from "./schema";

/** Driver-agnostic database handle (Neon in prod; PGlite in tests). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let db: Db | undefined;

/** A database on this machine (local dev, the browser e2e suite, CI's Postgres service). */
export function isLocalDatabase(url: string): boolean {
  try {
    return ["localhost", "127.0.0.1", "::1", "[::1]"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * Neon serverless over WebSockets — supports interactive transactions, which the
 * service layer needs (mutate + trace + emit in one transaction, §4.4).
 * A localhost URL uses plain node-postgres instead, since Neon's driver needs its proxy.
 * DATABASE_POOL_MAX caps local connections (1 for the single-connection PGlite server).
 */
export function getDb(): Db {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    if (isLocalDatabase(url)) {
      const pool = new pg.Pool({ connectionString: url, max: Number(process.env.DATABASE_POOL_MAX) || 10 });
      db = drizzlePg({ client: pool, schema }) as unknown as Db;
    } else {
      if (typeof WebSocket === "undefined") neonConfig.webSocketConstructor = ws;
      const pool = new Pool({ connectionString: url });
      db = drizzle({ client: pool, schema }) as unknown as Db;
    }
  }
  return db;
}

export { schema };
