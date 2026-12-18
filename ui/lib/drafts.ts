/** Check-In drafts kept on this device until submitted (resume-safe), keyed per Manifesto, level and voice. */
const PREFIX = "checkin:";

export const draftKey = (manifestoId: string, level: string, author: string) => `${PREFIX}${manifestoId}:${level}:${author}`;

/** On sign out, nothing half-answered is left behind for the next person on this device (R18). */
export function clearDrafts(storage: Pick<Storage, "length" | "key" | "removeItem"> = localStorage) {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k?.startsWith(PREFIX)) keys.push(k);
  }
  keys.forEach((k) => storage.removeItem(k));
}
