/**
 * Throwaway Postgres for the browser suite: in-memory PGlite behind the Postgres wire
 * protocol, so the app talks to it with plain node-postgres. Nothing is written to disk,
 * and nothing touches Neon. Started by playwright.config.ts; stops when Playwright exits.
 */
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = Number(process.env.E2E_DB_PORT ?? 54329);
const db = await PGlite.create();
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1" });
await server.start();
console.log(`[e2e-db] PGlite listening on 127.0.0.1:${port}`);

const stop = async () => {
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
