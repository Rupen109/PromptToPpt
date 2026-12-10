# Technical SEO audit: https://slidesdone.app (2026-12-10)

Evidence: transport_check.py, page_checks.py --file raw/homepage.html (45 checks, 0 findings), raw/crawl-summary.json (100 of 283 URLs, partial), live curl of sitemap/headers/404/filter URLs. Sandbox: no browser render was run, so no sandbox warning applies.

Technical score: 86/100. Foundation is strong (TLS 1.3, HSTS preload, SSR, clean canonicals). Open items are index-hygiene and sitemap quality, not blockers.

## Pass/fail by category
- Crawlability: PASS (robots.txt valid, sitemap.xml 200 valid urlset with 283 unique URLs, AI crawlers allowed, /api /login /signup /editor disallowed)
- Indexability: PASS with notes (self-canonicals everywhere; filter URLs canonicalise to parent)
- Security: PASS (HSTS 2y preload-eligible, CSP, nosniff, X-Frame DENY, referrer policy, cert valid, 50 days left)
- URL structure: PASS (single-hop 308 http->https, www 301 -> apex, trailing slash 308 -> clean, uppercase 404)
- Mobile: PASS (viewport present; no image/touch-target analysis possible beyond HTML)
- Core Web Vitals potential: WARN (495 KB HTML, 265 KB inline script/RSC, ~1.1 s TTFB from test location, no CDN, gzip only)
- Structured data: PASS (3 JSON-LD blocks on home, 0 invalid; Organization/WebSite/SoftwareApplication/FAQPage; per-page types)
- JS rendering: PASS (fully server-rendered; H1, content, JSON-LD in raw HTML)
- IndexNow: NOT DETECTED (no key file checked; low priority, Google ignores it)

