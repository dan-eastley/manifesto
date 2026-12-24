import { z } from "zod";

/**
 * Server environment. Set in Vercel → Project → Settings → Environment Variables.
 * Never commit secrets — see .env.example.
 */
const serverSchema = z.object({
  DATABASE_URL: z.string().url(),
  CLERK_SECRET_KEY: z.string().min(1),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
  // Realtime (§4.9) is optional: without it, sync falls back to refetch-on-focus + pull-to-refresh.
  PUSHER_APP_ID: z.string().optional(),
  PUSHER_KEY: z.string().optional(),
  PUSHER_SECRET: z.string().optional(),
  PUSHER_CLUSTER: z.string().optional(),
});

const PUSHER_VARS = ["PUSHER_APP_ID", "PUSHER_KEY", "PUSHER_SECRET", "PUSHER_CLUSTER"] as const;

export function realtimeServerConfig() {
  const e = process.env;
  if (e.PUSHER_APP_ID && e.PUSHER_KEY && e.PUSHER_SECRET && e.PUSHER_CLUSTER) {
    return { appId: e.PUSHER_APP_ID, key: e.PUSHER_KEY, secret: e.PUSHER_SECRET, cluster: e.PUSHER_CLUSTER };
  }
  return null;
}

/**
 * Startup check (instrumentation.ts): names what's missing or half-set, never the
 * values. Problems are reported, not thrown, so a misconfigured preview still serves
 * its public pages and the cause is one search away in the logs.
 */
export function envProblems(env: Record<string, string | undefined> = process.env): { errors: string[]; warnings: string[] } {
  const parsed = serverSchema.safeParse(env);
  const errors = parsed.success ? [] : [...new Set(parsed.error.issues.map((i) => i.path.join(".")))];
  const set = PUSHER_VARS.filter((k) => env[k]);
  const warnings =
    set.length > 0 && set.length < PUSHER_VARS.length
      ? [`Realtime is off: ${PUSHER_VARS.filter((k) => !env[k]).join(", ")} not set (the others are)`]
      : [];
  return { errors, warnings };
}
