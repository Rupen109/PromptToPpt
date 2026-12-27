CREATE TABLE "share_viewer" (
	"id" text PRIMARY KEY NOT NULL,
	"presentation_id" text NOT NULL,
	"link_id" text NOT NULL,
	"email" text NOT NULL,
	"email_canonical" text NOT NULL,
	"first_at" timestamp DEFAULT now() NOT NULL,
	"last_at" timestamp DEFAULT now() NOT NULL,
	"opens" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "share_link" ADD COLUMN "asks_email" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "share_view" ADD COLUMN "viewer_id" text;--> statement-breakpoint
ALTER TABLE "share_viewer" ADD CONSTRAINT "share_viewer_presentation_id_presentation_id_fk" FOREIGN KEY ("presentation_id") REFERENCES "public"."presentation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_viewer" ADD CONSTRAINT "share_viewer_link_id_share_link_id_fk" FOREIGN KEY ("link_id") REFERENCES "public"."share_link"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "share_viewer_link_email_uq" ON "share_viewer" USING btree ("link_id","email_canonical");--> statement-breakpoint
CREATE INDEX "share_viewer_deck_idx" ON "share_viewer" USING btree ("presentation_id","last_at");--> statement-breakpoint
ALTER TABLE "share_view" ADD CONSTRAINT "share_view_viewer_id_share_viewer_id_fk" FOREIGN KEY ("viewer_id") REFERENCES "public"."share_viewer"("id") ON DELETE set null ON UPDATE no action;