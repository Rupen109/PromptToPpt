# SXO Analysis: https://slidesdone.app (2026-12-10)

SXO Gap Score (separate from SEO Health Score): **62/100** (homepage as representative page, plus per-keyword page-type checks)

Data used: cached output_dir/raw/ (homepage.html/json, crawl-summary.json for 100 pages, keyword-discovery.json, sitemap-discovery.json, robots.txt). Homepage was parsed from the cached file (no re-fetch). 6 WebSearch queries run. Page types use the 8-type taxonomy.

## 1. Lead finding: page-type mismatch by keyword

| Keyword | SERP dominant type (confidence) | Best-fit SlidesDone page | Its type | Severity |
|---|---|---|---|---|
| ai pitch deck generator | Comparison/listicle (about 40%) + Tool-landing (about 35%) + Product Hunt directory (about 20%) | NONE. Nearest: /free-templates/pitch-deck-templates (template gallery) and the homepage "Pitch Deck in 3 Steps" section | Gallery/Landing | **CRITICAL** (no page of the right type exists) |
| ai presentation maker | Comparison/listicle (about 55%: Salesforce, HubSpot, Zapier, ClickUp, DigitalOcean, Jotform, Venngage, Piktochart, Bitrix24, Beautiful.ai blog) vs Landing (about 40%: Microsoft, Adobe Express, Visme, Presentations.ai, PresenterMedia) | / (homepage) and /ai-ppt-maker | Landing/Hybrid with prompt box | **HIGH** for list-intent (zero "best AI presentation maker" / "vs" content; blog empty); MEDIUM for the landing slice |
| pdf to powerpoint ai | Tool/Interactive landing (about 85%: Wondershare, Slidesgo, Presentations.ai, Beautiful.ai, Genspark, Kimi, MagicSlides, UPDF, Fotor, Template.net) | /free-tools/pdf-to-ppt (non-AI converter) and /free-tools/pdf-to-presentation (AI, 299 words) | Tool | **MEDIUM**: type ALIGNED, but intent is split across two pages and the AI one is thin |
| free presentation templates | Template gallery/landing (about 85%: Adobe Express, Microsoft Create, Canva, Kapwing, Piktochart, Venngage, Template.net, Prezi) + 2 listicles (Visme, Investintech) | /templates (CollectionPage) | Gallery | **MEDIUM**: type ALIGNED, but "free" is conditional (see below) |

Key insight: the site's page types are mostly right (landing, gallery, tool). The real gaps are (a) no page at all for the "ai pitch deck generator" intent, (b) no comparison/listicle content for the commercial-investigation half of "ai presentation maker", and (c) the "free" promise on templates and the free tier is weaker than the SERP implies.

## 2. Target page profile (homepage)

- Title: "SlidesDone: AI Presentation Maker | Slides in Seconds" (53 chars). Meta description 155 chars. Canonical https://slidesdone.app. Indexable.
- H1: "SlidesDone · AI Presentation MakerTurn Messy Documents into Boardroom-Ready Presentations in Seconds." The eyebrow and headline are concatenated with no separator in the extracted H1 (reads "MakerTurn"). The H1 leads with documents-to-boardroom, not "AI presentation maker".
- 1,869 words, 8 H2s, FAQ, 3 pricing plans (Pro/Gold/Premium), prompt box in the hero ("Describe your presentation: topic, audience, goal...").
- Schema: Organization, WebSite, SoftwareApplication (+Offer), FAQPage. No AggregateRating (correct: site says "no reviews yet").
- Free tier: 150 credits, "Free decks carry a watermark and cannot be exported or presented".
- Homepage template carousel shows only 6 templates, all "strategy" category.
- Site structure (sitemap 283 URLs): /templates 218, /guides 20, /free-tools 14, /free-templates 10, /morph-animation-templates 7, /trending 3, plus legal. /blog has 38 words and no articles in the sitemap.
- Crawl flags: /templates?category=strategy duplicates title/H1/description of /templates; six /trending?tag= URLs duplicate title/H1/description; 20+ pages under 300 words (several guides, 3 free tools).

## 3. SERP Features & Question Signals

WebSearch returns result lists only, so live SERP feature boxes could not be observed. Rows marked "inferred" are from result types, not from a live Google page.

| Feature | ai presentation maker | pdf to powerpoint ai | free presentation templates | ai pitch deck generator |
|---|---|---|---|---|
| AI Overview | Not observable; likely present (informational + list query) | Not observable | Not observable | Not observable |
| Featured snippet | Not observable; list format likely given listicle dominance (inferred) | Not observable | Not observable | Not observable |
| People Also Ask | Not observable (see fallback below) | Not observable | Not observable | Not observable |
| Video/Image pack | Not observable; image pack likely for templates query (inferred) | Not observable | Not observable; image pack likely (inferred) | Not observable |
| Local pack | Not present (no local intent) | Not present | Not present | Not present |
| Discussions/Forums | None in top results | hackmd.io, GitHub-hosted blog in results | None | Product Hunt x3, DEV Community |
| Related searches | Not observable | Not observable | Not observable | Not observable |
| Ads | Not observable | Not observable | Not observable | Not observable |

