"use client";
/**
 * Sends front-end errors to /api/log so they land in Vercel Logs next to the
 * server's: uncaught errors, unhandled promise rejections, console.error calls
 * and React render errors (reportError, used by the error boundaries).
 * Batched, de-duplicated and capped per page load so a loop can't flood the logs.
 */
type Kind = "error" | "unhandledrejection" | "console" | "render";
type Entry = { kind: Kind; message: string; stack?: string; digest?: string; path?: string; release?: string };

const ENDPOINT = "/api/log";
const MAX_PER_LOAD = 25;
/**
 * Trimmed to the server's caps (app/api/log) before sending, and batched small
 * enough that a full batch stays under its 32 kB body limit — otherwise a burst
 * of long stacks is refused whole, exactly when the reports matter most.
 */
const CAP = { message: 1000, stack: 4000, path: 300 };
const BATCH = 5;
const release = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7);

const queue: Entry[] = [];
let sent = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
const seen = new Set<string>();

function describe(value: unknown): { message: string; stack?: string } {
  if (value instanceof Error) return { message: `${value.name}: ${value.message}`, stack: value.stack };
  if (typeof value === "string") return { message: value };
  try {
    return { message: JSON.stringify(value) ?? String(value) };
  } catch {
    return { message: String(value) };
  }
}

function flush() {
  timer = null;
  if (!queue.length) return;
  const body = JSON.stringify({ entries: queue.splice(0, BATCH) });
  const blob = new Blob([body], { type: "application/json" });
  if (!(navigator.sendBeacon?.(ENDPOINT, blob) ?? false)) {
    void fetch(ENDPOINT, { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  }
  if (queue.length) timer = setTimeout(flush, 1000);
}

export function reportError(kind: Kind, value: unknown, extra: { digest?: string } = {}) {
  if (typeof window === "undefined" || sent >= MAX_PER_LOAD) return;
  const { message, stack } = describe(value);
  const key = `${kind}|${message}`;
  if (seen.has(key)) return;
  seen.add(key);
  sent++;
  queue.push({
    kind,
    message: message.slice(0, CAP.message),
    stack: stack?.slice(0, CAP.stack),
    digest: extra.digest?.slice(0, 100),
    path: location.pathname.slice(0, CAP.path),
    release,
  });
  timer ??= setTimeout(flush, 500);
}

let installed = false;

/** Installs the global listeners once per page load. */
export function installErrorReporting() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("error", (e) => reportError("error", e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => reportError("unhandledrejection", e.reason));
  window.addEventListener("pagehide", flush);
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    original(...args);
    const first = args.find((a) => a instanceof Error) ?? args.map((a) => (typeof a === "string" ? a : describe(a).message)).join(" ");
    reportError("console", first);
  };
}
