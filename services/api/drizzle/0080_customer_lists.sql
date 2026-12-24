CREATE TABLE "customer_list" (
	"id" text PRIMARY KEY NOT NULL,
	"presentation_id" text NOT NULL,
	"title" text NOT NULL,
	"columns" jsonb NOT NULL,
	"mapping" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"name_column" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "customer_list_presentation_id_unique" UNIQUE("presentation_id")
);
--> statement-breakpoint
CREATE TABLE "customer_row" (
	"id" text PRIMARY KEY NOT NULL,
	"list_id" text NOT NULL,
	"position" integer NOT NULL,
	"values" jsonb NOT NULL
);
--> statement-breakpoint
DROP INDEX "share_link_live_uq";--> statement-breakpoint
ALTER TABLE "share_link" ADD COLUMN "customer_row_id" text;--> statement-breakpoint
ALTER TABLE "customer_list" ADD CONSTRAINT "customer_list_presentation_id_presentation_id_fk" FOREIGN KEY ("presentation_id") REFERENCES "public"."presentation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_row" ADD CONSTRAINT "customer_row_list_id_customer_list_id_fk" FOREIGN KEY ("list_id") REFERENCES "public"."customer_list"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "customer_row_list_idx" ON "customer_row" USING btree ("list_id","position");--> statement-breakpoint
ALTER TABLE "share_link" ADD CONSTRAINT "share_link_customer_row_id_customer_row_id_fk" FOREIGN KEY ("customer_row_id") REFERENCES "public"."customer_row"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "share_link_customer_live_uq" ON "share_link" USING btree ("customer_row_id") WHERE "share_link"."revoked_at" is null and "share_link"."customer_row_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "share_link_live_uq" ON "share_link" USING btree ("presentation_id") WHERE "share_link"."revoked_at" is null and "share_link"."customer_row_id" is null;--> statement-breakpoint
-- "One deck, many customers" is on for Gold (50 customers in a list) and Premium (200); seeds never overwrite an existing plan row
UPDATE "plan" SET "features" = "features" || jsonb_build_object('customersPerList', CASE "id" WHEN 'gold' THEN 50 WHEN 'premium' THEN 200 ELSE 0 END);
