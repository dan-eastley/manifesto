/** Check-In drafts kept on this device until submitted (resume-safe), keyed per Manifesto, level and voice. */
import { keysWithPrefix, readJson, removeItem, setItem } from "./storage";

const PREFIX = "checkin:";

export type Entry = { growth?: number; answers: Record<string, string> };
export type Draft = { step: number; entries: Record<string, Entry> };

export const draftKey = (manifestoId: string, level: string, author: string) => `${PREFIX}${manifestoId}:${level}:${author}`;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function isEntry(v: unknown): v is Entry {
  if (!isRecord(v) || !isRecord(v.answers)) return false;
  if (v.growth !== undefined && !(Number.isInteger(v.growth) && (v.growth as number) >= -2 && (v.growth as number) <= 2)) return false;
  return Object.values(v.answers).every((a) => typeof a === "string");
}

/** A well-formed draft (from this or an older build); anything else is ignored rather than crashing the flow. */
export function isDraft(v: unknown): v is Draft {
  return (
    isRecord(v) && Number.isInteger(v.step) && (v.step as number) >= 0 && isRecord(v.entries) && Object.values(v.entries).every(isEntry)
  );
}

/** The saved draft, if it has anything worth resuming. */
export function loadDraft(key: string): Draft | null {
  const d = readJson(key, isDraft);
  return d && Object.keys(d.entries).length ? d : null;
}

export const saveDraft = (key: string, draft: Draft) => setItem(key, JSON.stringify(draft));
export const removeDraft = (key: string) => removeItem(key);

/**
 * Only the entries for items still in this Check-In: a partner may have removed a
 * Root since the draft was saved, and the server rightly refuses unknown items —
 * without this, a resumed draft could never be submitted.
 */
export function liveEntries(draft: Draft, itemIds: Iterable<string>): Record<string, Entry> {
  const live = new Set(itemIds);
  return Object.fromEntries(Object.entries(draft.entries).filter(([id]) => live.has(id)));
}

/** On sign out, nothing half-answered is left behind for the next person on this device (R18). */
export function clearDrafts() {
  keysWithPrefix(PREFIX).forEach((k) => removeItem(k));
}
