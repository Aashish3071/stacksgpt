CREATE TABLE "razorpay_subscription" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text,
	"user_id" text,
	"plan" text NOT NULL,
	"interval" text NOT NULL,
	"amount" integer NOT NULL,
	"status" text DEFAULT 'created' NOT NULL,
	"start_at" timestamp with time zone,
	"paid_until" timestamp with time zone,
	"bonus_seconds" integer DEFAULT 0 NOT NULL,
	"paid_count" integer DEFAULT 0 NOT NULL,
	"attached_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "razorpay_subscription" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "razorpay_subscription_id" text;--> statement-breakpoint
ALTER TABLE "razorpay_subscription" ADD CONSTRAINT "razorpay_subscription_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "razorpay_subscription" ADD CONSTRAINT "razorpay_subscription_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "razorpay_subscription_site_idx" ON "razorpay_subscription" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "razorpay_subscription_status_idx" ON "razorpay_subscription" USING btree ("status");