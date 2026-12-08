# Template redesign — plan & progress tracker

Goal: every one of the 120 templates should look like it belongs to its **category** (an Education deck looks like a classroom,
a Tech deck like an engineering doc, Reports like a data brief…), instead of 10 categories wearing the same 22 layouts in
different colours. Keep what already works; replace what repeats.

Status key: ☐ todo · ◐ in progress · ☑ done. Update this file as work lands.

---

## 1. Audit (what we have today)

120 designs = 10 categories × 12, built from `designs.ts` rows → `build.ts` (palette + fonts + **kit** + motion).

| Finding | Evidence | Consequence |
|---|---|---|
| All categories share the same 22 style kits | classicBar ×9, frameBar ×9, serifFrame ×8, bandSide ×8, frameGrid ×8, centerDot ×8, minimalSoft ×8 … | Education looks like Pitch with other colours |
| Every category uses 10–12 of the 22 kits | per-category kit counts 10–12 | no category has a signature composition |
| Same 9 decor motifs everywhere (circles, dots, grid…) | `decor.ts` | no subject-matter cues (paper, chalk, blueprint, charts) |
| Same 6 photo frames everywhere (full 40, frame 25, arch 22, split 15, circle 12, diagonal 6) | `build.ts` | gallery thumbnails look alike (see Case Studies screenshot) |
| Fonts: 20 families spread evenly; no category voice | DM Sans ×11, Jakarta ×9, Outfit ×9 | serif/handwritten/mono not tied to topic |
| Same placeholder story for every design in a category | `skeletons.ts` (one deck per category) | previews differ only by colour |
| Content slides mostly "title + bullets" cards | `content.ts` | monotone decks (also reported in chat) |

What is **not** waste (keep / re-home): palettes and fonts that already suit a category (Boardroom, Founder Story, Vector,
Blueprint, System Design, Cloud Native, Campaign Pop, Brand Story …). The per-category tables below say keep / rework / move.

## 2. Competitor notes (what we can learn)

Research done 2026-10-04 (app.presentations.ai is a JS app with no readable content; its public template page and MagicSlides'
site were read instead):

* **Presentations.ai** groups templates by *slide type*, not just topic: Basic, List, Data & Charts, Visual Impact (photo, quote,
  word cloud), Diagrams & Timelines (kanban, funnel, journey, Venn), Comparison (SWOT, XY, A/B), People & Product.
  → We add the missing *diagram-style* layouts (pillars, icon cards, journey/timeline with chips, funnel, SWOT) so decks stop being bullets-only.
* **MagicSlides** sells 500+ templates by *topic* (Business, Education, Marketing, Medical, Technology) **and by style**
  (Minimalist, Dark, Colorful, Craft & Notebook, Doodle, Watercolor, Floral, Vintage, Duotone, Illustration…).
  → We add a **style axis** to the gallery (Minimal · Bold · Dark · Playful · Editorial · Craft) next to category, and give categories
  signature styles (Education = Craft & Notebook / Chalkboard, Marketing = Colorful/Pop, Tech = Dark/Blueprint).
* Both lean on **photography + large type + one signature motif per template** rather than many ornaments.

## 3. Art direction per category (the signature each must have)

| Category | Feel | Palette family | Type | Signature motif (new) | Photo treatment | Slide mix emphasis |
|---|---|---|---|---|---|---|
| Pitch & Investors | bold, cinematic, confident | deep indigo/violet/black + neon accent, gradient glow | geometric sans (Space Grotesk, Sora, Montserrat) | glow orbs, thin gradient rules | full-bleed dark photo, glow overlay | big-number, chart, metrics |
| Sales & Proposals | decisive, trustworthy, energetic | navy/royal blue, orange/amber, emerald | strong sans (Montserrat, Oswald, DM Sans) | chevrons / arrows / scoreboard bars | diagonal & band crops | comparison, table, process |
| Marketing & Campaigns | loud, colourful, playful | hot pink, orange, cyan, lime, multi-colour | display/rounded (Poppins, Bebas, Nunito) | confetti, tape, stickers, halftone | collage-like tilted frames, circles | split-image, timeline, chart |
| Business & Strategy | executive, restrained | navy, charcoal, ivory + gold/burgundy | serif headings (Playfair, Fraunces, Merriweather) | hairline rules, corner brackets, fine grid | quiet framed photos | agenda, matrix, roadmap |
| Product & Roadmap | clean SaaS-UI | white/cool-grey surfaces + gradient chips | modern sans (Jakarta, Manrope, Outfit) | window chrome, dot chips, soft shadow cards | rounded device-style frames | roadmap, process, comparison |
| Technology & Architecture | engineering, terminal | slate/black + cyan/green/magenta | mono + grotesk (Space Mono, Plex, Grotesk) | blueprint grid, circuit nodes, glow lines | dark duotone, hexagon/grid crop | architecture, process, table |
| Reports & Analytics | data-first, calm | white/ivory + 1 strong hue, greys | tabular sans (Plex, Work Sans, DM Sans) | axis ticks, gridlines, bar glyphs | small inset photos only | metrics, chart, table |
| Education & Training | friendly, bright, tactile | chalkboard green, notebook cream, primary colours | rounded/humanist (Nunito, Fraunces, Lora) | ruled paper + margin line, chalk dust, stars, squiggles | polaroid / taped frames | agenda, process, quote, matrix |
| Case Studies & Consulting | editorial, evidence | muted ink, stone, one accent | serif + sans (DM Serif, Lora, Plex) | column rules, big quotation marks, brackets | magazine split, tall crops | case-study, quote, comparison |
| Team & HR | warm, human | soft pastels, terracotta, sage | friendly sans/serif (Nunito, DM Serif) | organic blobs, hand-drawn underline, avatar circles | circle portraits, rounded collage | team, quote, agenda |

