import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { isSameOrigin } from "@/server/http";
import { log } from "@/server/log";

/**
 * Browser errors → Vercel Logs. The client reporter (ui/platform/report.ts) sends
 * uncaught errors, unhandled rejections, console.error calls and render errors
 * here with sendBeacon; we write them as structured log lines tagged source=client.
 * Open to signed-out visitors (errors on /welcome matter too), so input is capped.
 */
export const runtime = "nodejs";

const text = (max: number) =>
  z
    .string()
    .transform((s) => s.slice(0, max))
    .optional();

const entrySchema = z.object({
  kind: z.enum(["error", "unhandledrejection", "console", "render"]),
  message: z.string().transform((s) => s.slice(0, 1000)),
  stack: text(4000),
  digest: text(100),
  path: text(300),
  release: text(64),
});
const bodySchema = z.object({ entries: z.array(entrySchema).min(1).max(10) });

const MAX_BYTES = 32_000;

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return new Response(null, { status: 403 });
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) return new Response(null, { status: 413 });
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return new Response(null, { status: 413 });
  let parsed;
  try {
    parsed = bodySchema.safeParse(JSON.parse(raw));
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!parsed.success) return new Response(null, { status: 400 });
  const { userId } = await auth();
  const ua = req.headers.get("user-agent")?.slice(0, 200) ?? null;
  for (const e of parsed.data.entries) {
    log("error", "client_error", { source: "client", ...e, userId, ua });
  }
  return new Response(null, { status: 204 });
}
