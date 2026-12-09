CREATE TABLE IF NOT EXISTS "visibility_report" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"trigger" text DEFAULT 'owner' NOT NULL,
	"answers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"moves" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"mentioned" integer DEFAULT 0 NOT NULL,
	"total" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN IF NOT EXISTS "weekly_report_at" timestamp with time zone;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "visibility_report" ADD CONSTRAINT "visibility_report_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "visibility_report_site_idx" ON "visibility_report" USING btree ("site_id","created_at");--> statement-breakpoint
ALTER TABLE "visibility_report" ENABLE ROW LEVEL SECURITY;
