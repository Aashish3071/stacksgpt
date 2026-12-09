CREATE TABLE IF NOT EXISTS "directory_listing" (
	"site_id" text PRIMARY KEY NOT NULL,
	"listed" boolean DEFAULT true NOT NULL,
	"name" text NOT NULL,
	"country" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"city_slug" text DEFAULT '' NOT NULL,
	"area" text DEFAULT '' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "directory_listing" ADD CONSTRAINT "directory_listing_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "directory_city_idx" ON "directory_listing" USING btree ("country","city_slug");--> statement-breakpoint
ALTER TABLE "directory_listing" ENABLE ROW LEVEL SECURITY;
