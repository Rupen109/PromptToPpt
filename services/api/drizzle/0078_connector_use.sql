CREATE TABLE "connector_use" (
	"app" text NOT NULL,
	"tool" text NOT NULL,
	"day" date NOT NULL,
	"result" text NOT NULL,
	"n" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "connector_use_app_tool_day_result_pk" PRIMARY KEY("app","tool","day","result")
);
--> statement-breakpoint
CREATE INDEX "connector_use_day_idx" ON "connector_use" USING btree ("day");