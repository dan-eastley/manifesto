/** The person's IANA zone — check-in periods and "due" use local dates (DECISIONS.md). */
export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
