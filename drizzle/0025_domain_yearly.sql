ALTER TABLE "site" ADD COLUMN "domain_until" timestamp with time zone;--> statement-breakpoint
-- Own domains come with Pro and with yearly plans now, not with Starter paid monthly.
-- Sites already on Starter keep theirs until the time they paid for ends (3 more
-- days without a Paddle subscription, whose plan_until already has them); a plan
-- set by hand with no end date keeps it for a year. Older yearly Paddle plans have
-- no plan_interval until their next event, so they are covered here too.
UPDATE "site" SET "domain_until" = CASE
	WHEN "plan_until" IS NULL THEN now() + interval '1 year'
	WHEN "paddle_subscription_id" IS NULL THEN "plan_until" + interval '3 days'
	ELSE "plan_until"
END WHERE "plan" = 'starter' AND "plan_interval" IS DISTINCT FROM 'yearly';
