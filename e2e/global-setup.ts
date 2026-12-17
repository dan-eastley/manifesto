import { clerkSetup } from "@clerk/testing/playwright";

/**
 * With CLERK_SECRET_KEY, fetches a Clerk Testing Token so bot protection can never block
 * the suite (and teardown can delete the test users). Without it the suite still runs —
 * sign-in uses Clerk's +clerk_test addresses through the real Welcome screen.
 */
export default async function globalSetup() {
  // Remote smoke runs are signed-out and read-only: no Clerk keys needed.
  if (process.env.PLAYWRIGHT_BASE_URL && !process.env.CLERK_SECRET_KEY) return;
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_")) {
    throw new Error("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is not set (see docs/TESTING.md).");
  }
  if (!process.env.CLERK_SECRET_KEY) {
    console.warn("[e2e] CLERK_SECRET_KEY not set: no testing token, and test users won't be cleaned up.");
    return;
  }
  process.env.CLERK_PUBLISHABLE_KEY ??= process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  await clerkSetup();
}
