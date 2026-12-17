"use client";
/**
 * UI state that survives navigation and reloads on this device (v1.3: every expand/collapse
 * remembers the person's choice). Stored in localStorage under a "manifesto:ui:" prefix;
 * anything unreadable falls back to the default. Screens using this only render on the
 * client (behind the session gate), so reading storage during the first render is safe.
 */
import { useCallback, useState } from "react";

const PREFIX = "manifesto:ui:";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or blocked (private mode): the choice just won't persist.
  }
}

export function usePersistentState<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => read(key, fallback));
  const set = useCallback(
    (next: T | ((prev: T) => T)) =>
      setValue((prev) => {
        const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        write(key, v);
        return v;
      }),
    [key],
  );
  return [value, set];
}
