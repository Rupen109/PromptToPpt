ALTER TABLE "user" ADD COLUMN "internal" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Start the list with the accounts that are ours for sure: owner/staff roles and our own or reserved test domains. The owner adds the rest in Sign-ups.
UPDATE "user" SET "internal" = true WHERE "role" IN ('admin', 'support') OR lower("email") LIKE '%@slidesdone.app' OR lower("email") LIKE '%@example.com';
