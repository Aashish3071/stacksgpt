CREATE TABLE "booking" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"service" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"name" text NOT NULL,
	"contact" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'confirmed' NOT NULL,
	"lead_id" text,
	"ip_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_doc" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"kind" text NOT NULL,
	"number" integer NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"token" text NOT NULL,
	"customer_name" text DEFAULT '' NOT NULL,
	"customer_email" text DEFAULT '' NOT NULL,
	"customer_address" text DEFAULT '' NOT NULL,
	"items" jsonb NOT NULL,
	"tax_bp" integer DEFAULT 0 NOT NULL,
	"currency" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"issued_on" date NOT NULL,
	"due_on" date,
	"lead_id" text,
	"from_id" text,
	"sent_at" timestamp with time zone,
	"answered_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_form" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"name" text NOT NULL,
	"intro" text DEFAULT '' NOT NULL,
	"fields" jsonb NOT NULL,
	"button" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_tools" (
	"site_id" text PRIMARY KEY NOT NULL,
	"booking" jsonb,
	"invoicing" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "status" text DEFAULT 'new' NOT NULL;--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "source" text DEFAULT 'contact' NOT NULL;--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "form_id" text;--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "fields" jsonb;--> statement-breakpoint
ALTER TABLE "enquiry" ADD COLUMN "updated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_doc" ADD CONSTRAINT "business_doc_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_form" ADD CONSTRAINT "site_form_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_tools" ADD CONSTRAINT "site_tools_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_site_idx" ON "booking" USING btree ("site_id","starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "booking_slot_idx" ON "booking" USING btree ("site_id","starts_at") WHERE status = 'confirmed';--> statement-breakpoint
CREATE INDEX "business_doc_site_idx" ON "business_doc" USING btree ("site_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "business_doc_number_idx" ON "business_doc" USING btree ("site_id","kind","number");--> statement-breakpoint
CREATE UNIQUE INDEX "business_doc_token_idx" ON "business_doc" USING btree ("token");--> statement-breakpoint
CREATE INDEX "site_form_site_idx" ON "site_form" USING btree ("site_id");--> statement-breakpoint
ALTER TABLE "booking" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "business_doc" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "site_form" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "site_tools" ENABLE ROW LEVEL SECURITY;