import { t } from "@/config/i18n";

/** Domain code from a tRPC client error (set by the server's error formatter). */
export function domainCode(err: unknown): string | null {
  const data = (err as { data?: { domainCode?: string | null } } | null)?.data;
  return data?.domainCode ?? null;
}

/** Warm copy for a failed write — never technical detail. */
export function friendly(err: unknown): string {
  switch (domainCode(err)) {
    case "INVITE_INVALID":
      return t("orientation.invalidCode");
    case "MANIFESTO_FULL":
      return t("orientation.alreadyFull");
    case "ALREADY_MEMBER":
      return t("orientation.alreadyMember");
    case "OWN_INVITE":
      return t("orientation.ownCode");
    case "NOT_FOUND":
      return t("node.notFound");
    default:
      return t("states.updateFailed");
  }
}
