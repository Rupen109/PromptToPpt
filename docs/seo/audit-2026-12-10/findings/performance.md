# SlidesDone performance findings (measured 2026-12-10)

Tested from this machine (not a Sydney-adjacent vantage). Server in Sydney, no CDN. Lighthouse 13.5.0 local (guarded wrapper), mobile preset (simulated Slow 4G / 4x CPU) for all 4 pages, desktop for the homepage only. One run per page: treat as indicative, not statistically stable.

## Data availability (honest status)
- CrUX field data (LCP/INP/CLS at p75): UNMEASURED. CrUX API needs a key; none used per instructions.
- PageSpeed Insights API: UNMEASURED. Keyless quota returned "rate limit exceeded" on every attempt (8 calls + 2 retries). Local Lighthouse used instead.
- INP: UNMEASURED (lab cannot measure it). TBT (lab proxy) is 30-100 ms on mobile, which suggests low risk, but this is not INP.
- Sandbox: no `sandbox:false` warning was emitted.

## Pages
| Page | Perf (mobile) | LCP sim / observed | FCP sim | TBT | CLS | Lighthouse root-doc time |
|---|---|---|---|---|---|---|
| / | 84 | 2.7 s / 3.9 s | 2.7 s | 95 ms | 0.001 | 1,744 ms |
| /templates | 96 | 2.1 s / 1.7 s | 2.1 s | 35 ms | 0.001 | 668 ms |
| /guides/make-a-deck-from-a-link | 80 | 4.2 s / 7.1 s | 2.4 s | 31 ms | 0.0003 | 763 ms |
| /trending/hercules-secures-... | 68 | 4.9 s / 4.1 s | 3.4 s | 33 ms | 0.0001 | 2,532 ms |
| / (desktop) | 98 | 0.6 s | 0.6 s | 0 ms | 0.002 | 659 ms |

Lab-only CWV status (LCP uses Lighthouse simulated value; not field data): / needs improvement (borderline), /templates good, guide poor (4.2 s, just over 4.0), trending poor (4.9 s). CLS good everywhere. INP unmeasured.

## TTFB as measured from this machine (curl, 5 samples per page, gzip)
- / median 1.03 s (0.99-1.04); /templates 1.15 s (0.92-1.66); guide 1.04 s (1.03-1.11); trending 1.10 s (1.02-1.39). First-ever cold requests were 1.93 s (/) and 1.07 s (/templates).
- Breakdown: DNS 2 ms, TCP connect 3-6 ms, TLS done at 0.64-0.85 s, so server wait after TLS is about 0.35-0.40 s. The 3 ms TCP connect to a Sydney IP and 100% ICMP loss indicate this machine goes through a local proxy/VPN/intercept, so the 0.65-0.8 s "TLS" figure includes that path and a Sydney round trip. Real visitor TTFB depends on their distance; absolute values here are a far-away-visitor proxy only.
- Every page is above the 0.8 s "good" TTFB line from here. Lighthouse runs saw wide spread (668 ms to 2,532 ms on different pages/runs), so origin response is variable, not just distance.
- Response headers: `cache-control: s-maxage=60, stale-while-revalidate=31535940`, `x-nextjs-cache: STALE`, served by Caddy, h2 with alt-svc h3. Compression is gzip only (no brotli seen): homepage HTML 495 KB raw / 86.9 KB gzip.

