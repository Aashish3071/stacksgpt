ALTER TABLE "site" ADD COLUMN "plan_interval" text;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "legacy_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "free_domain" text;--> statement-breakpoint
ALTER TABLE "site" ADD COLUMN "free_domain_at" timestamp with time zone;--> statement-breakpoint
-- How rupee plans were last paid, so yearly payers can ask for their free domain.
UPDATE "site" SET "plan_interval" = (
	SELECT o."interval" FROM "razorpay_order" o
	WHERE o."site_id" = "site"."id" AND o."status" = 'paid' AND o."plan" IN ('starter', 'pro')
	ORDER BY o."paid_at" DESC LIMIT 1
) WHERE "plan" <> 'free' AND "paddle_subscription_id" IS NULL;--> statement-breakpoint
-- Bookings, customer records and the Monday email moved from Starter to Pro.
-- Sites already on Starter keep them until the time they paid for ends (3 more
-- days without a Paddle subscription, whose plan_until already has them); a plan
-- set by hand with no end date keeps them for a year.
UPDATE "site" SET "legacy_until" = CASE
	WHEN "plan_until" IS NULL THEN now() + interval '1 year'
	WHEN "paddle_subscription_id" IS NULL THEN "plan_until" + interval '3 days'
	ELSE "plan_until"
END WHERE "plan" = 'starter';
