import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/server/routers";
import { log } from "@/server/log";
import { createContext } from "@/server/trpc";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handler(req: Request) {
  const { userId } = await auth();
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () =>
      createContext({
        userId,
        email: async () => {
          const u = await currentUser();
          return u?.primaryEmailAddress?.emailAddress ?? u?.emailAddresses[0]?.emailAddress ?? null;
        },
      }),
    onError({ error, path, type }) {
      // Domain errors are answers (NOT_FOUND, CONFLICT…), not faults: only log the unexpected.
      if (error.code === "INTERNAL_SERVER_ERROR") {
        log("error", "trpc_error", {
          source: "server",
          path,
          type,
          userId,
          message: error.message,
          stack: error.cause?.stack ?? error.stack,
        });
      }
    },
  });
}

export { handler as GET, handler as POST };
