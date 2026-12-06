CREATE TABLE "site_message" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"role" text NOT NULL,
	"text" text NOT NULL,
	"changed" jsonb,
	"content_before" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "published_content" jsonb;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "published_category" text;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "site_message" ADD CONSTRAINT "site_message_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "site_message_site_idx" ON "site_message" USING btree ("site_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "site_slug_idx" ON "site" USING btree ("slug");