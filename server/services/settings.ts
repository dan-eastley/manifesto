/** Settings (B12) and presence (§4.9). */
import { and, eq, isNull } from "drizzle-orm";
import type { Author, Rhythm } from "../../config/constants";
import { manifestoSettings, manifestos, nodes } from "../../db/schema";
import { fail } from "../errors";
import { assertAuthor, type Scope } from "./scope";

/** One cadence for the whole manifesto; forward-only by construction (due is never pre-scheduled). */
export async function updateRhythm(scope: Scope, rhythm: Rhythm) {
  const now = scope.now();
  await scope.db
    .update(manifestoSettings)
    .set({ rhythm, updatedAt: now })
    .where(eq(manifestoSettings.manifestoId, scope.manifestoId));
  await scope.emit([{ type: "settings.updated", payload: { manifestoId: scope.manifestoId, rhythm, at: now.toISOString() } }]);
}

export async function renameManifesto(scope: Scope, name: string) {
  await scope.db
    .update(manifestos)
    .set({ name: name.trim() || null })
    .where(eq(manifestos.id, scope.manifestoId));
}

/** Advisory presence: "{Name} is tending this Path right now." Never locks. */
export async function signalEditing(scope: Scope, input: { nodeId: string; author: Author; editing: boolean }) {
  const author = assertAuthor(scope, input.author);
  const [n] = await scope.db
    .select({ id: nodes.id })
    .from(nodes)
    .where(and(eq(nodes.id, input.nodeId), eq(nodes.manifestoId, scope.manifestoId), isNull(nodes.removedAt)));
  if (!n) fail("NOT_FOUND");
  await scope.emit([
    {
      type: input.editing ? "node.editing.started" : "node.editing.stopped",
      payload: { manifestoId: scope.manifestoId, nodeId: input.nodeId, author, at: scope.now().toISOString() },
    },
  ]);
}
