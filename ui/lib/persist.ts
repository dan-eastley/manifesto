"use client";
/**
 * UI state that survives navigation and reloads on this device (v1.3: every expand/collapse
 * remembers the person's choice). Stored in localStorage under a "manifesto:ui:" prefix;
 * anything unreadable falls back to the default. Screens using this only render on the
 * client (behind the session gate), so reading storage during the first render is safe.
 */
import { useCallback, useState } from "react";
import { getItem, setItem } from "./storage";

const PREFIX = "manifesto:ui:";

function read<T>(key: string, fallback: T): T {
  const raw = getItem(PREFIX + key);
  if (raw === null) return fallback;
  try {
    const v: unknown = JSON.parse(raw);
    // A value of a different shape (older build, hand-edited) falls back rather than leaking through.
    return typeof v === typeof fallback ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

// Storage full or blocked (private mode): the choice just won't persist.
const write = (key: string, value: unknown) => setItem(PREFIX + key, JSON.stringify(value));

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
