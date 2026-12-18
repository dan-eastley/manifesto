/** Pusher private-channel auth: only members of the manifesto may subscribe (§4.3, §9). */
import { auth } from "@clerk/nextjs/server";
import { getDb } from "@/db/client";
import { log } from "@/server/log";
import { channelFor, getPublisher } from "@/server/realtime/publisher";
import { findMembership } from "@/server/services/scope";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return new Response("Unauthorized", { status: 401 });
  // pusher-js posts application/x-www-form-urlencoded.
  const form = new URLSearchParams(await req.text());
  const socketId = form.get("socket_id") ?? "";
  const channel = form.get("channel_name") ?? "";
  const membership = await findMembership(getDb(), userId);
  if (!membership || channel !== channelFor(membership.manifestoId) || !socketId) {
    log("warn", "realtime_auth_denied", { source: "server", userId, hasMembership: !!membership });
    return new Response("Forbidden", { status: 403 });
  }
  const publisher = getPublisher();
  if (!publisher.authorize) return new Response("Realtime disabled", { status: 404 });
  return Response.json(publisher.authorize(socketId, channel));
}
