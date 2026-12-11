CREATE TABLE "plan_reminder" (
	"site_id" text NOT NULL,
	"plan_until" timestamp with time zone NOT NULL,
	"stage" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plan_reminder_site_id_plan_until_stage_pk" PRIMARY KEY("site_id","plan_until","stage")
);
--> statement-breakpoint
ALTER TABLE "plan_reminder" ADD CONSTRAINT "plan_reminder_site_id_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;