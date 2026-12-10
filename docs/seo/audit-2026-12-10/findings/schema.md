# Schema.org audit: https://slidesdone.app (2026-12-10)

Method: cached crawl (100 pages) + live re-fetch of 24 sample pages (home, about, ai-ppt-maker, blog, faq, pricing, templates hub, 2 template details, 1 free-templates category, free-tools hub + 3 tools, guides hub + 1 guide, morph hub + 1 category, trending hub + 2 articles). All JSON-LD, no Microdata/RDFa. All blocks parse as valid JSON; @context is https://schema.org; URLs absolute; dates ISO 8601. Rendered with plain HTTP (server-rendered), no SPA injection issue. Browser sandbox: not used.

Not present on the site (so nothing to audit): blog posts (blog hub has 0 posts, `blogPost: []`), comparison/alternative pages (none in sitemap, 283 URLs).

## Detected schema by page type
| Page type | Types found | Verdict |
|---|---|---|
| Sitewide (all pages) | Organization, WebSite, SoftwareApplication (in one @graph) | Pass, with duplication issue (see H1) |
| Home | + standalone SoftwareApplication (4 offers) + FAQPage | Warn |
| Pricing | + BreadcrumbList, SoftwareApplication (offers), FAQPage | Warn |
| /templates hub | CollectionPage + ItemList (217 items), BreadcrumbList | Pass (no rich result type applies) |
| Template detail (x218) | PresentationDigitalDocument, BreadcrumbList | Valid; thin (no image) |
| /free-templates/* (x10) | ItemList, FAQPage | Missing BreadcrumbList/CollectionPage; `dateModified` not valid on ItemList |
| Free tool (x13) | WebApplication, HowTo, BreadcrumbList, FAQPage | HowTo deprecated; FAQPage no SERP value |
| /free-tools hub | CollectionPage, ItemList, BreadcrumbList | Pass |
| Guide (x19) | Article, BreadcrumbList | Pass; image is generic og-image |
| /guides hub | CollectionPage w/ hasPart Article | Missing BreadcrumbList; author type mismatch |
| Trending article (x2) | NewsArticle, BreadcrumbList | Valid; image hotlinked from publisher; very thin article |
| /trending hub | CollectionPage w/ hasPart NewsArticle | Missing BreadcrumbList; author type mismatch |
| /blog hub | Blog (empty blogPost) | Missing BreadcrumbList |
| Morph hub + 6 categories | CollectionPage + ItemList(CreativeWork), BreadcrumbList, FAQPage | Pass |
| About / Support / legal | AboutPage / ContactPage / BreadcrumbList | Pass |
| ai-ppt-maker | WebPage, BreadcrumbList, FAQPage | Pass |

## Findings (priority order)

### Critical: none. Nothing is invalid enough to block parsing.

### High
H1. Duplicate SoftwareApplication with the same `@id` (https://slidesdone.app/#software) on home and pricing. The sitewide @graph node has one free Offer ("Free plan with monthly credits", price 0); a second standalone block on the same page declares the same @id with four different offers (Starter/Pro/Gold/Premium). Consumers merge or pick one, so the offer data is ambiguous. Fix: one node with the four offers, emitted in the sitewide graph only (or only on /pricing and keep the free Offer elsewhere). See fixes/01-software-application-merged.jsonld. Verified against visible pricing text: $10 / $19 / $35 per month, billed monthly; Starter free.
H2. Trending NewsArticle `image` hotlinks the publisher's picture (techcrunch.com, th-i.thgim.com). This (a) exposes the source host in a public shape, which conflicts with the owner decision commit 9d80712/d4e7b35 "no link to the publisher anywhere / source address not in any public shape", (b) the same URL is used for og:image on the article, and (c) is a rights and hotlink-breakage risk. Fix: self-hosted image (or og-image fallback). See fixes/07-newsarticle-hercules-self-hosted-image.jsonld. TO CONFIRM: a licensed/own per-article image.
H3. Thin trending article: the "Nothing Ear (note)" page reports `wordCount: 26`, far under the ~300 words the owner commit 5613745 describes. If that page is not a fully expanded item, consider noindex until expanded; NewsArticle on a ~26-word body is weak E-E-A-T.

### Medium
M1. HowTo on all 13 free-tool pages. Google removed HowTo rich results (Sept 2023); remove the HowTo node, keep WebApplication. See fixes/06-free-tool-compress-pdf-no-howto.jsonld.
M2. BreadcrumbList missing on /guides, /trending (and ?tag= variants), /blog, and all 10 /free-templates/* pages. See fixes/02, 03, 04, 05.
M3. /free-templates/* ItemList has `dateModified`, which is not a property of ItemList (use a CollectionPage wrapper). Also no `url`/`numberOfItems`. See fixes/05-free-templates-pitch-deck-collection.jsonld (pitch deck example, 29 items taken from the live page).
M4. Author type inconsistency: hub pages (guides, trending) declare `author: Person "SlidesDone team"`, but article pages declare `author: Organization SlidesDone`. A team is not a Person. Use the Organization everywhere.
M5. Cross-block `@id` references are unreliable for Google. Article `author`/`publisher` are inline (good), but Template (`publisher`), free tool (`provider`, `isPartOf`), morph/AboutPage nodes use bare `{"@id": ...}` pointing at a node in a separate script block. Google does not reliably resolve references between separate JSON-LD blocks. Prefer one @graph per page or inline the name.

### Low / Info
L1. FAQPage on ~33 pages (home, pricing, faq, ai-ppt-maker, 10 free-templates, 13 free-tools, 7 morph). Info only: Google retired FAQ rich results for all sites (2026-05-07). No SERP benefit; AI/GEO benefit unconfirmed. Do not remove for risk reasons, do not add new ones. Pricing FAQ answer says "current prices are shown on this page", fine.
L2. SoftwareApplication has no aggregateRating/review, so it is not eligible for the Software App rich result. Correct today: no ratings are verifiable. Do not add any until real, visible, first-party review data exists.
L3. Organization lacks `sameAs`. No social profile links found anywhere in the site HTML. TO CONFIRM list below. No founder/legalName added (owner has no company; do not invent).
L4. Template detail pages have no `image`/`thumbnailUrl` (og:image is the generic site image). TO CONFIRM that a per-template preview image URL exists, then add. `isAccessibleForFree: false` is accurate for Pro templates ("A Pro template"); verify the generator emits `true` for free-tier templates (only Pro templates sampled).
L5. Prices are declared in USD. Pricing page shows "$". TO CONFIRM that checkout (Razorpay) actually bills in USD for all visitors; if local-currency pricing is shown to some visitors, JSON-LD currency must match what Google sees.
L6. Article/NewsArticle: `dateModified` equals `datePublished` on all guides (single seed date 2026-12-05T07:25:02.402Z for every guide) and trending items. Fine, but update dateModified on real edits. Guides use the generic og-image as `image`.
L7. /blog `blogPost: []` is an empty array; harmless, but omit until posts exist. When the first post ships, use BlogPosting with headline, image (>=1200px wide), datePublished, dateModified, author (Person with real name once confirmed, or Organization), publisher, mainEntityOfPage, and BreadcrumbList.
L8. Query-param variants (?category=, ?tag=) emit identical JSON-LD to the base page and canonicalize to the base URL; fine.

## Rich-result eligibility summary
- Eligible: Breadcrumb (all pages that have it). Article/NewsArticle structured data valid (no dedicated rich result for NewsArticle beyond Top stories/ Discover signals).
- Not eligible / no SERP feature: FAQPage (retired), HowTo (removed), SoftwareApplication (needs rating/review), WebApplication, CollectionPage/ItemList (carousel only for Course/Movie/Recipe/Restaurant), PresentationDigitalDocument.
- Sitelinks search box: WebSite has no SearchAction; Google retired the feature, so do not add.

## TO CONFIRM (unverified; omitted from fix files)
1. Organization `sameAs` social profile URLs (none found on site).
2. Per-template preview image URLs for PresentationDigitalDocument `image`.
3. Per-article own/licensed images for NewsArticle (replacing publisher hotlinks).
4. Currency actually charged at checkout (USD vs INR) vs JSON-LD USD offers.
5. Yearly plan prices (not in JSON-LD; add `UnitPriceSpecification` with billingDuration 12 only after confirming the visible yearly amounts).
6. Any aggregateRating/review (none verified; do not add).
7. Real author name for blog posts (Person) once the first post is written.
8. Whether free-tier templates emit `isAccessibleForFree: true`.

## Fix files (output_dir/fixes/)
01-software-application-merged.jsonld, 02-breadcrumb-guides-hub.jsonld, 03-breadcrumb-trending-hub.jsonld, 04-breadcrumb-blog-hub.jsonld, 05-free-templates-pitch-deck-collection.jsonld, 06-free-tool-compress-pdf-no-howto.jsonld, 07-newsarticle-hercules-self-hosted-image.jsonld. (cluster_gen.py in fixes/ is not from this audit.)
