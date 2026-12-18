import { z } from "zod";
import {
  authorSchema,
  createNodeSchema,
  displayNameSchema,
  inviteCodeSchema,
  levelSchema,
  manifestoNameSchema,
  nodeTypeSchema,
  recordCheckinSchema,
  removeNodeSchema,
  rhythmSchema,
  timeZoneSchema,
  updateNodeSchema,
} from "../../config/validation";
import { listActivity } from "../services/activity";
import { checkinHistory, checkinHistoryDetail, hub, recordSession, sessionItems } from "../services/checkins";
import { overview } from "../services/home";
import { currentInvite, previewInvite, redeemInvite, regenerateInvite } from "../services/invites";
import { createNode, getNode, getTree, removeNode, updateNode } from "../services/nodes";
import { ensureUser, me, setDisplayName, startManifesto } from "../services/orientation";
import { renameManifesto, signalEditing, updateRhythm } from "../services/settings";
import { authedProcedure, memberProcedure, router } from "../trpc";
import { TRPCError } from "@trpc/server";
import QRCode from "qrcode";

const tzInput = z.object({ timeZone: timeZoneSchema });

export const appRouter = router({
  /** Session bootstrap; creates the user row on first sign-in. */
  me: authedProcedure.query(async ({ ctx }) => {
    const found = await me(ctx.db, ctx.userId);
    if (found.user) return found;
    const email = await ctx.email();
    if (!email) throw new TRPCError({ code: "UNAUTHORIZED" });
    await ensureUser(ctx.db, { id: ctx.userId, email });
    return me(ctx.db, ctx.userId);
  }),

  orientation: router({
    setDisplayName: authedProcedure
      .input(z.object({ displayName: displayNameSchema }))
      .mutation(({ ctx, input }) => setDisplayName(ctx.db, ctx.userId, input.displayName)),
    start: authedProcedure
      .input(z.object({ name: manifestoNameSchema.optional(), rhythm: rhythmSchema.optional() }))
      .mutation(({ ctx, input }) => startManifesto(ctx.db, ctx.userId, input)),
    preview: authedProcedure
      .input(z.object({ code: inviteCodeSchema }))
      .query(({ ctx, input }) => previewInvite(ctx.db, ctx.userId, input.code, ctx.now())),
    join: authedProcedure
      .input(z.object({ code: inviteCodeSchema }))
      .mutation(({ ctx, input }) => redeemInvite(ctx.db, ctx.userId, input.code, ctx.emit, ctx.now())),
  }),

  manifesto: router({
    overview: memberProcedure.input(tzInput).query(({ ctx, input }) => overview(ctx.scope, input.timeZone)),
    tree: memberProcedure.query(({ ctx }) => getTree(ctx.scope)),
    rename: memberProcedure
      .input(z.object({ name: manifestoNameSchema }))
      .mutation(({ ctx, input }) => renameManifesto(ctx.scope, input.name)),
    setRhythm: memberProcedure
      .input(z.object({ rhythm: rhythmSchema }))
      .mutation(({ ctx, input }) => updateRhythm(ctx.scope, input.rhythm)),
    setDisplayName: memberProcedure
      .input(z.object({ displayName: displayNameSchema }))
      .mutation(({ ctx, input }) => setDisplayName(ctx.db, ctx.userId, input.displayName)),
  }),

  node: router({
    get: memberProcedure.input(z.object({ nodeId: z.string().uuid() })).query(({ ctx, input }) => getNode(ctx.scope, input.nodeId)),
    create: memberProcedure.input(createNodeSchema).mutation(({ ctx, input }) => createNode(ctx.scope, input)),
    update: memberProcedure.input(updateNodeSchema).mutation(({ ctx, input }) => updateNode(ctx.scope, input)),
    remove: memberProcedure.input(removeNodeSchema).mutation(({ ctx, input }) => removeNode(ctx.scope, input)),
    presence: memberProcedure
      .input(z.object({ nodeId: z.string().uuid(), author: authorSchema, editing: z.boolean() }))
      .mutation(({ ctx, input }) => signalEditing(ctx.scope, input)),
  }),

  activity: router({
    list: memberProcedure
      .input(
        z.object({
          cursor: z.object({ at: z.date(), id: z.string().uuid() }).nullish(),
          author: authorSchema.nullish(),
          nodeType: nodeTypeSchema.nullish(),
        }),
      )
      .query(({ ctx, input }) => listActivity(ctx.scope, input)),
  }),

  checkin: router({
    hub: memberProcedure.input(tzInput).query(({ ctx, input }) => hub(ctx.scope, input.timeZone)),
    session: memberProcedure
      .input(z.object({ level: levelSchema, author: authorSchema }))
      .query(({ ctx, input }) => sessionItems(ctx.scope, input)),
    record: memberProcedure.input(recordCheckinSchema).mutation(({ ctx, input }) => recordSession(ctx.scope, input)),
    history: memberProcedure
      .input(z.object({ cursor: z.object({ at: z.date(), id: z.string().uuid() }).nullish() }))
      .query(({ ctx, input }) => checkinHistory(ctx.scope, input)),
    historyDetail: memberProcedure
      .input(z.object({ id: z.string().uuid() }))
      .query(({ ctx, input }) => checkinHistoryDetail(ctx.scope, input.id)),
  }),

  invite: router({
    current: memberProcedure.query(async ({ ctx }) => {
      const invite = await currentInvite(ctx.scope);
      if (!invite) return null;
      const qr = await QRCode.toDataURL(invite.code, { margin: 1, width: 240 });
      return { ...invite, qr };
    }),
    regenerate: memberProcedure.mutation(({ ctx }) => regenerateInvite(ctx.scope)),
  }),
});

export type AppRouter = typeof appRouter;
