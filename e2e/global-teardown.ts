import { deleteTestUsers } from "./clerk";

/** Removes every Clerk user this suite created (their addresses carry the e2e marker). */
export default async function globalTeardown() {
  if (!process.env.CLERK_SECRET_KEY) return;
  const n = await deleteTestUsers();
  if (n) console.log(`[e2e] deleted ${n} Clerk test user(s)`);
}
