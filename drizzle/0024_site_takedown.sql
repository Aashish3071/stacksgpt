ALTER TABLE "site" ADD COLUMN "suspended_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "suspended_reason" text;