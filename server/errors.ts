/**
 * Domain errors raised by the service layer. Routers map them to tRPC errors;
 * the client maps `domainCode` to warm copy (never technical detail).
 */
export type DomainCode =
  | "NOT_FOUND"
  | "INVALID_PARENT"
  | "INVALID_AUTHOR"
  | "INVALID_OWNER"
  | "INVALID_INPUT"
  | "NO_LAYER"
  | "NO_MANIFESTO"
  | "ALREADY_MEMBER"
  | "INVITE_INVALID"
  | "MANIFESTO_FULL"
  | "OWN_INVITE"
  | "NEEDS_DISPLAY_NAME";

export class DomainError extends Error {
  constructor(
    public readonly code: DomainCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "DomainError";
  }
}

export const fail = (code: DomainCode, message?: string): never => {
  throw new DomainError(code, message);
};

/**
 * True when `e` (or the driver error drizzle wraps in `cause`) is a Postgres
 * unique violation — optionally on a specific constraint/index. Lets services
 * turn a lost race into the same DomainError the up-front check would raise.
 */
export function isUniqueViolation(e: unknown, constraint?: string): boolean {
  for (let cur: unknown = e, depth = 0; cur && typeof cur === "object" && depth < 4; cur = (cur as { cause?: unknown }).cause, depth++) {
    const pg = cur as { code?: unknown; constraint?: unknown; constraint_name?: unknown };
    if (pg.code === "23505") return !constraint || pg.constraint === constraint || pg.constraint_name === constraint;
  }
  return false;
}
