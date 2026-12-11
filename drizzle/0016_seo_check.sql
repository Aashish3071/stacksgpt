CREATE TABLE "seo_report" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"trigger" text NOT NULL,
	"score" integer NOT NULL,
	"url" text NOT NULL,
	"searches" jsonb NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "site_tools" ADD COLUMN "seo_searches" jsonb;--> statement-breakpoint
ALTER TABLE "seo_report" ADD CONSTRAINT "seo_report_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "seo_report_site_idx" ON "seo_report" USING btree ("site_id","created_at");--> statement-breakpoint
ALTER TABLE "seo_report" ENABLE ROW LEVEL SECURITY;
