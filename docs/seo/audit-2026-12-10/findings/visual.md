# Visual / Mobile Audit: https://slidesdone.app (2026-12-10)

Pages: / , /pricing , /ai-ppt-maker. Viewports: desktop 1920x1080, mobile 375x812 (2x, touch), plus laptop 1366 and tablet 768 on home.
Browser sandbox: enabled on every run (sandbox: true). Screenshots are in ../screenshots/. Ignore slidesdone_app_*.png (leftovers from an aborted first run, mislabeled; could not be deleted).

## Summary
Layout is solid: no horizontal scroll at 375/768/1366/1920, viewport meta correct, no broken images, CLS excellent (<=0.012 everywhere), working mobile drawer menu. Main issues: (1) cookie banner covers 21% of the mobile viewport on first visit and hides the hero prompt box / first pricing card; (2) mobile home hero shows no primary CTA above the fold except the small promo-bar "TRY FREE"; (3) carousel dot buttons 20px wide fail WCAG 2.5.8; (4) /pricing content paints only after the window load event (LCP 5-19 s in lab vs 1.5-2.2 s on other pages).

## Above the fold
| Page | Desktop | Mobile |
|---|---|---|
| / | H1 (60px) visible, prompt box visible, "Create Free Deck" header CTA (186x44), TRY FREE promo. Cookie banner overlaps bottom of prompt card. | Promo bar (118px, wraps 3 lines + button) + header (66px) = 184px (23% of viewport) before content. H1 at y=232-455 visible. No hero CTA visible: prompt textarea begins at ~y=771 (and is under the cookie banner at first load); only CTA is promo "TRY FREE" 86x44. Header "Create Free Deck" is hidden in the hamburger drawer. |
| /pricing | H1 visible; monthly/annual toggle visible; plan cards start y=505; no plan CTA above fold (only header Create Free Deck). | H1 at y=130-243, toggle visible, first plan card partially visible and half covered by cookie banner. No plan CTA above fold. |
| /ai-ppt-maker | H1 + two CTAs (Create a free deck 222x52, Browse templates) fully visible. | H1 visible, "Create a free deck" visible at y=521 (222x52); "Browse templates" cut off by cookie banner. Good. |

## Mobile rendering
- No horizontal scroll (scrollWidth 375). Elements reported past the viewport edge are inside swipe carousels (card X of N) and are clipped by their scroll container. OK.
- Hamburger "Open menu" 44x44; drawer opens correctly, rows 48px high, includes Log In and Create Free Deck, language selector, close button 44x44. The z-70 full-screen element is pointer-events-none and aria-hidden (not blocking).
- Body font 16px. But 12px text is used for ~2,300 characters on home mobile and 14px for ~4,000; 10-11px labels exist inside the decorative hero/product mockup (about 400 characters; mostly decorative). Consider 14px+ for real copy.
- Tablet (768): no overflow. Laptop (1366): desktop nav shown, OK.
- Images: 0 <img> elements on the three pages (visuals are CSS/SVG), so no scaling/alt issues.

## Touch targets (WCAG 2.2 SC 2.5.8, min 24x24; 48x48 is the aim)
Mobile (375):
- FAIL: carousel pagination dots "Show card N of M" are 20x44 (active dot 36x44): width < 24 and adjacent dots at 20px pitch. Home has 3 carousels (14 dots), pricing has 1 (2 dots).
- FAIL (minor): "Browse all business templates" 226x20 (home, standalone link), footer "START FREE" 162x20.
- Pass by inline-text exception: "Start free with 150 credits", "cancellation and refund policy", "Terms", "Cookie notice" (17px tall, inside sentences).
- Footer link lists are 44px high (good).
- Below the 48px aim: 88 of 104 interactive elements on home, 46/52 on pricing, 35/44 on ai-ppt-maker; most are 44px high (header CTA 86x44, tab pills 44, plan buttons 217x44, toggle 96x44), which is acceptable but under 48.
Desktop (1920): 
- FAIL: nav chevron buttons "Features/Templates/Resources menu" are 14x14 (and sit directly beside 20px-high links), so the spacing exception is not met.
- Nav text links 20px high (Features 60x20, Templates 71x20, Resources 72x20): above 24 only via spacing; borderline.
- Footer links 16px tall at 32px pitch: pass via spacing exception.
- Header buttons 44px, TRY FREE promo 78x24 (exactly minimum).

## Layout shift / performance observations
- CLS (initial and after scrolling the full page): home desktop 0.0008, home mobile 0.0016, pricing 0.000 / 0.000, ai-ppt-maker desktop 0.0011, mobile 0.0119. All well under 0.1. Largest single shift (0.011) is the CTA button group in the ai-ppt-maker mobile hero at ~2.4 s (web font swap).
- Cookie banner is position:fixed, so it does not cause shift; dismissing it changes document height by 0.
- LCP (lab, headless Chromium, unthrottled, from this network): home 1.4-2.2 s (H1); ai-ppt-maker 1.5 s; /pricing desktop 5.5-10.1 s, mobile 17.6-19.1 s in 3 of 4 runs (one later run: load at 5.0 s). On /pricing the LCP candidate (H1 / subhead) and the cookie banner both appear about 50 ms after the window load event, i.e., content is not painted until JS/hydration finishes; slow Next chunks (_next/static/chunks/*.js, 2.5-3.6 s each, TTFB ~1.0-1.5 s) delay it. Variance is high; confirm with CrUX/PSI before acting.

## Cookie banner / overlays
- "Cookie choice" region, fixed bottom, non-modal, no scrim, page remains scrollable and clickable. Buttons Refuse (outlined) and Accept cookies (filled), both 44px-ish; link to Cookie notice. Not a dialog role (it is role=region), which is acceptable for a non-modal banner.
- Desktop: 760x108 at y=960 (about 10% of viewport height), overlaps the bottom of the hero prompt card on home, plan features on pricing, step cards on ai-ppt-maker. Low impact.
- Mobile: 351x184 at y=616-800, 21% of viewport, covers the hero prompt box (home), the first plan card (pricing) and the secondary CTA (ai-ppt-maker). Persists while scrolling until a choice is made (screenshot pricing_mobile_scrolled_cookie.png).
- No other modals/interstitials. Top promo bar is not sticky (scrolls away); header is sticky (66px mobile, 82px desktop).
- Console errors: none on any page.

## Recommendations (priority order)
1. Mobile cookie banner: make it a slim single-row bar (about 72-88 px) or shorten the copy, so the hero prompt box and plan cards are visible on first load.
2. Mobile home hero: put a full-width "Create free deck" CTA directly under the subhead (above y=812) and/or shrink the promo bar (one line, smaller button). The prompt box currently starts at the very bottom of the fold.
3. Make carousel dots at least 24px wide (for example width 24-28 with a smaller visible dot) on mobile.
4. Enlarge the 14x14 desktop nav chevron buttons to at least 24x24 (or make the whole "Features" label the toggle).
5. Give "Browse all business templates" and the footer "START FREE" link a min-height of 44px on mobile.
6. Investigate /pricing hydration delay: render the hero and plan cards server-side without waiting for client JS, and reduce the JS chunk count on that route.
7. Raise 12px body copy to 14px+ on mobile where it is real content (not decorative mockup labels).
