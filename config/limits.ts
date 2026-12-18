/**
 * Field limits and the client-side checks screens run before saving. Zod-free on
 * purpose: importing config/validation pulls all of zod (~90 kB) into the page.
 * config/validation builds its schemas from these, so the rules can't drift.
 */
export const LIMITS = { name: 80, text: 2000, displayName: 40, manifestoName: 50 } as const;

type Checked = { success: true; data: string } | { success: false };

/** Trims, then enforces min/max length — same rule as the server's trimmed() schemas. */
function trimmedText(value: string, max: number, min = 0): Checked {
  const data = value.trim();
  return data.length >= min && data.length <= max ? { success: true, data } : { success: false };
}

export const checkDisplayName = (v: string) => trimmedText(v, LIMITS.displayName, 1);
export const checkManifestoName = (v: string) => trimmedText(v, LIMITS.manifestoName);

/** Invite codes are typed loosely ("ab12-cd34"); the canonical form is upper-case alphanumerics. */
export const normaliseInviteCode = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, "");
