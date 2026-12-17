import { clerkMiddleware } from "@clerk/nextjs/server";

/** Attaches Clerk auth to every request; route gating happens in the client gate + tRPC. */
export default clerkMiddleware();

export const config = {
  matcher: ["/((?!_next|.*\\.(?:css|js|png|jpg|svg|ico|webp|webmanifest|woff2?|txt|map)$).*)", "/(api|trpc)(.*)"],
};
