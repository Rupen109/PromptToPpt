CREATE TABLE "extraction_lock" (
	"presentation_id" text PRIMARY KEY NOT NULL,
	"locked_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "pages_total" integer;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "pages_read" integer;--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "truncated" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- full-text search over a source's pieces (retrieval for large documents: the pieces that answer a request are found in the database, not only the first part of the text that is loaded).
-- 'simple' keeps every language and every spelling as it is (no stemming, so figures and names match exactly); the column is not in schema.ts (drizzle has no type for it) and is only read with SQL.
ALTER TABLE "source_chunk" ADD COLUMN "tsv" tsvector GENERATED ALWAYS AS (to_tsvector('simple', "text")) STORED;--> statement-breakpoint
CREATE INDEX "source_chunk_tsv_idx" ON "source_chunk" USING gin ("tsv");
