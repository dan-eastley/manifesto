/**
 * Seeds the Appendix A demo couple. Run: `npm run db:seed`.
 * To sign in as the seeded members, set SEED_MEMBER_ONE_ID / SEED_MEMBER_TWO_ID
 * (and _EMAIL) to real Clerk user ids — otherwise placeholder ids are used.
 */
import "dotenv/config";
import { getDb } from "./client";
import { DEFAULT_SEED_MEMBERS, seedDemo } from "./seed-data";

const env = process.env;
const [d1, d2] = DEFAULT_SEED_MEMBERS as [(typeof DEFAULT_SEED_MEMBERS)[0], (typeof DEFAULT_SEED_MEMBERS)[0]];
const members = [
  {
    id: env.SEED_MEMBER_ONE_ID ?? d1.id,
    email: env.SEED_MEMBER_ONE_EMAIL ?? d1.email,
    displayName: env.SEED_MEMBER_ONE_NAME ?? d1.displayName,
  },
  {
    id: env.SEED_MEMBER_TWO_ID ?? d2.id,
    email: env.SEED_MEMBER_TWO_EMAIL ?? d2.email,
    displayName: env.SEED_MEMBER_TWO_NAME ?? d2.displayName,
  },
];

const { manifestoId } = await seedDemo(getDb(), { members, timeZone: env.SEED_TIME_ZONE ?? "Europe/London" });
console.log(`Seeded manifesto ${manifestoId} for ${members.map((m) => m.displayName).join(" & ")}.`);
process.exit(0);
