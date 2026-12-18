/**
 * tRPC core (§4.1): typed contract between client and service layer.
 * Routers are thin — validate input (shared Zod), resolve the Scope, call a service.
 */
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { getDb, type Db } from "../db/client";
import { DomainError, type DomainCode } from "./errors";
import { emitEvent, type Emitter } from "./events";
import { loadScope, type Scope } from "./services/scope";

export type Context = {
  db: Db;
  userId: string | null;
  /** Lazily resolves the Clerk primary email (only needed on first sign-in). */
  email: () => Promise<string | null>;
  emit: Emitter;
  now: () => Date;
  /**
   * Per-HTTP-request scope memo: a batched request (several queries in one
   * call) resolves membership once. Only set by the route handler; queries only.
   */
  scopeMemo?: { promise?: Promise<Scope> };
};

const HTTP_CODE: Record<DomainCode, TRPCError["code"]> = {
  NOT_FOUND: "NOT_FOUND",
  INVALID_PARENT: "BAD_REQUEST",
  INVALID_AUTHOR: "BAD_REQUEST",
  INVALID_OWNER: "BAD_REQUEST",
  INVALID_INPUT: "BAD_REQUEST",
  NO_LAYER: "PRECONDITION_FAILED",
  NO_MANIFESTO: "PRECONDITION_FAILED",
  ALREADY_MEMBER: "CONFLICT",
  INVITE_INVALID: "NOT_FOUND",
  MANIFESTO_FULL: "CONFLICT",
  OWN_INVITE: "BAD_REQUEST",
  NEEDS_DISPLAY_NAME: "PRECONDITION_FAILED",
};

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    const cause = error.cause;
    return {
      ...shape,
      // Never leak internals: the client maps domainCode to warm copy.
      message: error.code === "INTERNAL_SERVER_ERROR" ? "Something went wrong" : shape.message,
      data: {
        ...shape.data,
        stack: undefined,
        domainCode: cause instanceof DomainError ? cause.code : null,
        zod: cause instanceof ZodError ? true : undefined,
      },
    };
  },
});

/** Converts DomainError → TRPCError so codes reach the client. */
const domainErrors = t.middleware(async ({ next }) => {
  const res = await next();
  if (!res.ok && res.error.cause instanceof DomainError) {
    const cause = res.error.cause;
    throw new TRPCError({ code: HTTP_CODE[cause.code], message: cause.code, cause });
  }
  return res;
});

export const router = t.router;
export const createCallerFactory = t.createCallerFactory;
export const publicProcedure = t.procedure.use(domainErrors);

export const authedProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!ctx.userId) throw new TRPCError({ code: "UNAUTHORIZED" });
  return next({ ctx: { ...ctx, userId: ctx.userId } });
});

/** Requires membership; every query/mutation is scoped by manifesto_id (§4.3). */
export const memberProcedure = authedProcedure.use(async ({ ctx, next, type }) => {
  const memo = type === "query" ? ctx.scopeMemo : undefined;
  if (memo && !memo.promise) {
    memo.promise = loadScope(ctx.db, ctx.userId, ctx.emit, ctx.now);
    memo.promise.catch(() => (memo.promise = undefined));
  }
  const scope = await (memo?.promise ?? loadScope(ctx.db, ctx.userId, ctx.emit, ctx.now));
  return next({ ctx: { ...ctx, scope } });
});

export function createContext(input: { userId: string | null; email: () => Promise<string | null> }): Context {
  return { db: getDb(), userId: input.userId, email: input.email, emit: emitEvent, now: () => new Date(), scopeMemo: {} };
}
