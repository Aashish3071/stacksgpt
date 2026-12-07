CREATE TABLE "site_report" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"reason" text NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"email" text,
	"ip_hash" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "site_report_slug_idx" ON "site_report" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "site_report_ip_idx" ON "site_report" USING btree ("ip_hash","created_at");