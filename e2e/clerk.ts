/**
 * Clerk helpers for the suite. Every address is `<marker>-<run>-<n>+clerk_test@example.com`:
 * Clerk's test mode sends no email and accepts the fixed code below, and the marker lets
 * teardown find and delete exactly the users the suite made.
 */
import { createClerkClient } from "@clerk/backend";

export const TEST_CODE = "424242";
export const MARKER = "manifesto-e2e";
const run = (process.env.E2E_RUN_ID ?? process.env.GITHUB_RUN_ID ?? Date.now().toString(36)).slice(-8);
let n = 0;

export function testEmail(label: string) {
  n += 1;
  const worker = process.env.TEST_WORKER_INDEX ?? "0";
  return `${MARKER}-${run}-${worker}-${n}-${label.toLowerCase().replace(/[^a-z0-9]/g, "")}+clerk_test@example.com`;
}

const clerk = () => createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY! });

/** Leftovers from crashed runs older than this are swept by any run. */
const STALE_MS = 24 * 60 * 60 * 1000;

/**
 * Deletes this run's test users (scoped by E2E_RUN_ID, so concurrent runs — CI or local —
 * never delete each other's users mid-test), plus any marker users older than a day.
 * A user already deleted by someone else is fine.
 */
export async function deleteTestUsers() {
  const prefix = `${MARKER}-${run}-`;
  const ours = (u: { emailAddresses: { emailAddress: string }[]; createdAt: number }) =>
    u.emailAddresses.some(
      (e) => e.emailAddress.startsWith(prefix) || (e.emailAddress.startsWith(MARKER) && Date.now() - u.createdAt > STALE_MS),
    );
  const mine: string[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data } = await clerk().users.getUserList({ query: MARKER, limit: 100, offset });
    mine.push(...data.filter(ours).map((u) => u.id));
    if (data.length < 100) break;
  }
  let deleted = 0;
  for (const id of mine) {
    try {
      await clerk().users.deleteUser(id);
      deleted += 1;
    } catch (err) {
      if ((err as { status?: number }).status !== 404) throw err;
    }
  }
  return deleted;
}
