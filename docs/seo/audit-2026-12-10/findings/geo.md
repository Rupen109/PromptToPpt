# GEO / AI-search readiness: https://slidesdone.app (audited 2026-12-10)

Heuristic checklist score only; not a predicted citation rate.

## GEO Readiness Score: 68 / 100
| Dimension | Weight | Score | Basis |
|---|---|---|---|
| Citability | 25 | 19 | FAQ/llms.txt answers are self-contained (about 40-110 words), definitional first sentence, mirrored in FAQPage JSON-LD. Few sourced statistics; many H2s are marketing slogans, not questions. |
| Structural readability | 20 | 15 | Single H1, clean H2s, SSR HTML, canonical, hreflang, Article/FAQPage/HowTo/ItemList/Breadcrumb schema. Homepage H2s are slogans ("Give It Anything. Get Boardroom Slides."); 22 crawled pages under 300 words. |
| Multi-modal | 15 | 8 | Not measured in depth: guides are said to have recorded media, news pages play video. No YouTube channel/presence found. |
| Authority and brand | 20 | 8 | No `sameAs`, no named author/person (Article author = Organization), no external profiles found, blog says "first articles are coming soon", name collision in search (see below). |
| Technical accessibility | 20 | 18 | Server-rendered (`is_spa: false`, about 495 KB HTML), all AI bots allowed, 200 for bot UAs, llms.txt and llms-full.txt present, sitemap valid. No RSL. |

## AI crawler access (robots.txt, live + raw/robots.txt)
Single block lists 10 AI user agents with `Allow: /`, then `Disallow: /api/, /login, /signup, /forgot-password, /reset-password, /editor/`. Wildcard block identical. `Sitemap: https://slidesdone.app/sitemap.xml`. Curl with OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot user agents each returned HTTP 200 on `/` (no UA-based blocking seen; Cloudflare Turnstile is only referenced in CSP for forms).

| Crawler | Status | Capability governed |
|---|---|---|
| OAI-SearchBot | Allowed (except disallowed paths) | ChatGPT Search citability |
| ChatGPT-User | Allowed | user-initiated ChatGPT fetches |
| GPTBot | Allowed | OpenAI training only (not evidence for ChatGPT Search) |
| Claude-SearchBot | Allowed | Claude search citability |
| Claude-User | Allowed | user-initiated Claude fetches |
| ClaudeBot | Allowed | Anthropic training only |
| PerplexityBot / Perplexity-User | Allowed | Perplexity index / user fetches |
| Google-Extended | Allowed | Gemini/Vertex training + grounding; not Search or AI Overviews |
| Applebot-Extended | Allowed | Apple Intelligence training only; Siri/Spotlight follow Applebot (falls under `*`, allowed) |
| Googlebot / Bingbot | Allowed via `*` | Google AIO and Bing Copilot eligibility |
| CCBot, cohere-ai | Not listed, so allowed via `*` | training (optional block, owner choice) |

Note: the owner chose to allow training crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended). That is a policy choice, not a defect; the search crawlers are what matter for citation. Disallowed `/editor/` and auth paths are appropriate.

## llms.txt / RSL
- `/llms.txt`: present, 200, text/plain, about 11 KB. Well-formed: H1, blockquote summary, Key pages, Free tools (13), Free template collections (10), Answers to common questions (copied from FAQ), Guides (19), Optional (llms-full.txt, sitemap, RSS). No hidden or prompt-like instructions seen; crawl found `ai_directive_pages: []`.
- `/llms-full.txt`: present, 200, about 12 KB.
- No Google Search ranking weight is implied by llms.txt.
- Minor: Guides list uses raw slugs as link text (e.g. `plans-and-credits`) with no descriptions. Template pages (about 218 URLs) are not in llms.txt (fine, covered by sitemap).
- RSL 1.0 (`/.well-known/rsl.xml`): 404. Optional; only relevant if the owner wants to declare AI licensing terms.
- Sitemap: 200, about 50 KB. Homepage lastmod 2026-12-08. About 218 `/templates/*`, 20 guides, 14 free-tools, 10 free-templates, 7 morph pages, 3 `/trending`. No `/blog/*` articles (blog index says "The first articles are coming soon").

