# Page weight and first paint (SEO audit action #21), 2026-12-10

Measured the same way before and after, on a production build of the website, in a phone-sized browser (375x812) with the processor slowed 4x. The network is localhost, so bytes and
processor time are real but round-trip time is not (a far-away visitor pays more for every byte and every request: see the CDN note in `audit-2026-12-10/ACTION-PLAN.md` row 12).
The script is not kept in the repo; the numbers below are the record.

| Page | Transferred before | after | Largest paint before | after |
|---|---|---|---|---|
| `/` (home) | 754 KB | 547 KB (-27%) | 256 ms | 196 ms |
| `/pricing` | 694 KB | 486 KB (-30%) | **1,128 ms** | **260 ms (-77%)** |
| `/free-tools/pdf-to-ppt` | 685 KB | 477 KB (-30%) | 164 ms | 160 ms |
| `/guides/make-your-first-presentation` | 1,325 KB | 1,116 KB (-16%) | 180 ms | 180 ms |
| `/templates` | 1,549 KB | 1,283 KB (-17%) | 148 ms | 156 ms |

## What was changed

1. **The pricing page's heading was hidden until scripts had run** (and so on any page that starts with a section heading or a card). `Reveal` set `opacity: 0` in the page as sent and a script
   later showed it, so a phone saw nothing for 1.1 s (measured) and the heading counted as the largest paint at 1.3 s. Now everything is visible as sent; only a block that is below the
   screen once the page runs is hidden (`data-armed`) and fades in when it arrives (`components/ui/Reveal.tsx`, `app/globals.css`). Guarded by suite 147.
2. **209 KB of menu pictures were fetched on every page** (six Morph poster stills for a hover menu), also on phones, which have no hover. Now only a device that can hover, with no
   data-saver and a link faster than 3G, fetches them in its idle time (`components/layout/NavMenus.tsx`). Guarded by suite 147.

## Tried and not kept

- Letting the browser skip drawing home-page sections far below the screen (`content-visibility: auto`): style and layout time went from 162 ms to 153 ms, which is within noise. Removed.
- Recompressing the guide pictures: they are already 1440 px wide at 90-150 KB; the saving is small against the risk to legibility. Left alone.

## What was found and left alone (decisions for the owner)

1. **Every page carries the whole stylesheet three times** (76 KB in a style tag, and 77 KB twice in the page data): 155 KB of the 257 KB of page data on the home page. That is the known cost of
   `experimental.inlineCss` (see `apps/web/next.config.ts`): it was chosen because first paint was 490 ms with the CSS inside the page against 890 ms with a separate file, on a slow link
   from far away. A CDN (deferred, row 12) removes the reason to inline; until then keep it.
2. **`/templates` loads 880 KB of script (601 KB compressed in one file, 2.2 MB uncompressed) and spends 733 ms of processor time on it (4x slowdown).** The file is the template engine that draws
   the live thumbnails (about 1.8 MB of source: the layout packs of every design) plus every sample deck; each new sample deck adds to it. The gallery's first screen already needs it, so
   loading it later does not help. The structural fix is **pre-drawn cover pictures for the gallery cards** (one small image per template, made by a script from the real drawing code) and the
   live engine only on a template's own page. Estimated: `/templates` from about 880 KB of script to about 250 KB, processor time from about 730 ms to about 100 ms. Costs: about 5-6 MB of
   pictures in the repository, a script to remake them when a design or its deck changes (and a test that fails when one is out of date). Needs the owner's decision.
3. **The home page's HTML is 507 KB (86 KB compressed)**: 144 KB of markup, 76 KB style, and the 257 KB of page data above. About 105 small icons (38 KB). Nothing here is dead weight except the
   repeated stylesheet; trimming content would trim the page's meaning.
