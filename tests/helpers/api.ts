/**
 * API-level (SIT) helpers: drive the real tRPC router exactly as the app does —
 * real validation, middleware, error mapping and serialisation — against PGlite,
 * with the signed-in Clerk user stubbed as a plain user id.
 */
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import superjson from "superjson";
import type { Db } from "../../db/client";
import { memoryEmitter } from "../../server/events";
import { appRouter } from "../../server/routers";
import { createCallerFactory, type Context } from "../../server/trpc";

type As = { userId: string | null; email?: string | null; now?: () => Date };

export function context(db: Db, as: As): Context & { emit: ReturnType<typeof memoryEmitter> } {
  return {
    db,
    userId: as.userId,
    email: async () => (as.email === undefined ? `${as.userId}@example.com` : as.email),
    emit: memoryEmitter(),
    now: as.now ?? (() => new Date()),
  };
}

const factory = createCallerFactory(appRouter);

/** A typed server-side caller for one signed-in (or signed-out) user. */
export const callerFor = (db: Db, as: As) => factory(context(db, as));

/** The tRPC error code (and our domain code) a call fails with, or null if it succeeds. */
export async function failure(p: Promise<unknown>): Promise<{ code: string; domain: string | null } | null> {
  try {
    await p;
    return null;
  } catch (e) {
    const err = e as { code?: string; cause?: { code?: string; name?: string } };
    return { code: err.code ?? String(e), domain: err.cause?.name === "DomainError" ? (err.cause.code ?? null) : null };
  }
}

export type HttpResult = { status: number; body: unknown; error?: { message: string; data: Record<string, unknown> } };

/**
 * One HTTP request through the same fetch adapter as app/api/trpc/[trpc]/route.ts,
 * so status codes, superjson and the error formatter are exercised for real.
 */
export async function http(db: Db, as: As, path: string, input?: unknown, method: "GET" | "POST" = "GET"): Promise<HttpResult> {
  const base = `http://localhost/api/trpc/${path}`;
  const encoded = input === undefined ? undefined : JSON.stringify(superjson.serialize(input));
  const req =
    method === "GET"
      ? new Request(encoded ? `${base}?input=${encodeURIComponent(encoded)}` : base)
      : new Request(base, { method: "POST", headers: { "content-type": "application/json" }, body: encoded ?? "{}" });
  const res = await fetchRequestHandler({ endpoint: "/api/trpc", req, router: appRouter, createContext: () => context(db, as) });
  const json = (await res.json()) as { result?: { data: unknown }; error?: { json: HttpResult["error"] } };
  return {
    status: res.status,
    body: json.result ? superjson.deserialize(json.result.data as never) : undefined,
    error: json.error?.json,
  };
}
