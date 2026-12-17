/**
 * Trace (§2.5): every add / update / remove writes a record with name & type
 * snapshots so the story survives removal. Also members joining and check-ins
 * completed (B11, UC-16).
 */
import { and, desc, eq, lt, or, type SQL } from "drizzle-orm";
import { ACTIVITY_PAGE_SIZE, type ActivityAction, type Author, type NodeType } from "../../config/constants";
import type { Db } from "../../db/client";
import { activity, type ActivityChanges, type ActivityRow } from "../../db/schema";
import type { Scope } from "./scope";

export type ActivityInsert = {
  manifestoId: string;
  nodeId?: string | null;
  nodeType?: NodeType | null;
  nodeName?: string | null;
  action: ActivityRow["action"];
  author: Author;
  changes?: ActivityChanges;
  createdAt: Date;
};

export async function recordActivity(db: Db, row: ActivityInsert) {
  await db.insert(activity).values(row);
}

export type ActivityItem = {
  id: string;
  nodeId: string | null;
  nodeType: NodeType | null;
  nodeName: string | null;
  action: ActivityRow["action"];
  author: Author;
  changes: ActivityChanges | null;
  at: Date;
};

const toItem = (r: ActivityRow): ActivityItem => ({
  id: r.id,
  nodeId: r.nodeId,
  nodeType: r.nodeType,
  nodeName: r.nodeName,
  action: r.action,
  author: r.author,
  changes: r.changes ?? null,
  at: r.createdAt,
});

/** Keyset-paginated story, newest first. Optional filter by person, layer and/or action. */
export async function listActivity(
  scope: Scope,
  input: {
    cursor?: { at: Date; id: string } | null;
    author?: Author | null;
    nodeType?: NodeType | null;
    action?: ActivityAction | null;
    limit?: number;
  },
) {
  const limit = Math.min(input.limit ?? ACTIVITY_PAGE_SIZE, 50);
  const where: SQL[] = [eq(activity.manifestoId, scope.manifestoId)];
  if (input.author) where.push(eq(activity.author, input.author));
  if (input.nodeType) where.push(eq(activity.nodeType, input.nodeType));
  if (input.action) where.push(eq(activity.action, input.action));
  if (input.cursor) {
    const c = input.cursor;
    where.push(or(lt(activity.createdAt, c.at), and(eq(activity.createdAt, c.at), lt(activity.id, c.id)))!);
  }
  const rows = await scope.db
    .select()
    .from(activity)
    .where(and(...where))
    .orderBy(desc(activity.createdAt), desc(activity.id))
    .limit(limit + 1);
  const items = rows.slice(0, limit).map(toItem);
  const last = items[items.length - 1];
  return { items, nextCursor: rows.length > limit && last ? { at: last.at, id: last.id } : null };
}

export async function nodeHistory(scope: Scope, nodeId: string, limit = 20) {
  const rows = await scope.db
    .select()
    .from(activity)
    .where(and(eq(activity.manifestoId, scope.manifestoId), eq(activity.nodeId, nodeId)))
    .orderBy(desc(activity.createdAt), desc(activity.id))
    .limit(limit);
  return rows.map(toItem);
}
