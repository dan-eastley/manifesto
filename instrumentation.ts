/**
 * Next.js server instrumentation: any uncaught error while rendering a page,
 * running a route handler or middleware is written to Vercel Logs as one
 * structured line (server/log.ts), with the route and the error digest the
 * browser sees, so a client report can be matched to its server cause.
 */
import type { Instrumentation } from "next";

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
