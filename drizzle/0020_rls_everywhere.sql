-- Row Level Security on every table. The app connects as the database owner,
-- which bypasses RLS, so nothing changes for it. With RLS on and no policies,
-- Supabase's public Data API (the anon and authenticated keys) can read or
-- change nothing in these tables. Tables added since 0005 already had it.
ALTER TABLE "user" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "session" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "account" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "verification" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "site" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "site_message" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "site_report" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "site_stat" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "service_usage" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "razorpay_order" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "plan_reminder" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "booking" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "directory_listing" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "enquiry" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "listing_claim" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "own_business" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "seo_report" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "site_tools" ENABLE ROW LEVEL SECURITY;
