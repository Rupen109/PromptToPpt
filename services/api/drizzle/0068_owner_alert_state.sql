CREATE TABLE "owner_alert_state" (
	"key" text PRIMARY KEY NOT NULL,
	"last_sent_at" timestamp DEFAULT now() NOT NULL,
	"send_count" integer DEFAULT 1 NOT NULL
);
