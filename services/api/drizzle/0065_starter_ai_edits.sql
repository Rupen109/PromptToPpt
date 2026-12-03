-- Starter (free) gets Edit with AI (owner, 2026-12-03): free users try AI edits, then buy a plan for more. Its 150 monthly credits stay the limit, so a free user can
-- cost no more than before (the credits were already theirs to spend on decks). Seeds never overwrite, so an existing database gets it here.
UPDATE "plan" SET "features" = jsonb_set("features", '{aiEdits}', 'true'::jsonb) WHERE "id" = 'starter';
