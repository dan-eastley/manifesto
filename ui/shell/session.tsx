"use client";
/**
 * Session context: who's signed in, their manifesto, and the active author —
 * decoupled from login (§2.4): one shared workspace, "You're here as…".
 */
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { PRESENCE_TIMEOUT_MS, type Author, type MemberRef } from "@/config/constants";
import type { MemberLite } from "../lib/copy";
import { getItem, setItem } from "../lib/storage";

export type Membership = {
  manifestoId: string;
  memberRef: MemberRef;
  manifestoName: string | null;
  rhythm: "gentle" | "steady" | "active";
  members: MemberLite[];
};

type Presence = Record<string, { author: Author; at: number }>;

type SessionValue = {
  userId: string;
  email: string;
  displayName: string;
  membership: Membership;
  members: MemberLite[];
  paired: boolean;
  me: MemberRef;
  activeAuthor: Author;
  setActiveAuthor: (a: Author) => void;
};

const Ctx = createContext<SessionValue | null>(null);
/**
 * Presence lives in its own context: it changes on every partner keystroke
 * heartbeat, and only node detail reads it — the rest of the app shouldn't re-render.
 */
const PresenceCtx = createContext<Presence>({});

/** Who (other than you) is editing this node right now, if anyone. Advisory only. */
export function usePresence(nodeId: string | undefined) {
  const p = useContext(PresenceCtx);
  return nodeId ? p[nodeId] : undefined;
}

export function useSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession outside SessionProvider");
  return v;
}

const storageKey = (m: Membership, userId: string) => `manifesto:author:${m.manifestoId}:${userId}`;

export function SessionProvider({
  user,
  membership,
  children,
}: {
  user: { id: string; email: string; displayName: string | null };
  membership: Membership;
  children: React.ReactNode;
}) {
  const paired = membership.members.length >= 2;
  const [stored, setStored] = useState<Author | null>(null);
  useEffect(() => {
    const v = getItem(storageKey(membership, user.id)) as Author | null;
    setStored(v);
  }, [membership, user.id]);

  // Solo: the author is always you. Paired: what you chose last on this device, else you.
  const activeAuthor: Author = !paired
    ? membership.memberRef
    : stored && (stored === "together" || membership.members.some((m) => m.memberRef === stored))
      ? stored
      : membership.memberRef;

  const setActiveAuthor = useCallback(
    (a: Author) => {
      setItem(storageKey(membership, user.id), a);
      setStored(a);
    },
    [membership, user.id],
  );

  const presence = useRealtime(membership.manifestoId, activeAuthor);

  const value = useMemo<SessionValue>(
    () => ({
      userId: user.id,
      email: user.email,
      displayName: user.displayName ?? "",
      membership,
      members: membership.members,
      paired,
      me: membership.memberRef,
      activeAuthor,
      setActiveAuthor,
    }),
    [user, membership, paired, activeAuthor, setActiveAuthor],
  );
  return (
    <Ctx.Provider value={value}>
      <PresenceCtx.Provider value={presence}>{children}</PresenceCtx.Provider>
    </Ctx.Provider>
  );
}

type Signal = { type: string; nodeId?: string; author?: Author; at: string };

/**
 * Which tRPC namespaces a change signal can affect, so a partner's edit refetches
 * what it touched rather than every cached query. Unknown signals refetch all.
 */
const CONTENT = ["manifesto", "node", "activity", "checkin"];
const AFFECTS: Record<string, string[]> = {
  "node.created": CONTENT,
  "node.updated": CONTENT,
  "node.removed": CONTENT,
  "checkin.recorded": CONTENT,
  "settings.updated": ["me", "manifesto", "checkin"],
};

/** tRPC query keys start with the procedure path, e.g. [["manifesto", "tree"], {...}]. */
const namespaceOf = (key: readonly unknown[]) => (Array.isArray(key[0]) ? String(key[0][0]) : undefined);

/**
 * Realtime (§4.9): subscribe to the manifesto's private channel; a change signal
 * invalidates queries (authoritative data is always refetched — the signal carries
 * no content). Presence is advisory and auto-expires.
 */
function useRealtime(manifestoId: string, activeAuthor: Author): Presence {
  const qc = useQueryClient();
  const [presence, setPresence] = useState<Presence>({});
  const authorRef = useRef(activeAuthor);
  authorRef.current = activeAuthor;

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
    const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
    if (!key || !cluster) return;
    let disposed = false;
    let cleanup = () => {};
    void import("pusher-js").then(({ default: Pusher }) => {
      if (disposed) return;
      const pusher = new Pusher(key, { cluster, channelAuthorization: { endpoint: "/api/realtime/auth", transport: "ajax" } });
      const channel = pusher.subscribe(`private-manifesto-${manifestoId}`);
      let timer: ReturnType<typeof setTimeout> | null = null;
      let pending: Set<string> | "all" = new Set();
      const flush = () => {
        const scope = pending;
        pending = new Set();
        if (scope === "all") void qc.invalidateQueries();
        else void qc.invalidateQueries({ predicate: (q) => scope.has(namespaceOf(q.queryKey) ?? "") });
      };
      channel.bind("signal", ({ signals }: { signals: Signal[] }) => {
        for (const s of signals) {
          if (s.type === "node.editing.started" && s.nodeId && s.author) {
            if (s.author !== authorRef.current) setPresence((p) => ({ ...p, [s.nodeId!]: { author: s.author!, at: Date.now() } }));
          } else if (s.type === "node.editing.stopped" && s.nodeId) {
            setPresence((p) => {
              const { [s.nodeId!]: _, ...rest } = p;
              return rest;
            });
          } else {
            const scope = AFFECTS[s.type];
            if (!scope) pending = "all";
            else if (pending !== "all") {
              const into = pending;
              scope.forEach((n) => into.add(n));
            }
          }
        }
        if (pending === "all" || pending.size) {
          if (timer) clearTimeout(timer);
          timer = setTimeout(flush, 150); // coalesce bursts
        }
      });
      // (Re)connected: signals may have been missed while offline, so refetch everything.
      pusher.connection.bind("connected", () => void qc.invalidateQueries());
      cleanup = () => {
        if (timer) clearTimeout(timer);
        pusher.unsubscribe(`private-manifesto-${manifestoId}`);
        pusher.disconnect();
      };
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [manifestoId, qc]);

  // Expire stale presence (missed "stopped" signals).
  useEffect(() => {
    const id = setInterval(() => {
      setPresence((p) => {
        const now = Date.now();
        const next = Object.fromEntries(Object.entries(p).filter(([, v]) => now - v.at < PRESENCE_TIMEOUT_MS));
        return Object.keys(next).length === Object.keys(p).length ? p : next;
      });
    }, 10_000);
    return () => clearInterval(id);
  }, []);

  return presence;
}
