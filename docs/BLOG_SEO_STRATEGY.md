# SlidesDone blog: audit, content strategy, topics and 90-day calendar

Prepared 2026-12-07. Nothing in the code has been changed. This file is the audit and the plan; the owner decides what is built (section 10).

Companion files: [docs/blog/first-five-briefs.md](blog/first-five-briefs.md) (Deliverable D) and [docs/blog/01-how-to-turn-a-pdf-into-a-presentation.md](blog/01-how-to-turn-a-pdf-into-a-presentation.md) (Deliverable E, ready to paste into the dashboard).

**How to read the evidence.** Every statement here is one of three kinds, and is marked when it matters:
- **Verified**: read in the repo or on the live site on 2026-12-07.
- **Found**: seen in a real search on 2026-12-07 (results are vendor-written; see 3.2) or in the 2026-10-28 Google-autocomplete harvest (`docs/seo/keywords-autocomplete-2026-10-28.csv`, 600 queries).
- **Assumption**: my estimate. No search volumes or difficulty scores exist in this project (no paid SEO tool), so none are quoted. The owner supplied a Search Console export on 2026-12-07 (real impressions, clicks and positions for the site's first 33 days: `docs/seo/gsc-baseline-2026-12-07.md`, analysed in section 12).

---

## 1. Audit

### 1.1 Current blog architecture (verified)
- **Storage and writing.** One table `post` (`services/api/src/db/schema.ts`) holds blog, news and guides (`kind`). The owner writes in the editor app at `/admin/posts`: Markdown body, cover picture, tags, SEO title and description, draft / publish / schedule, "Featured". No raw HTML is allowed.
- **Delivery.** The website (`apps/web`) reads `/api/v1/content/*` from the API, caches 60 s, and refreshes at once on publish (`WEB_REVALIDATE_URL`, `REVALIDATE_SECRET`). Routes: `/blog`, `/blog/[slug]`, `/blog/rss.xml`; news lives at `/trending` (the older doc says `/news`); guides at `/guides`.
- **Rendering.** `components/content/Article.tsx` and `packages/ui/src/Markdown.tsx` (prose styles in `prose.css`). The renderer already supports heading ids, safe external links (`nofollow noopener`), lazy inline images, **captions** (`![alt](url "caption")`), video with poster, and wide tables.
- **Live state.** 0 blog posts, 19 guides. `/blog` is live, indexable and in the sitemap, and says "The first articles are coming soon."

### 1.2 SEO already in place (verified)
Per-post title, description (`seoTitle` / `seoDescription` with fallbacks), canonical, Open Graph `article` and Twitter card, `Article` + `BreadcrumbList` JSON-LD, a `Blog` JSON-LD on the list page, sitemap entries with real `lastmod`, RSS with `rel="alternate"`, `llms.txt` / `llms-full.txt` list every post, `robots.txt` welcomes search and AI crawlers, Organization + WebSite + SoftwareApplication graph site-wide, FAQ markup on tool pages, Google Analytics loaded only after the visitor accepts cookies. `docs/SEO_AEO.md` records the rest and the re-runnable crawl `e2e/seo-audit.py`.

### 1.3 What is missing or weak (verified in code)
| # | Finding | Why it matters |
|---|---|---|
| 1 | **Cover image** is a plain `<img>` with no `width` / `height`, no `srcset`, no priority hint, served from the API origin at upload size (`Article.tsx:45`). Inline images have no dimensions either. | Layout shift and slow largest paint on exactly the pages we want to rank; image SEO was a stated requirement. |
| 2 | **Article JSON-LD** is `Article` with the author as an `Organization`, a `publisher` that is not linked to the site's Organization node and has no logo, no `image` when there is no cover, no `inLanguage`, `wordCount` or `keywords`. | Weaker eligibility for article features and weaker author trust signals. |
| 3 | **No visible "Updated" date**, and `dateModified` is the row's `updated_at`. | Freshness is invisible to readers; a typo fix would also look like a content update. I did not verify exactly which saves touch `updated_at`. |
| 4 | **Table of contents only for guides** (`isGuide`), although the API already returns `headings` for every post. | Long how-to articles need it. |
| 5 | **Breadcrumb is a back link only**; the trail exists only in JSON-LD. | Markup should match what is visible. |
| 6 | **Topics are `?tag=` filters** whose canonical is `/blog`. | No indexable topic hubs, so no cluster pages and no pillar structure at the site level. |
| 7 | **One fixed CTA** at the end (`TryCta` → plain `/signup`). No per-article CTA, no in-article CTA, no source tag on the link. | Cannot say which article produced which signup. |
| 8 | **No attribution.** Google Analytics runs only after consent (opt-in), so it under-counts; I found no `utm`/source field on signup in the schema; no CTA click events. | The "does the blog grow SlidesDone" question is currently unanswerable. Search Console is the main source until this is fixed (see 6). |
| 9 | **Empty `/blog` is indexable** and sits in the sitemap at priority 0.8. | A thin page that Google may learn to ignore before there is content. |
| 10 | **Translation is client-side** (13 site languages): translated text is not crawlable. | Blog SEO is English-only. That is fine, but it means the "global audience" is reached through English search. |
| 11 | **Old planning docs are stale.** `docs/SEO_KEYWORD_PLAN.md` still uses the name "PromptSlides", says 1,106 queries (the CSV has 600), and its product facts (watermark, login) predate plans v5. | Do not build from it without re-checking. |
| 12 | **Keyword data is regionally skewed.** Its vocabulary is "ppt", "ppt kaise banaye", "for students", "without watermark": India / South-Asia search phrasing. | The brief's primary markets (US, UK, CA, AU) say "presentation", "slides", "PowerPoint". Assumption: the harvest was made from India. Search Console will show the real mix. |
| 13 | ~~Search Console status unknown.~~ **Resolved 2026-12-07:** the owner set it up and exported the first 33 days (section 12). Bing Webmaster Tools is still unknown. | There is now a baseline. |

### 1.4 Architectural risks
1. **Content lives in the production database, not in git.** No review, no diff, no staging copy. Mitigation: keep each article's source Markdown in `docs/blog/` (as done here) so there is a record, and copy from there.
2. **Seeded content never updates** (guides are insert-only), so product screenshots in guides and articles go stale silently. Needs the refresh process in section 7.
3. **Images are served through the API** with a year-long cache and no resizing; many large screenshots will slow pages for far-away visitors (the site has no CDN in front of Sydney for images that I could verify; do not assume one).
4. **Do not add raw HTML or a second CMS.** Everything needed (callouts, comparison blocks, a FAQ block) can be done by extending the existing Markdown renderer.
5. **A privacy-policy change is needed** before any first-party signup attribution (section 9, decision 3).

---

## 2. What the search results look like (found, 2026-12-07)

Six real searches (how to create a presentation with AI; best AI presentation makers 2026; ChatGPT prompts for presentations; turn a PDF into a presentation with AI; AI presentation maker in Hindi; AI pitch deck generator vs PowerPoint).

- **Head how-to and "best" queries are owned by vendors**: Gamma, Microsoft, Adobe, Canva, Beautiful.ai, Zapier, Visme, Piktochart, Plus AI, Prezi, presentations.ai, Genspark, MagicSlides. Their "best of" lists rank themselves; their dates are inconsistent and their claims are marketing.
- **"Turn a PDF into a presentation"** results are mostly *product landing pages* (Plus AI, Beautiful.ai, Decktopus, Slidesgo, Adobe), not helpful how-to articles. That is an opening for an honest article that explains the choice (keep the PDF's look, or rebuild it as a talk).
- **Prompt collections** (SlideModel, Plus AI, SlideUpLift) exist but are long lists of generic prompts. Openings: explaining *why* a prompt works, and prompts that name the source material.
- **Hindi / "ppt kaise banaye"**: MagicSlides, Canva, Genspark, Template.net; several results are low-quality auto-generated pages.
- **The one honest caution that recurs in the results themselves**: AI-generated decks can break when exported to PowerPoint, and numbers need checking. SlidesDone has a real answer to both (editable native PPTX; facts only from the user's sources).

**Consequence.** A new domain with no blog will not win "best AI presentation maker" or the bare "how to create a presentation with AI" soon (assumption: months, and not guaranteed). The plan therefore starts with specific problems where the product has a real edge, then builds the pillar and the comparison pages once there is a cluster behind them.

---

## 3. Deliverable A: content strategy

### 3.1 Positioning: what only we can write honestly
Every article must be useful without SlidesDone and must carry at least one thing a competitor's vendor blog cannot or does not say. The verified product edges that make that possible (each is in the guides today):
1. **Built from your own material.** PDF, Word, PowerPoint, Excel, CSV, e-mail, web or Google links, YouTube captions, pasted text, pictures, audio and video; spreadsheets and tables keep exact cells; slides remember the page or sheet a fact came from; the AI does not add numbers that are not in the sources.
2. **Research with citations** (Wikipedia on Pro and above; live web on Gold and Premium).
3. **Edit by asking** (Edit with AI), including from the selected object, and **Ask your deck**.
4. **Native, editable PowerPoint export** (text, tables and charts stay editable) on paid plans.
5. **120 deck languages** (the language list has 120 entries), including Hindi.
6. **Morph animation templates** in six families (Gold and Premium).
7. **Free tools with no sign-up**: PDF editor, merge / split / organise / compress, PDF to JPG, PDF to PPT (runs in the browser, OCR included), outline generator, YouTube transcript, audio and video, script to slides.

### 3.2 Audiences and what each needs
| Audience | Real problem | Best-fit pillars | Conversion path |
|---|---|---|---|
| Students | A deadline, a topic, a rubric; fear of copying | A, C | free account → first deck; free PDF tools |
| Professionals | A report becomes a board deck; a messy deck needs fixing | A, B, E | source-to-deck, Edit with AI, PPTX export |
| Founders | A credible 10-12 slide pitch | C, A | pitch templates, Morph, export |
| Marketers / sales | Campaign, results, proposal decks on a schedule | C, E | templates, brand kit, charts from data |
| Educators | Lesson slides and training from existing material | C, A | files and links to deck, languages |

### 3.3 Pillars and clusters
Pillars A to E are as in the brief. Clusters (each has one hub article; supporting articles link up to it and the hub links down):

| Cluster | Hub | Supporting | Site pages it links to |
|---|---|---|---|
| Sources to deck | #1 PDF into a presentation | Word, YouTube, link, Excel, notes, paper, report | `/free-tools/pdf-to-ppt`, `/free-tools/pdf-to-presentation`, `/free-tools/youtube-transcript-to-slides`, `/guides/make-a-deck-from-your-files` |
| AI workflow | #9 How to create a presentation with AI (pillar) | how to make a PPT using AI, text to PPT, improve a deck, outline, 30-minute workflow | `/ai-ppt-maker`, `/free-tools/presentation-outline-generator` |
| AI prompts | #11 Prompts for presentations | Can ChatGPT make a PPT, prompts for pitch decks, prompts for students | `/ai-ppt-maker` |
| Design | #20 Design principles | professional look, mistakes, fonts and colours, white space, slide count, rewrites | `/templates`, `/guides/change-templates-colours-and-fonts` |
| Students / Professionals / Founders / Marketers / Educators | one audience guide each | see table below | `/free-templates/*` collections, `/pricing` |
| Tools | #43 Free AI presentation makers | vs PowerPoint, Gamma alternatives, best-of | `/pricing`, `/about` |
| Data | #50 Choosing a chart | tables, before / after, presenting numbers | `/guides/charts-and-tables-from-your-data` |
| Motion | #54 Morph | animations, transitions | `/morph-animation-templates` |
| Languages | #58 Hindi | other languages | `/ai-ppt-maker` |

### 3.4 Avoiding overlap with pages we already have
The site already has a head-term page (`/ai-ppt-maker`), free tool pages that target "pdf to ppt", "outline generator" and similar, template collection pages, Morph pages and 19 product guides. Rules:
- **Tool and template pages own transactional queries** ("pdf to ppt converter", "free pitch deck templates"). **Blog articles own the informational ones** ("how to turn a PDF into a presentation", "what to put in a pitch deck") and link to the tool.
- **Guides are product steps** (which button). **Blog articles are the problem and the judgement** (what to do, why). A blog article never repeats a guide's click-by-click; it links to it.
- **One query, one page.** Before writing, search the site and `docs/blog/` for the same primary keyword. Overlapping topic pairs in the list below are merged: "can ChatGPT make a PPT" and "ChatGPT vs an AI presentation maker" are one article; "how to write a presentation prompt" and "AI prompts for presentations" are one article.

### 3.5 Quality gates (apply to every article before publishing)
1. A reader who never uses SlidesDone still leaves with the answer.
2. Every product claim is checked against the product-claims table (section 8); every number or third-party statement has a source or is removed.
3. No invented example presented as real: a made-up deck is labelled as an example; no fake reviews or testimonials.
4. Every image has a purpose, a real screenshot where a feature is shown, and alt text; none are AI-generated (project policy).
5. One H1; descriptive H2/H3; no keyword stuffing; length chosen by the topic.
6. One contextual CTA at the point where the product solves the step just described; no promotional link in an unrelated paragraph.

---

## 4. Deliverable B: topic research (60 rows, 59 distinct articles)

**Reading the evidence column.** "exact" = that exact phrase appears in the 2026-10-28 autocomplete harvest, and *n seeds* is how many different seed phrases surfaced it (a stronger signal than one, still **not** a volume). "related" = only longer queries contain it. "none" = no autocomplete evidence, so the topic rests on my judgement of intent and fit (assumption). Row #10 is merged into #9 (identical intent; two articles would compete with each other). Priorities: **P1** first 30 days, **P2** days 31-90, **P3** backlog. Intent: I informational, C commercial investigation, T transactional. Pillars: A tutorials, B design, C audience, D tools, E advanced.

| # | Working title | Primary keyword | Secondary keywords | Intent | Audience | Pillar | Cluster | Pri. | Autocomplete evidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | How to Turn a PDF into a Presentation: Convert It or Rebuild It with AI | how to make a pdf into ppt | turn pdf into presentation; pdf to powerpoint editable; ai ppt maker from pdf | I | All | A | Sources to deck | P1 | exact, 3 seeds |
| 2 | How to Make a Presentation from a Word Document with AI | ai ppt maker from word | word to powerpoint presentation; docx to slides; report to presentation | I/T | Professionals, students | A | Sources to deck | P2 | exact, 3 seeds |
| 3 | How to Turn a YouTube Video or Transcript into Slides | youtube video to presentation | youtube transcript to powerpoint; video to slides | I/T | Educators, marketers | A | Sources to deck | P2 | none |
| 4 | How to Turn a Web Page or Google Doc into a Presentation | website to presentation | link to slides; google doc to powerpoint | I/T | Professionals | A | Sources to deck | P3 | none |
| 5 | How to Turn an Excel Sheet into a Presentation (with Charts That Stay Exact) | excel to presentation | spreadsheet to slides; csv to powerpoint charts | I/T | Professionals, analysts | E | Sources to deck | P3 | none |
| 6 | How to Turn Meeting Notes or a Transcript into a Slide Deck | meeting notes to presentation | transcript to slides; notes to ppt | I | Professionals | A | Sources to deck | P3 | none |
| 7 | How to Turn a Research Paper into a Conference Presentation | research paper to presentation | paper to slides; thesis defense slides | I | Students, researchers | C | Sources to deck | P2 | none |
| 8 | How to Turn a Long Report into a Short Board Presentation | report to presentation | executive summary slides; annual report to ppt | I | Professionals | C | Sources to deck | P2 | none |
| 9 | How to Create a Presentation with AI (Step-by-Step Guide) | how to create a presentation with ai | make a presentation with ai; ai presentation workflow | I/C | All | A | AI workflow (pillar) | P1 | none |
| 10 | Merged into #9: same intent, so it is a secondary keyword of the pillar, not a second article | how to make ppt using ai | ai ppt maker from topic; make ppt with ai | I/T | All | A | AI workflow (pillar) | Merged | exact, 1 seeds |
| 11 | AI Prompts for Presentations: How to Write One That Gets a Better Deck | prompt to ppt | ai prompts for presentations; presentation prompt examples | I | All | C | AI prompts | P1 | exact, 1 seeds |
| 12 | Can ChatGPT Make a PowerPoint? What It Does Well, Where It Falls Short | can chatgpt make ppt | chatgpt powerpoint; chatgpt presentation maker | I/C | All | D | AI prompts | P1 | exact, 1 seeds |
| 13 | Text to PPT: How to Turn Any Text into Slides | text to ppt | paste text into slides; article to presentation | I/T | All | A | AI workflow | P2 | exact, 1 seeds |
| 14 | How to Improve an Existing Presentation with AI | improve presentation with ai | ai presentation editor; fix a messy deck | I/T | Professionals | A | AI workflow | P2 | none |
| 15 | How to Write a Presentation Outline Before You Open Any Tool | presentation outline | presentation outline template; slide outline generator | I | All | B | AI workflow | P2 | none |
| 16 | How to Make a PPT on Your Phone | how can i make ppt on mobile | presentation on mobile; make slides on android | I | Students | A | AI workflow | P3 | exact, 3 seeds |
| 17 | A 30-Minute Workflow for a Deck You Would Normally Spend a Day On | make presentation faster | presentation productivity; faster slide creation | I | Professionals | A | AI workflow | P3 | none |
| 18 | AI Prompts for Pitch Decks | pitch deck prompts | chatgpt pitch deck prompt; investor deck prompt | I | Founders | C | AI prompts | P3 | none |
| 19 | AI Prompts for School and College Presentations | presentation prompts for students | assignment presentation prompt; project ppt prompt | I | Students | C | AI prompts | P3 | none |
| 20 | Presentation Design Principles Everyone Should Know | presentation design principles | slide design basics; good slide design | I | All | B | Design | P2 | none |
| 21 | How to Make a PowerPoint Presentation Look Professional | make powerpoint look professional | professional slide design; improve ppt design | I | Professionals, students | B | Design | P2 | none |
| 22 | Common Presentation Design Mistakes and How to Fix Them | presentation design mistakes | bad powerpoint examples; slide mistakes | I | All | B | Design | P2 | none |
| 23 | How to Choose Fonts and Colours for Slides | best fonts for presentations | slide colour schemes; font pairing for ppt | I | All | B | Design | P2 | none |
| 24 | How to Use White Space in Presentations | white space in slide design | minimalist slides; less text on slides | I | All | B | Design | P3 | none |
| 25 | How Many Slides Do You Need for a 10-Minute Presentation? | how many slides for a 10 minute presentation | slides per minute; presentation length | I | All | B | Design | P2 | none |
| 26 | How to Write Slide Titles That Carry the Message | slide title examples | action titles; headline slides | I | Professionals | B | Design | P3 | none |
| 27 | Text-Heavy Slide to Clear Slide: Five Before-and-After Rewrites | how to reduce text on slides | too much text on slides; simplify slides | I | All | B | Design | P2 | none |
| 28 | Presentation Storytelling: A Structure That Works for Any Topic | presentation structure | storytelling in presentations; story arc slides | I | All | B | Design | P3 | none |
| 29 | How to Start and End a Presentation | how to start a presentation | presentation opening; presentation conclusion | I | Students, professionals | B | Design | P3 | none |
| 30 | Light or Dark Slides: When Each Works | dark mode presentation slides | dark vs light slide theme; projector contrast | I | All | B | Design | P3 | none |
| 31 | AI Presentation Maker for Students: How to Use It Well (and Honestly) | ai ppt maker for students | best ai presentation maker for students; ai presentation maker free for students | C/I | Students | C | Students | P1 | exact, 3 seeds |
| 32 | How to Make a PPT for a School Project | how to make ppt for school project | school presentation ideas; project presentation tips | I | Students | C | Students | P2 | exact, 2 seeds |
| 33 | AI Presentation Topics: 50 Ideas for Class | ai presentation topics | presentation topics for students; machine learning topics for presentation | I | Students | C | Students | P3 | exact, 3 seeds |
| 34 | How to Create a Professional Business Presentation | business presentation | how to make a business presentation; corporate slide deck | I | Professionals | C | Professionals | P2 | none |
| 35 | How to Create a Quarterly Business Review Deck | quarterly business review presentation | qbr deck; business review slides | I | Professionals | C | Professionals | P3 | none |
| 36 | How to Create a Client Proposal Presentation | client proposal presentation | proposal deck; consulting proposal slides | I | Professionals, consultants | C | Professionals | P3 | none |
| 37 | How to Create an Investor Pitch Deck with AI | pitch deck generator ai | ai pitch deck; how to create a pitch deck | I/C | Founders | C | Founders | P1 | exact, 1 seeds |
| 38 | The Pitch Deck, Slide by Slide | pitch deck structure | what to include in a pitch deck; investor deck slides | I | Founders | C | Founders | P2 | none |
| 39 | How to Create Marketing Presentations That Convert | marketing presentation | marketing plan presentation; campaign deck | I | Marketers | C | Marketers | P2 | none |
| 40 | How to Create an Effective Sales Presentation | sales presentation | sales deck structure; sales pitch slides | I | Marketers, sales | C | Marketers | P3 | none |
| 41 | How Teachers Can Create Engaging Lesson Slides with AI | ai ppt maker for teachers | lesson plan presentation; classroom slides ai | I/C | Educators | C | Educators | P2 | exact, 2 seeds |
| 42 | How to Build a Training Presentation | training presentation | employee training slides; workshop slides | I | Educators, professionals | C | Educators | P3 | none |
| 43 | Free AI Presentation Makers: What Watermarks, Limits and Logins Really Mean | ai ppt maker without watermark | free ai presentation maker; ai ppt maker without login | C | All | D | Tools | P2 | exact, 6 seeds |
| 44 | AI Presentation Maker vs PowerPoint: When Each Is the Better Choice | ai presentation maker vs powerpoint | ai vs powerpoint; copilot vs ai presentation maker | C | Professionals | D | Tools | P2 | none |
| 45 | Gamma Alternatives: An Honest Comparison | gamma ai ppt maker alternative free | gamma alternatives; compare ai presentation makers | C | All | D | Tools | P3 | exact, 2 seeds |
| 46 | Best AI Presentation Makers (How We Tested Them) | best ai presentation maker | best ai presentation makers 2026; top ai slide generators | C | All | D | Tools | P3 | exact, 1 seeds |
| 47 | AI Presentation Tools for Business Professionals | ai presentation tools for business | enterprise ai presentation; team presentation tools | C | Professionals | D | Tools | P3 | none |
| 48 | How AI Is Changing the Way We Create Presentations | how ai is changing presentations | future of presentations; ai slide creation trends | I | All | D | Tools | P3 | none |
| 49 | AI PPT Makers That Work with Google Slides: What Is Possible | ai ppt maker google slides | google slides ai; pptx to google slides | C/I | Professionals, educators | D | Tools | P3 | exact, 2 seeds |
| 50 | How to Choose the Right Chart for Your Slide | how to create charts in presentations | best chart for presentation; bar vs line chart slides | I | Professionals, students | E | Data | P2 | none |
| 51 | How to Use Tables to Present Complex Information | tables in presentations | table design for slides; comparison table slide | I | Professionals | E | Data | P3 | none |
| 52 | Data Visualization Slides: Before and After | data visualization in presentations | chart makeover; present data clearly | I | Professionals | E | Data | P3 | none |
| 53 | How to Present Numbers Without Losing the Room | presenting data in a presentation | explain charts; data storytelling slides | I | Professionals, marketers | E | Data | P3 | none |
| 54 | How to Use the Morph Transition in PowerPoint (and Make Whole Decks Around It) | how to use morph transition in powerpoint | morph animation templates; powerpoint morph tutorial | I | All | E | Motion | P2 | none |
| 55 | Slide Transitions and Animations: What to Use and What to Skip | animations in powerpoint | slide transitions; powerpoint animation tips | I | All | E | Motion | P3 | none |
| 56 | How to Choose a Presentation Template | how to choose a presentation template | free presentation templates; template for pitch deck | I/C | All | B | Templates | P3 | none |
| 57 | Brand Kits for Presentations: Keep Every Deck on Brand | presentation brand guidelines | brand colours in powerpoint; company slide template | I | Professionals, marketers | B | Templates | P3 | none |
| 58 | How to Make a Presentation in Hindi with AI (PPT Kaise Banaye) | ai ppt maker hindi | ppt kaise banaye; ai ppt maker in hindi language | I/T | Students, professionals (India) | A | Languages | P2 | exact, 3 seeds |
| 59 | How to Make a Presentation in Another Language with AI | presentation in another language | translate powerpoint; multilingual presentation | I | Professionals, educators | A | Languages | P3 | none |
| 60 | What Is AI Slides? A Plain-English Explainer | what is ai slides | what is an ai presentation maker; how ai slide generators work | I | All | D | Tools | P2 | exact, 5 seeds |

**Priority logic.** P1 = realistic to rank on a new domain (specific, problem-first) **and** a strong product edge **and** a cluster hub or conversion path. The head-term article (#9) is P1 because they anchor the clusters, not because they will rank early.

---

## 5. Deliverable C: 90-day calendar (proposed start 2026-12-15, Tuesdays)

**Cadence: one article a week.** One researched, verified, illustrated article is a day or two of work (screenshots, annotations, claim checks); two a week would lower quality. The first two weeks should put at least two articles live together, so `/blog` is not a one-post page when search engines first see it.

| Wk | Publish | # | Article | Pillar | Audience | Primary keyword | Intent | Cluster | Research effort | Visuals needed | Product tie-in |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 12-15 | 1 | PDF into a presentation (written, see file 01) | A | All | how to make a pdf into ppt | I | Sources to deck | Done | 2 real screenshots (exist), 2 diagrams, 1 comparison graphic, 1 capture | Free PDF to PPT, PDF to Presentation, files guide |
| 2 | 12-22 | 11 | Prompt to PPT: writing a prompt that gets a better deck | C | All | prompt to ppt | I | AI prompts | Medium | before / after prompt graphic, real "Here's what I understood" screenshot (exists) | Home prompt box, sources |
| 3 | 12-29 | 12 | Can ChatGPT make a PowerPoint? | D | All | can chatgpt make ppt | I/C | AI prompts | High: must test ChatGPT's current behaviour first, no memory claims | comparison table graphic, own test screenshots | Editable PPTX, sources |
| 4 | 01-05 | 9 | How to create a presentation with AI (pillar) | A | All | how to create a presentation with ai | I/C | AI workflow | High | workflow diagram, 4 real screenshots | Whole product |
| 5 | 01-12 | 31 | AI presentation maker for students | C | Students | ai ppt maker for students | C/I | Students | Medium | real screenshots, rubric-to-outline graphic | Free account, Wikipedia sources |
| 6 | 01-19 | 20 | Presentation design principles | B | All | presentation design principles | I | Design | Medium | 4 before / after graphics | Templates |
| 7 | 01-26 | 37 | Investor pitch deck with AI | C | Founders | pitch deck generator ai | I/C | Founders | High | slide-order diagram, template screenshots | Pitch templates, Morph |
| 8 | 02-02 | 58 | Presentation in Hindi with AI | A | Students, professionals | ai ppt maker hindi | I/T | Languages | Medium (needs a native-Hindi reviewer) | Hindi deck screenshots (to capture) | 120 languages |
| 9 | 02-09 | 50 | Choosing the right chart | E | Professionals | how to create charts in presentations | I | Data | Medium | 6 chart-choice graphics | Charts from data guide |
| 10 | 02-16 | 54 | The Morph transition | E | All | how to use morph transition in powerpoint | I | Motion | Medium | short silent clips (we record them) | Morph templates |
| 11 | 02-23 | 44 | AI presentation maker vs PowerPoint | D | Professionals | ai presentation maker vs powerpoint | C | Tools | High: current PowerPoint / Copilot features must be read from Microsoft's own pages | comparison table | PPTX export |
| 12 | 03-02 | 41 | Teachers: lesson slides with AI | C | Educators | ai ppt maker for teachers | I/C | Educators | Medium | lesson-deck screenshots | Files and links to deck |
| 13 | 03-09 | 43 | Free AI presentation makers: watermarks, limits, logins | D | All | ai ppt maker without watermark | C | Tools | Medium | plan-comparison graphic (from live pricing) | Free account vs paid, free PDF tools |

**Status 2026-12-10:** articles 1 (PDF), 2 (prompt) and topic 20 (design principles, moved up from week 6 in place of the ChatGPT article, which needs a dated test first) are built as drafts in `services/api/src/content/blog/` and arrive in Owner → Content on deploy (`content/seed-blog.ts`, insert-only, never published by the seed). To add an article: add a module there, register it in `blog/index.ts`, put its pictures in `apps/web/public/blog-media/<slug>/` (cover = `cover.jpg`), and run the API tests (`seed-blog.test.ts` checks the claims register, links and pictures).

Row numbers are the topic numbers in section 4. Days 30, 60 and 90 are review points (section 7).

**Dependencies.** Article 4 (the pillar) is published after 1-3 so that it links to real pages, and is then edited when later articles go live. Article 11 (vs PowerPoint) and article 3 (ChatGPT) must be checked against the current products on the day of writing.

---

## 6. Measurement and growth

**What exists:** Google Analytics (after consent only), Google Search Console (set up by the owner; baseline in `docs/seo/gsc-baseline-2026-12-07.md`).
**What to track, in this order of trust:**
1. Search Console: impressions, clicks, CTR and average position per blog URL and per query; pages indexed.
2. Analytics (consented visitors only, so a sample): blog landing sessions, next page.
3. **To build** (needs the decision in section 9): `?from=blog-<slug>` on every in-article link to a product page or `/signup`; a CTA click event (consented); a source value saved at signup; decks created by those users in their first 7 days.
**Baseline (2026-11-02 to 2026-12-05):** 1,353 impressions, 9 clicks, average position about 39. Re-export every four weeks and compare to it. **No targets are set yet**: the site is five weeks old, so wait for the first articles to be indexed, then set targets from the actual numbers, not from outside benchmarks.

---

## 7. Refresh and maintenance process

| When | Action |
|---|---|
| On every product change | Search `docs/blog/` and the guides for the old label or number; update the article and re-capture its screenshot (`e2e/make-guide-media.mjs` is the capture pipeline). |
| Monthly | External-link check on every article; Search Console: pages with impressions but CTR under the site median (rewrite title and description), pages whose clicks are falling (refresh), two articles ranking for the same query (merge, redirect the weaker). |
| Quarterly | Re-verify every competitor or pricing statement; re-run the autocomplete harvest; add or retire topics. |
| Always | Never change the publication date. Add an honest "Updated <date>" line only for substantive changes (needs section 10, item 3). |

---

## 8. Product-claims register (what articles may say)

**Safe to say today (verified in the guides, pages or code):** the sources and limits listed in 3.1; "free account can build and edit; presenting, sharing, exporting, Edit with AI and Ask are on paid plans; a free deck carries a small mark" (`/guides/plans-and-credits`); PDF to PPT runs in the browser, up to 300 pages and 100 MB, OCR included, no sign-up; AI PDF route accepts text PDFs up to 5 MB without an account and 10 MB signed in, scanned PDFs are not supported there; PPTX export keeps text, shapes, tables and charts editable.

**Do not say until verified:**
- Any price or credit number in an article (link to `/pricing`; numbers change).
- That SlidesDone works well on a phone, exports to Google Slides directly (PPTX opens in Google Slides; not the same), or has a free export without a mark.
- Any statement about a competitor's pricing, limits or features (read their own page that day; cite it).
- Speed claims ("in seconds", "in minutes") unless measured and dated.
- "Without watermark" / "without login" free: the product does not offer these today.

---

## 9. Decisions for the owner (only the business ones) — all three decided 2026-12-07: yes to each recommendation
1. **Author byline.** Posts are signed "SlidesDone team" and structured data names an Organization. Search engines weigh a real named author for how-to content. Use your real name (matches the Razorpay name you have not yet entered in `legal.ts`), or keep "SlidesDone team"? Recommendation: your real name, with a short author box.
2. **Cadence.** One article a week for 13 weeks, as above. Recommendation: yes; I do the research, writing, screenshots and checks, you read and publish (or I load them to the dashboard on your word).
3. **Attribution.** Add a cookie-free source tag on blog links and store it at signup, and say so in the privacy policy. Recommendation: yes, it is the only way to learn which articles produce users.

## 10. Deliverable F: technical improvements (P0 and the attribution built 2026-12-07, committed locally, not deployed)

| Pri. | Change | Where | Notes |
|---|---|---|---|
| P0 (before the first post) | Cover and inline image dimensions, responsive sizes, priority hint on the cover | `Article.tsx`, upload route, `Markdown.tsx` | Store width and height at upload; reuse the project's existing resize path. Fixes layout shift and speed. |
| P0 | Article JSON-LD: `BlogPosting`, `publisher` linked to the Organization node with logo, default `image`, `inLanguage`, `wordCount`, `keywords`, real author (`Person`) when set | `Article.tsx` | Small, no schema change. |
| P0 | Keep `/blog` out of the index until 3 posts are live (or publish 2-3 together) | `blog/page.tsx`, sitemap | Avoids a thin indexed page. |
| P1 | Visible "Updated" date driven by a `revised_at` column the owner sets deliberately | schema + migration + dashboard + `Article.tsx` | Keeps `dateModified` honest. |
| P1 | Table of contents for any post with 4+ headings; visible breadcrumb trail | `Article.tsx` | Headings already come from the API. |
| P1 | CTA system: per-post call-to-action text and link, optional mid-article CTA; `?from=blog-<slug>`; consented click event; signup source stored | `Article.tsx`, `post` table, signup | Needs decision 3. |
| P1 | Indexable topic hubs `/blog/topics/<cluster>` replacing `?tag=` for clusters | new route, reserved word `topics` | Gives the pillar structure a place on the site. |
| P2 | Image entries in the sitemap; manual "related" pins; author page; callout and FAQ blocks via Markdown extensions | various | FAQ rich results are limited to a few site types since 2023 (Google announcement, not re-checked today), so FAQ markup is for answer engines, not a ranking lever. |
| P2 | Link-checker script and a stale-article report for the monthly review | `e2e/` | Supports section 7. |

**Status, 2026-12-07.** Built: cover image size and priority hint (a fixed 16:9 box with real width and height; true responsive `srcset` needs resized copies of each picture, still open, P2); article structured data (named author as a Person, linked publisher with logo, default image, `inLanguage`, `wordCount`, `keywords`); `/blog` is noindex and out of the sitemap until three posts are live (`MIN_BLOG_POSTS_LISTED`); contents list for blog posts with four or more headings; sign-up source (`/signup?from=blog-<slug>` kept on the account as `signup_source`, only in our own shape, set once at sign-up, privacy policy updated; verified by password sign-up in a real browser, e2e suite 142 and API tests; the Google/Microsoft path rides on the sign-in state and is **not yet verified with a real Google account**). Not built: visible "Updated" date (`revised_at`), visible breadcrumb, per-post CTA text, topic hubs, image sitemap, author page.
**How to read the source:** `select signup_source, count(*) from "user" where signup_source is not null group by 1 order by 2 desc;` (an admin view is a small follow-up).

---

## 11. Verified facts, findings, assumptions (summary)
- **Verified:** sections 1.1-1.3, 3.1, 8.
- **Found:** section 2 (searches), the evidence column in section 4 (autocomplete harvest, 2026-10-28).
- **Assumptions:** that new-domain head terms take months; that the autocomplete harvest was made from India; that one article a week is the right cadence; every "P" priority. (Section 12 replaced two earlier assumptions with data: where the audience is, and that Search Console exists.)

---

## 12. What Search Console shows (found, 2026-12-07; export of 2026-11-02 to 2026-12-05)

**The numbers** (full table: `docs/seo/gsc-baseline-2026-12-07.md`): 1,353 impressions, 9 clicks, average position about 39, in the site's first 33 days. 38% of impressions are from the United States, then India, Brazil, the United Kingdom, the Philippines and Australia; 81% are on desktop.

**What it means (my reading; small numbers, so these are directions, not proof)**
1. **The audience is global and English-first, and US-heavy.** That settles the earlier worry (finding 12): the India-skewed autocomplete file is not where the visitors are. Write for US/UK phrasing ("presentation", "PowerPoint", "slides"); keep "ppt".
2. **PDF to PowerPoint is the demand that already exists.** `/free-tools/pdf-to-ppt` alone has 669 of the 1,353 impressions (49%), and about two thirds of the 50 most-seen queries are phrasings of it ("pdf to ppt free", "free pdf to ppt converter", "convert pdf to powerpoint free", "pdf to ppt online"). This supports making article 1 the first article, and it changes its wording: people say "PowerPoint" and "free", so the SEO title and description now do (the article file records it).
3. **Position is the problem, not clicks.** That page averages position 54 (page 5 or 6), so it gets no clicks at all. A five-week-old site has little authority, and the head terms are held by established converters (the one competitor query in the data is "smallpdf pdf to powerpoint"). A blog article will not move the converter page by itself. What can: (a) a focused on-page pass on the converter page, (b) the article and the free-tool pages linking to it, and (c) other sites linking to us. Item (c) is not content work: it needs the owner (directory listings, a launch post, partners) and I cannot do it from here.
4. **Pages that already rank well show the snippet is the next lever.** `/templates/product-release-notes` is at position 6.6 with 131 impressions and no clicks; `/templates/strategy-vision-2030` at 4.4 got 1 click in 19; `/guides` at 5.9, `/free-tools/organize-pdf` at 6.7 and `/free-tools/video-to-slides` at 3.5 also show with few or no clicks. With so few events this may be noise: check again after the next export and, if the pattern holds, rewrite those pages' titles and descriptions.
5. **Our brand is typed as two words.** The brand queries are "slide done", "presentation done" and "done presentation" (position 2 to 6, 2 clicks from 26 impressions). People do not type "SlidesDone". Keep the site's name consistent, and keep "Slides Done" in the organisation's alternate name in structured data (not built; check first).
6. **Language demand is not Hindi.** Brazil (86 impressions) and a few Spanish queries ("convertir pdf a ppt online", "pdf a ppt") appear; Hindi does not. The export does not say which queries came from Brazil. Calendar item #58 (Hindi) should wait until more data shows which language to write first; swap week 8 for another topic until then.
7. **Template pages get impressions for niche phrases** ("technology radar template", "pre-sales deal support template", "strategy playbook", "culture deck", "staff introduction deck") at positions 15 to 70. Those are not blog topics; the blog can link to them where a topic matches (e.g. a pitch-deck article links to the pitch templates).
8. **The empty `/blog` page was already shown in results (position 2, 2 impressions).** It is now noindex until three posts exist, so it will drop out; that is intended.

**Changes this makes to the plan**
- Article 1 stays first; wording changed (done).
- Article 1 links to the converter page; the converter page should link back to the article once it is live (small, do with the article).
- New recommended item, outside the blog: an on-page pass on `/free-tools/pdf-to-ppt` for the phrases above. Not started; needs the owner's go.
- Week 8 (Hindi) is on hold; the rest of the calendar is unchanged.
- Measurement: re-export Search Console every four weeks (queries, pages, countries) and the Pages (indexing) report; compare to the baseline file.
