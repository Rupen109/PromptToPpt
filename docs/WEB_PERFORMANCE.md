# Website performance: the rules (2026-12-10)

Written after the SEO audit's speed work (docs/seo/page-weight-2026-12-10.md). The site is served from one server in Sydney with no CDN, so every byte and every request is paid for again by a
far-away visitor. These rules keep it fast as templates, pages and sections are added.

## Template covers are pictures, not live drawings
- A card (gallery, landing pages, home section, header menu, "more templates") shows `public/template-thumbs/<id>.webp` (640x360, about 15 KB), listed in `lib/template-thumbs.generated.json`.
- The live engine (composeDeck, layout packs, every sample deck: about 2 MB of script) never reaches a visitor's browser. It runs on the server, and in `app/template-thumb/[id]` (the page the picture-making script photographs; it does not exist in a production build).
- A template with no picture yet falls back to the live drawing so nothing is blank, but `thumbs.test.ts` fails until the picture is made. Steps: `.claude/skills/add-a-template/SKILL.md`.
- Budget to protect: `/templates` loads about 250 KB of script, not 880 KB. If a change brings the engine back onto a gallery page, suite 148 fails.

## A template's own page: picture first, live preview on demand
- `/templates/<id>` (217 pages) is sent with the cover picture, every slide's title in the design's colours, and the controls. No slide engine, no slide fonts.
- The live preview is two small downloads made together: the renderer (`components/templates/LiveSlide.tsx`, about 100 KB) and the deck composed at build time (`app/template-deck/[id]/route.ts`, about 60 KB, 7 KB compressed). On a computer with a mouse they load when the page is idle; on phones, with data saver or on 2G they load at the first touch, click, key or hover on the preview.
- The slide renderer (`@prompttoppt/ui`) imports only `@prompttoppt/theme/render` (resolveColor, slideTheme, slideBase), never the theme package's main entry, which carries the whole catalogue. `packages/theme/src/render.test.ts` fails if that changes, and `thumbs.test.ts` fails if a browser component imports `@prompttoppt/theme`.
- Measured (production build, phone, CPU slowed 4x): script 3,086 KB to 840 KB, the same as the gallery; blocked 713 ms to 29 ms; largest paint 344 ms to 264 ms. Suite 149 guards it.

## Motion
- No animation that runs forever and no timer that updates component state. Use CSS transitions (they run off the main thread) and only for things the visitor triggers or scrolls to.
- The prompt box's typed examples write the placeholder straight into the box (no re-render) and are off on touch phones and for reduced motion: updating state per letter cost 1.4 s of processor time in every 3 idle seconds on a phone.
- Content must be visible in the HTML as sent. `Reveal` hides only what is below the screen once the page runs; never hide something above the fold until scripts load.
- Avoid `backdrop-filter` and big `blur()` on anything sticky or on phones (the header blur is desktop-only).

## Pictures and menus
- Anything only seen after a hover or a click (menu pictures) is fetched only on devices that can hover, without data-saver, on a link faster than 3G (`NavMenus.tsx`).
- Photos are drawn from resized copies (`scripts/media/resize-template-assets.mjs`); never ship a 1920 px original for a small display.

## How to measure
Never on `next dev`. `pnpm --filter @prompttoppt/web build`, `next start`, then a phone-sized browser (375x812) with the processor slowed 4x; compare transferred bytes by type, long tasks, largest paint, and idle processor time over 3 s. Suites 146 (first screen on phones), 147 (visible as sent, menu pictures), 148 (gallery uses cover pictures) and 149 (a template's own page: picture first, live on demand) guard the behaviour.

## Known and left alone
- `experimental.inlineCss` repeats the 77 KB stylesheet three times per page (the first paint is 400 ms faster than with a separate file on a slow far link). A CDN would remove the reason; until then keep it.
- Compression is gzip (Next compresses before Caddy), see ACTION-PLAN row 12.
