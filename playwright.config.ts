/**
 * Browser end-to-end suite (layer 4) — one spec per use case, tagged @UC-NN.
 *
 * Two modes:
 *  - Local / CI (default): builds the app and serves it on :3100 against a throwaway
 *    database — in-memory PGlite (e2e/db-server.ts), or E2E_DATABASE_URL (CI's Postgres
 *    service). Never touches the Neon databases.
 *  - Remote: set PLAYWRIGHT_BASE_URL to a deployed URL (smoke tests only — @smoke).
 *    VERCEL_AUTOMATION_BYPASS_SECRET gets past Vercel's preview protection.
 *
 * Clerk keys come from the environment or a gitignored .env.e2e.local (CLERK_SECRET_KEY,
 * NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY). Use a Clerk *development* instance: the suite signs
 * in with +clerk_test addresses and deletes the users it creates afterwards.
 */
import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.e2e.local", quiet: true });

const remote = process.env.PLAYWRIGHT_BASE_URL;
const port = Number(process.env.E2E_PORT ?? 3100);
const dbPort = Number(process.env.E2E_DB_PORT ?? 54329);
const externalDb = process.env.E2E_DATABASE_URL;
const databaseUrl = externalDb ?? `postgres://postgres:postgres@127.0.0.1:${dbPort}/postgres`;
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

const appEnv = {
  DATABASE_URL: databaseUrl,
  // In-memory PGlite is single-connection; a real Postgres can take a pool.
  DATABASE_POOL_MAX: externalDb ? "10" : "1",
  CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY ?? "",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "",
  NEXT_PUBLIC_CLERK_SIGN_IN_URL: "/welcome",
  NEXT_PUBLIC_CLERK_SIGN_UP_URL: "/welcome",
  // Realtime off: the app falls back to refetch-on-focus, which the specs rely on.
  PUSHER_APP_ID: "",
  NEXT_PUBLIC_PUSHER_KEY: "",
};

const build = process.env.E2E_SKIP_BUILD ? "" : "npm run build && ";

export default defineConfig({
  testDir: "./e2e/specs",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: false,
  workers: process.env.CI ? 2 : 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }], ["github"]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: remote ?? `http://127.0.0.1:${port}`,
    extraHTTPHeaders: bypass ? { "x-vercel-protection-bypass": bypass, "x-vercel-set-bypass-cookie": "true" } : undefined,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    viewport: { width: 420, height: 900 },
    timezoneId: "Europe/London",
    locale: "en-GB",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 420, height: 900 } } }],
  webServer: remote
    ? undefined
    : [
        ...(externalDb
          ? []
          : [
              {
                command: "npx tsx e2e/db-server.ts",
                port: dbPort,
                reuseExistingServer: false,
                stdout: "pipe" as const,
              },
            ]),
        {
          command: `npm run db:migrate && ${build}npx next start -p ${port} -H 127.0.0.1`,
          url: `http://127.0.0.1:${port}/welcome`,
          env: appEnv,
          timeout: 300_000,
          reuseExistingServer: !process.env.CI,
          stdout: "pipe" as const,
        },
      ],
});
