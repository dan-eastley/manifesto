/**
 * Horizons → Paths → Roots (backend: strategy → principle → guardrail).
 * The service layer is the ONLY code that mutates data (§4.2). Invariants (§4.5):
 *  - Horizon has no parent; a Path's parent is a Horizon; a Root's parent is a Path.
 *  - Time unit fixed by type; only the value is editable (within the layer's range).
 *  - individual ⇒ owner is a member (semantic only — never gates edits); shared ⇒ no owner.
 *  - author is a member, or `together`.
 *  - Remove is a soft delete; children are soft-removed in the same transaction and
 *    traced as one warm event (§4.10).
 */
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { LAYERS, type Author, type MemberRef, type NodeType, type Ownership } from "../../config/constants";
import type { Db } from "../../db/client";
import { nodes, type Node } from "../../db/schema";
import { fail } from "../errors";
import type { DomainEvent } from "../events";
import { nodeHistory, recordActivity } from "./activity";
import { assertAuthor, memberByRef, type Scope } from "./scope";

type EditableField = "name" | "statement" | "rationale" | "ownership" | "ownerRef" | "horizonValue";

export type NodeFields = {
  name: string;
  statement: string;
  /** Deprecated (v1.2): folded into `statement` on write. Kept so older clients still work. */
  implication?: string;
  rationale: string;
  ownership: Ownership;
  ownerRef: MemberRef | null;
  horizonValue: number;
};

export type NodeView = Omit<Node, "ownerId"> & { ownerRef: MemberRef | null };

/**
 * Blueprint v1.2 merges "What we mean" and "What it means for us" into one bulleted field,
 * `statement` (newline-separated lines). Older rows still hold text in the `implication`
 * column; it is folded in on read and persisted on the next edit of `statement` — no bulk
 * data migration, and the column is kept (DECISIONS.md D-v1.2-2).
 */
export function foldImplication(statement: string, implication: string | null | undefined): string {
  const extra = (implication ?? "").trim();
  if (!extra) return statement;
  return [statement.trim(), extra].filter(Boolean).join("\n");
}

export function toView(scope: Pick<Scope, "members">, n: Node): NodeView {
  const { ownerId, ...rest } = n;
  return {
    ...rest,
    statement: foldImplication(rest.statement, rest.implication),
    implication: "",
    ownerRef: scope.members.find((m) => m.id === ownerId)?.memberRef ?? null,
  };
}

function assertValue(type: NodeType, value: number) {
  const { min, max } = LAYERS[type];
  if (!Number.isInteger(value) || value < min || value > max) fail("INVALID_INPUT", `horizon value must be ${min}..${max}`);
}

function resolveOwner(scope: Scope, ownership: Ownership, ownerRef: MemberRef | null): string | null {
  if (ownership === "shared") return null;
  if (!ownerRef) return fail("INVALID_OWNER");
  const m = memberByRef(scope, ownerRef);
  if (!m) return fail("INVALID_OWNER");
  return m.id;
}

async function liveNode(db: Db, manifestoId: string, id: string) {
  const [n] = await db
    .select()
    .from(nodes)
    .where(and(eq(nodes.id, id), eq(nodes.manifestoId, manifestoId), isNull(nodes.removedAt)));
  return n ?? null;
}

function nodeEvent(
  type: "node.created" | "node.updated" | "node.removed",
  n: Node,
  author: Author,
  at: Date,
  changes?: { fields?: string[]; cascade?: number },
): DomainEvent {
  return {
    type,
    payload: { manifestoId: n.manifestoId, nodeId: n.id, nodeType: n.type, nodeName: n.name, author, at: at.toISOString(), changes },
  };
}

