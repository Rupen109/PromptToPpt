CREATE TABLE "source_table" (
	"id" text PRIMARY KEY NOT NULL,
	"source_id" text NOT NULL,
	"ordinal" integer NOT NULL,
	"locator" text NOT NULL,
	"title" text NOT NULL,
	"header" jsonb NOT NULL,
	"rows" jsonb NOT NULL,
	"columns" jsonb NOT NULL,
	"origin" text DEFAULT 'file' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "source_document" ADD COLUMN "tables_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "source_table" ADD CONSTRAINT "source_table_source_id_source_document_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."source_document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "source_table_idx" ON "source_table" USING btree ("source_id","ordinal");
