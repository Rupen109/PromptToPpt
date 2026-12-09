CREATE TABLE "news_run" (
	"id" text PRIMARY KEY NOT NULL,
	"day" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"post_id" text,
	"log" jsonb,
	"error" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"finished_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "post" ADD COLUMN "cover_credit" text;--> statement-breakpoint
ALTER TABLE "post" ADD COLUMN "video_url" text;--> statement-breakpoint
CREATE UNIQUE INDEX "news_run_day_uq" ON "news_run" USING btree ("day");