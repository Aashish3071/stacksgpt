CREATE TABLE "own_business" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"type_label" text,
	"address" text,
	"city" text,
	"country" text,
	"phone" text,
	"website" text,
	"summary" text,
	"hours" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "own_business_user_idx" ON "own_business" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "own_business" ENABLE ROW LEVEL SECURITY;
