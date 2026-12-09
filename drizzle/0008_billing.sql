ALTER TABLE "site" ADD COLUMN "paddle_subscription_id" text;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "paddle_customer_id" text;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "billing_event_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "site_paddle_sub_idx" ON "site" USING btree ("paddle_subscription_id");