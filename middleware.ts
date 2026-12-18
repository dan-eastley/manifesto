import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

/**
 * Attaches Clerk auth to every request and sends signed-out visitors to
 * /welcome on the server, so they never download and render an app screen
 * first. APIs answer for themselves (tRPC returns UNAUTHORIZED); the client
 * gate still handles orientation (name + manifesto).
 */
const isPublic = createRouteMatcher(["/welcome(.*)", "/api(.*)", "/trpc(.*)", "/manifest.webmanifest", "/icon(.*)", "/apple-icon(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isPublic(req)) return;
  const { userId } = await auth();
  if (!userId) return NextResponse.redirect(new URL("/welcome", req.url));
});

export const config = {
  matcher: ["/((?!_next|.*\\.(?:css|js|png|jpg|svg|ico|webp|webmanifest|woff2?|txt|map)$).*)", "/(api|trpc)(.*)"],
};
