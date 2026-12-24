/**
 * Web Storage that never throws. Merely touching `localStorage` throws when the
 * browser blocks storage (cookies disabled, some private modes), and writes throw
 * when it's full. Everything stored here is a convenience — losing it must never
 * break a screen — so every access goes through these helpers.
 */
export type StorageKind = "local" | "session";

function area(kind: StorageKind): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function getItem(key: string, kind: StorageKind = "local"): string | null {
  try {
    return area(kind)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** False when the value couldn't be kept (blocked or full). */
export function setItem(key: string, value: string, kind: StorageKind = "local"): boolean {
  try {
    const a = area(kind);
    if (!a) return false;
    a.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeItem(key: string, kind: StorageKind = "local") {
  try {
    area(kind)?.removeItem(key);
  } catch {
    // Nothing to do: storage is unavailable.
  }
}

/** Keys starting with `prefix` (a snapshot, safe to remove while iterating). */
export function keysWithPrefix(prefix: string, kind: StorageKind = "local"): string[] {
  try {
    const a = area(kind);
    if (!a) return [];
    const keys: string[] = [];
    for (let i = 0; i < a.length; i++) {
      const k = a.key(i);
      if (k?.startsWith(prefix)) keys.push(k);
    }
    return keys;
  } catch {
    return [];
  }
}

/** Parsed JSON that passes `guard`, else null — stale or hand-edited values are ignored. */
export function readJson<T>(key: string, guard: (v: unknown) => v is T, kind: StorageKind = "local"): T | null {
  const raw = getItem(key, kind);
  if (raw === null) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return guard(v) ? v : null;
  } catch {
    return null;
  }
}
