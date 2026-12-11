# GEO analysis: slidesdone.app (2026-12-11)

Scope: the LIVE site (what AI systems can read today) plus the changes built locally and not yet deployed. Google's position applies throughout: optimizing for AI search is
still SEO; `llms.txt` carries no weight for Google. Method: the six queries of the 2026-12-10 audit re-run through WebSearch, live HTTP checks as AI crawlers, page reads.

## 1. GEO readiness: 64/100 live, about 72/100 once the local batch is deployed

A checklist heuristic (this skill's own weights), **not a measured citation rate**.

| Area (weight) | Live | After deploy | Why |
|---|---|---|---|
| Citability (25) | 16 | 18 | Self-contained FAQ answers ("What is SlidesDone?" in the raw HTML), comparison tables on /alternatives and PDF to PPT (local). Missing: a quotable "AI builds Morph decks" passage, few sourced numbers. |
| Structure (20) | 16 | 17 | Clean H1/H2, question headings in FAQs, tables, steps. Slogan-style H2s on the home page. |
| Multi-modal (15) | 9 | 10 | Pictures, live template previews, interactive tools, Morph previews; before/after on PDF to PPT (local). No video on the site yet. |
| Authority & brand (20) | 5 | 7 | No third-party presence beyond 4 social profiles; blog drafts unpublished; author byline only on drafts. `sameAs` ships with the batch. |
| Technical access (20) | 18 | 20 | Server-rendered, AI search crawlers allowed, sitemap, `llms.txt`; Content-Signal and the AI-use note ship with the batch. |

## 2. Platform readiness (qualitative, NOT measured)
No assistant-scraping tool is connected, so there are no per-platform scores.
- **Google AI Overviews / AI Mode:** technically eligible (Googlebot crawls, content in HTML). Limited by ranking: average position ~39 in Search Console, and AI Overviews mostly cite pages that already rank.
- **ChatGPT search (OAI-SearchBot) and Claude search (Claude-SearchBot):** allowed, answer 200. Nothing to cite yet: the brand is unknown to the search layer.
- **Perplexity (PerplexityBot):** allowed, answers 200. Perplexity leans heavily on Reddit and Wikipedia; no SlidesDone presence on either.
- **Bing Copilot:** depends on the Bing index; Bing Webmaster Tools is not set up, IndexNow not added.

## 3. Search & Entity Grounding Check (WebSearch Proxy)
Point-in-time only: AI and search answers vary by model, session, place and time; six queries are directional evidence, not a ranking. tested_date **2026-12-11**, recheck_date **2027-01-09** (same six queries).

| # | query | type | appeared | domain cited | sources cited | factual errors |
|---|---|---|---|---|---|---|
| 1 | `SlidesDone` | brand | No | No | query.prod.cms.rt.microsoft.com (a "SlideDone" beta guide at slidedone.com), guideflow.com, techcrunch.com, wikipedia Presentation_slide, codimd.web.cern.ch, docs.flutterflow.io, support.google.com, gsuite.google.com | The engine resolves the name to a different product (SlideDone, slidedone.com) |
| 2 | `slidesdone.app AI presentation maker` | brand | No | No | slidesai.io (many `?via=` pages) | Treated as SlidesAI; "found no results for slidesdone.app" |
| 3 | `best AI presentation maker` | category | No | No | salesforce.com, zapier.com, hubspot.com, jotform.com, digitalocean.com, clickup.com, ispringsolutions.com, gamma.app, geekflare.com, venngage.com, prezi.com, piktochart.com, elegantthemes.com, beautiful.ai | None observed |
| 4 | `AI PPT maker from PDF free` | category | No | No | fotor.com, slidesgo.com, slidesai.io, slidesgpt.com, wondershare, presentations.ai, template.net, slidespeak.co, beautiful.ai, wps.com, tosea.ai, topai.tools, magicslides.app | None observed |
| 5 | `how to turn a PDF report into a PowerPoint presentation with AI` | use-case | No | No | magicslides.app, manus.im, slidesgo.com, presentations.ai, wondershare, genspark.ai, beautiful.ai, aivoraai.github.io, hackmd.io, template.net, updf.com, slidemodel.com | None observed |
| 6 | `morph animation PowerPoint templates AI generator` | use-case | No | No | envato, slidemodel.com, microsoft.com, slidesgo.com, xelplus.com, tutsplus, templatemonster, computerworld, fiverr, magicslides.app, presentermedia, plusai.com, slidelizard.com, smallppt.com | The answer says no dedicated AI Morph generator was found: SlidesDone has one (Gold and Premium) but is not visible |

Read-out: **0/6 appearances, 0/6 domain citations, unchanged from 2026-12-10** (nothing deployed in between). Query 6 is the opening: the answer engines state that no AI tool generates Morph animations.

## 4. AI crawler access (live robots.txt), each separately
| Crawler | Governs | Live status |
|---|---|---|
| Googlebot (via `*`) | Google Search, AI Overviews, AI Mode | Allowed |
| OAI-SearchBot | ChatGPT search citations | Allowed (named group); HTTP 200 |
| ChatGPT-User | ChatGPT browsing for a user | Allowed |
| GPTBot | OpenAI model training | Allowed |
| Claude-SearchBot | Claude search citations | Allowed; HTTP 200 |
| Claude-User | Claude browsing for a user | Allowed |
| ClaudeBot | Anthropic model training | Allowed |
| PerplexityBot / Perplexity-User | Perplexity search / user fetches | Allowed; HTTP 200 |
| Google-Extended | Gemini/Vertex training and grounding (not Search) | Allowed |
| Applebot-Extended | Apple Intelligence training opt-out label | Allowed |
| CCBot, Meta, Amazon, DuckDuckGo, Mistral | training / answers | Live: covered by `*`; local batch names them and adds Content-Signal (owner chose yes to training, 2026-12-10) |

## 5. llms.txt
Live, 200, 11 KB, well formed. No weight for Google; may help other systems. The local batch adds the AI-use note and fixes the FAQ section format.

## 6. Off-site entity matrix
| Platform | URL | Links to site | Name | Facts | Notes |
|---|---|---|---|---|---|
| LinkedIn | linkedin.com/company/slidesdone | Yes (nofollow) | SlidesDone | not checked | Only confirmed backlink |
| Instagram | instagram.com/slidesdone | Unconfirmed (JS page) | SlidesDone | — | Owner to check website field |
| YouTube | youtube.com/@SlidesDoneAI | Unconfirmed (JS page) | SlidesDoneAI (handle) | — | No videos found in search; strongest third-party signal for AI answers once it has demos |
| X | x.com/slidesdone | Unconfirmed (JS page) | slidesdone | — | Owner to check website field |
| Product Hunt, G2, Capterra, AlternativeTo, Reddit | — | Not created | — | — | Kit ready (OUTSIDE-PROOF-KIT.md) |
| Wikipedia / Wikidata | — | Absent | — | — | Do not create: a two-month-old product does not meet notability; revisit after independent press coverage |
| slidedone.com (different product) | — | — | "SlideDone" | — | Name collision the brand query lands on; always write "SlidesDone (slidesdone.app)" |

Fact contradictions: none found between the site and the profiles checked. `sameAs` (LinkedIn, Instagram, YouTube x2, X) ships with the batch.

## 7. Passage-level citability
- Good: "What is SlidesDone?" (home and /faq, in raw HTML, self-contained); the comparison rows on /alternatives/* and the PDF to PPT comparison (local); "What is a Morph transition?" on /morph-animation-templates.
- Missing: an answer block for the one query nobody else answers, "Can AI make a PowerPoint Morph presentation?", saying plainly what SlidesDone does (AI builds Morph decks on Gold and Premium, 28 templates in six families, plays in the browser, export rules from plan data).

## 8. Server-side rendering
Pass. The home page HTML fetched as GPTBot is about 490 KB with the H1, intro and FAQ answers present; no content depends on JavaScript to appear. Template previews and tools need JavaScript (they are interactive), but every page has its text and structured data in the HTML.

## 9. Top 5 highest-impact changes
1. **Deploy the batch** (owner: "push"): `sameAs`, alternatives pages, India pricing, how-we-write-the-news, the PDF to PPT comparison, Content-Signal, 217 topic decks. Codebase, done locally.
2. **Off-site presence** (owner, from tomorrow): Product Hunt, G2, Capterra, AlternativeTo, Reddit answers. Brand mentions on these surfaces are what AI answers draw on; links follow.
3. **YouTube demos** (owner): the three scripts in the kit. Video mentions correlate most strongly with AI visibility in third-party studies (correlation, not proof); embed each video on its guide with VideoObject data.
4. **Own the Morph answer** (codebase) **BUILT locally 2026-12-11:** a 148-word answer section right under the intro of /morph-animation-templates; plan numbers from live plan data (`morphPlansPhrase`), template and family counts from the template data, language rule tested against `morph-match.ts` (`morph-page-claims.test.ts`); suites 61 (11/11) and 145 (41/41). Was: an answer-first section on /morph-animation-templates, "Can AI make a PowerPoint Morph presentation?", 130-170 words, facts from plan data, plus a short demo video once recorded.
5. **Bing Webmaster Tools + IndexNow** (owner set up Bing 2026-12-11: imported from Search Console, sitemap submitted; IndexNow BUILT locally 2026-12-11: key file at /<key>.txt, the API announces blog/news/guides when published, changed or removed, and every website deploy announces the pages whose sitemap date is newer than the previous release; packages/validation/src/indexnow.ts): Copilot answers come from the Bing index; IndexNow tells Bing about changed pages at once. Also confirm Search Console's "Search generative AI" setting is on "Include" (the default).

## 10. Schema recommendations
- Ships with the batch: Organization `sameAs`, BreadcrumbList on hubs, one price list, Article author, CollectionPage on template collections.
- Add later: `VideoObject` for each embedded demo; `Person` for the blog author when the drafts are published (name only, no invented credentials).
- Do not add: review or rating markup (no real reviews to show).

## 10b. Post-deploy check (2026-12-11, same day, after 11bfb48 went live)
On the live site, as the crawlers see it:
- robots.txt: `Content-Signal: search=yes, ai-input=yes, ai-train=yes`; 15 AI crawlers are named.
- Seven crawlers (OAI-SearchBot, GPTBot, Claude-SearchBot, ClaudeBot, PerplexityBot, Googlebot, Bingbot) get HTTP 200 and the full server-rendered home page, about 512 KB.
- llms.txt: 200, 13.5 KB, includes the AI-use note.
- Home page: Organization `sameAs` lists 5 profiles.
- /morph-animation-templates: the answer "Can AI make a PowerPoint Morph presentation?" is in the raw HTML, with live plan numbers (Gold 10 a month, Premium 30 a month).
- /alternatives, /free-tools/pdf-to-ppt and /shipping: 200. The sitemap lists 295 URLs.

The same six queries, plus `site:slidesdone.app` and `"slidesdone.app"`: **still 0/6 appearances and no indexed page in the search layer.**
- This is expected: the deploy is hours old, and the search indexes these assistants use have not crawled the new pages yet.
- Query 6 still reads "no dedicated tool that automates Morph." That is the answer the new section targets once it is indexed.

Recheck on 2027-01-09 is unchanged. What speeds it up:
- Search Console: submit the sitemap and request indexing for /, /morph-animation-templates, /free-tools/pdf-to-ppt and /alternatives (owner, #24).
- Bing Webmaster Tools + IndexNow (Copilot and ChatGPT search lean on Bing).
- The off-site profiles.

## 11. Content reformatting suggestions
- Home: the first lines already define the product ("SlidesDone is an AI presentation maker…"); keep it. Two home H2s are slogans; a question form ("How does SlidesDone make a presentation?") is easier to quote.
- /morph-animation-templates: add the answer block from point 4 right after the intro, before the family grid.
- /pricing: keep the plan facts in one short answer ("How much does SlidesDone cost?") generated from plan data, as the FAQ does.
- Guides: when a demo video exists, put a 2-3 sentence summary of what the video shows above it (quotable without watching).
