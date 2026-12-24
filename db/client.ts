import { Pool, neonConfig } from "@neondatabase/serverless";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import pg from "pg";
import ws from "ws";
import { log } from "../server/log";
import * as schema from "./schema";

/** Driver-agnostic database handle (Neon in prod; PGlite in tests). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let db: Db | undefined;

/**
 * An idle pooled connection can drop (Neon suspends idle computes; networks blip).
 * The pool then emits "error", and an unhandled "error" event crashes the process —
 * every in-flight request on this instance with it. Log it; the pool reconnects.
 */
const onPoolError = (e: Error) => log("warn", "db_pool_error", { source: "server", message: e.message });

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
      pool.on("error", onPoolError);
      db = drizzlePg({ client: pool, schema }) as unknown as Db;
    } else {
      if (typeof WebSocket === "undefined") neonConfig.webSocketConstructor = ws;
      const pool = new Pool({ connectionString: url });
      pool.on("error", onPoolError);
      db = drizzle({ client: pool, schema }) as unknown as Db;
    }
  }
  return db;
}

export { schema };