Question-mining fallback (live Google PAA box hidden in WebSearch). Questions inferred from the 2 targeted searches and result snippets:
1. Is there a free AI presentation maker that exports an editable PowerPoint without a watermark? (free-plan fine print decides usability; Gamma noted for watermarked free exports)
2. Do AI presentation makers break layouts and fonts when exported to .pptx?
3. Is the PDF-to-PPT result an exact visual copy, or a rebuilt, restyled deck? (Beautiful.ai says rebuild; others say use a classic converter for fidelity)
4. Does it handle scanned or locked PDFs (OCR, unlocked first)? File size limits (25 MB, 100 MB seen)?
5. Can an AI pitch deck generator invent traction or validate a market? (sources: no; founder supplies the substance)
6. Does it generate an outline first so the narrative (problem, solution, market, traction, ask) can be reviewed?
7. Can free templates be used commercially, and are they downloadable for PowerPoint and Google Slides?

## 4. SERP competitors analyzed (at least 5 per query)

- ai presentation maker: Microsoft (landing), Adobe Express (landing/tool), Visme (landing), Presentations.ai (landing), Beautiful.ai (landing + blog), PresenterMedia (landing), Salesforce, HubSpot, Zapier, ClickUp, DigitalOcean, Jotform, Venngage, Piktochart, Bitrix24 (listicles).
- pdf to powerpoint ai: Wondershare, Slidesgo (2 pages), Presentations.ai, Beautiful.ai, Genspark, Kimi, MagicSlides, UPDF, Fotor, Template.net (tool landings); plusai.com review, hackmd, aivora blog (listicles). Competitors use the "AI rebuilds your deck" framing plus tool above the fold.
- free presentation templates: Adobe Express, Microsoft Create, Canva, Kapwing, Piktochart, Venngage, Template.net, Prezi (galleries); Visme blog (85+ list), Investintech (12 downloads, no email).
- ai pitch deck generator: HubSpot, Venngage blog, Hebbia, Prezi blog, DEV (listicles); Visme, Quillbot (3/5/8/10 slide picker), Piktochart, Venngage tool, Pitch.com (tool landings); Product Hunt x3 (directory).

## 5. User stories (each cites its signal)

1. Founder, decision: "As a founder with a half-written narrative, I want a deck structured as problem, solution, market, traction, ask so that I can send it to investors this week." Signal: pitch-deck SERP snippets stress narrative arc and outline-first flow (Gamma guide, Quillbot slide-count picker).
2. Student/free-tier user, consideration: "As a student, I want to know up front whether the free plan exports an editable PowerPoint without a watermark so that I do not waste time." Signal: free-export fine print and watermark warnings in the "ai presentation maker" question-mining search.
3. Business analyst, decision: "As an analyst with a PDF report, I want a rebuilt, editable deck that keeps the numbers right, and I want to know if the layout is a faithful copy or a restyle." Signal: Beautiful.ai rebuild-vs-converter caveat; PDFgear/UPDF snippets on scanned PDFs.
4. Sales lead, consideration: "As a sales lead, I want a comparison of AI deck tools (export fidelity, brand templates, price) so that I can pick one for my team." Signal: 55% of "ai presentation maker" results are listicles from HubSpot, Salesforce, Zapier.
5. Template hunter, awareness: "As someone who needs a deck today, I want to preview templates and download or open one for PowerPoint or Google Slides without signing up." Signal: Investintech "no email" and Adobe/Canva "personalize online, download as PowerPoint" snippets.

Journey stages covered: awareness (5), consideration (2, 4), decision (1, 3).

## 6. SXO Gap Score: 62/100

| Dimension | Score | Evidence |
|---|---|---|
| Page Type | 11/15 | Landing with hero prompt box matches the commercial slice; zero comparison content for the list slice; no pitch-generator page |
| Content Depth | 9/15 | Homepage 1,869 words, but blog empty (38 words), 20+ thin pages (guides, 3 free tools), no "best/vs" content |
| UX Signals | 11/15 | Prompt box above the fold, clear Try Free CTA; H1 concatenation glitch; pricing is IP-localised; not visually rendered in this audit |
| Schema | 11/15 | SoftwareApplication+Offer, FAQPage, Organization, WebSite; WebApplication on tools; ItemList on template hubs. HowTo and FAQPage give little rich-result value today; no review markup (correct) |
| Media | 8/15 | Crawler reported 0 images on all pages and no demo video found in raw HTML; unverified in the rendered DOM |
| Authority | 5/15 | New brand, testimonials block says "no reviews yet", no case studies, no third-party listings found (G2, Capterra, Product Hunt) |
| Freshness | 7/10 | Daily /trending desk and growing sitemap; homepage publication_date 2026-01-01; blog has nothing |