## 4. Work streams

### W1 — Engine: new signature motifs (`DECOR_STYLES` + `decor.ts`)  ☑ (2026-10-04)
`ruled-paper` (lines + margin) · `chalk` (dust + squiggle) · `blueprint` (fine grid + corner ticks) · `circuit` (nodes + traces)
· `confetti` · `halftone` · `axis` (chart ticks/gridlines) · `brackets` (corner brackets / quote marks) · `chevrons`
· `organic` (soft hand blobs) · `window` (UI chrome dots). All decorative, low-contrast, validated. Tests: every motif × aspect ratio × light/dark.

### W2 — Engine: new title compositions + photo frames  ◐ `polaroid` frame done; `editorial`/`poster` titles, hex frame, tilted collage still todo
`editorial` (large serif, hairline, caption column) · `poster` (oversized uppercase type) · `polaroid` photo frame (tilt + tape)
· `hex` frame · `tilted-collage` (3 overlapping photos). Tests as above.

### W3 — Engine: new card + header styles  ◐ cards `paper`, `sticker` and header `italic` done; `glass`, `notch`, `tab`, `bracket` todo
Cards: `paper` (notebook card), `sticker` (rounded + offset border), `glass`, `notch` (cut corner). Headers: `highlight`
(italic underlined word, like the reference images), `tab` (label tab), `bracket`.

### W4 — New content layouts (from the editorial reference images)  ☐
`pillars` (4-quadrant donut + stats panel) · `icon-cards` (3 cards + narrative panel) · `journey` (alternating timeline with chips)
· `funnel` · `swot`. Added to schema, generator prompts, layout engine, quality gate and tests; AI picks them so decks vary.

### W5 — Per-category sample decks (`skeletons.ts`)  ☐
Each category's placeholder story rewritten in its own voice and layout mix (table in §3), so previews differ by *structure*, not just colour.

### W6 — Rewrite the 120 design rows (`designs.ts`)  ◐ pass 1 done: every design now has its own motif/card/photo-frame/header via `style` overrides; palettes and fonts of the weakest repeats still to rework (pass 2)
Per category: assign signature motif + title/photo style + palette + fonts. Keep ≥ 50% of today's best, replace repeats.
Rule: within a category no two designs share the same (title, photo, decor) triple; across categories signature motifs are unique to it.

### W7 — Category photography  ☐
Generate the missing template photos (19 of 100 failed earlier; model id bug fixed 2026-10-04) and add 4 style-specific sets
(chalkboard/classroom, blueprint/tech duotone, collage/marketing, portrait/team). Manifest keeps decks safe if a picture is missing.

### W8 — Gallery  ◐ cards now show the title slide + 3 content slides; style filter chips, per-category sample titles and "recommended for" tags todo
Style filter chips (Minimal · Bold · Dark · Playful · Editorial · Craft) beside category tabs; category-specific sample titles in previews
(not "How Acme cut resolution time" everywhere); "Recommended for" tag per template.

### W9 — Verification  ☐
Unit: every design × layout × aspect composes with 0 errors (existing suites). Visual: screenshots of all 120 thumbnails per category
reviewed before ticking the category. E2E: templates suite (create from template, upgrade lock, filters).

### W10 — Patterns from the Presentations.ai reference decks (6 share links, ~70 slides reviewed 2026-10-04)  ◐
Captured with `node e2e/ref-shoot.mjs <share-url> <name>` (contact sheets in `e2e/results/ref/`). Decks: Stripe reorg (strategy), DoorDash retention (reports),
Airbnb UX study (case study), Asana OKRs (product/strategy), Docebo (sales/tech), JPMorgan AI (finance/consulting).

