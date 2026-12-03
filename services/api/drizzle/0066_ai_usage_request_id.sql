ALTER TABLE "ai_usage_event" ADD COLUMN "request_id" text;--> statement-breakpoint
CREATE INDEX "ai_usage_request_idx" ON "ai_usage_event" USING btree ("request_id");