## 7. Persona scores (homepage and landing flow)

Derived from SERP signal clusters above. Weight by intent: "ai presentation maker" and "ai pitch deck generator" are commercial-investigation, so founder and sales lead carry the most weight; "free presentation templates" weights student and template hunter.

| Persona | Relevance | Clarity | Trust | Action | Total | Rating |
|---|---|---|---|---|---|---|
| Founder | 19/25 | 17/25 | 12/25 | 21/25 | 69/100 | Good |
| IT/Business analyst | 20/25 | 16/25 | 13/25 | 17/25 | 66/100 | Good |
| Sales lead | 15/25 | 15/25 | 10/25 | 19/25 | 59/100 | Needs Work |
| Template hunter | 14/25 | 15/25 | 12/25 | 11/25 | 52/100 | Needs Work |
| Student | 13/25 | 14/25 | 11/25 | 10/25 | 48/100 | Needs Work |

Weakest: Student (48). Top issue: the free plan is watermarked and cannot export, which is the student's core goal, and the education template hub (/free-templates/education-presentation-templates) is not linked from the homepage. Fix: add a "What is free" table near the hero (150 credits, edit in browser, watermark, no export) and a link "Education templates" in the template section; consider one free clean export (or free PDF) for first-time users.

Systemic issues:
- Trust (10 to 13 across all personas): no reviews, no named people, no case studies, no third-party listings. Add a founder/about byline, a real customer quote when one exists, and listings on Product Hunt, G2 and Capterra. Do not add fake ratings.
- Clarity of the free vs paid boundary across all personas.

## 8. Priority actions (weakest persona first)

1. Student and template hunter: state free-tier limits up front on /, /templates and /pricing; link education and category hubs from the homepage; give /templates a sentence on whether templates can be exported or only opened in the editor.
2. Sales lead: publish a comparison hub, for example /compare/best-ai-presentation-makers and "SlidesDone vs Gamma / Beautiful.ai / Canva Magic Design", with a feature table (export fidelity, editable text boxes, brand template, price) and an honest "best for" verdict. Needs real data, no invented claims.
3. Founder: build /ai-pitch-deck-generator as a Tool-landing page (prompt box preset for pitch, outline-first preview, slide-count choice, problem/solution/market/traction/ask structure, link to the 29 pitch templates). Highest-value gap (CRITICAL).
4. Analyst: expand /free-tools/pdf-to-presentation (299 words) to 800+ words answering rebuild vs faithful copy, scanned PDFs, size limits, number accuracy and privacy; cross-link to /free-tools/pdf-to-ppt with a "which do I need" box. Make the AI page the target for "pdf to powerpoint ai" and keep the non-AI converter for "pdf to ppt". Check keyword overlap between the two titles.
5. Homepage: fix the H1 so eyebrow and headline are separate elements; consider adding "AI presentation maker" nearer the start of the headline.
6. Technical hygiene: canonicalise or noindex /templates?category= and /trending?tag= duplicates (verify canonical tags live); merge or enrich thin guides; the empty /blog should either ship articles or be left out of the main nav.

## Cross-skill recommendations

- /seo content for E-E-A-T and authority gaps (about page, named author, case studies)
- /seo schema to drop HowTo/low-value FAQ markup and consider WebApplication on the pitch generator page
- /seo page for thin pages (guides, pdf-to-presentation)
- No local intent present, so /seo local is not needed.

## Limitations

- WebSearch cannot show AI Overview, featured snippets, PAA boxes, ads or related searches; those cells are unobserved and the question list is the labeled fallback. Rankings of slidesdone.app for these keywords were not checked (no GSC or rank data) and no search volume is available.
- SERP page types were classified from titles, URLs and snippets, not by fetching every competitor page.
- Only the homepage was available in output_dir/raw/ as full HTML; other SlidesDone pages were assessed from crawl-summary metadata (title, H1, word count, schema types). Their in-page content (tool above the fold, copy, images) was not re-read.
- Homepage was parsed from raw mode (no JS render), so image and media counts and above-the-fold UX are unverified; the crawler's 0 images is likely a rendering artifact.
- Persona scores are analyst judgment from the evidence above, not user testing.
- The sitemap was read once with curl only to count URLs by section; no page content was fetched that way. No browser render occurred, so the sandbox notice does not apply.

Generate a PDF report? Use /seo google report
