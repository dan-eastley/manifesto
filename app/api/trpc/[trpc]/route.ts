import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/server/routers";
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
    onError({ error }) {
      if (error.code === "INTERNAL_SERVER_ERROR") console.error("[trpc]", error.message);
    },
  });
}

export { handler as GET, handler as POST };
