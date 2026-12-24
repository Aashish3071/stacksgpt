CREATE TABLE "domain_order" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text,
	"user_id" text,
	"domain" text NOT NULL,
	"kind" text NOT NULL,
	"status" text DEFAULT 'created' NOT NULL,
	"years" integer NOT NULL,
	"cost_cents" integer NOT NULL,
	"amount" integer NOT NULL,
	"payment_id" text,
	"vercel_order_id" text,
	"contact" jsonb,
	"problem" text,
	"expires_at" timestamp with time zone,
	"reminded" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "domain_order" ADD CONSTRAINT "domain_order_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "domain_order" ADD CONSTRAINT "domain_order_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "domain_order_domain_idx" ON "domain_order" USING btree ("domain");--> statement-breakpoint
CREATE INDEX "domain_order_site_idx" ON "domain_order" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "domain_order_status_idx" ON "domain_order" USING btree ("status");--> statement-breakpoint
ALTER TABLE "domain_order" ENABLE ROW LEVEL SECURITY;
