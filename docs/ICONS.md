# Icons (Pass G): proposal, 2026-12-14

Owner decision of 2026-12-03 (docs/EDIT_WITH_AI_AUDIT.md §5.2): professional icons, two kinds, on every plan, added by Edit with AI and from Insert. This page is the structure to approve before building.

## What is there today

- The document already has an `icon` element, but it is an **emoji sticker** (`name` = the emoji). Nothing in the editor creates it; PowerPoint export writes the emoji as text.
- Edit with AI lists icons under **NEVER** ("use a picture or a shape instead"), so every icon request is refused.
- Many designs draw a **number in a disc** beside each point (layout `content.ts` and the template packs). That disc is where an icon naturally goes.
- Template art is shipped as static files on the website (`apps/web/public/morph-templates`, 42 MB) and decks point at it by URL. 3D icons follow the same path.

## Sources (checked 2026-12-14)

| Kind | Source | Licence | What we ship |
|---|---|---|---|
| 3D | 3dicons v1, 120 subjects, styles colour / clay / gradient / premium, 400 px PNG (links in its open-source repo `content/3dicons-meta`) | CC0 (repo LICENSE + site FAQ): commercial use, no credit | 4 styles, one angle (dynamic), converted to WebP: about 10 MB in `apps/web/public/icons3d/`. **Brand logos left out** (Figma, Minecraft, Ethereum, browser logos): CC0 does not clear trademarks. |
| Line | lucide-static 0.468 (same version as our UI's lucide-react): 1,544 icons with `tags.json` | ISC | A generated catalogue (name, tags, drawing) loaded only when the icon picker opens or on the server. |
| Stickers | Microsoft Fluent Emoji, 3D pictures (256 px PNG) with names, groups and keywords | MIT: commercial use; keep Microsoft's notice (`apps/web/public/stickers/LICENSE.txt`) | Every emoji in its default skin tone, flags left out, converted to WebP in `apps/web/public/stickers/`. Pictures, not the device's emoji font, so a sticker looks the same on every computer, in Present and in PowerPoint. |

**Owner 2026-12-14:** stickers must be in the editor for people to browse and place by hand ("Icons & stickers" in Insert), as well as everything below.

## The structure

### 1. One icon element, three kinds

`icon` gains `kind`: `line` | `3d` | `sticker` | absent (= the old typed emoji, still drawn, never offered: a sticker is now a picture).

- **line**: carries its own drawing (lucide's paths) and a colour that is a deck colour (`primary`, `accent`, `text`…) or a hex code, so it follows the theme and brand. The drawing is stored in the element itself, so thumbnails, Present, shared links and exports never need a lookup. Validated to a short list of SVG shapes with numbers only (no scripts, no links).
- **3d**: the subject and style (`rocket`, `clay`); the picture comes from our own files.

### 2. Picked by code from the meaning, never invented

`pickIcon(words, kind)` matches words against lucide's tags and a keyword list I write for the 120 3D subjects. The model may *name the meaning* of a point ("growth", "security") in the step it already runs; **code chooses the icon** from our catalogue, so an icon that does not exist can never be placed. When no 3D subject fits, the line icon is used and the answer says so.

### 3. "An icon for each point": one placement rule for every design

`placeItemIcons(slide, items, icons)` in the layout engine finds each point's text and puts its icon:
1. **in its number disc**, replacing the number (the disc stays: same colours, same animation);
2. else **beside the point's own box** (cards, rows): the words move over by the icon's width;
3. else, for a plain list, **one icon per line** in a column on the left, the list moved over.

A point it cannot place (a table, a chart) is left alone and named in the answer.

On designed slides, the icons are kept in the slide's content (`content.icons`), so changing the theme, layout or words redraws them in place. On hand-edited slides they are placed once as ordinary objects.

### 4. Edit with AI

New object operations, using the same chain as everything else (understand, plan, check, reply):
- `add_icon` (one icon, a subject, where, size, line or 3D): "add a rocket icon top right";
- `item_icons` (an icon for each point on the slides named): "add icons to each point", "replace the numbers with icons";
- `icon_change` (another subject): "change this icon to a lightbulb";
- `icon_style` (line or 3D, the 3D style, a line icon's colour): "make the icons 3D", "make them clay", "make the icons our brand colour";
- moving, resizing, deleting and animating icons already work (`type icon`).

Checks after every edit: the icons are really there, on the points named, of the kind asked. The reply lists what was placed and names any point that got none and why. `icons` leaves the NEVER list. Stickers are added the same way ("add a party sticker", kind `sticker`).

### 5. Editor

- **Insert → Icons & stickers**: one panel with a search box and three tabs: **3D icons** (with the style), **Line icons**, **Stickers** (by group: smileys, people, animals, food, travel, activities, objects, symbols). Click to add in the middle of the slide, or drag onto the slide.
- With an icon or sticker selected: colour and line weight (line icons), 3D style, **Replace**.

### 6. New decks

"… with icons" in a request (or "3D icons") is read by the analysis step. Code then picks an icon for each point from its words, with no extra AI call.

### 7. Export

- **PowerPoint**: icons are pictures. Line icons are drawn in their colour at 4× size so they stay sharp; 3D icons come from our own files. Checked in real PowerPoint (no "Repaired" message).
- **PDF and pictures**: drawn the same way as on screen.

## Cost and plans

Every plan, Starter included. No picture generation and no extra AI call: an icon edit is priced as any other AI edit.

## Build order (one commit each, tests with each)

1. **G1**: the element (line / 3d), its drawing everywhere, the catalogues and files, PowerPoint export.
2. **G2**: Insert → Icon and the icon's format controls.
3. **G3**: `placeItemIcons` and `content.icons` (redraws keep them).
4. **G4**: Edit with AI operations, checks and replies; `icons` leaves NEVER.
5. **G5**: new decks "with icons".
6. **G6**: QA with the real model (flow list below), real PowerPoint check, suites, whole-repo `pnpm test`.

## Flow list (QA, real model)

1. Insert → Icon: search "growth", add a line icon; recolour it; switch to 3D; replace it.
2. "add a rocket icon in the top right of this slide"
3. "add icons to each point" on: number-disc cards, a plain bullet list, banded rows, a template-pack slide
4. "replace the numbers with icons"
5. "make the icons 3D" / "make them clay" / back to "line icons"
6. "make the icons our brand colour" (saved kit)
7. "change this icon to a lightbulb" (selected) and "change the second icon to a shield"
8. "make the icons bigger", "remove the icons", "animate the icons one by one"
9. After icons: change theme, change layout, rewrite the points: icons stay on their points
10. "add icons" on a slide with a table or chart only: honest answer, nothing fake
11. A subject with no 3D icon ("3D icon of a blockchain"): line icon used, said
12. "add an emoji" / "add a sticker": still refused, plainly
13. Undo after each of the above: back exactly
14. New deck: "a 5-slide onboarding deck with icons" and "… with 3D icons"
15. Export to PowerPoint, open in real PowerPoint; PDF export; Present; shared link; phone view
16. Starter account: icons work, credits charged as one AI edit

## As built (2026-12-14, local commits, not pushed)

| Step | Commit | What |
|---|---|---|
| G1 | 0e7c3f7 | `packages/icons` (catalogues, pick by meaning, `scripts/build.mjs` pinned to source commits); icon element kinds line / 3d / sticker; drawn by SlideCanvas; PowerPoint export as pictures. Also fixed: our own art on the website (3D icons, stickers, **Morph template pictures**) is read from our origin and WebP turned into PNG; Morph pictures were missing from PowerPoint files before. |
| G2 | bcafe3c | Insert → Icons (toolbar and the dock's Insert menu): one panel, three sets, search by meaning, common business icons first, stickers in emoji-keyboard order; a selected icon's colour, line weight, 3D look and Replace. Catalogues load only when the panel opens (own chunk, ~160 KB compressed). |
| G3 | b8b134d | `content.icons` + `placeItemIcons` (layout/item-icons.ts): numbers become icons; else one way for the whole slide; words never smaller; all or none on a slide; `carryIcons` keeps icons on their points through layout changes and rewrites; icons kept out of every word, figure and prompt walker (`withoutIcons`). |
| G4 | f8e173a | Edit with AI family `icons` (add / each / change / style / remove); `set_icons` op (icons rebuilt from the catalogue by the compiler); object changes `addIcon` and `icon`; checks count the icons drawn. |
| G5 | 02d9348 | New decks "with icons / 3D icons / stickers": analysis `icons`, picked by code, notes say where and which slides had no room. |
| G6 | (this round) | Real-model QA, fixes below. |

**Placement sweep** (all 217 designs, realistic list slides): about 92% (line) and 90% (3D) of slides get an icon on every point; the rest keep their design and are named in the reply. No new validator findings. Weakest: metrics and SWOT designs (room).

**Real-model QA (free Gemini keys, local):** e2e/ai-full-qa.mjs IC01–IC17 on decks made from our own templates (tpl-launchpad, tpl-roadmap; `decks.json` made by a scratch script, never committed): all pass. Found and fixed on the way: the family's values must forgive loose words ("top right", "emoji"); a capability that makes object changes must report `applied` lines (else the route answered with the greeting); an icon's colour asked as a shape fill or text colour goes to the icon (line icons; pictures said); "animate the icons one after another" lost the whole answer to `animate_sequence` min(2) and leaked an internal refusal. Suite 156 (editor, no AI) 8/8; suite 157 (new decks, real AI) 2/2; real PowerPoint opens the exported file (11 slides, 39 icons) with no repair.

**Open points fixed (2026-12-14, second round):** an icon on each point is now an object with an identity (the n-th point's icon: `IDENTITY_TYPES` in theme element-ops, shared with the editor's animation remap), so its animations follow it through a design change, a re-layout or rewritten words; "animate … one after another" folds "move it later" and "start after" into the new animations instead of refusing them. Proven by animation-workflow.test.ts, icons.test.ts and real-model IC12 + IC18 (add icons, animate one after another, change the design: every icon still animated).

**Production round (2026-12-14, third):**
- Room: "clear of other words" now means clear of where the words ARE (measured lines and alignment, not the whole box: a "42%" in a card-wide box); a new spot, the top corner of the point's card; a big ornament the point's own words sit on is backdrop, not clutter. Metrics slides with an icon on every point went from 139 to 189 of 217 designs, SWOT from 166 to 209; no new checker findings, words keep their size.
- SWOT picks: weaknesses are the problem idea (warning), strengths a strength (dumbbell), opportunities the market, threats a shield.
- A slide number the person never said: for icons, a number nowhere in the conversation (ignoring "3D") means the slide on screen (real QA: IC02 went to slide 3). Every family next: today's tests send placeholder messages with numbered targets, so the general version needs those tests rewritten first.
- Seen everywhere: suite 158 (no AI) proves icons in the browser's PNG and PDF downloads (pixels read where each icon is), Present, and a view-only link opened signed out on a phone.
- Real model: IC01–IC18 all pass in one run.

## When icons are added (owner decision 2026-12-14)

- **Never unasked.** New decks, rewrites and design changes never add icons on their own; icons someone added stay on their points.
- **A new deck "with icons":** only where icons help: slides of short, separate points (agenda, steps, pillars, timeline, roadmap, SWOT, metrics, funnel, matrix, comparison, pricing, a short list), never long sentences, a picture slide, a chart, a table, a quote or a cover, and at most half of the deck (the best-suited first). `iconSlides` in services/api/src/generation/icons.ts; suite 157 checks it with the real model.
- **Edit with AI "add icons to each point":** the slide on screen; more only when the person names them ("on all slides", "slides 2 to 5").