## Passage citability (from homepage extracted_text, 3,327 chars, and FAQ/llms.txt)
Strong:
- Definition sentence present in meta, JSON-LD, homepage body, About, FAQ and llms.txt: "SlidesDone is an AI presentation maker (an AI PPT maker and AI deck generator)..." Consistent wording everywhere; good for entity extraction.
- FAQ answers on supported file types (explicit limits: PDF 10 MB/100 pages, Word/Excel 15 MB), "Use a file's design", and editability of PPTX export are specific, factual and self-contained.
- Pricing is in JSON-LD Offers: Starter $0, Pro $10, Gold $19, Premium $35 per month (USD).
Weak:
- Homepage visible copy is largely promotional slogans and includes demo-like text ("Adjust Q4 projected ARR to $10.2M ...", "Fortune 100 customer retention rate") that could be read as product claims.
- Homepage H1 leads with "Turn Messy Documents into Boardroom-Ready Presentations in Seconds" (brand name is only in the eyebrow span above it).
- No comparison content (vs Gamma, Beautiful.ai, Canva etc.), which is the content AI answers for "best AI presentation maker" queries draw on.
- No dated stats or third-party citations on core pages.
- Verify before publishing: homepage text says "Pay with any major international card" and "IP geolocation by DB-IP" alongside FAQ text; I did not check pricing page parity with JSON-LD.

## Authority and entity signals
- Organization JSON-LD: name, url, logo, description, contactPoint (support@slidesdone.app). No `sameAs`, no `foundingDate`, no founder/person.
- Article schema on guides: author is the Organization; datePublished/dateModified identical (2026-12-05).
- About page: no named people, no company/legal entity name (legal contact is on /legal), no external social links in the HTML (none found on About or homepage).
- Blog: empty ("first articles are coming soon"). News (`/trending`) exists, daily, with "SlidesDone team" byline and, by owner decision, no outbound publisher links.
- Duplicate-title/H1 on `/templates?category=strategy` and `/trending?tag=*` filter URLs (crawl).

## Search & Entity Grounding Check (WebSearch Proxy)
Point-in-time only: search and LLM answers vary by model, session, location and time. This is a WebSearch proxy, not a Live Assistant Visibility Snapshot. recheck_date: **2027-01-09**.

| # | query | query_type | appeared | domain_cited | sources_cited | factual_errors |
|---|---|---|---|---|---|---|
| 1 | `SlidesDone` | brand | No (slidesdone.app absent) | No | query.prod.cms.rt.microsoft.com (a Microsoft-hosted document the tool described as a PowerPoint add-in "SlidesDone" with narrated presentations, at slidedone.com), guideflow.com (Pitch "mark slide as done"), techcrunch.com/?p=1382899, wikipedia Presentation_slide, codimd.web.cern.ch, docs.flutterflow.io, support.google.com, gsuite.google.com | Entity collision: a different product with a similar name was described. Not an error about slidesdone.app, but shows no association. |
| 2 | `slidesdone.app AI presentation maker` | brand | No | No | slidesai.io (many `?via=` variants), slidesai.io/ai-presentation-maker, slidesai.io/platform | Search treated the brand as "SlidesAI"; no slidesdone.app. |
| 3 | `best AI presentation maker` | category | No | No | salesforce.com, zapier.com, hubspot.com, jotform.com, digitalocean.com, clickup.com, gamma.app, geekflare.com, venngage.com, prezi.com, piktochart.com, elegantthemes.com, visme.co, beautiful.ai | none |
| 4 | `AI PPT maker from PDF free` | category/use-case | No | No | fotor.com, slidesgo.com, slidesai.io, slidesgpt.com, wondershare, presentations.ai, template.net, slidespeak.co, beautiful.ai, wps.com, tosea.ai, topai.tools, magicslides.app | none |
| 5 | `how to turn a PDF report into a PowerPoint presentation with AI` | use-case | No | No | magicslides.app, manus.im, slidesgo.com, presentations.ai, wondershare, genspark.ai, beautiful.ai, template.net, updf.com, slidemodel.com, hackmd.io, aivoraai.github.io | none |
| 6 | `morph animation PowerPoint templates AI generator` | use-case (differentiator) | No | No | envato, slidemodel.com, microsoft.com, slidesgo.com, fiverr, xelplus.com, tutsplus, templatemonster, computerworld, magicslides.app, presentermedia, plusai.com, slidelizard.com | Summary stated no AI tool generating Morph templates was found; slidesdone.app has a morph-templates section but was not surfaced. |

