ALTER TABLE "source_document" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "root_id" text;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "previous_id" text;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "content_hash" text;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "retrieved_at" timestamp;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "last_accessed_at" timestamp;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "last_checked_at" timestamp;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "change_summary" jsonb;--> statement-breakpoint
CREATE INDEX "source_root_idx" ON "source_document" USING btree ("root_id");
--> statement-breakpoint
-- every source that exists is version 1 of its own family, retrieved when it was made
UPDATE "source_document" SET "root_id" = "id", "retrieved_at" = "created_at" WHERE "root_id" IS NULL;
