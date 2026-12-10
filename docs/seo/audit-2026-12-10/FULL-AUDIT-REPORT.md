# SlidesDone SEO audit: https://slidesdone.app (2026-12-10)

## 1. Executive verdict

**SEO health score: 72 / 100.** Business type: SaaS (AI presentation maker) with a template library, free tools, guides and a daily tech-news desk.

The technical foundation is strong: valid robots.txt and sitemap, HTTPS/HSTS/CSP, clean redirects, server-rendered content, 0 broken internal links, every sampled page 200 and self-canonical. What holds the site back is not crawlability. It is **being found and trusted**: the brand is unknown to search and AI assistants (0 of 6 test queries showed slidesdone.app), there is no outside proof (no reviews, profiles, mentions), the blog is empty, and there are no comparison or "pitch deck generator" pages where buyers search. Speed from far-away visitors (Sydney origin, no CDN) is the second lever.

**Single biggest lever:** build the pages buyers search for (AI pitch deck generator, "best AI presentation makers" and Gamma-alternative comparisons) and create real outside profiles, so search engines and AI assistants can tell SlidesDone apart from similarly named products.

**Top 3 blockers**
1. Brand/entity gap: no `sameAs`, no profiles, a similarly named product (slidedone.com) wins the brand query.
2. Missing commercial-intent pages (pitch-deck generator, comparisons, India/INR pricing page).
3. First-byte delay with no CDN (about 1 s from the test machine, up to 2.5 s) plus a cookie banner that is the slowest element on phones.

## 2. Coverage and data limitations

| Item | Status |
|---|---|
| Pages crawled | 100 of 283 sitemap URLs (cap reached; site-wide counts are lower bounds) |
| Pages fetched/sampled by agents | about 24 for schema, 56 status-checked, 27 templates, plus visual/speed on 4 pages |
| 190 `/templates/*` pages | mostly unsampled: title/canonical uniqueness untested |
| Search Console, GA4, CrUX (field speed) | **Unavailable**: no credentials used. No ranking, click or real-user speed data |
| Paid tools (DataForSEO, Ahrefs, Moz) | Not used. Keyword volume and difficulty are **unmeasured** |
| Backlink profile | Not audited (needs paid keys) |
| Lighthouse | Local run, one run per page (indicative only). PageSpeed API rate-limited |
| Browser sandbox | On for all runs |
| Not run | WAF / AI-agent user-agent matrix (needs owner OK) |
| Keywords sent to third parties | None (autocomplete not used) |

Scores for On-Page, Schema, Performance and Images are my synthesis from the agent findings; Technical, Content, and AI scores are from the agents. This is a heuristic, not a Google score.

## 3. Weighted score

| Category | Weight | Score | Points | Takeaway |
|---|---|---|---|---|
| Technical SEO | 22 | 84 | 18.5 | Solid. Filter pages indexable, sitemap dates untrue, no CDN |
| Content quality | 23 | 62 | 14.3 | E-E-A-T 47: no author/ownership/AI-disclosure, thin guides and tools, duplicate templates |
| On-Page SEO | 20 | 74 | 14.8 | Over-long titles (news 91-93 chars), "…" truncated descriptions, H1 kicker run-in |
| Schema | 10 | 72 | 7.2 | Valid everywhere, but duplicate SoftwareApplication, deprecated HowTo, missing breadcrumbs |
| Performance (CWV) | 10 | 65 | 6.5 | Lab LCP 2.1-4.9 s mobile, CLS about 0; INP unmeasured |
| AI search readiness | 10 | 68 | 6.8 | Crawl access perfect, but 0/6 grounding queries, no entity profiles |
| Images | 5 | 70 | 3.5 | No broken images/alt gaps; news images hot-linked, generic og-image on guides |
| **Total** | 100 | | **71.6 → 72** | |

Side scores: SXO gap 62/100; GEO checklist 68/100; Lighthouse agentic 3/3 mobile, 2/3 desktop (the miss is an `llms.txt` timeout).

## 4. Keyword opportunities and questions

Volume, difficulty and current position are **unmeasured** (no GSC/paid tool). Full 23-row table: `findings/cluster.md`. Highest-value openings (SERP-inferred, qualitative):