Read-out: 0/6 appearances, 0/6 domain citations. For the exact brand query the engine did not find the site and returned a different, similarly named product. Competitor SERP for category queries is dominated by vendor roundups and tool pages (Gamma, Beautiful.ai, Canva, Prezi, SlidesAI, SlidesGPT, Slidesgo). The site is crawlable and indexable in principle; the gap is discovery/entity association (new domain, no third-party mentions found), not access.

## Off-Site Entity Consistency Matrix
Search for the brand surfaced no first-party or third-party profile for SlidesDone. Only profiles declared by the site were checked, and none are declared. I did not guess profile URLs.

| platform | url | links_to_site | name_match | facts_status | notes |
|---|---|---|---|---|---|
| Declared `sameAs` | none in Organization JSON-LD | n/a | n/a | missing | No entity links declared. |
| LinkedIn / X / YouTube / GitHub / Reddit / Product Hunt | not found in brand search or on site | n/a | n/a | not found | Not linked from homepage or About. |
| Wikipedia / Wikidata | not found | n/a | n/a | not found | |
| Google Business Profile | not found | n/a | n/a | not found | Not expected for a web-only product. |
| Directories (G2, Capterra, AI-tool lists) | not surfaced in 2 brand queries | n/a | n/a | not found | |
| slidedone.com (different product) | via Microsoft-hosted doc | no | near-collision ("SlidesDone" / slidedone.com) | n/a | Name collision risk; do not claim it. |

fact_contradictions: none observable (no profiles to compare). Internal consistency is good: description, features and pricing agree across meta, JSON-LD, FAQ, llms.txt and About.

Brand mention analysis: no brand mentions found in 2 brand queries; YouTube, Reddit, Wikipedia presence not detected.

## Platform readiness (qualitative; no paid-tool numbers supplied)
- Google AI Overviews / Search: technically ready (SSR, schema, sitemap, canonicals). Limited by thin authority and a new domain.
- ChatGPT Search (OAI-SearchBot): allowed; not seen in proxy results.
- Perplexity: allowed; not seen in proxy results.
- Bing Copilot: crawlable via `*`; no Bing-specific checks run (IndexNow/Webmaster Tools not verified).
- Claude search: Claude-SearchBot allowed.

## Top 5 changes
1. Add `sameAs` to Organization JSON-LD and create/claim real profiles (LinkedIn company page, YouTube channel, GitHub/X as applicable, Product Hunt, G2/Capterra/AI-tool directories), all linking to slidesdone.app with the identical one-line description. Surface: Off-Site Accounts + Codebase/CMS. Effort: 1-2 days + ongoing.
2. Resolve the name collision signal: add a "SlidesDone (slidesdone.app)" disambiguation line on About, include the domain in the Organization `alternateName`, and use the domain consistently in off-site profiles. Surface: Codebase/CMS. Effort: 1 hour.
3. Add answer-first content for the queries that matter: comparison pages ("SlidesDone vs Gamma/Beautiful.ai/Canva"), "how to turn a PDF into a PowerPoint with AI" guide with the real limits, and a Morph explainer. Use question H2s, a 40-60 word direct answer, dated facts. Keep claims verifiable. Surface: Codebase/CMS. Effort: 3-5 days.
4. Add accountable authorship/entity facts: named author or team page with credentials, publisher/legal entity name on About, foundingDate; fill the blog (currently empty) with dated, bylined articles. Surface: Codebase/CMS. Effort: 2-4 days.
5. Earn third-party mentions: YouTube demo videos (strongest cited correlate per the brief), Reddit helpfulness posts following subreddit rules, directory listings, review requests. Surface: Off-Site Accounts. Effort: ongoing, 2-4 hours/week.
Minor: give llms.txt guide links human-readable titles/descriptions; optional RSL file; canonicalize or noindex `?category=` / `?tag=` filter URLs with duplicate titles.

## Notes
- No browser sandbox issue: homepage was served from cached raw fetch (`mode_used: raw`, `sandbox: null`).
- No AI-gaming tactics, hidden text or AI-directed instructions detected on the site.
- Recheck the grounding queries on 2027-01-09.
