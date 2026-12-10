# Sitemap audit: https://slidesdone.app (2026-12-10)

Overall: healthy. Single valid urlset, 283 unique URLs, no errors, no query-parameter leaks, no noindex, redirected, 404 or cross-canonicalised URLs found in the sample. Issues are low-severity: lastmod values that look like build/deploy timestamps, deprecated priority/changefreq tags, and a thin-content watch on guides and some tools.

## Validation report
| Check | Result |
|---|---|
| Declared in robots.txt | PASS: `Sitemap: https://slidesdone.app/sitemap.xml`; /sitemap_index.xml, /sitemap-index.xml, /wp-sitemap.xml 404 (expected, none exist) |
| Valid XML, HTTP 200 | PASS: urlset, 50,790 bytes, not gzipped |
| Limits (50,000 URLs / 50 MiB) | PASS: 283 URLs, about 50 KB |
| Duplicates / malformed locs | PASS: 0 duplicates, 0 invalid, 283 unique |
| Cross-host / http:// / trailing-slash URLs | PASS: none |
| Query-string or token URLs | PASS: none in sitemap (see leak section) |
| lastmod present and valid W3C | PASS: 283/283 valid (ISO 8601 with ms and Z) |
| lastmod accuracy | WARN (Low): see below |
| priority / changefreq | INFO: present on all 283 URLs; Google ignores both |
| Status of sampled URLs | PASS: 56 sampled (all 14 free-tools, all 10 free-templates, both news items, all root pages, 12 of 217 templates, 3 guides, 3 morph); 55 returned 200 first time, 1 read-timeout on a polite retry returned 200 in 2.8 s. No 3xx/4xx/5xx |
| Noindex / X-Robots-Tag in sample | PASS: all sampled pages `index, follow`, no X-Robots-Tag header |
| Canonical matches sitemap URL | PASS: every sampled page self-canonical |
| Disallowed (robots.txt) URLs in sitemap | PASS: no /api/, /login, /signup, /forgot-password, /reset-password, /editor/ |

Composition: 217 /templates/<slug>, 1 /templates hub, 19 guides + /guides hub, 13 free tools + hub, 10 /free-templates/* category pages, 6 morph categories + hub, /trending hub + 2 news items, homepage, /ai-ppt-maker, /pricing, /faq, /about, /support and 5 legal pages.

## lastmod accuracy (Low)
- 228 of 283 URLs (80.6%) share `2026-12-08T09:24:01.000Z`: all 217 templates, /templates and the 10 /free-templates pages. Identical to the second, so it looks like a build/seed/deploy timestamp or a catalog-level date, not per-page change. Google may learn to distrust lastmod from this site.
- 20 guide URLs share `2026-12-05T07:25:02.402Z` (seed time); 10 URLs (all 6 morph categories plus others) share `2026-12-05T10:54:18.000Z`; 3 legal pages share `2026-12-01T08:38:42.000Z`.
- Good: the news items use their real publish/modify time and match on-page `dateModified` (e.g. 2026-12-09T18:36:59.484Z); /trending hub moves with the newest item.
- Fix: derive lastmod per template from its own content/updated_at (or the pack's last edit), per guide from the guide's own updatedAt; only bump when the page content truly changes.

## Priority / changefreq (Info)
All 283 entries carry `<priority>` and `<changefreq>`. Ignored by Google; remove to cut file size and noise.

## Query-parameter leak check: no leak
- Sitemap contains zero `?` or `#` URLs.
- Parameterised URLs exist on the site and are linked internally: `/templates?category=strategy` and `/trending?tag={ai,audio,gadgets,software,startups}`. All are canonicalised to the clean URL (`/templates`, `/trending`), so they are correctly excluded. Side effect: they have the same title/description/H1 as the canonical (crawler flags as duplicates; harmless because of the canonical).

## Noindex / redirect / 404 / canonicalised elsewhere
- None found among sitemap URLs in the sample. Crawl (100 pages, all 200, 0 redirect chains, 0 broken internal links).
- /blog: `noindex, follow`, self-canonical, not in sitemap. Consistent. It lists zero posts (RSS feed also empty). When the first post ships, switch to index and add /blog and posts to the sitemap.
- /free-templates (bare hub) returns 404, and is not in the sitemap or linked. Fine. Note: the sitemap lists 10 children under a path with no hub; optional to add a hub.
- /news redirects (1 hop) to /trending; not in sitemap. Fine.

## Coverage: indexable pages missing from the sitemap
None. Every internal indexable link found on the home page, /blog, /trending, /guides, /templates and the 10 free-templates pages is in the sitemap, except the intentionally excluded /blog (noindex), /login and /signup (robots-disallowed) and the canonicalised query URLs.
- Templates: 217 of 217 `/templates/<slug>` links found on hub and category pages are in the sitemap.
- Guides: 19 of 19 listed on /guides are in the sitemap.
- News: both items on /trending are in the sitemap. Caveat: the sitemap only has 2 news items; if the daily desk publishes more (up to six tried a day) confirm the sitemap is generated dynamically and old items stay listed. lastmod for the newest item is current, which suggests dynamic generation.
- Caveat: I only verified templates via hub/category page links, not the live sitemap generator source.

## Sitemap URLs not reachable by internal links
None. All 217 template URLs are linked from /templates (first 12 shown) and the category pages under /free-templates/*; guides from /guides; news from /trending; the rest from the header/footer. The crawl summary lists 190 sitemap URLs as uncrawled and a few templates with 1 inlink, but that is only because the crawl hit its 100-page cap (`truncated: true`), not true orphans. Low-linked: /legal (1 inlink) and templates in the strategy category (1 inlink each, from the category page only). Consider cross-links between related templates.
- Dependency note: /templates itself shows only 12 template links in server HTML; the rest depend on category pages. Fine for now, but a crawler reaching templates sees them at depth 3 only via /free-templates/*.

## Quality gates (programmatic pages)
- 217 template pages (hard-stop threshold concept applies to location pages; these are product pages with unique specs). Median 502 words, minimum 396 in the 27 crawled, no duplicate titles or descriptions among them. Safe at scale, but monitor for sameness within each category.
- Thin pages (<300 words) flagged by the crawl: several guides (e.g. ask-your-deck, export-your-presentation, history-and-versions), 3 free tools (organize-pdf, pdf-to-presentation, presentation-outline-generator) and /blog. Guides and tools are tool-led, not doorway pages, but consider expanding.
- No location pages.

## Priorities
1. Low: replace the shared build-time lastmod values with real per-page modification dates.
2. Info: drop priority and changefreq.
3. Info: when blog posts launch, flip /blog to index and add it and the posts to the sitemap.
4. Info: consider a sitemap index split by type (templates, guides, news) for easier GSC monitoring and a news sitemap for /trending items; the single file is fine for now.
5. Keep /templates?category= and /trending?tag= canonicalised (they are).

Raw data: /private/tmp/claude-502/-Users-rupenbhimani-workspace-learnings-PromptToPpt/0c947612-6a39-4f2f-bb05-cf3e953cc63b/scratchpad/slidesdone-audit/raw/sm/ (sitemap.xml, rows.json, sample-check.json) and raw/sitemap-expanded.json.
