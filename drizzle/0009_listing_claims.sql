CREATE TABLE "listing_claim" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"place_id" text NOT NULL,
	"channel" text,
	"target" text,
	"code_hash" text,
	"code_expires_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"sent_day" date,
	"sent_count" integer DEFAULT 0 NOT NULL,
	"verified_method" text,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listing_claim" ADD CONSTRAINT "listing_claim_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "listing_claim_user_place_idx" ON "listing_claim" USING btree ("user_id","place_id");--> statement-breakpoint
CREATE INDEX "listing_claim_place_idx" ON "listing_claim" USING btree ("place_id");--> statement-breakpoint
-- Supabase exposes the public schema over its REST API; RLS with no policies keeps this table server-only.
ALTER TABLE "listing_claim" ENABLE ROW LEVEL SECURITY;