> Note added 2026-12-17 after this audit: the release with template rounds 9 and 10 deployed the same day (deploy run succeeded), so the 5 new Sales and 5 redesigned Technology pages ARE live now; the "not live" remarks below were true when the crawl ran.

# SlidesDone on-site SEO / AEO / GEO audit: target keywords (2026-12-17)

Scope: the live site https://slidesdone.app, fetched with curl on 2026-12-17 (Googlebot UA for pages; GPTBot UA for robots/sitemap/llms.txt; spot checks with OAI-SearchBot, Claude-SearchBot, PerplexityBot, bingbot and GPTBot UAs, which all got the same 200 and the same 455,181-byte HTML for /free-templates/pitch-deck-templates). Source read-only at apps/web. Nothing in the repo was changed.
Notes on method: "words" = visible body text in the server HTML, header and footer included (the chrome is about 200 words: /support has 216 words in total), so main content is roughly words - 200 (estimated). "Int. links" = `<a href>` to our own site (total / unique). "Inferred" marks anything I did not see directly.

---

## 1. Crawl foundation (live)

| Check | Result |
|---|---|
| robots.txt | 200, 1,217 B. `User-agent: *` Allow / with Disallow /api/, /login, /signup, /forgot-password, /reset-password, /editor/. A second group names 15 AI agents (OAI-SearchBot, ChatGPT-User, GPTBot, Claude-SearchBot, Claude-User, ClaudeBot, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended, CCBot, meta-externalagent, Amazonbot, DuckAssistBot, MistralAI-User) with the same rules. `Content-Signal: search=yes, ai-input=yes, ai-train=yes`. Sitemap line present. **Pass.** |
| sitemap.xml | 200, 36,993 B, one urlset, **303 URLs**: /templates/* 217 + /templates 1, /guides 20, /free-tools 14, /free-templates 10, /trending 9, /morph-animation-templates 7, /alternatives 6, /blog 4, /pricing 2, plus home, /ai-ppt-maker, /ai-pitch-deck-generator, /about, /faq, /support, /how-we-write-the-news and 6 legal pages. |
| Sitemap status crawl | All 303 URLs fetched: **303 x 200** (the first parallel pass got connection failures on 131 URLs at 8 parallel requests; they were all 200 at 2 parallel, so the server or network refuses bursts. Inferred: worth knowing for crawl budget but not a block). |
| lastmod | Only real dates (no priority/changefreq). Spread: 272 URLs on 2026-12-10, the rest 2026-11-25 to 2026-12-16. |
| Sitemap vs local catalog | Live sitemap has 217 templates; the local catalog (`lib/template-catalog.generated.json`) has **222**. `/templates/sales-territory-map` and `/templates/sales-monthly-pulse` answer **404 live**, and `/templates/tech-system-design` still carries lastmod 2026-12-10, so rounds 9 and 10 (commits ddd44b1, 31ad549) are **not on the live site yet** (inferred: waiting for deploy). |
| llms.txt | 200, 13,832 B, well formed: key pages, 13 free tools, the 10 free-template collections with their "also" phrases, 8 FAQ answers, 19 guides, 3 blog posts, link to llms-full.txt (200). |
| Redirects | http -> https 308; www -> apex 301; trailing slash -> no slash 308. **Pass.** |
| Compression | Home answers `content-encoding: zstd` when the browser offers br/gzip/zstd (the 12-10 audit saw gzip only; this part of #12 is now fixed). `x-nextjs-cache: HIT`, `s-maxage=60, stale-while-revalidate`. |
| hreflang | Every page: `en` + `x-default`, both self. Correct for an English-only site. |
| Robots meta | Every page `index, follow` (googleBot `max-image-preview: large`). |
| Canonicals | Site-wide check of all 303 sitemap URLs: **every canonical is self-referencing and absolute**. No title over 60 characters, every title, description and H1 unique, exactly one H1 per page, no JSON-LD parse errors. |
| Site-wide exceptions | /support 216 words (contact page, fine). Three /trending items have short descriptions: one is **broken** (see gap G9: "1 billion dollars." 18 characters), two are 91 and 97 characters. |

## 2. Page table (live, server HTML)

All pages below are server-rendered: the H1, intro, H2 sections, FAQ answers and JSON-LD are in the raw HTML. JavaScript is needed only for interaction (gallery filters, live template previews, Morph previews, the tools themselves).

| URL | HTTP | Title (len) | Meta description (len) | H1 | Words | JSON-LD @types (main) | Int. links |
|---|---|---|---|---|---|---|---|
| / | 200 | SlidesDone: AI Presentation Maker \| Slides in Seconds (53) | AI presentation maker and AI deck generator: type a topic or add a PDF, Word file or YouTube link and get a designed, editable deck in seconds. Start free. (155) | SlidesDone · AI Presentation Maker Turn Messy Documents into Boardroom-Ready Presentations in Seconds. | 2,167 | Organization (+sameAs x5), WebSite, SoftwareApplication + Offer/UnitPriceSpecification, FAQPage (5) | 62/34 |
| /ai-ppt-maker | 200 | AI PPT Maker: Make a PowerPoint with AI \| SlidesDone (52) | AI PPT maker and AI PowerPoint generator: describe a topic or add a PDF, Word file or web link and get an editable PowerPoint deck in seconds. Start free. (154) | AI PPT Maker: make a PowerPoint presentation in seconds | 784 | WebPage, BreadcrumbList, FAQPage (5, same as home) | 48/24 |
| /ai-pitch-deck-generator | 200 | AI Pitch Deck Generator for Startups \| SlidesDone (49) | AI pitch deck generator: describe your startup ... 29 pitch templates. (151) | AI pitch deck generator: an investor deck from a few sentences | 1,134 | WebPage, BreadcrumbList, FAQPage | 56/32 |
| /templates | 200 | Free Presentation Templates \| SlidesDone (40) | Free presentation templates for pitch decks, sales, marketing, business strategy, reports and training: designer-made, animated, editable. Free and Pro. (152) | Free presentation templates that look finished on slide one | 716 | CollectionPage + ItemList (217 items), BreadcrumbList | 62/46 (12 template cards + 10 collection links in HTML) |
| /free-templates | **404** | "404: This page could not be found.SlidesDone — AI Presentation Maker" | site default | 404 | 19 | (layout only) | 0 |
| /free-templates/pitch-deck-templates | 200 | Free Pitch Deck Templates \| SlidesDone (38) | Free pitch deck templates: 7 free designed pitch decks and 22 more with Pro... (143) | Free Pitch Deck Templates | 980 | CollectionPage + ItemList, BreadcrumbList, FAQPage | 81/62 (29 templates) |
| /free-templates/sales-presentation-templates | 200 | Free Sales Presentation Templates \| SlidesDone (46) | ...7 free designs and 20 more with Pro... (138) | Free Sales Presentation Templates | 871 | same | 78/60 (27) |
| /free-templates/marketing-presentation-templates | 200 | Free Marketing Presentation Templates \| SlidesDone (50) | ...7 free designs and 23 more with Pro... (142) | Free Marketing Presentation Templates | 960 | same | 81/63 (30) |
| /free-templates/business-strategy-presentation-templates | 200 | Free Business Presentation Templates \| SlidesDone (49) | ...7 free designs and 26 more with Pro... (141) | Free Business Presentation Templates | 1,003 | same | 84/66 (33) |
| /free-templates/product-roadmap-presentation-templates | 200 | Free Product Roadmap Templates \| SlidesDone (43) | ...4 free ... 16 more with Pro... (158) | Free Product Roadmap Templates | 774 | same | 71/53 (20) |
| /free-templates/technology-presentation-templates | 200 | Free Technology Presentation Templates \| SlidesDone (51) | ...3 free designs and 9 more with Pro... (142) | Free Technology Presentation Templates | 562 | same | 63/45 (12) |
| /free-templates/report-presentation-templates | 200 | Free Report Presentation Templates \| SlidesDone (47) | (138) | Free Report Presentation Templates | 530 | same | 63/45 (12) |
| /free-templates/education-presentation-templates | 200 | Free Education Presentation Templates \| SlidesDone (50) | (142) | Free Education Presentation Templates | 961 | same | 81/63 (30) |
| /free-templates/case-study-presentation-templates | 200 | Free Case Study Presentation Templates \| SlidesDone (51) | (142) | Free Case Study Presentation Templates | 543 | same | 63/45 (12) |
| /free-templates/team-and-hr-presentation-templates | 200 | Free HR Presentation Templates \| SlidesDone (43) | (153) | Free HR Presentation Templates | 547 | same | 63/45 (12) |
| /morph-animation-templates | 200 | PowerPoint Morph Templates & Morph Animations \| SlidesDone (58) | PowerPoint Morph templates where every slide change is one smooth movement... (155) | PowerPoint Morph Templates: Morph Animation Templates for Presentations | 1,321 | CollectionPage + ItemList, BreadcrumbList, FAQPage | 52/31 |
| /morph-animation-templates/technology | 200 | Technology Morph Templates for PowerPoint \| SlidesDone (54) | Morph animation templates for technology, AI, software and hardware presentations... (125) | Technology Morph Templates for PowerPoint | 1,232 | CollectionPage + ItemList, BreadcrumbList, FAQPage | 56/33 |
| /free-tools | 200 | Free PDF Tools & Presentation Tools \| SlidesDone (48) | (159) | Free PDF and presentation tools | 707 | CollectionPage + ItemList, BreadcrumbList | 54/37 |
| /free-tools/pdf-to-ppt | 200 | PDF to PPT Free: Editable, No Upload or Sign-up \| SlidesDone (60) | Convert PDF to PPT free in your browser: editable text, free OCR for scans, no upload, no sign-up, no watermark, up to 300 pages. Try it now. (141) | Free PDF to PPT Converter: PDF to PowerPoint, on Your Device | 1,681 | WebApplication + Offer, BreadcrumbList, FAQPage | 45/28 |
| /free-tools/pdf-to-presentation | 200 | Free PDF to Presentation Converter with AI \| SlidesDone (55) | (151) | Turn a PDF into a Presentation with AI | 871 | WebApplication, BreadcrumbList, FAQPage | 43/26 |
| /pricing | 200 | Pricing and plans \| SlidesDone (30) | Start free with 150 credits. Upgrade to Pro, Gold or Premium... (114) | Invest in Closed Deals, Not Slide Fatigue | 740 | SoftwareApplication + Offer, BreadcrumbList, FAQPage | 48/28 |
| /templates/pitch-launchpad | 200 | Free Launchpad: Pitch Deck Template \| SlidesDone (48) | Bold, gradient-lit pitch for first-time founders. A ready-made 10-slide pitch & investors deck... (136) | Free Launchpad Template | 680 | PresentationDigitalDocument (+hasPart), BreadcrumbList | 45/28 (3 sibling templates) |
| /templates/sales-closer | 200 | Free Closer: Sales Presentation Template \| SlidesDone (53) | (136) | Free Closer Template | 688 | same | 45/28 |
| /blog | 200 | Blog — AI Presentations, Design, Storytelling \| SlidesDone (58) | (120) | Ideas for better presentations | 378 | Blog, BlogPosting x3 (author Person "Rupen Bhimani"), BreadcrumbList | 50/33 |
| /alternatives | 200 | AI Presentation Maker Alternatives Compared \| SlidesDone (56) | ...Facts checked 10 December 2026. (158) | AI presentation maker alternatives, compared | 879 | CollectionPage, BreadcrumbList, FAQPage | 51/30 |
| /about | 200 | About SlidesDone \| SlidesDone (29) | (126) | About SlidesDone | 538 | AboutPage, BreadcrumbList | 59/39 |
| /faq | 200 | SlidesDone FAQ: AI Presentation Maker Questions \| SlidesDone (60) | (150) | Frequently asked questions | 1,086 | FAQPage, BreadcrumbList | 53/37 |

Every page also carries the site-wide Organization / WebSite / SoftwareApplication graph. Template detail pages: 217 pages, 551-977 words (median 674), HTML median 361 KB; sibling templates share about 46-60% of their main-content words (measured on two pairs), so they are distinct, not duplicates.

H2s on the money pages (live):
- /: From a Dense Document to One Clear Slide · Give It Anything. Get Boardroom Slides. · AI Built It, You Perfect It. · From Chaos to Pitch Deck in 3 Steps · Curated Decks Crafted for Every Kind of Presentation · Invest in Closed Deals, Not Slide Fatigue · Frequently Asked Questions · What people say about SlidesDone (all slogans, no keyword).
- /ai-ppt-maker: How to make a presentation with AI · What you can do with the AI PowerPoint generator · Frequently Asked Questions.
- /templates: Browse by use (the only H2).
- /free-templates/technology-presentation-templates: Technology and Architecture templates · What every technology and architecture template covers · Questions · Prefer to start from a prompt? · More template collections.
- /morph-animation-templates: Can AI make a PowerPoint Morph presentation? · Morph animation templates by family · Watch one play · What is a Morph transition? · How to make a Morph presentation · Frequently Asked Questions.
- /free-tools/pdf-to-ppt: How to convert PDF to PPT for free · See the result · What stays the same and what changes · No OCR or OCR · Your PDF never leaves your device · Convert it, or redesign it with AI? · Open the PowerPoint in Google Slides or Keynote · Free PDF to PPT converters compared · Limits · Questions.
- /pricing: Frequently Asked Questions (only).

Exact-phrase count in visible text (lower-cased; header/footer included): "ppt maker free", "free ai ppt", "presentation maker free", "free ai presentation", "free ai slide", "ai slides", "slides generator", "ppt generator", "slides templates", "slide templates", "free morph", "free powerpoint" = **0 on every money page**. "slide generator" = 1 (home intro). "powerpoint generator" = 1 (/ai-ppt-maker H2). "free presentation templates" = 1 on /templates (H1).

URLs that do not exist (all 404): /ai-presentation-maker, /ai-slide-generator, /ai-powerpoint-generator, /free-ai-slides, /free-slides-templates, /morph-templates, /free-templates.

## 3. Keyword -> target page map

Score: **Covered well** = one clear target whose title, H1, URL, description and opening carry the phrase or a close variant; **Partly** = a target exists but misses the modifier or a key placement; **Not covered** = no page carries it.

| Keyword | Target URL (is / should be) | Title | H1 | URL | Meta desc | First 100 words | Cannibalisation | Score |
|---|---|---|---|---|---|---|---|---|
| ai ppt maker | /ai-ppt-maker | yes | yes | yes | yes | yes ("SlidesDone is an AI PPT maker...") | low: home FAQ and llms say "AI PPT maker" too, but home targets "AI presentation maker" | **Covered well** |
| ai ppt maker free | /ai-ppt-maker | no "free" | no | no | "Start free" only | "Create a free deck" button text only; no free-plan line on this page (home and /templates have one) | none | **Partly** |
| ai presentation maker | / (home) | yes | yes | n/a (home) | yes | yes | mild: /alternatives title "AI Presentation Maker Alternatives Compared", /faq title "...AI Presentation Maker Questions", /ai-ppt-maker intro. Different intents, so acceptable | **Covered well** |
| ai presentation maker free | / | no "free" | no | n/a | "Start free" | free-plan line under the hero ("Free to start: 150 credits a month · 5 decks...") | none | **Partly** |
| free ai slides | none (should be /, or /ai-ppt-maker) | no | no | no | no | no | n/a | **Not covered** |
| ai slide generator free | none (should be /ai-ppt-maker or /) | no | no | no | no | home intro "AI presentation maker and slide generator" (1 mention) | n/a | **Not covered** (one mention) |
| ai powerpoint generator | /ai-ppt-maker | no | no | no | yes ("AI PPT maker and AI PowerPoint generator") | no (H2 "What you can do with the AI PowerPoint generator") | none | **Partly** |
| free ppt templates | /templates | "Free Presentation Templates" (variant) | variant | no | variant | no "ppt" | landings each say "Free X Presentation Templates" (a hierarchy, not a clash) | **Partly** ("ppt" never appears; research found "ppt" dominates in India: template-keywords-2026-12-10.md §3) |
| free presentation templates | /templates | yes | yes | partial (/templates) | yes | intro does not repeat it | none | **Covered well** (thin HTML: only 12 of 217 cards server-rendered; the rest via the 10 landings) |
| free slides templates | /templates | no | no | no | no | no | n/a | **Not covered** (only the variant "presentation templates") |
| free morph templates / morph powerpoint templates free | /morph-animation-templates | "PowerPoint Morph Templates" yes, "free" no | same | variant | no "free" | states "Morph templates are included with the Gold and Premium plans" | category pages "X Morph Templates for PowerPoint" are the family level, no clash | **Partly** for "morph powerpoint templates", **Not covered** for "free" (and it cannot honestly be: Morph is Gold/Premium only) |
| free marketing presentation templates | /free-templates/marketing-presentation-templates | yes | yes | yes (minus "free") | yes | yes | none seen | **Covered well** |
| free sales presentation templates | /free-templates/sales-presentation-templates | yes | yes | yes | yes | yes | none | **Covered well** |
| free pitch deck templates | /free-templates/pitch-deck-templates | yes | yes | yes | yes | yes | /ai-pitch-deck-generator targets the generator intent (different) | **Covered well** |
| free business presentation templates | /free-templates/business-strategy-presentation-templates | yes | yes | **no**: slug says "business-strategy" | yes | body says "business strategy templates"; H2 "Business Strategy templates" | /morph-animation-templates/business-strategy ("Business Morph Templates for PowerPoint"); 33 /templates/strategy-* pages with topic titles (low risk) | **Partly / well** (title and H1 right, URL and H2 drift) |
| technology presentation templates free | /free-templates/technology-presentation-templates | yes | yes | yes | yes | yes | /morph-animation-templates/technology (different modifier) | **Covered well** on-page, but thin: 562 words, 12 templates, 3 free |
| ai slide generator / ai powerpoint generator (no "free") | /ai-ppt-maker | no / no | no | no | PowerPoint generator yes | no | none | **Partly** |
| pdf to ppt free | /free-tools/pdf-to-ppt | yes ("PDF to PPT Free") | yes | yes | yes | yes | /free-tools/pdf-to-presentation and the blog post "How to Turn a PDF into a Presentation" are different intents and link to it (blog links it 4 times) | **Covered well** on-page. GSC baseline (before the 12-11 rebuild): 669 impressions, position 53.6, 0 clicks: the remaining gap is authority, not on-page |

Summary: Covered well 8 · Partly 7 · Not covered 3 (free ai slides, free slides templates, ai slide generator free) + "free morph templates" blocked by the plan rules.

## 4. Prioritised gaps (with file:line)

**G1 (High). Money pages get almost no internal links in the server HTML.** The header menus that list the 10 free-template collections render their links only when opened: `apps/web/components/layout/NavMenus.tsx:47` (`{open && (`); the mobile list is also client-only (`components/layout/MobileNav.tsx`). Measured in the live HTML:
- Home links to 0 of the 10 /free-templates pages and not to /free-tools/pdf-to-ppt; its template block links 6 templates of one category plus `/templates?category=strategy` (a filter URL whose canonical is /templates) from `components/sections/TemplatesSectionClient.tsx:64`.
- **All 217 template detail pages link to 0 free-template landing pages.** "More ... templates" lists 3 siblings (`app/templates/[id]/page.tsx:124-135`), and the breadcrumb skips the category: `Home > Templates > Launchpad` (`app/templates/[id]/page.tsx:72`).
- /ai-ppt-maker links to 0 landings and 0 templates; /morph-animation-templates and /free-tools/pdf-to-ppt link to 0 landings.
- So the 10 landings get links only from /templates, from each other ("More template collections") and from /ai-pitch-deck-generator (1).

Structural fix (proposal): render the menu link lists into the DOM and hide them with CSS (or add one server-rendered "Free template collections" link row to the footer), make the template breadcrumb `Home > Templates > {Free X Templates landing} > {template}`, and add a "See all free X templates" link on each template page.

**G2 (High). No page targets the "free" modifier on the core product terms** (ai ppt maker free, ai presentation maker free, free ai slides, ai slide generator free). Home title `app/page.tsx:19` and /ai-ppt-maker title `app/ai-ppt-maker/page.tsx:13`, H1 `:41` carry no "free". /ai-ppt-maker has no free-plan line (home and /templates do, via `loadFreePlanLine`). Its FAQ is the same 5 questions as the home page (`app/ai-ppt-maker/page.tsx:85` `<FaqSection more />`; both pages emit the same FAQPage), so it answers nothing specific to "AI PPT maker / AI PowerPoint generator / AI slide generator". Suggested (one page per intent, no new thin pages): put "Free" in the home title (the free plan exists) and give /ai-ppt-maker its own FAQ ("Is there a free AI PPT maker?", "Can AI make a PowerPoint from a PDF?", "AI slide generator vs template", ...), plus the free-plan line and an H2 that uses "AI slide generator". **Claims caution:** the free plan makes and edits decks in the browser, but PowerPoint export is paid (FAQ on the live site: "Export is part of every paid plan"). So "Free AI PPT maker" must not read as "free .pptx download"; the owner should approve the exact wording.

**G3 (High). "free slides templates" / "free ppt templates" vocabulary is missing.** /templates (`app/templates/page.tsx:16` title, `:27` H1, `:28` intro) and the landing copy (`lib/template-landing.ts`) never say "slide templates", "slides templates" or "ppt". "ppt" was the top India modifier in the project's own research (`docs/seo/template-keywords-2026-12-10.md` §3) but it appears in only one landing's `also` list ("case study ppt templates", `lib/template-landing.ts:71`), and `also` is used only in the description and data. Add the variants in visible copy (intro sentence, H2 "Free slide templates by use") without promising a download or Google Slides (the claims rule in `lib/template-seo.ts:7-8`).

**G4 (Medium). /free-templates is a 404, but every landing URL sits under it.** Users who trim the URL hit a 404, and there is no hub at the path. The 404 page also inherits the layout's default canonical to the home page (`app/layout.tsx:103-104`, `alternates: { canonical: '/' }`). That is harmless on a 404, but any future page that forgets its own `alternates` will silently canonicalise to the home page (today all 303 pages set their own). Fix: a 308 from /free-templates to /templates (or make it the hub), and remove the layout-level canonical.

**G5 (Medium). Morph category pages are very heavy.** HTML size: technology 2.09 MB (229 KB gzip), education 1.66 MB, business-strategy 1.56 MB, marketing 1.06 MB, product-launch 0.90 MB, pitch-investor 0.82 MB; the hub is 0.52 MB. On /technology, 1.95 MB is inline `self.__next_f.push` (React flight) data: `<TemplateShowcase templates={templates} />` at `app/morph-animation-templates/[category]/page.tsx:67` passes whole Morph templates, with their preview slides, into client components (`components/morph/TemplateShowcase.tsx`, `MorphPreview`). The morph hub is the second-best page in GSC (62 impressions, 2 clicks). Fix (same pattern as the template pages in audit #21): server-render a cover plus the titles, and fetch the live preview on idle or on touch.

**G6 (Medium). Script weight on every page.** Measured external JS (raw / gzip) plus inline flight: home 883 KB / 275 KB + 278 KB inline; /templates 696 / 217 + 280; template page 658 / 206 + 230; free-templates landing 654 / 205 + 254; pdf-to-ppt 825 / 255 + 254. The header serialises the collection data (`components/layout/Header.tsx:14-17`: 10 collections x 6 designs with taglines) into every page's flight payload, yet that data produces no crawlable link (G1). Inferred: fixing G1 by rendering the links server-side also shrinks the client payload.

**G7 (Medium). Template images not used for search or sharing.** Every page, templates included, shares `og:image = /og-image.png` (`lib/seo.ts:153`, applied in `withShare` at `lib/seo.ts:175-176`). Template pages already have a cover (`/template-thumbs/<id>.webp`, 640x360), but neither og:image nor the `PresentationDigitalDocument` JSON-LD has an `image`. "free X template" searches often show image results (inferred). A per-template share image (1200x630, PNG/JPG) plus `image` in the JSON-LD would help image search and social cards.

**G8 (Low/Medium). Business landing URL and H2 drift.** keyword "Business Presentation Templates", but slug `business-strategy-presentation-templates` and noun "Business Strategy" (`lib/template-landing.ts:41`), so the H2 reads "Business Strategy templates". Optional: change the noun to "Business" (H2 and body) and keep the URL (a URL change needs a 308 and costs more than it gains).

**G9 (Medium, bug). News descriptions cut at a decimal point.** Live `/trending/goodfire-secures-200-million-dollars-in-new-funding` has `<meta name="description" content="1 billion dollars.">`, while the summary is "...reaching a valuation of 2.1 billion dollars." Cause: `sentencesFit` in `apps/web/lib/seo.ts:205` splits sentences with `/[^.!?]+[.!?]+(?=\s|$)/g`. The first sentence fails at "2." (no space follows), so the first match starts after the decimal point. Root-cause fix: a sentence splitter that does not break on a "." between digits. This is in the code path for every news and blog description (`lib/content-meta.ts:18`).

**G10 (Low). Pricing and home H2s are slogans.** The /pricing H1 is "Invest in Closed Deals, Not Slide Fatigue" and its title "Pricing and plans" (30 characters) names no product. The home H2s are all slogans. The GEO note (`GEO-ANALYSIS-2026-12-11.md` §11) already suggested question-form H2s; still open.

**G11 (Business decision). "free morph templates".** Live pages say Morph templates are Gold and Premium only, so a "free Morph templates" page would mislead. The 12-10 audit's row "Dedicated Morph free-templates page" (`FULL-AUDIT-REPORT.md:58`) is therefore still open and blocked on pricing. Honest options: (a) skip the keyword; (b) owner makes one or two Morph templates free; (c) add a plain FAQ, "Are there free Morph templates?" (watch every one free in the browser; building with them needs Gold or Premium), which catches informational searches without a false claim.

**G12 (Low). Thin landings.** Technology, report, case study and HR landings are 530-562 words with 12 templates (3 free) each, against 870-1,003 words for pitch, sales, marketing, business and education. Their copy is per-category (`lib/template-landing.ts`). Adding a short "which template for which meeting" table, as the guides did, would lift them.

What is fine and needs nothing: SSR on every page; AI and search crawler access (5 AI UAs get the same 200 HTML); robots/Content-Signal; llms.txt; self-canonicals; unique titles, descriptions and H1s on all 303 pages; BreadcrumbList on every page checked; CollectionPage + ItemList on /templates (217 items) and the landings; FAQPage on tools, landings, morph and generator pages; SoftwareApplication with Offers from plan data on home and pricing; no review or rating markup (correct: the home page says "we're new, so there are no reviews yet"); template titles led by the topic (`lib/template-seo.ts`).

## 5. E-E-A-T signals (live)

- About (/about): what it does, free tools, your content, a "Who runs SlidesDone" section that only says "Contact and legal information are on the legal page", contact support@slidesdone.app. **No named person or company on About.** The memory notes say this was decided on purpose (operator details removed from legal pages). Open owner decision: the blog already names "Rupen Bhimani" as a Person author, with no `url` or `sameAs`, and there is no author page.
- Contact: /support (form, email, 24-48 h reply). Organization `sameAs` has 5 profiles (LinkedIn, Instagram, YouTube x2, X).
- Reviews: honest "no reviews yet" block; no fake TrustedBy logos (the component is kept out of `app/page.tsx`).
- News: /how-we-write-the-news is linked; AI-written disclosure on items.
- Comparison facts are dated ("Facts checked 10 December 2026" on /alternatives).

## 6. Earlier audit (docs/seo/audit-2026-12-10/ACTION-PLAN.md, GEO-ANALYSIS-2026-12-11.md): what is still open

Done and live (not re-recommended): #2 tag noindex, #3 sitemap dates, #4 schema clean-up, #5 og images on news, #6 title and description lengths (the live site-wide check passes except 3 news items), #7 H1 spacing, #8 brand constants, #9 free-plan line, #13 /ai-pitch-deck-generator, #14 /alternatives, #15 /pricing/india, #17 news policy page, #18 guide/tool depth, #19 topic template titles and decks, #20 mobile fold, #21 page weight for /templates and template pages, #23 contradictions, #25 robots Content-Signal, IndexNow, the Morph answer block (live in the raw HTML), #16 blog (3 posts live, /blog indexable and in the sitemap).

Still open:
- **#10** live news item quality: now also G9 (decimal-point cut) and two descriptions under 100 characters.
- **#11 / #22** off-site proof: Reddit and Product Hunt not in `sameAs`; G2/Capterra/AlternativeTo; YouTube demos. This is the main lever for pdf to ppt free (position ~53) and ai ppt maker (position ~50); on-page is already done for both.
- **#12** CDN / TTFB from Sydney (deferred by the owner). Compression is now zstd live (that part is fixed).
- **#24** Search Console / GA4 data connection for the audit tool. Also from the GSC baseline: export the Pages (indexing) and Sitemaps reports to learn how many of the 217 template pages are indexed. Still unknown.
- **GEO**: 30-day grounding recheck on 2027-01-09 (6 queries); a `VideoObject` once demos exist; question-form H2s on home and pricing (G10).
- **Audit row "free morph templates"**: blocked on the plan rules (G11).
- **Audit row "free presentation templates: state free limits near hero and on /templates"**: the free-plan line is live; the template-export statement ("export on paid plans") is on each template page's details table but not on /templates itself.
- Rounds 9 and 10 of templates (5 new Sales pages, 5 redesigned Technology pages) are in local master but not live (404 / old lastmod).

## 7. Suggested order

1. G1 internal links (menus server-rendered or a footer collections row; template breadcrumb plus a landing link). Structural, one change, helps all 10 template keywords at once.
2. G2 + G3 copy for the "free" / "slides" / "ppt" / "generator" variants on the existing targets (home title, /ai-ppt-maker FAQ and H2, /templates intro). Needs the owner's OK on the free/export wording.
3. G9 sentence-split bug (one function, affects every news description).
4. G4 /free-templates 308 and drop the layout canonical.
5. G5 morph category weight (the same server-cover pattern as #21).
6. G7 template share images and the JSON-LD `image`.
7. Owner: off-site proof (#11/#22), GSC Pages export (#24), and decisions on G11 (free Morph) and author/About naming.
