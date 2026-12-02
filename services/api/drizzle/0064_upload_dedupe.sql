ALTER TABLE "ai_operation" ALTER COLUMN "presentation_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "generated_asset" ADD COLUMN "file_hash" text;--> statement-breakpoint
ALTER TABLE "media_job" ADD COLUMN "client_key" text;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "file_hash" text;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "parts" integer;--> statement-breakpoint
CREATE INDEX "generated_asset_file_hash_idx" ON "generated_asset" USING btree ("user_id","file_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "source_file_hash_uq" ON "source_document" USING btree ("user_id","file_hash");