export async function createNode(
  scope: Scope,
  input: NodeFields & { author: Author; type: NodeType; parentId: string | null },
): Promise<NodeView> {
  const author = assertAuthor(scope, input.author);
  const layer = LAYERS[input.type];
  if (layer.parent === null) {
    if (input.parentId) fail("INVALID_PARENT", "A Horizon has no parent");
  } else {
    if (!input.parentId) fail("INVALID_PARENT", "Parent required");
    const parent = await liveNode(scope.db, scope.manifestoId, input.parentId!);
    if (!parent || parent.type !== layer.parent) fail("INVALID_PARENT");
  }
  assertValue(input.type, input.horizonValue);
  const ownerId = resolveOwner(scope, input.ownership, input.ownerRef);
  const now = scope.now();

  const events: DomainEvent[] = [];
  const created = await scope.db.transaction(async (tx) => {
    const [n] = await tx
      .insert(nodes)
      .values({
        manifestoId: scope.manifestoId,
        type: input.type,
        parentId: input.parentId,
        name: input.name,
        statement: foldImplication(input.statement, input.implication),
        implication: "",
        rationale: input.rationale,
        ownership: input.ownership,
        ownerId,
        horizonValue: input.horizonValue,
        horizonUnit: layer.unit, // fixed by type
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    if (!n) return fail("NOT_FOUND");
    await recordActivity(tx, {
      manifestoId: scope.manifestoId,
      nodeId: n.id,
      nodeType: n.type,
      nodeName: n.name,
      action: "created",
      author,
      createdAt: now,
    });
    events.push(nodeEvent("node.created", n, author, now));
    return n;
  });
  await scope.emit(events);
  return toView(scope, created);
}

/**
 * Field-level last-write-wins (§4.9): only the fields the person actually changed
 * are written, so two partners editing different fields both keep their edits.
 */
export async function updateNode(scope: Scope, input: { author: Author; nodeId: string; patch: Partial<NodeFields> }): Promise<NodeView> {
  const author = assertAuthor(scope, input.author);
  const now = scope.now();
  const events: DomainEvent[] = [];
  const updated = await scope.db.transaction(async (tx) => {
    const current = await liveNode(tx, scope.manifestoId, input.nodeId);
    if (!current) return fail("NOT_FOUND");
    const view = toView(scope, current);
    const p = input.patch;
    const set: Partial<typeof nodes.$inferInsert> = {};
    const changed: EditableField[] = [];

    for (const f of ["name", "statement", "rationale"] as const) {
      if (p[f] !== undefined && p[f] !== view[f]) {
        set[f] = p[f];
        changed.push(f);
      }
    }
    // Writing the merged field retires any legacy implication text (it now lives in statement).
    if (set.statement !== undefined && current.implication) set.implication = "";
    if (p.horizonValue !== undefined && p.horizonValue !== current.horizonValue) {
      assertValue(current.type, p.horizonValue);
      set.horizonValue = p.horizonValue;
      changed.push("horizonValue");
    }
    if (p.ownership !== undefined || p.ownerRef !== undefined) {
      const ownership = p.ownership ?? current.ownership;
      const ownerRef = ownership === "shared" ? null : p.ownerRef !== undefined ? p.ownerRef : view.ownerRef;
      const ownerId = resolveOwner(scope, ownership, ownerRef);
      if (ownership !== current.ownership || ownerId !== current.ownerId) {
        set.ownership = ownership;
        set.ownerId = ownerId;
        changed.push("ownership");
      }
    }
    if (changed.length === 0) return current;

    set.updatedAt = now;
    const [n] = await tx.update(nodes).set(set).where(eq(nodes.id, current.id)).returning();
    if (!n) return fail("NOT_FOUND");
    await recordActivity(tx, {
      manifestoId: scope.manifestoId,
      nodeId: n.id,
      nodeType: n.type,
      nodeName: n.name,
      action: "updated",
      author,
      changes: { fields: changed },
      createdAt: now,
    });
    events.push(nodeEvent("node.updated", n, author, now, { fields: changed }));
    return n;
  });
  await scope.emit(events);
  return toView(scope, updated);
}

/** Live descendants of a node (Paths and Roots beneath it). */
async function liveDescendants(db: Db, manifestoId: string, id: string): Promise<string[]> {
  const out: string[] = [];
  let frontier = [id];
  while (frontier.length) {
    const children = await db
      .select({ id: nodes.id })
      .from(nodes)
      .where(and(eq(nodes.manifestoId, manifestoId), inArray(nodes.parentId, frontier), isNull(nodes.removedAt)));
    frontier = children.map((c) => c.id);
    out.push(...frontier);
  }
  return out;
}

export async function countLiveDescendants(scope: Scope, nodeId: string) {
  return (await liveDescendants(scope.db, scope.manifestoId, nodeId)).length;
}

export async function removeNode(scope: Scope, input: { author: Author; nodeId: string }) {
  const author = assertAuthor(scope, input.author);
  const now = scope.now();
  const events: DomainEvent[] = [];
  const result = await scope.db.transaction(async (tx) => {
    const current = await liveNode(tx, scope.manifestoId, input.nodeId);
    if (!current) return fail("NOT_FOUND");
    const descendants = await liveDescendants(tx, scope.manifestoId, current.id);
    await tx
      .update(nodes)
      .set({ removedAt: now })
      .where(and(inArray(nodes.id, [current.id, ...descendants]), isNull(nodes.removedAt)));
    const changes = descendants.length ? { cascade: descendants.length } : undefined;
    await recordActivity(tx, {
      manifestoId: scope.manifestoId,
      nodeId: current.id,
      nodeType: current.type,
      nodeName: current.name,
      action: "removed",
      author,
      changes,
      createdAt: now,
    });
    events.push(nodeEvent("node.removed", current, author, now, changes));
    return { removed: 1 + descendants.length };
  });
  await scope.emit(events);
  return result;
}

export async function listLiveNodes(scope: Scope, type?: NodeType) {
  const where = [eq(nodes.manifestoId, scope.manifestoId), isNull(nodes.removedAt)];
  if (type) where.push(eq(nodes.type, type));
  const rows = await scope.db
    .select()
    .from(nodes)
    .where(and(...where))
    .orderBy(asc(nodes.createdAt), asc(nodes.id));
  return rows.map((n) => toView(scope, n));
}

export type TreeNode = NodeView & { children: TreeNode[] };

/** The whole live manifesto as a Horizon → Path → Root tree. */
export async function getTree(scope: Scope): Promise<TreeNode[]> {
  const all = await listLiveNodes(scope);
  const byParent = new Map<string | null, TreeNode[]>();
  for (const n of all) {
    const list = byParent.get(n.parentId) ?? [];
    list.push({ ...n, children: [] });
    byParent.set(n.parentId, list);
  }
  const attach = (list: TreeNode[]): TreeNode[] => list.map((n) => ({ ...n, children: attach(byParent.get(n.id) ?? []) }));
  return attach((byParent.get(null) ?? []).filter((n) => n.type === "strategy"));
}

export async function getNode(scope: Scope, nodeId: string) {
  const n = await liveNode(scope.db, scope.manifestoId, nodeId);
  if (!n) return fail("NOT_FOUND");
  const [children, history, parent, descendantCount] = await Promise.all([
    scope.db
      .select()
      .from(nodes)
      .where(and(eq(nodes.parentId, n.id), isNull(nodes.removedAt)))
      .orderBy(asc(nodes.createdAt)),
    nodeHistory(scope, n.id),
    n.parentId ? liveNode(scope.db, scope.manifestoId, n.parentId) : Promise.resolve(null),
    countLiveDescendants(scope, n.id),
  ]);
  return {
    node: toView(scope, n),
    parent: parent ? { id: parent.id, name: parent.name, type: parent.type } : null,
    children: children.map((c) => toView(scope, c)),
    descendantCount,
    history,
  };
}

export async function layerCounts(scope: Scope) {
  const all = await listLiveNodes(scope);
  const count = (t: NodeType) => all.filter((n) => n.type === t).length;
  return {
    strategy: count("strategy"),
    principle: count("principle"),
    guardrail: count("guardrail"),
    together: all.filter((n) => n.ownership === "shared").length,
    personal: all.filter((n) => n.ownership === "individual").length,
  };
}
