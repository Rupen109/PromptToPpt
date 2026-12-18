CREATE TABLE "credit_schedule" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"source_ref" text NOT NULL,
	"seq" integer NOT NULL,
	"plan_id" text NOT NULL,
	"credits" integer NOT NULL,
	"due_at" timestamp NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"granted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "credit_schedule_positive" CHECK ("credit_schedule"."credits" > 0)
);
--> statement-breakpoint
ALTER TABLE "credit_balance" ADD COLUMN "period_ref" text;--> statement-breakpoint
ALTER TABLE "subscription" ADD COLUMN "end_reminder_for" text;--> statement-breakpoint
ALTER TABLE "credit_schedule" ADD CONSTRAINT "credit_schedule_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "credit_schedule_uq" ON "credit_schedule" USING btree ("user_id","source_ref","seq");--> statement-breakpoint
CREATE INDEX "credit_schedule_due_idx" ON "credit_schedule" USING btree ("user_id","status","due_at");--> statement-breakpoint
-- owner 2026-12-18: Premium limits (seeds never overwrite an existing plan row)
UPDATE "plan" SET "max_slides" = 100, "max_presentations_per_month" = 150, "max_images_per_presentation" = 40, "max_images_per_month" = 300 WHERE "id" = 'premium';
