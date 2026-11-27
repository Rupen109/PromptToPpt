-- Owner-granted paid plans (owner, 2026-11-28): the owner gives Pro / Gold / Premium for 1, 3, 6 or 12 months to an e-mail address from the
-- dashboard. Applied to the account at once, or when that address signs up. See services/api/src/billing/grants.ts.
CREATE TABLE IF NOT EXISTS "plan_grant" (
  "id" text PRIMARY KEY NOT NULL,
  "email" text NOT NULL,
  "plan_id" text NOT NULL,
  "months" integer NOT NULL,
  "note" text,
  "granted_by" text NOT NULL,
  "user_id" text,
  "starts_at" timestamp,
  "ends_at" timestamp,
  "revoked_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "plan_grant_email_idx" ON "plan_grant" ("email");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "plan_grant_created_idx" ON "plan_grant" ("created_at");
