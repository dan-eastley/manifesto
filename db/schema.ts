/**
 * Data model — Blueprint v1.1 §5. Schema-as-code (Drizzle → Neon Postgres).
 * Deviations from §5 are additive and recorded in DECISIONS.md:
 *  - users.id is text (Clerk ids are "user_…", not uuids).
 *  - activity.action adds `joined` and `checked_in` (the Activity story shows both — B11, UC-16).
 *  - activity gains `changes` jsonb (field names / cascade count; never content) for "{A} updated 'Why it…'".
 *  - invites table (§7 pairing needs persisted, single-use, expiring tokens).
 *  - checkins unique per (node, level, author, period) — a re-check-in in the same period replaces the earlier one.
 *  - manifesto_members unique per user — one Manifesto per person, race-proof.
 */
import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { ACTIVITY_ACTIONS, AUTHORS, HORIZON_UNITS, LEVELS, MEMBER_REFS, NODE_TYPES, OWNERSHIP, RHYTHMS } from "../config/constants";

export const nodeType = pgEnum("node_type", NODE_TYPES);
export const horizonUnit = pgEnum("horizon_unit", HORIZON_UNITS);
export const ownership = pgEnum("ownership", OWNERSHIP);
export const memberRef = pgEnum("member_ref", MEMBER_REFS);
export const author = pgEnum("author", AUTHORS);
export const rhythm = pgEnum("rhythm", RHYTHMS);
export const level = pgEnum("checkin_level", LEVELS);
export const activityAction = pgEnum("activity_action", ACTIVITY_ACTIONS);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: text("id").primaryKey(), // Clerk user id
  email: text("email").notNull(),
  displayName: text("display_name"),
  createdAt: createdAt(),
});

export const manifestos = pgTable("manifestos", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  createdAt: createdAt(),
});

/** Equality: no role field. member_ref is a neutral anchor, not a rank. */
export const manifestoMembers = pgTable(
  "manifesto_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    manifestoId: uuid("manifesto_id")
      .notNull()
      .references(() => manifestos.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    memberRef: memberRef("member_ref").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("manifesto_members_manifesto_user_uq").on(t.manifestoId, t.userId),
    uniqueIndex("manifesto_members_manifesto_ref_uq").on(t.manifestoId, t.memberRef),
    // One Manifesto per person (MVP, §7) — enforced by the database, not just the service check.
    uniqueIndex("manifesto_members_user_uq").on(t.userId),
  ],
);

export const manifestoSettings = pgTable("manifesto_settings", {
  manifestoId: uuid("manifesto_id")
    .primaryKey()
    .references(() => manifestos.id, { onDelete: "cascade" }),
  rhythm: rhythm("rhythm").notNull().default("steady"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const nodes = pgTable(
  "nodes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    manifestoId: uuid("manifesto_id")
      .notNull()
      .references(() => manifestos.id, { onDelete: "cascade" }),
    type: nodeType("type").notNull(),
    parentId: uuid("parent_id"),
    name: text("name").notNull(),
    statement: text("statement").notNull().default(""),
    rationale: text("rationale").notNull().default(""),
    ownership: ownership("ownership").notNull().default("shared"),
    ownerId: uuid("owner_id").references(() => manifestoMembers.id, { onDelete: "set null" }),
    horizonValue: integer("horizon_value").notNull(),
    horizonUnit: horizonUnit("horizon_unit").notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    removedAt: timestamp("removed_at", { withTimezone: true }),
  },
  (t) => [
    index("nodes_manifesto_type_live_idx")
      .on(t.manifestoId, t.type)
      .where(sql`${t.removedAt} is null`),
    index("nodes_parent_idx").on(t.parentId),
    foreignKey({ columns: [t.parentId], foreignColumns: [t.id], name: "nodes_parent_fk" }).onDelete("cascade"),
    check("nodes_horizon_value_positive", sql`${t.horizonValue} > 0`),
  ],
);

export const activity = pgTable(
  "activity",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    manifestoId: uuid("manifesto_id")
      .notNull()
      .references(() => manifestos.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id").references(() => nodes.id, { onDelete: "set null" }),
    nodeType: nodeType("node_type"), // snapshot
    nodeName: text("node_name"), // snapshot — survives removal
    action: activityAction("action").notNull(),
    author: author("author").notNull(),
    changes: jsonb("changes").$type<ActivityChanges>(),
    createdAt: createdAt(),
  },
  (t) => [index("activity_manifesto_created_idx").on(t.manifestoId, t.createdAt), index("activity_node_idx").on(t.nodeId)],
);

export type ActivityChanges = {
  fields?: string[];
  cascade?: number;
  level?: (typeof LEVELS)[number];
  count?: number;
};

export const checkins = pgTable(
  "checkins",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    manifestoId: uuid("manifesto_id")
      .notNull()
      .references(() => manifestos.id, { onDelete: "cascade" }),
    level: level("level").notNull(),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => nodes.id, { onDelete: "cascade" }),
    author: author("author").notNull(),
    growth: smallint("growth").notNull(),
    weightedScore: smallint("weighted_score").notNull(),
    answers: jsonb("answers").$type<Record<string, string>>(), // option keys only — never free text
    periodStart: date("period_start", { mode: "string" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("checkins_node_level_author_period_uq").on(t.nodeId, t.level, t.author, t.periodStart),
    index("checkins_manifesto_level_created_idx").on(t.manifestoId, t.level, t.createdAt),
    index("checkins_manifesto_created_idx").on(t.manifestoId, t.createdAt),
    check("checkins_growth_range", sql`${t.growth} between -2 and 2`),
  ],
);

export const invites = pgTable(
  "invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    manifestoId: uuid("manifesto_id")
      .notNull()
      .references(() => manifestos.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    usedBy: text("used_by").references(() => users.id, { onDelete: "set null" }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("invites_code_uq").on(t.code), index("invites_manifesto_idx").on(t.manifestoId)],
);

export type User = typeof users.$inferSelect;
export type Manifesto = typeof manifestos.$inferSelect;
export type Member = typeof manifestoMembers.$inferSelect;
export type Node = typeof nodes.$inferSelect;
export type ActivityRow = typeof activity.$inferSelect;
export type Checkin = typeof checkins.$inferSelect;
export type Invite = typeof invites.$inferSelect;
