ALTER TABLE "source_document" ADD COLUMN "design_plan" jsonb;--> statement-breakpoint
-- owner 2026-12-03 / 2026-12-18: "copy a design from a picture" is on for Gold and Premium (seeds never overwrite an existing plan row)
UPDATE "plan" SET "features" = "features" || jsonb_build_object('referenceDesign', "id" IN ('gold', 'premium'));
