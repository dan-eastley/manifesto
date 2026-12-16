CREATE TYPE "public"."activity_action" AS ENUM('created', 'updated', 'removed', 'joined', 'checked_in');--> statement-breakpoint
CREATE TYPE "public"."author" AS ENUM('member_one', 'member_two', 'together');--> statement-breakpoint
CREATE TYPE "public"."horizon_unit" AS ENUM('year', 'month', 'day');--> statement-breakpoint
CREATE TYPE "public"."checkin_level" AS ENUM('reflection', 'retrospective', 'seasonal');--> statement-breakpoint
CREATE TYPE "public"."member_ref" AS ENUM('member_one', 'member_two');--> statement-breakpoint
CREATE TYPE "public"."node_type" AS ENUM('strategy', 'principle', 'guardrail');--> statement-breakpoint
CREATE TYPE "public"."ownership" AS ENUM('shared', 'individual');--> statement-breakpoint
CREATE TYPE "public"."rhythm" AS ENUM('gentle', 'steady', 'active');--> statement-breakpoint
CREATE TABLE "activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"manifesto_id" uuid NOT NULL,
	"node_id" uuid,
	"node_type" "node_type",
	"node_name" text,
	"action" "activity_action" NOT NULL,
	"author" "author" NOT NULL,
	"changes" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checkins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"manifesto_id" uuid NOT NULL,
	"level" "checkin_level" NOT NULL,
	"node_id" uuid NOT NULL,
	"author" "author" NOT NULL,
	"growth" smallint NOT NULL,
	"weighted_score" smallint NOT NULL,
	"answers" jsonb,
	"period_start" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "checkins_growth_range" CHECK ("checkins"."growth" between -2 and 2)
);
--> statement-breakpoint
CREATE TABLE "invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"manifesto_id" uuid NOT NULL,
	"code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"used_by" text,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "manifesto_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"manifesto_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"member_ref" "member_ref" NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manifesto_settings" (
	"manifesto_id" uuid PRIMARY KEY NOT NULL,
	"rhythm" "rhythm" DEFAULT 'steady' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manifestos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nodes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"manifesto_id" uuid NOT NULL,
	"type" "node_type" NOT NULL,
	"parent_id" uuid,
	"name" text NOT NULL,
	"statement" text DEFAULT '' NOT NULL,
	"implication" text DEFAULT '' NOT NULL,
	"rationale" text DEFAULT '' NOT NULL,
	"ownership" "ownership" DEFAULT 'shared' NOT NULL,
	"owner_id" uuid,
	"horizon_value" integer NOT NULL,
	"horizon_unit" "horizon_unit" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"removed_at" timestamp with time zone,
	CONSTRAINT "nodes_horizon_value_positive" CHECK ("nodes"."horizon_value" > 0)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"display_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity" ADD CONSTRAINT "activity_manifesto_id_manifestos_id_fk" FOREIGN KEY ("manifesto_id") REFERENCES "public"."manifestos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity" ADD CONSTRAINT "activity_node_id_nodes_id_fk" FOREIGN KEY ("node_id") REFERENCES "public"."nodes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkins" ADD CONSTRAINT "checkins_manifesto_id_manifestos_id_fk" FOREIGN KEY ("manifesto_id") REFERENCES "public"."manifestos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkins" ADD CONSTRAINT "checkins_node_id_nodes_id_fk" FOREIGN KEY ("node_id") REFERENCES "public"."nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invites" ADD CONSTRAINT "invites_manifesto_id_manifestos_id_fk" FOREIGN KEY ("manifesto_id") REFERENCES "public"."manifestos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invites" ADD CONSTRAINT "invites_used_by_users_id_fk" FOREIGN KEY ("used_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manifesto_members" ADD CONSTRAINT "manifesto_members_manifesto_id_manifestos_id_fk" FOREIGN KEY ("manifesto_id") REFERENCES "public"."manifestos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manifesto_members" ADD CONSTRAINT "manifesto_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manifesto_settings" ADD CONSTRAINT "manifesto_settings_manifesto_id_manifestos_id_fk" FOREIGN KEY ("manifesto_id") REFERENCES "public"."manifestos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nodes" ADD CONSTRAINT "nodes_manifesto_id_manifestos_id_fk" FOREIGN KEY ("manifesto_id") REFERENCES "public"."manifestos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nodes" ADD CONSTRAINT "nodes_owner_id_manifesto_members_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."manifesto_members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nodes" ADD CONSTRAINT "nodes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_manifesto_created_idx" ON "activity" USING btree ("manifesto_id","created_at");--> statement-breakpoint
CREATE INDEX "activity_node_idx" ON "activity" USING btree ("node_id");--> statement-breakpoint
CREATE UNIQUE INDEX "checkins_node_level_author_period_uq" ON "checkins" USING btree ("node_id","level","author","period_start");--> statement-breakpoint
CREATE INDEX "checkins_manifesto_level_created_idx" ON "checkins" USING btree ("manifesto_id","level","created_at");--> statement-breakpoint
CREATE INDEX "checkins_manifesto_created_idx" ON "checkins" USING btree ("manifesto_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "invites_code_uq" ON "invites" USING btree ("code");--> statement-breakpoint
CREATE INDEX "invites_manifesto_idx" ON "invites" USING btree ("manifesto_id");--> statement-breakpoint
CREATE UNIQUE INDEX "manifesto_members_manifesto_user_uq" ON "manifesto_members" USING btree ("manifesto_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "manifesto_members_manifesto_ref_uq" ON "manifesto_members" USING btree ("manifesto_id","member_ref");--> statement-breakpoint
CREATE INDEX "manifesto_members_user_idx" ON "manifesto_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "nodes_manifesto_type_live_idx" ON "nodes" USING btree ("manifesto_id","type") WHERE "nodes"."removed_at" is null;--> statement-breakpoint
CREATE INDEX "nodes_parent_idx" ON "nodes" USING btree ("parent_id");