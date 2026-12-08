CREATE TABLE "enquiry" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"name" text NOT NULL,
	"contact" text NOT NULL,
	"message" text NOT NULL,
	"ip_hash" text NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "enquiry" ADD CONSTRAINT "enquiry_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "enquiry_site_idx" ON "enquiry" USING btree ("site_id","created_at");--> statement-breakpoint
CREATE INDEX "enquiry_ip_idx" ON "enquiry" USING btree ("ip_hash","created_at");--> statement-breakpoint
ALTER TABLE "enquiry" ENABLE ROW LEVEL SECURITY;