## Known issue: ?tag= / ?category= filter pages (VERIFIED, mostly mitigated)
Evidence: crawl shows /trending?tag={ai,audio,gadgets,software,startups} and /templates?category=strategy each emit canonical to the parent (https://slidesdone.app/trending, /templates), robots "index, follow", status 200. Shared title/description/H1 is therefore consolidated by canonical, not a duplicate-content defect. Residual risk below (F1).

## Findings

### F1. Filter URLs are crawlable, linked, 200 and "index, follow" with parent canonical; arbitrary values also 200 (Low-Medium, effort S)
Evidence: /trending?tag=zzz returns 200 with canonical /trending and index,follow. Crawl reached tag pages via internal links, burning crawl budget; they are thin (110-172 words). Canonical is a hint, not a directive.
Fix: either make the filter links client-side state/buttons, or add `<meta name="robots" content="noindex, follow">` on any page with ?tag/?category, and return 404 (or redirect to /trending) for unknown tag values. Do not Disallow in robots.txt (would hide the canonical).
Verify: `curl -s "https://slidesdone.app/trending?tag=zzz" -o /dev/null -w "%{http_code}"` -> 404 or 301; `curl -s "https://slidesdone.app/trending?tag=ai" | grep -i 'name="robots"'` -> noindex.

### F2. Sitemap lastmod is not real for templates (Medium, effort S)
Evidence: 228 of 283 <lastmod> values are identical (2026-12-08T09:24:01.000Z); another 20 guides share 2026-12-05T07:25:02.402Z, 10 share one value. These are build/seed times, so Google will learn to ignore lastmod. <priority> and <changefreq> are present on all 283 (ignored by Google; harmless noise).
Fix: derive lastmod from each template/guide's own content-changed timestamp; drop priority/changefreq.
Verify: `curl -s https://slidesdone.app/sitemap.xml | grep -o '<lastmod>[^<]*' | sort | uniq -c | sort -rn | head` shows spread of dates.

### F3. Sitemap omits indexable pages and has a gap in the hub list (Medium, effort S)
Evidence: https://slidesdone.app/blog (200, indexable, in every nav, crawl inlinks 99) is NOT in sitemap.xml. The 10 /free-templates/* category pages ARE in it, but /free-templates itself is 404 (fine if no index page is intended; the /free-templates/ -> 308 -> /free-templates -> 404 chain is a dead end if anything links to it). Sitemap also contains 218 /templates/* URLs of which 183 (uncrawled in the 100-page sample) share near-identical layout, so check thin/duplicate risk (F6).
Fix: add /blog (and blog posts when they exist) to sitemap; confirm nothing links to bare /free-templates.
Verify: `curl -s https://slidesdone.app/sitemap.xml | grep -c '/blog<'` -> 1.

### F4. Homepage and listing HTML is heavy; TTFB ~1.1 s from test location (Medium, effort M)
Evidence: homepage html_bytes 495,447 uncompressed (86,871 gzip), of which ~265 KB is script/RSC flight data (23 script tags, 12 chunks, 5 inline ld+json). Measured: connect 3 ms, TLS done 745 ms, first byte 1,099 ms on /, /templates, /blog, /pricing (all x-nextjs-cache HIT, via Caddy). The 0.74 s TLS is mostly test-location latency to Sydney with no CDN; the cache-hit TTFB confirms origin distance, not render cost. HTML is gzip, not brotli. Cache-Control on HTML is `s-maxage=60, stale-while-revalidate=31535940` but no CDN exists to honour s-maxage, so each visitor pays full RTT.
Risk: LCP for non-AU visitors likely >2.5 s on cold connections (lab estimate only; no CrUX/field data pulled).
Fix: put a CDN (CloudFront or similar) in front of HTML and /_next/static, enable brotli, trim RSC payload on the homepage (move big below-fold sections to lazy/streamed boundaries, avoid serialising large props).
Verify: WebPageTest from US/EU for TTFB and LCP; `curl -sI -H 'Accept-Encoding: br' https://slidesdone.app/ | grep -i content-encoding` -> br.

### F5. Title/description length problems (Low-Medium, effort S)
Evidence from crawl:
- Trending articles: titles 91 and 93 chars ("Nothing Releases Ear (note) Earbuds Featuring Integrated Artificial Intelligence | SlidesDone"), descriptions 243 and 297 chars; will be truncated.
- /trending and tag pages: title 68, desc 216.
- Tools: merge-pdf 66, organize-pdf 69, split-pdf 66, sitemap-generator 63, script-to-slides 61, /blog 61.
- /legal: title 18 chars ("Legal | SlidesDone"), thin (114 words) with generic description.
Fix: cap article title at about 60 incl. brand (drop brand suffix on long headlines), description at 155-160; shorten the listed tool titles.
Verify: re-run crawl; `title_len>60` and `desc_len>160` lists empty.

### F6. Thin pages (Low-Medium, effort M)
Evidence (<300 words): /blog (38), /legal (114), /support, /trending (173), tag pages (110-172), a trending article (213), 8 guides, 3 free tools (organize-pdf, pdf-to-presentation, presentation-outline-generator). Tool and guide pages are app-like so low words may be acceptable, but tool landing pages targeting head terms (pdf-to-presentation, presentation-outline-generator) should carry 400+ words of explanatory content and FAQ.
Verify: crawl word_count column.

### F7. News items hotlink third-party og:image (Low, effort S)
Evidence: /trending/hercules-... og:image = https://techcrunch.com/wp-content/uploads/2026/12/hercules-founders.jpg?resize=1200,800 (publisher-owned, may break or be blocked, also in conflict with the "read on our pages" decision). CSP img-src also whitelists techcrunch.com and th-i.thgim.com.
Fix: use a self-hosted generated card image per article, fall back to /og-image.png.
Verify: `curl -s <article> | grep og:image` points to slidesdone.app.

### F8. CSP allows 'unsafe-inline' in script-src (Low, effort M)
Evidence: transport_check finding csp-weak. Standard Next.js inline bootstrap; fix with nonce-based CSP via middleware if desired. Not an SEO ranking factor.

### F9. TLS cert covers apex only; renewal in 50 days (Low, effort S)
Evidence: SAN = slidesdone.app only (www not covered by that cert), expires 2027-01-29 (Let's Encrypt, 90-day). www.slidesdone.app still answers 301 -> apex with a valid chain in curl (Caddy serves a separate cert), so no user impact. Confirm auto-renewal is working (cert issued 2026-10-31).
Verify: `echo | openssl s_client -connect slidesdone.app:443 -servername slidesdone.app 2>/dev/null | openssl x509 -noout -dates`.

### F10. Minor
- HTML cache-control varies: /sitemap.xml `public, max-age=0, must-revalidate`; pages use s-maxage; OK.
- og-image.png is 240 KB with max-age=0 (revalidates each time); set a longer max-age.
- /.well-known/security.txt is 404 (optional).
- hreflang self + x-default only (single language): harmless; remove or keep consistent.
- Homepage H1 text node merges a kicker span with the headline ("SlidesDone · AI Presentation MakerTurn Messy Documents..."): screen readers/crawlers see run-together words; add a space or move the kicker out of the H1.
- Homepage canonical and sitemap URL lack trailing slash (https://slidesdone.app) which is consistent and fine.
- Homepage has 0 <img> elements (all visuals CSS/other); confirm product screenshots exist with alt text somewhere crawlable for image search.

## Positives
- 100/100 sampled URLs return 200; no redirect chains, no broken internal links, no missing titles/descriptions/H1, no multiple H1s, 0 images missing alt.
- Real 404 status with noindex on unknown URLs (not a soft 404).
- /llms.txt, /blog/rss.xml, /trending/rss.xml, /site.webmanifest all 200.
- HSTS max-age 2y + includeSubDomains + preload, TLS 1.3, HTTP/2 and h3 advertised.

## Not checked / limits
Only 100 of 283 sitemap URLs crawled (183 /templates/* URLs uncrawled): canonical/title uniqueness for them is untested. No CrUX/PageSpeed field data fetched (no third-party calls). No JS render performed. Redirects from www assessed by curl only.
