CREATE TABLE "ai_operation" (
	"id" text PRIMARY KEY NOT NULL,
	"actor_id" text NOT NULL,
	"request_id" text NOT NULL,
	"kind" text NOT NULL,
	"presentation_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"http_status" integer,
	"response" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"finished_at" timestamp
);
--> statement-breakpoint
CREATE UNIQUE INDEX "ai_operation_actor_request_idx" ON "ai_operation" USING btree ("actor_id","request_id");--> statement-breakpoint
CREATE INDEX "ai_operation_status_idx" ON "ai_operation" USING btree ("status","created_at");