4. **Compression is gzip**, because Next compresses before Caddy sees the response (so Caddy's zstd never runs): zstd or brotli would take the home page from 86 KB to about 56 KB / 45 KB.
   See ACTION-PLAN row 12, option C.

## Re-measure

After any change to the home page, pricing or the template gallery: build, run `next start`, and compare with the table above.

## Follow-up the same day: cover pictures, typed placeholder, header blur (owner approved)

Same method (production build, phone 375x812, processor 4x slower, localhost).

| Page | Script before | after | Main-thread blocking before | after | Downloaded before | after |
|---|---|---|---|---|---|---|
| `/templates` | 880 KB | **273 KB (-69%)** | 553 ms | **23 ms (-96%)** | 1,283 KB | **608 KB (-53%)** |
| `/free-templates/pitch-deck-templates` | 876 KB | **284 KB** | 561 ms | **21 ms** | - | 669 KB |
| `/` (home) | 244 KB | 249 KB (unchanged) | 69 ms | 70 ms | 547 KB | 551 KB |
| `/templates/<id>` (a template's own page) | 898 KB | 907 KB, then **264 KB** (see below) | 599 ms | 563 ms, then **29 ms** | - | 1,593 KB, then **538 KB** |

1. **Cover pictures** (`apps/web/public/template-thumbs/<id>.webp`, 217 files, 3.7 MB in total, about 15 KB each; made by `pnpm templates:thumbs`; `thumbs.test.ts` keeps them current). A gallery card is an ordinary image; the template engine loads only on a template's own page.
   Two things were needed, not one: the card picture AND taking the engine out of the gallery's own browser code (`TemplateGallery` imported the catalogue from the theme package, which carries the whole engine; it now reads
   `lib/template-catalog.generated.json`). My first version of the picture component imported one constant from the theme package and put the engine on the home page (244 -> 853 KB): a test now forbids it (`thumbs.test.ts`).
2. **The typed placeholder on the home page** updated component state on every letter: 1,362 ms of processor time in every 3 idle seconds on the phone profile (against 1 ms with it off). It now writes the placeholder straight into the box (desktop: 78 ms per 3 s) and is off on touch phones and for reduced motion: **31 ms** on the phone profile. Every other page was already at about 0 ms idle.
3. **Header blur** (`backdrop-filter` on the sticky header) is desktop-only now: it repaints while scrolling on low-end phones and is invisible at 95% white.
4. Looked at and left: the two soft blurred blobs in the hero (static, no measured cost), `Reveal` fades (CSS transitions, cheap).

### A template's own page (fixed 2026-12-10, owner: "if it's still heavy, fix it first, with a proper architecture")

Cause: the page composed its sample deck in the browser, so the browser downloaded the template catalogue, every sample deck and the layout engine (one 2.2 MB script file), and the
slide renderer itself imported the theme package's main entry (which carries that catalogue).

Structure now: (1) the slide renderer imports only `@prompttoppt/theme/render` (three drawing helpers, guarded by `packages/theme/src/render.test.ts`); (2) the deck is composed on the server
at build time (`/template-deck/<id>`, 7 KB compressed); (3) the page is sent with the cover picture, the slide titles in the design's colours and the controls; the renderer and the deck are
fetched together on idle on a computer, or at the first touch on a phone (`TemplatePreview` + `LiveSlide`). The frame keeps its size, so nothing jumps. Suite 149.

| `/templates/tech-tech-radar`, production build | Before | After |
|---|---|---|
| Phone: script sent (compressed) | 907 KB | **264 KB** (the gallery: 253 KB) |
| Phone: everything sent | 1,593 KB | **538 KB** |
| Phone: script before compression | 3,086 KB | **840 KB** |
| Phone (CPU 4x slower): main thread blocked | 713 ms | **29 ms** |
| Phone: largest paint | 344 ms | **264 ms** (the cover picture) |
| Computer, live preview loaded: script sent | about 990 KB | **331 KB** |

Left: on a computer the live preview still fetches the slide photos and fonts after idle (about 800 KB), as before; that is what the visitor came to see.
