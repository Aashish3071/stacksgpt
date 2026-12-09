ALTER TABLE "user" ADD COLUMN "is_anonymous" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "session_ip_idx" ON "session" USING btree ("ip_address","created_at");--> statement-breakpoint
CREATE INDEX "user_guest_idx" ON "user" USING btree ("is_anonymous","created_at");