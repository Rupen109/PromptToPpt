# Template keywords and de-duplication (SEO audit action #19), 2026-12-10

Goal: template pages that Google can tell apart and that match what people type, so more of the 217 pages are indexed, rank, and get clicked.
Honest limit: nobody can promise a ranking. This improves relevance and click-through (the title and description someone sees); authority (links, mentions) is what moves a new site up, and that is the profiles/outside-proof work (#11, #22).

## 1. What was wrong

- 217 template pages. Only 80 had a sample deck of their own. **137 showed their category's generic deck**: ten groups of 12-17 pages with identical slides and speaker notes (the audit had sampled 27 pages and seen 8).
- Most of those 137 are NAMED for a topic people search ("Tech Radar", "Release Notes", "Annual Review", "OKR Cycle", "Incident Review") but showed a deck about nothing in particular. A "Tech Radar" page without a radar is a bounce.
- Titles led with the design's own name ("Free Ledger: Strategy presentation template"). Nobody searches "ledger".

## 2. Evidence used

1. **Search Console, 2026-11-02..12-05** (`gsc-baseline-2026-12-07.md`): the template pages Google already shows are the topic-named ones: `product-release-notes` 131 impressions at position 6.6 with 0 clicks (a title/description problem); `tech-tech-radar` ("technology radar template", 15 impressions, position 30); `strategy-vision-2030` (position 4.4, 1 click).
2. **Google autocomplete, 2026-12-10** (`template-autocomplete-2026-12-10.json`: 5 seeds x 8 modifiers x US and India per category, about 725 distinct suggestions). It is what people type, not volume.
3. **Google results for six queries** (pitch deck template free; sales presentation template ppt free download; product roadmap presentation template; annual review presentation template; case study presentation template ppt; technology radar template).

## 3. What the research says

- Searchers write **"{topic} presentation template"**, then "free", "free download", "ppt", "powerpoint", "google slides". In India "ppt" dominates ("startup pitch deck ppt", "school annual report ppt template", "hr presentation ppt template free download").
- Strongest topics by category (times a suggestion repeated): pitch - startup pitch deck, investor presentation, seed/series A; sales - sales presentation, business proposal, project proposal; marketing - marketing plan presentation, social media report, marketing strategy; strategy - business plan presentation, business strategy, strategic plan, annual review; product - product roadmap, product launch, product presentation; tech - technology presentation, technical presentation, software architecture; reports - annual report, quarterly business review, financial report, monthly report; education - lesson plan, training presentation, college presentation; case studies - case study ppt, consulting presentation; team - HR presentation, team introduction, employee onboarding, team meeting.
- **Head terms are owned by big libraries** (Template.net, SlideEgg, Slidesgo, Piktochart, Visme, Microsoft Create, ClickUp, Canva). A 2-month-old site will not beat them on "pitch deck template".
- **Niche topic terms are winnable**: "technology radar template", "annual review presentation template", "release notes", "OKR", "incident review", "risk register" have few strong dedicated template pages. Dedicated pages whose title is the exact topic are what rank there.
- Competitor titles read "{Topic} Template", "Free {Topic} PowerPoint and Google Slides Template", "{Topic} PPT". We cannot say Google Slides or download: the editor works in the browser, paid plans export PowerPoint and PDF (claims register rule, kept).

## 4. What was built

1. **Topic sample decks** (`packages/theme/src/templates/topic-samples*.ts`): a design now shows its own deck, else its TOPIC deck, else its category's. Wave 1 = 20 decks: strategy (vision 2030, annual review, OKR cycle, market entry, risk register), product (roadmap studio, product launch, release notes), reports (quarterly results, monthly metrics), tech (tech radar, incident review), case studies (success story), team (welcome aboard, team intro, all hands), pitch (seed round), sales (proposal pro, pipeline), marketing (content calendar). Fictional companies; every figure flagged as a sample; tested (valid slides, 9-11 slides, varied layouts, readable in every design, pictures, no real brand names, unique).
2. **Topic-led titles, headings and descriptions for all 217 pages** (`apps/web/lib/template-seo.ts`): 186 templates named for a topic lead with the searched phrase ("Technology Radar Presentation Template", "Free Seed Round Pitch Deck Template"); 31 style-named ones keep their name plus the category phrase. "Free" only on free templates. Every title and heading is unique. A topic description says how many slides and which slide types the deck really holds. Each pair of templates has its own distinct phrase (no two pages compete for one query).
3. The template page describes a topic/own deck by its real slide titles, and lists its slide types.
4. Landing-page secondary keywords updated from the autocomplete (business plan, annual report, quarterly business review, business proposal, employee onboarding, case study ppt...).
5. Tests: `topic-samples.test.ts` (including a ratchet: at most 117 designs may still show a generic deck, at most 15 per category) and suite 145 check #19 (all 217 pages: unique title and heading, topic phrase first, "Free" only on free templates, 109+ different decks shown).

## 5. Wave 2 (done 2026-12-10)

All 117 remaining designs got their own topic deck (`topic-samples-c.ts` reports, case studies, team; `-d.ts` education, tech; `-e.ts` pitch, sales; `-f.ts` marketing, strategy, product). Every one of the 217 template pages now shows a different deck that matches its name (217 distinct decks, 216 distinct opening slides). Same rules and tests as wave 1; the ratchet is now zero: `topic-samples.test.ts` fails if any design shows its category's generic deck, so a new template must come with its own or a topic deck. Cover pictures regenerated (117 changed, 3.7 MB total). Suite 145 #19 expects 216+ distinct openings.

## 6. How to know it worked (re-check 2027-01-09 and every 4 weeks)

Re-export Search Console and compare with the 2026-12-07 baseline for: impressions and clicks on `/templates/*` (baseline: product-release-notes 131/0, tech-tech-radar 23/1, strategy-vision-2030 19/1); position for "technology radar template", "annual review presentation template", "release notes template"; the Pages report (how many of the 217 are indexed: not in the baseline export). A title that earns impressions but no clicks (like release notes at position 6.6) means the description or title needs another try, not more keywords.
