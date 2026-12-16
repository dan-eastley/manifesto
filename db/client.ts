import { Pool, neonConfig } from "@neondatabase/serverless";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "./schema";

/** Driver-agnostic database handle (Neon in prod; PGlite in tests). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let db: Db | undefined;

/**
 * Neon serverless over WebSockets — supports interactive transactions, which the
 * service layer needs (mutate + trace + emit in one transaction, §4.4).
 */
export function getDb(): Db {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    if (typeof WebSocket === "undefined") neonConfig.webSocketConstructor = ws;
    const pool = new Pool({ connectionString: url });
    db = drizzle({ client: pool, schema }) as unknown as Db;
  }
  return db;
}

export { schema };