| Pattern seen | What we built | Status |
|---|---|---|
| Cinematic cover: photo under a two-colour duotone, serif/condensed title left, line-art contours (DoorDash, Asana, Docebo, the user's dental cover) | `photo: 'wash'` + `decor: 'contours'` | ☑ |
| Photo banner on top, title below with the key phrase in the brand colour (Stripe) | `photo: 'banner'` + run colour / `emphasised()` | ☑ |
| Hexagon-cropped photo with an outlined hex lattice, serif title (JPMorgan) | `photo: 'hex'` (clip) + `decor: 'hexgrid'` | ☑ |
| Flat geometric shapes cover (Airbnb) | `decor: 'shapes'` (cover-only; not used by a design yet) | ◐ |
| Key words of a heading in the accent colour; hairline across the top | text-run `color` + header `accent` | ☑ |
| Heading left, vertical divider, numbered list right (Stripe, DoorDash, JPM) | agenda → `agendaSplit` | ☑ |
| Row of chevron groups in a colour ramp with stem + centred text (Docebo) | process/timeline → `stepsChevrons` | ☑ |
| Soft gradient stat cards with huge figures (DoorDash) | metrics → `metricsWash` | ☑ |
| Hub-and-spoke diagram beside the heading (Stripe) | matrix → `matrixHub` | ☑ |
| Heading top-left, huge figure bottom-right (DoorDash 78%, JPM 1.5B) | big-number → `bigNumberCorner` | ☑ |
| Condensed uppercase headings (DoorDash, Asana, Docebo) | Oswald / Bebas on Reports, Tech, Education, Case Studies picks | ◐ (5 designs) |
| Metaphor diagrams: lightbulb, iceberg, umbrella, pyramid, gears, target | not built (need illustrated shapes) | ☐ |
| Curled-paper gradient-ramp cards, avatar lists | not built | ☐ |

Opt-in per design through `style.diagram: 'editorial'` (wide canvases only; 4:3 and 1:1 fall back to the classic look). About five designs per category use it.
Wash covers: 2 designs per category. Banner and hex covers: 1–2 per category.

## 5. Category checklist (do in this order)

Order = most visible / most different first. A category is ☑ only when: motif implemented, all 12 rows rewritten, sample deck
rewritten, photos present, screenshots reviewed, tests green.

| # | Category | Motifs/engine | Rows (12) | Sample deck | Photos | Review | Done |
|---|---|---|---|---|---|---|---|
| 1 | Education & Training | ☑ | ☑ | ☐ | ◐ (library has few distinct education photos) | ☑ viewed | ◐ |
| 2 | Technology & Architecture | ☑ | ☑ | ☐ | ☑ | ☑ viewed | ◐ |
| 3 | Marketing & Campaigns | ☑ | ☑ | ☐ | ☑ | ☑ viewed | ◐ |
| 4 | Reports & Analytics | ☑ | ☑ | ☐ | ◐ (3 city/office photos repeat) | ☑ viewed | ◐ |
| 5 | Team & HR | ☑ | ☑ | ☐ | ☑ | ☑ viewed | ◐ |
| 6 | Case Studies & Consulting | ☑ | ☑ | ☐ | ◐ (some prompts blocked by safety filter) | ☐ screenshot taken, not reviewed | ◐ |
| 7 | Business & Strategy | ☑ | ☑ | ☐ | ◐ (strategy-1/2/5 not generated yet) | ☐ screenshot taken, not reviewed | ◐ |
| 8 | Product & Roadmap | ☑ | ☑ | ☐ | ☑ | ☐ screenshot taken, not reviewed | ◐ |
| 9 | Sales & Proposals | ☑ | ☑ | ☐ | ◐ (sales-9 missing) | ☐ screenshot taken, not reviewed | ◐ |
| 10 | Pitch & Investors | ☑ | ☑ | ☐ | ◐ (pitch-10 missing) | ☐ screenshot taken, not reviewed | ◐ |

### Keep / rework / move (first pass — confirmed per category when we reach it)

* **Keep as is (suit their category):** Boardroom, Executive Brief, Annual Review (strategy) · Founder Story, Vector, Launchpad (pitch)
  · System Design, Blueprint-style looks (tech) · Brand Story, Campaign Pop (marketing).
* **Move:** "Town Hall" (strategy) → Team & HR · "Renewal Review" serif look → Case Studies · "Beta Program" dark → Tech.
* **Rework (generic repeats of classicBar / frameBar / minimalSoft):** the third-and-later duplicates inside each category; decided per category.

## 6. Progress log

| Date | Step | Result |
|---|---|---|
| 2026-10-04 | Audit of 120 designs (kits, fonts, photo frames, decor) | done — findings in §1 |
| 2026-10-04 | Competitor review (Presentations.ai, MagicSlides) | done — §2 (their app UIs are not scrapable; used public pages) |
| 2026-10-04 | Plan written | done |
| 2026-10-04 | Image model id bug in `template-images.ts` fixed; missing photo generation re-run | in progress (some prompts blocked by safety filter → reworded in W7) |
| 2026-10-04 | W1: 11 signature decor motifs (ruled-paper, chalk, blueprint, circuit, confetti, halftone, axis, brackets, chevrons, organic, window) + `decor.test.ts` | done, 376 theme tests green |
| 2026-10-04 | W2/W3 (partial): polaroid frame, paper + sticker cards, italic header; photo slides now draw the design's motif | done |
| 2026-10-04 | W6 pass 1: all 120 designs given distinct motif/card/photo/header; Education fully re-themed (12 rows) | done; validator now ignores small decorative shapes in contrast backdrop |
| 2026-10-04 | W8 (partial): gallery cards show title + 3 content slides; `e2e/shoot-templates.mjs <Category>` captures a category for review (`e2e/results/templates/`) | done |
| 2026-10-04 | Review: Education, Tech, Marketing, Reports, Team screenshots viewed — clearly distinct per category | done; remaining 5 categories pending review |
| 2026-10-04 | Fixed `template-images.ts` model id (needed provider prefix); re-run still blocked on some prompts by the safety filter | open → reword prompts (W7) |

| 2026-10-04 | Light/dark rule (user): every category is 6 light + 6 dark, and the dark ones use different hues (charcoal, navy, forest, burgundy, brown, plum…). Applied to all 10 categories; `designs.test.ts` now enforces 6/6 and ≥5 distinct dark backgrounds per category | done |
| 2026-10-04 | Marketing hero photo: replacing the notebook/headphones flat-lay (`marketing-1`) with a vibrant campaign scene; 60 new scene photos (slots 11–16 per category) + wider photo pools; generation with the lite image model (~$0.034/photo) because the balanced model is out of quota | in progress |

| 2026-10-04 | User: pure yellow `#FFDE4D` (Golden Brief, Business #4) and deep green `#10490F` (Evergreen, Business #6) as the main ground colour; explicit `ground` colour added to the palette engine | done |
| 2026-10-04 | W10 implemented: wash/banner/hex covers, contours/hexgrid/shapes decor, run colour, header `accent`, editorial layouts; applied to ~50 designs; 388 theme tests green | done (visual review of remaining categories pending) |

## 7. Next steps (in order)
1. Review screenshots of Case Studies, Strategy, Product, Sales, Pitch; fix weak spots.
2. W5: category-specific sample decks (placeholder copy + layout mix), so previews differ in structure.
3. W4: new content layouts (pillars, icon-cards, journey, funnel, swot) from the reference images.
4. W7: finish photography (reword blocked prompts; add category-specific sets).
5. W6 pass 2: replace remaining repeated palettes/fonts; move Town Hall → Team etc.
6. W8: style filter chips; W9: e2e + full regression.

## Round 2 — editorial templates (2026-10-08)

Owner request: 3 more templates in each of Education, Business, Pitch Deck, Sales and Marketing, in the style of MagicSlides' editorial templates (serif headlines with a coloured italic phrase, hairline rules, restrained colour, a few bold exceptions such as hazard-tape safety training). **15 new designs, appended after the existing ones, so they are Pro and the three free designs per category are unchanged.** Catalogue: 122 → **137**.

New engine options (additive; nothing existing changes):
- header **`duo`** — hairline across the top; the closing ~40% of the title is italic and in a brand colour that reads on the slide. Also applied to photo covers and plain covers.
- decor **`rules`** — editorial hairlines under the top margin and above the bottom margin, with a short accent mark at each start.
- decor **`hazard`** — warning-tape bands (yellow with near-black chevrons) along the top and bottom edges.

| Category | New designs (mode) |
|---|---|
| Education | Recitation (light), Studio Practicum (light), Safety Briefing (dark, hazard tape) |
| Business & Strategy | Case Method (light), Ledger (light, monospace), Boardroom Noir (dark) |
| Pitch Deck | Term Sheet (light), Investor Letter (light), Demo Day (dark) |
| Sales | Proposal Letter (light), Deal Desk (light), Closing Room (dark) |
| Marketing | Editorial Calendar (light), Poster Wall (light), After Dark (dark) |

Light/dark balance is now "within one of half and half" per category (Pitch / Sales / Marketing / Education 8 + 7, Business & Strategy 9 + 8; the other five categories stay 6 + 6). The reference templates were only visible for Education (the MagicSlides dashboard needs a login), so the other four categories follow the same editorial language rather than specific reference slides.

Checked: all 137 designs compose with no overflow or contrast errors (theme tests), contact sheets reviewed for each new design.

## Round 3 — templates that differ by how their slides are BUILT (2026-11-29)

Owner: "we have templates but everything in the same slides layout" — 3 new templates each in Business & Strategy, Pitch, Education, Sales and Marketing, with layouts that suit the category, light and dark mixed. Cause found: one composition per slide type and one sample deck per category (W4 and W5 above were never built), so Round 2 changed only colour, type and ornament. Structure approved by the owner before building:

1. **Several compositions per slide type, chosen per design** — `style.layouts` (`{ metrics: 'rings', process: 'ladder' }`), drawn by `packages/theme/src/layout/variants.ts`. A composition that does not fit a slide (narrow canvas, too many items) falls back to the slide type's default. `style.diagram: 'editorial'` still works (it maps to the editorial set).

   | Slide type | Compositions |
   |---|---|
   | metrics | default cards · wash · rings · strip (scoreboard) · hero (one big + list) |
   | process / timeline | default cards · chevrons · ladder · zigzag |
   | comparison | default columns · versus (two coloured halves, "vs" disc) |
   | agenda | default list · split · tiles |
   | matrix | default grid · hub |
   | big-number | default · corner · banner |
   | quote | default · marks |
   | roadmap | default chevrons · track |
   | team | default cards · circles |
   | chart | default · wide |
   | funnel *(new)* | default trapezoids · bars |
   | swot *(new)* | default 2×2 grid · letters |
   | pricing *(new)* | default cards (rows on square/tall slides) · columns |
   | pillars *(new)* | default cards · temple |
   | quiz *(new)* | default grid · panel — the right answer is revealed on the presenter's click (slide effects, every plan) |

2. **Five new slide types** in the schema, the AI prompts (with the same "real numbers only" rules: pricing needs the person's prices, funnel figures are checked like chart figures), the assistant's layout guidance, the editor's insert list and slide rail.
3. **A sample deck per template** (`templates/template-samples.ts`) for the new 15, written for each template's compositions; their fictional names are on the "sample words must never ship" list (services/api generation/quality.ts uses `ALL_SAMPLE_DECKS`).
4. **15 templates** (catalogue 137 → 152): Keystone (free), Graphite Council, Walnut Study · Runway (free), Afterglow, Series B Noir · Clear Proposal (free), Night Shift, Ember · Spotlight (free), Neon Night, Velvet · Lesson Plan (free), Night Class, Lecture Hall. One light + two dark per category (each category is now within one of half-and-half); the light one is free for Starter (`free: true`), so these five categories have 4 free templates.

Engine fixes found on the way (structural, not template-specific): the contrast check now treats polygon shapes as backgrounds; the bullet indent depends on the symbol (✓ → ● need more room, `bulletIndent`) in the renderer AND the text fitter (the fitter did not know the bullet before); avatar initials use only words that start with a letter; the hub label's longest word never breaks.

Checks: theme 1,031 tests (every composition × every design × every aspect: overflow, contrast, nothing off the slide); e2e 105 (browser-measured text fit, all templates), 121 (free template opens as its own deck, Pro locked + refused by the server, quiz reveal on click while presenting), 122 (real model: the AI uses the new slide types where the words ask for them).

**Next (owner: "new 15 now, older later"):** give the existing 137 templates their own `layouts` and sample decks, category by category, each reviewed with screenshots.

## Round 4 — three families of compositions, inspired by MagicSlides' editorial templates (2026-11-30)

Owner: 3 more templates each in Business & Strategy, Pitch, Education, Sales and Marketing; layouts different from every current template, and the 3 of a category must not share a layout. Reference studied: magicslides.app/dashboard/templates (Board Pre-Read, Demo Day Pitch, STEM Deep-Dive, Brand Application — covers and inner slides captured). What makes them look designed: editorial hairline tables and ruled columns; founder memos with outlined boxes, one ink box and arrows; bold brand decks with full-colour panels, figure rows on colour and offset photo frames.

Built (`packages/theme/src/layout/families.ts`): **three families**, each a complete set — the cover plus metrics, process/timeline, comparison, agenda, big number, quote, split image, pillars, SWOT, pricing, funnel, quiz, team and roadmap — 46 new compositions, none shared with each other or with earlier sets (tested):

| Family | Look | Covers and signature slides |
|---|---|---|
| **dossier** | editorial document | photo down the left edge + accent bar; scorecard ledger; ruled columns; essay comparison; index agenda; figure between rules; Gantt roadmap; SWOT rows; pricing ledger; stair funnel |
| **memo** | founder memo | heavy title + photo band at the foot; outlined boxes with one ink box; arrows between steps; before/after; big-number agenda; the ask on an ink slide; segment-bar funnel |
| **brand** | bold colour | full-colour cover with offset photo frame; figures along the foot of a colour slide; split screen; two-column agenda; number in a colour panel; portrait quote; rings; SWOT cross; plan spotlight; pills funnel; vertical roadmap |

A design names a family with `layouts: { ...FAMILIES.memo }` (the cover key is `title`). Family quote and big-number compositions replace the photo composition (`own: true`); the round-3 ones still give way to it. Every family text box is checked against the colour really behind it, ornaments included (`legible` / `bgAt` in layout/ink.ts).

Templates (catalogue 152 → 167): Board Paper (free), Operating Memo, Signal Blue · Founder Memo (free), Data Room, Raise · Problem Set (free), Study Card, Seminar · Deal Memo (free), Proposal Brief, Close Plan · Campaign Brief (free), Launch Memo, Brand Book. Each category: dossier + memo light, brand dark (2 light + 1 dark, within one of half-and-half); one light template free. Each has its own sample deck in `template-samples.ts`.

Older issues the new tests exposed and fixed: outlined cards reported the card colour instead of the slide behind them (`cardBgHex`); the picture-background slide's secondary text missed 4.5:1 over a white photo in one design; the photo big-number label could fall under a design's ornament.

### Round 4 — rework after owner review (2026-11-30, in progress)

Owner rejected the first cut: (1) "create the different layout for each and every template" — the three families were repeated in every category (Study Card = Founder Memo = Deal Memo = Launch Memo); (2) Study Card is "just simple text slides" — every template needs real data slides; (3) the *brand* look (full-colour cover with offset photo, e.g. Seminar) is rejected everywhere; the photo-band split slide is weak.

Rules for the rework (enforced by a test):
- every round-4 template has its OWN cover and its OWN composition for every slide type in its deck; no composition is shared by two templates (old or new);
- every deck is data-led: a chart, a table and one more data slide (figures, big number, funnel or pricing), plus three category diagrams, a picture slide, cover and closing (9–10 slides);
- removed: cover `brand`, metrics `band`, comparison `split-screen`, quiz `band`, split `offset` and `band`.

Assignment (cover · chart · table · data · three others; N = new composition):

| Template | Cover | Chart | Table | Data | Others |
|---|---|---|---|---|---|
| Board Paper | dossier | panel N | hairline N | metrics ledger | agenda index · swot rows · roadmap gantt |
| Operating Memo | memo | band N | ink N | metrics boxes | process flow · comparison before-after · pillars alternate |
| Signal Blue | sidebar N | split N | accent N | big-number panel | swot cross · roadmap vertical · quote portrait |
| Founder Memo | wordmark N | kpis N | minimal N | big-number statement | funnel segments · pricing boxes · team boxes |
| Data Room | frame N | tab N | max N | funnel stairs | team roster · quote ruled · comparison essay |
| Raise | cutout N | latest N | banded N | pricing spotlight | funnel pills · team portraits · split circle N |
| Problem Set | notebook N | notebook N | framed N | big-number ruled | process ruled · quiz rows · split bleed |
| Study Card | flashcards N | card N | zebra N | metrics progress N | pillars hexes N · quiz boxes · process stairs N |
| Seminar | arch N | side N | dark N | metrics slash N | agenda two-column · pillars rings · timeline calendar N |
| Deal Memo | triband N | headline N | lastrow N | pricing ledger | comparison checks N · process arrows N · quote boxed |
| Proposal Brief | window N | ticks N | sidepanel N | metrics quad N | agenda numbers · comparison bands N · split polaroid N |
| Close Plan | horizon N | strip N | tinted N | funnel chevrons N | roadmap flags N · team org N · process segmented |
| Campaign Brief | grid N | minimal N | firstcol N | metrics mosaic N | pillars staggered N · funnel nested N · timeline weeks N |
| Launch Memo | poster N | circle N | stamp N | big-number stamp N | process checkpoints N · comparison diagonal N · split tile N |
| Brand Book | monogram N | share N | card N | big-number underline N | quote centered N · pillars blocks N · team persona N |

Status (2026-11-30): ☑ compositions (`layout/signatures.ts`: 13 covers, 15 charts, 15 tables, 7 data, 19 diagrams; rejected brand pieces removed) · ☑ designs + data-led decks · ☑ uniqueness test (`variants.test.ts`) · ☑ screenshots of all 15 reviewed and fixed · e2e: see commit

Found and fixed on the way (older code): `inkPanel` had its light/dark test reversed; quote slides on gradient designs recorded the wrong background; a column of years is no longer "highlighted as largest". Chart units that are currencies go in the title (the chart prints the unit after the number).

**Gallery order (owner, 2026-11-30): newest templates first.** Each round's rows carry `added` (round 3 `2026-11-29`, round 4 `2026-11-30`); `galleryOrder` / `DESIGNS_NEWEST_FIRST` (templates/build.ts) sorts newest round first, catalogue order inside a round. Used by every list a person browses: website gallery, `/free-templates/[slug]`, the templates page ItemList, the header menu, "related" on a template page, the editor's templates page, Style drawer and Brand themes picker. Only display order changes — `index` (and with it which designs are free and their photos) stays the row position. A new round: give its rows the day's `added` date. Back-end picks (AI design choice, assistant lists) keep catalogue order.

## Round 5 — 15 more templates, three per category (2026-12-01)

Owner: 3 completely new templates in each of Marketing, Sales, Pitch, Business & Strategy and Education; each with its own recognisable identity, no colour-only variants of an existing layout, working with generation, the editor and every element type (text, pictures, charts, tables, shapes).

Rules (the round-4 rules, unchanged):
- Every template has its OWN cover and its OWN composition for every slide type in its sample deck; no composition (`layout/name`) is shared by any two templates, old or new (test: `variants.test.ts`).
- Every sample deck is data-led: a chart, a table and a data slide (figures, big number, funnel, pricing or metrics), three diagrams, a picture slide, cover and closing (13 slides since 2026-12-02: owner asked for 12-15; the extra slides reuse the template's own compositions, no new layouts). Fictional organisations only, sample figures flagged.
- Per category: 1 light (free for Starter) + 2 dark, which keeps every category within one of half-and-half light/dark (11/10 → 12/12; strategy 12/11 → 13/13).
- New rows are appended per category (`templates/r5/<category>.ts`), `added: '2026-12-01'`; photo seeds 0-15 from the category's own library (no AI images).
- Text sizes follow the type scale (no tiny table or label text); every text box is checked against the colour really behind it (`legible`).

Where things live: compositions `layout/r5/<category>.ts` (building blocks in `layout/r5/kit.ts`), design rows and sample decks `templates/r5/<category>.ts`. Look at slides with `node e2e/shoot-template-slides.mjs <out.png> <template-id,…>`.

Built 2026-12-01 (catalogue 167 → 182; five agents, one per category, then reviewed by the lead slide by slide):

| Category | Light, free | Dark | Dark |
|---|---|---|---|
| Marketing | Media Kit (magazine media kit: masthead cover, rate card, issue calendar) | Studio Reel (film clapper cover, viewfinder chart, call sheet, film strip, storyboard) | Moodboard (taped collage cover, sticker chart, swatch table, burst number) |
| Sales | Quote Pad (estimate form cover, itemised invoice table and pricing) | Deal Radar (radar cover, sweep chart, ring funnel, priority matrix) | Leaderboard (podium cover, ticker chart, league table, roster) |
| Pitch | Bento Pitch (bento tiles everywhere) | Deep Tech (lab instrument panels, scales, schematic) | Impact Fund (terrain and sun cover, stat ring, ladder, terraces) |
| Business & Strategy | Swiss Grid (strict grid, red rules, figures) | Command Center (console, status lights, RAG roadmap, heat map) | Horizon Plan (rising sun, strategy stack, waypoints) |
| Education | Syllabus (12-week grid cover, binder chart, bookmark table) | Observatory (orbit cover, plate chart, console table, lab log) | Art Room (paint-bar cover, framed canvas, rubric table, paint tubes) |

105 new compositions (7 per template), none shared with any other template (test: variants.test.ts, now covering all 30 signature templates). Every deck is data-led (chart, table, a data slide, diagrams, a picture slide).

Checks: theme 1,359 tests; full repo suite green; all 15 sample decks exported to .pptx and opened in the real PowerPoint (no repair, slide counts right); every slide of every template looked at in a rendered preview (also by its own agent).

Found along the way: the preview page needed a `<!doctype html>` (quirks mode drew every table far too small, which is probably why round 4's Brand Book table looked tiny); the new tables size their own text (up to 44-52 px). Known limits: the preview does not load the web fonts (line wraps are approximate); a few small decorative labels on the Quote Pad cover are fixed English; the sample photos come from the shared category library and do not always match the sample topic (a real deck brings its own).


## Round 6 — 20 more templates built to what each category needs now (2026-12-03)

Owner: 3 more templates in each of Business & Strategy, Marketing, Education, Sales and Pitch, and 5 in Product. Each has its own theme AND its own layout, content that fits the category, and 13–15 slides. Built to what is trending and what people need in such decks today (web research per category).

Rules: the round-4/5 rules, unchanged.
- Every template has its own cover and its own composition for every slide type in its deck.
- Every deck is data-led.
- Pictures come from the category library only.
- The type scale and the `legible` checks apply.

The split per category is 2 light (one free for Starter) + 1 dark; Product is 3 light (one free) + 2 dark. Every category stays within one design of half light, half dark. New rows go in `templates/r6/<category>.ts` and compositions in `layout/r6/<category>.ts`, with `added: '2026-12-03'`. The covers of all rounds are merged in `layout/rounds.ts`.

Built 2026-12-03 (catalogue 182 → 202; six agents, one per category, each did its own web research; then the lead reviewed every slide):

| Category | Light, free | Light | Dark | From the research |
|---|---|---|---|---|
| Product (5) | Ship Log: release notes as a developer tool (commit graph, changelog, diff, diffstat) | Now Next Later: pinboard roadmap (lanes, impact × effort stickies, scored backlog); Feature Tour: showcase with screenshots and numbered hotspots, phone steps, feature-tick table, pricing tiers | Launch Keynote: stage-lit launch (spotlit numbers, pricing on pedestals, launch dates); Cohort Review: product-led metrics (north star, AARRR funnel, retention heat table, experiment loop) | Launch: problem → value → how it works → specs → pricing → availability → call to action. Now/next/later replacing dated roadmaps. Showcase decks lead with screenshots. Reviews centre on activation, retention and cohorts |
| Business & Strategy | Bullseye: OKR plan on target rings (one goal, objective tree, key results, ease × impact) | Pre-Read: board pre-read as binder pages (answer-first charts, scorecard against plan, options A/B, decisions asked) | Transit Map: transformation as a metro map (workstream lines, route roadmap, departures-board table) | Executive summary first; KPIs and P&L against plan; risks; decisions on their own slide; today → target, owners and a benefits ramp |
| Marketing | Flight Plan: campaign brief as a boarding pass (personas, from/to message, channel budget, 12-week flight path, content calendar) | Feed Report: social and content report as a feed (story-ring figures, creator table, content audit, top posts) | Mixdown: channel mix and budget on a mixing desk (fader figures, LED-meter funnel, last-click vs data-driven attribution) | Reports lead with results against goals, then efficiency; creator and user-made content per creator and format; attribution compared side by side; go-to-market with personas, positioning and a timeline |
| Education | Exit Ticket: lesson deck on tickets (objectives, hook number, worked example, quick check with the answer on click, exit ticket) | Journal: thesis defence as a journal paper (research questions, method flow, booktabs tables, captions) | Skill Tree: gamified training (levels, XP bars, quest timeline, rubric, level check) | Objectives first, chunked content, a knowledge check and recap; the standard defence order; measurable outcomes, levels, rubric |
| Sales | Business Case: buyer-centred proposal (their words, cost of doing nothing, goals → how we meet them, payback curve, 3-year ROI, pricing steps, mutual action plan) | Quota Line: quarterly sales review in bullet graphs (bookings ÷ quota, pipeline conversion, forecast categories, rep league table banded by attainment) | Battlecard: competitive enablement as playing cards (where we win / they win, head-to-head with "say this", objections by suit, talk track) | Proposals written from the buyer's side with ROI, proof and a mutual action plan; reviews lead with the verdict and forecast categories; battlecards with landmines, objections and a talk track |
| Pitch | Hockey Stick: Series A deck (TAM/SAM/SOM circles, traction, unit economics, competition map, team, the ask on the curve) | Climate Stripes: climate-tech deck (warming stripes, impact next to revenue, carbon avoided, a band that cools over time) | Countdown: demo-day deck (one huge number per slide in a stopwatch dial) | Series A wants proof before vision (traction first, unit economics); demo day: one idea and one number per slide; climate: checkable impact next to revenue |

New compositions: about 150, none shared with any other template (`variants.test.ts` now covers all 50 signature templates). Each deck has 13–15 slides, 11–12 of them in the template's own compositions, with fictional organisations and the sample-figures note on every figure slide.

Checks:
- theme 1,596 tests (was 1,359), full repo suite;
- every slide of the 20 decks looked at in the preview, by its agent and again by the lead;
- all 20 decks made in the app from the template, exported to .pptx through the editor's Export menu and opened in the real PowerPoint: no repair, slide counts right.

Known limits:
- The preview does not load web fonts, so its line breaks are approximate (Bebas, Space Mono).
- Pictures at the bottom of a long multi-template preview sometimes are not loaded yet when it is shot (they are there when a template is shot alone).
- Sample photos come from each category's library and do not always match the topic.
- A few compositions fall back to the default layout when the words are too long for their room (`hk-forces`, `hk-market`, `hk-field`, `cdn-dials`).
- Some small readouts use fixed symbols (≥ 100%, ÷, +, −).

## Round 8 — every template draws every slide type its own way (2026-12-03)

**Owner's complaint:** switching templates in the editor changed only colours and fonts on most slides; "it's not like some template will change and some will not… fix this properly".

**Cause (measured):**
- A content slide type is drawn the template's own way only if the template names a composition for it (`style.layouts`).
- The 137 original templates had none. 69 used the one default per slide type. 68 used the one shared "editorial" set, the same 6 picks for all 68.
- Rounds 3 to 7 have their own compositions, but only for the 9 to 13 slide types of their sample decks.
- Four slide types (title-body, data, case-study, architecture) could not take another composition at all.
- So for most (template, slide type) pairs, two templates drew the same default. Switching between them could only recolour those slides.

**Structure (no special cases):**
1. **Every content slide type has variants.** title-body, data, case-study and architecture now go through `drawVariant` like the rest (`layout/variants.ts`). `composeSlide` draws every content slide through it.
2. **A shared composition pool** (`layout/pool/`, prefixes `sl-` lists, `sd-` data, `sp-` people, `sc-` covers): 35 list, 31 data and 33 people compositions, about 8 per common slide type and 3 to 5 per rarer one, plus 14 covers. Each is generic: colours, fonts, card and header style all come from the template. Each carries a mood (bold / clean / editorial). The shareable older compositions (the defaults, round 3's, the unowned family ones) are in the pool too. Bespoke compositions (rounds 4–7) are never handed to another template.
3. **A complete layout set per template.** `templates/layout-assignments.ts` is a generated, committed table. It gives each template a pool composition for every content slide type it does not draw its own way; the template's own compositions always win. It is made by `templates/assign.ts` (`_assign-layouts.test.ts` writes it):
   - The cost is the square of how many slide layouts two templates share. Pairs in the same category count three times, since those are the templates people compare.
   - A mood mismatch costs extra (the template's mood comes from its card, header, fonts and ornament).
   - The table is deterministic and committed. Adding a composition later (`fill`) never reshuffles templates people already use. `rebalance` was used once, when the pool was built.
   - The row's own layouts stay separate (`OWN_LAYOUTS`). The round-4+ uniqueness checks read those.
4. **Checks** (`templates/assign.test.ts`):
   - Every template names an existing composition for all 22 content slide types.
   - The committed table is complete and up to date.
   - Own compositions win, and nothing bespoke is shared.
   - A bound on how many slide layouts any two templates share (overall and within a category).
   - Every pool composition really draws its own arrangement: with ordinary content at 16:9, no two compositions of a slide type produce the same geometry.
   - Every composition is also checked in all 204 designs × 4 sizes at maximum content (`variants.test.ts`).

**Also fixed on the way:** the data slide's figure cards now wrap two by two on a square slide instead of shrinking their labels until they overflow. The new data-slide check found it.

**Tooling:** `node e2e/shoot-template-slides.mjs <png> pool:<type>/<name>,…` draws a pool composition in six contrasting templates, with short and long content.

**Limits, stated honestly:**
- Many compositions need a wide slide (`fits`). On 4:3, 1:1 and 9:16 some fall back to the slide type's default, so on those sizes switching changes fewer slides.
- Covers on 1:1 and 9:16 still come from the template's kit: the pool covers decline those sizes.
- The template preview tool does not load web fonts, so a few tall uppercase titles (Oswald) measure one line shorter in the preview than in the editor.

**Covers follow the template too.** The cover ('title' in the table) draws the title, section and closing slides. 14 shared covers (`layout/pool/covers.ts`, about five per mood), each with and without a picture, using the template's photo frame where it suits. Every template now has its own cover or a pool cover; before, the 137 original templates shared 9 kit covers.

**Overflow guard.** `drawVariant` first draws a non-default composition on a scratch copy. If any text box would overflow (the validator's own measure), the slide type's default is drawn instead. Long real content therefore never breaks a composition; at worst that one slide looks like the default. The checks include heavy chart and table samples, which found 6 bespoke compositions that overflowed (fixed by the guard).

**Result (measured on the committed table, 23 slots = 22 content slide types and the cover):**
- Any two templates share 2.85 slide layouts on average. Before, two original templates shared about 20 of 22.
- The worst pair shares 8, the worst pair in one category 5. The test holds these bounds (mean ≤ 3, worst ≤ 8, same category ≤ 5).
- Switching between any two templates now changes how almost every slide is built, not only its colours.

**One table measure (2026-12-04).** Every composition that places a table sizes it with `layout/table-fit.ts` `fitTable`. Before, about 16 round templates had their own rough copy, and a pitch-blue-haze table spilled out of its panel and off the slide.
- It uses the renderer's own rules: `TABLE_LINE_HEIGHT` and `TABLE_CELL_PAD` in validation `table-style.ts` are used by both SlideCanvas and the measure. Table line height used to be the browser default, which differs per font.
- Words are measured in the deck's fonts. Columns start from the design's own proportions, then each column is widened to hold its longest word and any short cell ("7 months") on one line.
- Its height is the real height, never cut to the room. `drawVariant`'s overflow guard also gives way to the default composition when a table runs past the slide's bottom edge.

## Round 7 finished, glass and featured order (2026-12-08)

- **Built from the owner's reference pictures:** Big Swirl (marketing, `swl-`), Fieldwork (strategy, `fw-`), Group Project (education, `gpj-`), Harbour Gold (product, `hgd-`), with the earlier Red Label, Ash Case, Bluemark, Blue Hour, Violet Star, Blue Haze, Thesis (Viva) and Purple Brand. Catalogue 217. All four new decks exported from the real editor and opened clean in PowerPoint. Still stubs with no reference: ad brief, green marketing, study guide (the owner sends screenshots).
- **Red Label's own pictures** (`apps/web/public/template-assets/red-label-a…d.jpg` with `w768`/`w1280` copies: the website draws every template picture from those folders, so a picture must live in `template-assets` itself): five arch windows on the cover and the closing, and one picture each on the insight, section and big-number slides.
- **Glass:** new card style `glass` (a faint white wash and a hairline edge) and new decor `aurora` (two soft clouds on a dark ground), used by Product Vision. A cloud's end colour is worked out so no channel clamps below zero; a clamped end colour left a visible ring round every radial glow. Group Project's lights are now stacks of see-through ellipses (a real blur, no seam where two lights overlap).
- **Featured order:** `FEATURED_DESIGN_IDS` (`templates/build.ts`) lists the templates every gallery shows first; then newest first.
- **Lighter photo layers** on the Harbour Gold and Bluemark covers and closings (strong behind the words, light on the other side).
- **Test setup:** `services/api/vitest.config.ts` blanks `TURNSTILE_SECRET_KEY`, since a developer's real Turnstile secret in `.env` makes every test sign-up fail.
