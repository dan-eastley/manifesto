/**
 * SIT: Pusher private-channel auth (app/api/realtime/auth). Only a member of a
 * manifesto may subscribe to that manifesto's channel.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Db } from "../../db/client";
import { channelFor, setPublisher } from "../../server/realtime/publisher";
import { findMembership } from "../../server/services/scope";
import { makePair, makeUser, testDb } from "../helpers/db";

const state = vi.hoisted(() => ({ userId: null as string | null, db: undefined as unknown }));
vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId: state.userId }) }));
vi.mock("@/db/client", () => ({ getDb: () => state.db }));

const { POST } = await import("../../app/api/realtime/auth/route");

let db: Db;
let mine: string;
let theirs: string;
let one: string;
let outsider: string;

beforeAll(async () => {
  db = await testDb();
  state.db = db;
  const a = await makePair(db);
  const b = await makePair(db);
  one = a.one;
  outsider = await makeUser(db, "Outsider");
  mine = channelFor((await findMembership(db, a.one))!.manifestoId);
  theirs = channelFor((await findMembership(db, b.one))!.manifestoId);
  setPublisher({ publish: async () => {}, authorize: (socket, channel) => ({ auth: `signed:${socket}:${channel}` }) });
});

async function subscribe(userId: string | null, channel: string, socketId = "123.456") {
  state.userId = userId;
  const body = new URLSearchParams({ socket_id: socketId, channel_name: channel }).toString();
  return POST(new Request("http://localhost/api/realtime/auth", { method: "POST", body }));
}

describe("realtime channel auth", () => {
  it("signed out → 401", async () => {
    expect((await subscribe(null, mine)).status).toBe(401);
  });

  it("a member may subscribe to their own manifesto's channel", async () => {
    const res = await subscribe(one, mine);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ auth: `signed:123.456:${mine}` });
  });

  it("a member may not subscribe to another couple's channel", async () => {
    expect((await subscribe(one, theirs)).status).toBe(403);
  });

  it("a signed-in user with no manifesto is refused", async () => {
    expect((await subscribe(outsider, mine)).status).toBe(403);
  });

  it("a missing socket id is refused", async () => {
    expect((await subscribe(one, mine, "")).status).toBe(403);
  });
});
