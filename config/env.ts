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

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  if (!cached) {
    const parsed = serverSchema.safeParse(process.env);
    if (!parsed.success) {
      const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Missing or invalid server environment: ${missing}`);
    }
    cached = parsed.data;
  }
  return cached;
}

export function realtimeServerConfig() {
  const e = process.env;
  if (e.PUSHER_APP_ID && e.PUSHER_KEY && e.PUSHER_SECRET && e.PUSHER_CLUSTER) {
    return { appId: e.PUSHER_APP_ID, key: e.PUSHER_KEY, secret: e.PUSHER_SECRET, cluster: e.PUSHER_CLUSTER };
  }
  return null;
}

/** Client-visible realtime config (public key + cluster only). */
export const publicRealtime = {
  key: process.env.NEXT_PUBLIC_PUSHER_KEY,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER,
};
