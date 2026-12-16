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
