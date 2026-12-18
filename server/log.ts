/**
 * Structured logging for Vercel Logs. One JSON object per line: Vercel shows the
 * level from the console method and makes the fields searchable. Never log
 * secrets, tokens or the content people write — only ids, codes and messages.
 */
type Level = "info" | "warn" | "error";
export type LogFields = Record<string, string | number | boolean | null | undefined>;

export function log(level: Level, event: string, fields: LogFields = {}) {
  const line = JSON.stringify({ level, event, ...fields, at: new Date().toISOString() });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}
