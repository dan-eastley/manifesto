/**
 * Shared Zod schemas (§9 Validation): the client validates for UX, the server
 * authoritatively. Isomorphic — no server imports.
 */
import { z } from "zod";
import { AUTHORS, LEVELS, MEMBER_REFS, NODE_TYPES, OWNERSHIP, RHYTHMS } from "./constants";

export const LIMITS = { name: 80, text: 2000, displayName: 40, manifestoName: 50 } as const;

export const authorSchema = z.enum(AUTHORS);
export const memberRefSchema = z.enum(MEMBER_REFS);
export const nodeTypeSchema = z.enum(NODE_TYPES);
export const ownershipSchema = z.enum(OWNERSHIP);
export const rhythmSchema = z.enum(RHYTHMS);
export const levelSchema = z.enum(LEVELS);
export const timeZoneSchema = z.string().min(1).max(64);

const trimmed = (max: number) => z.string().trim().max(max);

export const nodeNameSchema = trimmed(LIMITS.name).min(1);
export const nodeTextSchema = trimmed(LIMITS.text);

export const nodeFieldsSchema = z.object({
  name: nodeNameSchema,
  statement: nodeTextSchema.default(""),
  /** Deprecated (v1.2): folded into `statement` by the service. */
  implication: nodeTextSchema.default(""),
  rationale: nodeTextSchema.default(""),
  ownership: ownershipSchema,
  ownerRef: memberRefSchema.nullable().default(null),
  horizonValue: z.number().int().positive(),
});

export const createNodeSchema = nodeFieldsSchema.extend({
  author: authorSchema,
  type: nodeTypeSchema,
  parentId: z.string().uuid().nullable(),
});

/**
 * Only the fields the person changed — enables field-level last-write-wins (§4.9).
 * Spelled out rather than `nodeFieldsSchema.partial()`: zod 4 keeps `.default()`s
 * under `.partial()`, which would fill unsent fields ("" / null) and overwrite them.
 */
export const nodePatchSchema = z.object({
  name: nodeNameSchema.optional(),
  statement: nodeTextSchema.optional(),
  rationale: nodeTextSchema.optional(),
  ownership: ownershipSchema.optional(),
  ownerRef: memberRefSchema.nullable().optional(),
  horizonValue: z.number().int().positive().optional(),
});

export const updateNodeSchema = z.object({
  author: authorSchema,
  nodeId: z.string().uuid(),
  patch: nodePatchSchema,
});

export const removeNodeSchema = z.object({ author: authorSchema, nodeId: z.string().uuid() });

export const checkinEntrySchema = z.object({
  nodeId: z.string().uuid(),
  growth: z.number().int().min(-2).max(2),
  answers: z.record(z.string().max(40), z.string().max(40)).optional(),
});

export const recordCheckinSchema = z.object({
  author: authorSchema,
  level: levelSchema,
  timeZone: timeZoneSchema,
  entries: z.array(checkinEntrySchema).min(1).max(200),
});

export const displayNameSchema = trimmed(LIMITS.displayName).min(1);
export const manifestoNameSchema = trimmed(LIMITS.manifestoName);
export const inviteCodeSchema = z
  .string()
  .max(20)
  .transform((s) => s.toUpperCase().replace(/[^0-9A-Z]/g, ""));
