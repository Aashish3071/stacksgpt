ALTER TABLE "site" ADD COLUMN "custom_domain" text;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "custom_domain_verified_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "site_domain_idx" ON "site" USING btree ("custom_domain");