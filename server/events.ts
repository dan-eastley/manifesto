/**
 * Event contract (§4.4). Payloads are an API — additive changes only.
 * For MVP, emitEvent fans out to the realtime channel (§4.9) and nothing else;
 * future consumers (push, digests) subscribe here with no change to callers.
 */
import type { Author, Level, MemberRef, NodeType, Rhythm } from "../config/constants";
import { log } from "./log";
import { getPublisher } from "./realtime/publisher";

type NodePayload = {
  manifestoId: string;
  nodeId: string;
  nodeType: NodeType;
  nodeName: string;
  author: Author;
  at: string;
  changes?: { fields?: string[]; cascade?: number };
};
type PresencePayload = { manifestoId: string; nodeId: string; author: Author; at: string };

export type DomainEvent =
  | { type: "node.created" | "node.updated" | "node.removed"; payload: NodePayload }
  | { type: "node.editing.started" | "node.editing.stopped"; payload: PresencePayload }
  | { type: "member.joined"; payload: { manifestoId: string; memberRef: MemberRef; displayName: string; at: string } }
  | {
      type: "checkin.recorded";
      payload: {
        manifestoId: string;
        level: Level;
        nodeId: string;
        author: Author;
        growth: number;
        weightedScore: number;
        at: string;
      };
    }
  | { type: "settings.updated"; payload: { manifestoId: string; rhythm: Rhythm; at: string } };

export type Emitter = (events: DomainEvent[]) => Promise<void>;

/**
 * What leaves our infrastructure for the realtime provider: a *signal* only.
 * Content is intimate (§9) — names, growth and scores are never sent to a third
 * party. Clients refetch authoritative data on receipt.
 */
export type RealtimeSignal = {
  type: DomainEvent["type"];
  nodeId?: string;
  author?: Author;
  at: string;
};

export function toSignal(e: DomainEvent): RealtimeSignal {
  switch (e.type) {
    case "node.created":
    case "node.updated":
    case "node.removed":
    case "node.editing.started":
    case "node.editing.stopped":
      return { type: e.type, nodeId: e.payload.nodeId, author: e.payload.author, at: e.payload.at };
    case "checkin.recorded":
      return { type: e.type, author: e.payload.author, at: e.payload.at };
    case "member.joined":
    case "settings.updated":
      return { type: e.type, at: e.payload.at };
  }
}

/** Default emitter. Never throws — realtime is advisory; correctness is backed by refetch. */
export const emitEvent: Emitter = async (events) => {
  if (events.length === 0) return;
  const byManifesto = new Map<string, RealtimeSignal[]>();
  const seen = new Set<string>();
  for (const e of events) {
    const s = toSignal(e);
    const dedupe = `${e.payload.manifestoId}:${s.type}:${s.nodeId ?? ""}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    const list = byManifesto.get(e.payload.manifestoId) ?? [];
    list.push(s);
    byManifesto.set(e.payload.manifestoId, list);
  }
  const publisher = getPublisher();
  await Promise.all(
    [...byManifesto].map(([id, signals]) =>
      publisher.publish(id, signals).catch((e: unknown) => {
        // Swallow: clients still refetch on focus. Ids and the error only — never content.
        log("warn", "realtime_publish_failed", {
          source: "server",
          manifestoId: id,
          signals: signals.length,
          message: e instanceof Error ? e.message : String(e),
        });
      }),
    ),
  );
};

/** Test helper: an emitter that records events in memory. */
export function memoryEmitter(): Emitter & { events: DomainEvent[] } {
  const events: DomainEvent[] = [];
  const fn = (async (e: DomainEvent[]) => {
    events.push(...e);
  }) as Emitter & { events: DomainEvent[] };
  fn.events = events;
  return fn;
}
