ALTER TABLE "source_document" ADD COLUMN "read_mode" text DEFAULT 'static' NOT NULL;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "limitations" jsonb;