| Keyword / theme | Intent | Action |
|---|---|---|
| ai pitch deck generator | Commercial | New tool-landing page; link the 29 pitch templates. **Critical gap** |
| best ai presentation maker / Gamma alternative | Commercial | Comparison hub + export-fidelity angle (Gamma's PPTX export is its cited weakness). Verify competitor facts first |
| presentation maker India / INR pricing | Transactional | Pricing page for India (only Canva showed INR in SERP) |
| pdf to powerpoint ai | Transactional | Merge intent: expand `/free-tools/pdf-to-presentation` to 800+ words, add chooser box to `/free-tools/pdf-to-ppt` |
| free morph templates | Informational/Transactional | Dedicated Morph free-templates page |
| youtube to ppt, outline generator | Transactional | Expand thin tool pages with FAQ and how-to text |
| free presentation templates | Transactional | State free limits (150 credits, watermark, no export) near hero and on `/templates` |

Question-mining fallback (PAA boxes are hidden from WebSearch): 14 inferred questions in `findings/cluster.md`, for example "are free exports watermark-free?", "does PDF to PPT rebuild or copy the layout?", "can a pitch deck generator invent traction?"

## 5. Competitor snapshot and content gaps

Competitors seen on the sampled queries: Gamma, Plus AI, Canva (values from SERP snippets only, **verify prices before publishing any comparison**). SlidesDone has more template and Morph volume than the competitors sampled; competitors win on comparison content, tutorials backing tool pages, and third-party proof.

Gap matrix (12 rows in `findings/cluster.md`); P0/P1 items: pitch-deck generator page, comparison hub, India/INR pricing, blog launched with real posts, outside proof (Product Hunt, G2/Capterra, Reddit, YouTube demos).

## 6. AI / agentic readiness, grounding check, entity consistency

- **Crawler access: pass.** OAI-SearchBot, ChatGPT-User, GPTBot, Claude-SearchBot, Claude-User, ClaudeBot, PerplexityBot, Perplexity-User, Google-Extended and Applebot-Extended are explicitly allowed; private paths are disallowed. Live fetches with search-bot user agents returned 200.
- **llms.txt / llms-full.txt: present.** Two minor format notes (legal links without separator; an H2 with no links). No hidden AI-directed instructions found.
- **Agentic:** accessibility tree complete (88 interactive, none unnamed). No Content-Signal line (policy decision for the owner). No Markdown delivery (opportunity, not a defect). WebMCP / ai-catalog not applicable.
- **Search and Entity Grounding Check (WebSearch Proxy), 2026-12-10, recheck 2027-01-09. Point-in-time and directional.**

| Query | Type | slidesdone.app appeared | Cited |
|---|---|---|---|
| SlidesDone | Brand | No (a similarly named PowerPoint add-in, slidedone.com, appeared) | No |
| slidesdone.app AI presentation maker | Brand | No (treated as SlidesAI) | No |
| best AI presentation maker | Category | No | No |
| AI PPT maker from PDF free | Use-case | No | No |
| how to turn a PDF report into a PowerPoint with AI | Use-case | No | No |
| morph animation PowerPoint templates AI generator | Use-case | No | No |

- **Off-site entity matrix:** no profiles found (LinkedIn, X, YouTube, GitHub, Reddit, Product Hunt, Wikidata); Organization schema has no `sameAs`; authorship is organisation-only, no named people. Internal facts are consistent across meta, JSON-LD, FAQ, llms.txt and About.

## 7. Top inline fixes (full files in `fixes/`)

1. **Noindex the filtered views.** Live check: `/trending?tag=zzz` returns 200 and `/trending?tag=ai` is `index, follow`. Add `noindex, follow` on any `?tag=` / `?category=` view and 404 unknown values. Do not disallow them in robots.txt (that hides the canonical).
2. **Merge the duplicate `SoftwareApplication`** on home and pricing into one node: `fixes/01-software-application-merged.jsonld` (prices verified against the visible pricing text; confirm checkout currency).
3. **Add BreadcrumbList** to guides, trending, blog hubs and the 10 free-template pages: `fixes/02-04-*.jsonld`. Wrap template `ItemList` in a CollectionPage: `fixes/05-*.jsonld`. Remove HowTo from the 13 free-tool pages: `fixes/06-*.jsonld`.
4. **News image self-hosted:** `fixes/07-newsarticle-*.jsonld` falls back to `/og-image.png` so no publisher host appears in public schema.
5. **Titles and descriptions:** 9 verified rewrites in `fixes/04-titles-and-descriptions.csv`; cap titles at about 60 and descriptions at about 160 characters; remove the hard-coded "…".

## 8. Category findings

### Technical (84)
Pass: robots/sitemap valid, TLS 1.3, HSTS 2 years, CSP, single-hop http→https, www→apex, real 404s, `llms.txt`/RSS/manifest present, 0 broken internal links.
- Filtered views indexable and accept any value (Low-Medium).
- Sitemap `lastmod` not real: 228 of 283 share `2026-12-08T09:24:01Z`; the 20 guides share `2026-12-05T07:25:02Z`; priority/changefreq are ignored by Google (Low).
- Slow first byte, no CDN, gzip only, 495 KB homepage HTML (Medium).
- Certificate expires 2027-01-29 (confirm auto-renewal), apex only (Low). CSP allows `unsafe-inline` scripts (Low). `og-image.png` has `max-age=0` (Low).
- Not an issue: `/blog` is `noindex, follow` and correctly outside the sitemap (the technical agent's F3 was wrong; checked live). Bare `/free-templates` returns 404 but nothing links to it.

### Content (62; E-E-A-T 47: Experience 45, Expertise 50, Authoritativeness 35, Trust 55)
- News desk: no named editor, no AI-assisted disclosure, no fact-check/corrections policy. (Missing source links are a deliberate owner decision and not a defect.)
- News items uneven: "Nothing Ear (note)" is 77 words with no key points and its schema says 26 (old-format item still live; new format not deployed). "Fig acquired by Amazon" line in the Hercules item could not be verified from the page.
- About/Legal "Who runs SlidesDone" is empty (operator details removed on purpose; empty headings look unfinished).
- 8 of 27 sampled templates share one generic outline; ledger vs annual-review 97% identical.
- 9 of 19 guides under 300 words; no reviewer or last-checked date; identical publish timestamps.
- Site contradictions: payment methods (`/pricing`), "in seconds" vs "in about a minute", "Free" category metas vs mostly Pro templates.
- Homepage demo text ("Q4 ARR $10.2M", "Fortune 100 retention") reads like unsourced claims.

### On-page (74)
News titles 91-93 chars, descriptions 243-297; 8 titles over 60; 34 of 94 descriptions end in "…"; four category descriptions have grammar errors; homepage H1 text runs together ("MakerTurn") because the kicker sits inside the H1.

### Schema (72)
All JSON-LD parses. High: duplicate `#software`, publisher-hosted news images, thin/mismatched news wordCount. Medium: deprecated HowTo on 13 tools, missing breadcrumbs, invalid `dateModified` on ItemList, Person vs Organization author, cross-block `@id` references. Only BreadcrumbList is rich-result eligible; FAQPage has no Google SERP benefit since May 2026 (keep for AI/GEO at your discretion). No ratings added because none are real.

### Performance (65; lab, one run per page, indicative)
| Page | Mobile score | LCP (sim.) |
|---|---|---|
| / | 84 | 2.7 s |
| /templates | 96 | 2.1 s |
| guide | 80 | 4.2 s |
| news item | 68 | 4.9 s |
| / desktop | 98 | 0.6 s |

Causes: Sydney origin without CDN; cookie banner is the LCP element on guides (renders after hydration); heavy homepage HTML (258 KB framework data, 94 inline SVGs); a 600 KB script on `/templates`; six Morph poster preloads on every page. CLS about 0, fonts and static caching good. INP and field data unmeasured.

### Images (70)
No broken images or missing alt in the crawl; guides use the generic og-image; news images hot-linked; the crawler counted 0 images because it reads unrendered HTML (browser check showed none broken).

### Visual / mobile
No horizontal scroll at 375/768/1366/1920. High: the mobile cookie banner covers 21% of the screen and hides the hero prompt box, the first plan card on `/pricing` and the "Browse templates" button. Medium: no primary call to action above the fold on the mobile homepage or `/pricing`; carousel dots 20x44 px and desktop nav chevrons 14x14 px fail WCAG 2.2 target size; `/pricing` waits for JavaScript to paint (lab LCP up to 18 s on mobile in 3 of 4 runs; high variance, confirm with field data).

### Search experience (SXO 62/100)
Page type matches intent for templates and PDF tools; mismatches for "ai pitch deck generator" (no page) and "ai presentation maker" list intent (no comparisons). Authority is the weakest dimension (5/15). Student persona is weakest (free plan cannot export, education hub not linked from the homepage).

## 9. Decisions only you can make
- Whether to opt out of AI **training** crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended) while staying in AI **search**: currently all allowed.
- Which public profiles/people to attach to the brand (`sameAs`, named author/editor).
- Whether to authorise the AI-agent user-agent (WAF) test against your own site.
- Whether to fill or remove the empty "Who we are" sections.
- CDN choice and cost.
