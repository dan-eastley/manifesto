DROP INDEX "manifesto_members_user_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "manifesto_members_user_uq" ON "manifesto_members" USING btree ("user_id");