## Bottlenecks
1. Server response / geography (all pages). Document latency is the largest single LCP component: TTFB part of LCP was 2.5 s (home), 1.3 s (templates), 1.5 s (guide), 3.3 s (trending) in simulated mobile. No CDN means every first byte pays the Sydney round trips (and TLS) again. Est. savings reported by Lighthouse: 570-2,430 ms.
2. Cookie banner becomes the LCP element on the guide page (mobile). The LCP node is the fixed-bottom paragraph "We use essential cookies...", with 5.65 s element render delay (it renders client-side after hydration; `CookieConsent.tsx` sets ready in a useEffect). First-time visitors (no consent stored) hit this; returning visitors with a stored choice do not. This is why the guide page, which is light (63 KB HTML, 31 ms TBT), scores 4.2 s LCP simulated / 7.1 s observed.
3. Trending article: LCP is the lead paragraph, not the hero image. Hero image is hotlinked from techcrunch.com (125 KB JPEG, fetchPriority=high, 688 ms) so it is third-party dependent but not the bottleneck; Lighthouse image-delivery insight flags ~101 KiB savings. TTFB of 2.5-3.3 s on this run drove the poor LCP.
4. Homepage: LCP is the H1 text. Render delay 1.34 s after first byte; main-thread script evaluation 1.3 s and Style/Layout 0.7 s on 4x CPU, bootup 1.3 s mostly in shared chunk `1gy-r0-2jp67a.js` (72 KB gz). HTML is large: 495 KB raw (258 KB of it is inline RSC flight data, 76 KB inline CSS, 94 inline SVGs, about 1,236 elements by tag count). Speed Index 8.4 s mobile.
5. /templates ships a 600 KB gzip (2.19 MB raw) async script (`1bzs8qs4msbrb.js`) and Lighthouse attributes about 17.4 s of script evaluation to the shared chunk during that run. TBT stayed 35 ms and the longest long task 85 ms, so it is not blocking interaction in lab, but total byte weight is 981 KiB and unused JS is 252 KiB. Needs a profile to confirm (possibly worker/off-main-thread work). Do not treat 17 s as main-thread blocking.
6. Sitewide extras: six Morph poster WebPs (about 200 KB, low priority) are preloaded at idle by `NavMenus.tsx` on every page including guides and news. Unused JS 50-80 KiB mobile on content pages, legacy JS polyfills about 14 KiB, Lighthouse cache insight 80 KiB (poster 1-day cache).
7. Good: CLS about 0 everywhere, fonts `font-display: swap` with metric-adjusted fallbacks and preloaded, static assets `max-age=31536000, immutable`, no render-blocking resources, TBT low, text compression on.

## Prioritized recommendations
1. Put a CDN/edge cache in front of HTML (CloudFront or similar, Sydney origin kept) and enable brotli. Expected: removes most of the 0.6-2.4 s document-latency penalty for distant visitors; biggest LCP win on every page. Also investigate why origin wait varies 0.35 s to 2.5 s (ISR STALE revalidation on request path?).
2. Stop the cookie banner from being the LCP candidate on mobile: make it shorter/narrower, or render it so it is not the largest above-the-fold paint, or ensure the page's heading/lead is larger than it. Expected: guide LCP from 4.2 s toward about 2.4 s (FCP is 2.4 s) in lab; verify with another run.
3. Trim homepage weight: reduce 258 KB inline RSC payload and 94 inline SVGs; move below-fold sections out of the initial HTML or lazy-hydrate them; split shared chunk. Expected: lower render delay (1.3 s) and Speed Index.
4. Profile /templates for the 600 KB async chunk and the script-eval attribution; load on demand, not on page open.
5. Self-host or proxy-resize the news hero image (e.g. through next/image on your origin, responsive sizes) to cut third-party dependency and ~100 KiB.
6. Defer the six Morph poster preloads until the menu is opened or on pointer hover (they already prefetch at idle; limit on slow connections).
7. Collect field data: add a Google API key (or CrUX Vis / web-vitals RUM) so p75 LCP/INP/CLS can be assessed; none was available here.

## Artefacts
Raw Lighthouse JSON: /private/tmp/claude-502/-Users-rupenbhimani-workspace-learnings-PromptToPpt/0c947612-6a39-4f2f-bb05-cf3e953cc63b/scratchpad/lhr/ (home-mobile, home-desktop, templates-mobile, guide-mobile, trending-mobile). curl samples: .../scratchpad/ttfb.txt.
