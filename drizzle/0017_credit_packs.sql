ALTER TABLE "razorpay_order" ADD COLUMN "credits" integer;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "credit_balance" integer DEFAULT 0 NOT NULL;