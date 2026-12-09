---
name: verify-phase
description: The definition-of-done checklist for any SlidesDone change or phase — typecheck, lint, tests, build, migrations, secret scan, real-browser E2E, and honest reporting. Use before declaring work finished or committing.
---

# Verify before you say "done"

**Two hard rules (added 2026-12-09, after the owner found basic sign-up bugs by hand and a push failed CI):**
1. **Before ANY push run `pnpm prepush`** (secret scan, legal, migrations, typecheck, lint, ALL tests of ALL packages). Never "the folders I touched": a test elsewhere can encode the old behaviour (the one that failed CI did). Push only after it prints SAFE TO PUSH.
2. **A page or flow a visitor uses is not done until I have USED it myself**, in a real browser, on a desktop AND a phone-sized screen, including the unhappy paths: slow or offline network, double click, very long text, wrong input, going back, arriving by a link instead of a page load, an unconfirmed account, an expired link. For sign-up / log-in / password pages that is `pnpm qa:auth` (e2e `143-auth-qa`, 34 checks, needs the API with `REQUIRE_EMAIL_VERIFICATION=true TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA` and the web with `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA`). When I find a bug by hand, I add the check to the suite in the same change. For any other page, write the same kind of suite BEFORE calling it finished.

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```
(API tests need Postgres running: `pnpm db:local`. They use their own DB `prompttoppt_test`; dev data is untouched.)

1. **Migrations**: `pnpm db:generate` after schema edits (check the SQL), custom SQL via `drizzle-kit generate --custom --name=…`; `pnpm db:migrate` applies + seeds. Append-only tables keep their triggers.
2. **Secret scan** (must print 0): `git add -A && git diff --cached | grep -cE 'figd_[A-Za-z0-9]|AQ[.]Ab8[A-Za-z0-9]|GOCSP[X]-|sk-or-v[1]-[a-z0-9]{20}|AIza[A-Za-z0-9_-]{30}'` (patterns are bracketed so this very line can't match itself); also `git ls-files | grep -E '(^|/)\.env($|\.local)'` must be empty. Add the pattern for any new provider's key format.
3. **Real runtime, not just tests**: start `pnpm dev` and drive the flow in a headless browser (Playwright from the scratchpad, not the repo). Tests under vitest once hid an ESM export bug that only `tsx` exposed.
4. **Kill stale servers by port** before E2E; confirm `AI_PROVIDER` is what you think (a stale mock process once made a "real Gemini" run fake).
5. **Report honestly**: what ran, what didn't, what is unverified (e.g. live OpenRouter), estimates vs facts (Vertex prices are estimates).
6. Update docs/ADRs for decisions; don't commit unless asked.

Known gaps to keep stating until fixed: sitemap lists pages that don't exist; landing page has unverifiable marketing claims; INR prices are placeholders; no real payments/export yet.
