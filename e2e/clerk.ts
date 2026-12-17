/**
 * Clerk helpers for the suite. Every address is `<marker>-<run>-<n>+clerk_test@example.com`:
 * Clerk's test mode sends no email and accepts the fixed code below, and the marker lets
 * teardown find and delete exactly the users the suite made.
 */
import { createClerkClient } from "@clerk/backend";

export const TEST_CODE = "424242";
export const MARKER = "manifesto-e2e";
const run = (process.env.GITHUB_RUN_ID ?? Date.now().toString(36)).slice(-8);
let n = 0;

export function testEmail(label: string) {
  n += 1;
  const worker = process.env.TEST_WORKER_INDEX ?? "0";
  return `${MARKER}-${run}-${worker}-${n}-${label.toLowerCase().replace(/[^a-z0-9]/g, "")}+clerk_test@example.com`;
}

const clerk = () => createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY! });

export async function deleteTestUsers() {
  let deleted = 0;
  for (;;) {
    const { data } = await clerk().users.getUserList({ query: MARKER, limit: 100 });
    const mine = data.filter((u) => u.emailAddresses.some((e) => e.emailAddress.startsWith(MARKER)));
    if (!mine.length) return deleted;
    for (const u of mine) {
      await clerk().users.deleteUser(u.id);
      deleted += 1;
    }
  }
}
