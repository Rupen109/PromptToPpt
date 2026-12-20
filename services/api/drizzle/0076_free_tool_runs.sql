CREATE TABLE "free_tool_run" (
	"tool" text NOT NULL,
	"day" date NOT NULL,
	"step" text NOT NULL,
	"n" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "free_tool_run_tool_day_step_pk" PRIMARY KEY("tool","day","step")
);
--> statement-breakpoint
CREATE INDEX "free_tool_run_day_idx" ON "free_tool_run" USING btree ("day");