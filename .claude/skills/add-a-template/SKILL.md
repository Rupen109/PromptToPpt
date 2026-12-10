---
name: add-a-template
description: How to add or change a SlidesDone presentation template without making the website heavy or hurting search: the design row, its sample deck, its search phrase, its cover picture (pnpm templates:thumbs), and the tests that fail when a step is missed. Use whenever a template is added, renamed, redrawn or removed, or when the slide drawing code changes.
---

# Add or change a template (the website stays fast, the page ranks)

Why the steps exist: a gallery card shows a small PRE-MADE cover picture, not a live drawing, and a template's own page shows the same picture first and fetches its live deck (made at build time by app/template-deck) only when the preview is used. The template engine never reaches a visitor's browser (docs/WEB_PERFORMANCE.md).
Every step below has a test that fails if it is skipped.

1. **The design**: add its row (packages/theme/src/templates/designs.ts, or the round file under r5/r6/r7). Position decides free/Pro and photos: only ever append to a category.
2. **Its sample deck (required)**: its own deck (`sample: true` and an entry in the round's samples) or a TOPIC deck in one of `templates/topic-samples-*.ts`. Since 2026-12-10 every template has one, and `topic-samples.test.ts` fails if a design falls back to its category's generic deck. Fictional organisations, every figure flagged in the speaker notes, 9-11 slides, 6+ layouts, 3+ picture slides (title, thank-you, quote, big-number, split-image-text). Tests: skeletons.test.ts, topic-samples.test.ts, designs.test.ts.
3. **Its search phrase**: an entry in `SEARCH_PHRASE` in apps/web/lib/template-seo.ts (the phrase people type: "Technology Radar", not "Tech Radar"), different from every other template's. Suite 145 #19 checks titles and headings are unique, "Free" is only on free templates.
4. **Its cover picture**: run the website (`pnpm dev`) and then `pnpm templates:thumbs` (only what is missing or out of date). Commit `apps/web/public/template-thumbs/<id>.webp` and `apps/web/lib/template-thumbs.generated.json`. Test: packages/theme/src/templates/thumbs.test.ts.
5. **If you changed how a slide is drawn** (layout engine, slide renderer, fonts, photos): raise `THUMB_VERSION` in packages/theme/src/templates/thumb.ts and run `pnpm templates:thumbs -- --all`.
6. **Removing a template**: delete the row; `pnpm templates:thumbs` removes its picture and list entry.
7. Run `pnpm --filter @prompttoppt/theme test` and suite 145.

Nothing else to do for the template's own page: its deck file and preview follow the design automatically (suite 149 checks a page end to end).

Do not: import `@prompttoppt/theme` into any browser ('use client') code except the live fallback ThumbSlide and the dev lab (compose on the server and pass data instead); import the theme package's main entry from `@prompttoppt/ui` (use `@prompttoppt/theme/render`); show a live drawing in a card; add a timer-driven animation. See docs/WEB_PERFORMANCE.md.
