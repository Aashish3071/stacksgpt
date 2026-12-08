ALTER TABLE "site" ADD COLUMN "plan" text DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "plan_until" timestamp with time zone;