/**
 * Thin realtime adapter (§4.9; Appendix F #1 — swappable by design).
 * Default provider: Pusher Channels (see DECISIONS.md). Without credentials the
 * no-op publisher is used and sync falls back to refetch-on-focus/pull-to-refresh.
 */
import Pusher from "pusher";
import { realtimeServerConfig } from "../../config/env";
import type { RealtimeSignal } from "../events";

export interface Publisher {
  publish(manifestoId: string, signals: RealtimeSignal[]): Promise<void>;
  /** Authorise a client's subscription to a private channel. */
  authorize?(socketId: string, channel: string): unknown;
}

export const channelFor = (manifestoId: string) => `private-manifesto-${manifestoId}`;
export const SIGNAL_EVENT = "signal";

const PUBLISH_TIMEOUT_MS = 2_000;

const noop: Publisher = { publish: async () => {} };

let publisher: Publisher | undefined;

export function getPublisher(): Publisher {
  if (publisher) return publisher;
  const cfg = realtimeServerConfig();
  if (!cfg) return (publisher = noop);
  // Publishing runs after the commit, before the response: a stalled provider must not hold up every save.
  const pusher = new Pusher({ ...cfg, useTLS: true, timeout: PUBLISH_TIMEOUT_MS });
  publisher = {
    publish: async (manifestoId, signals) => {
      await pusher.trigger(channelFor(manifestoId), SIGNAL_EVENT, { signals });
    },
    authorize: (socketId, channel) => pusher.authorizeChannel(socketId, channel),
  };
  return publisher;
}

/** For tests. */
export function setPublisher(p: Publisher | undefined) {
  publisher = p;
}
