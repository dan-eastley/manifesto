/**
 * Next.js server instrumentation: any uncaught error while rendering a page,
 * running a route handler or middleware is written to Vercel Logs as one
 * structured line (server/log.ts), with the route and the error digest the
 * browser sees, so a client report can be matched to its server cause.
 */
import type { Instrumentation } from "next";

/** Once per server start: say plainly if the environment is incomplete. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ envProblems }, { log }] = await Promise.all([import("./config/env"), import("./server/log")]);
  const { errors, warnings } = envProblems();
  if (errors.length) log("error", "env_invalid", { source: "server", missing: errors.join(", ") });
  for (const w of warnings) log("warn", "env_incomplete", { source: "server", message: w });
}

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const { log } = await import("./server/log");
  const e = err as Error & { digest?: string };
  log("error", "request_error", {
    source: "server",
    message: `${e.name}: ${e.message}`,
    stack: e.stack,
    digest: e.digest,
    method: request.method,
    path: request.path,
    routePath: context.routePath,
    routeType: context.routeType,
  });
};
