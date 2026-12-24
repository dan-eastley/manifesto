/**
 * After a deploy, a tab opened on the previous build can ask for code chunks that
 * no longer exist. "Try again" can't fix that — only a reload onto the new build
 * can — so the error boundaries reload once, automatically. The flag lasts for the
 * tab's session, so a genuinely broken build can never reload-loop (a second stale
 * error in the same tab falls back to the normal "Try again").
 */
import { getItem, setItem } from "../lib/storage";

const FLAG = "manifesto:stale-reload";
const STALE =
  /ChunkLoadError|Loading (CSS )?chunk [\w-]+ failed|Failed to fetch dynamically imported module|Importing a module script failed/i;

export function isStaleDeployError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return STALE.test(error.name) || STALE.test(error.message);
}

/** Reloads once for a stale-deploy error; returns true if a reload was started. */
export function recoverFromStaleDeploy(error: unknown, reload: () => void = () => location.reload()): boolean {
  if (!isStaleDeployError(error) || getItem(FLAG, "session")) return false;
  if (!setItem(FLAG, "1", "session")) return false; // can't remember we tried: don't risk a loop
  reload();
  return true;
}
