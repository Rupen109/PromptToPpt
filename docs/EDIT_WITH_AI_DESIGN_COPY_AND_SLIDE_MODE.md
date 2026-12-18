# Copy a design from a picture, light or dark per slide (2026-12-18)

The owner asked for these on 2026-12-18 ("please build this"). The same day the owner dropped "select several slides in the slide list and edit them together": not needed, not built. This file records the structure. Order: light or dark per slide first, then copy a design.

## A. Light or dark for one slide ("keep slide 1 light", "make slide 4 dark")

**Today.** The deck has one set of colours. Mode is not stored anywhere: "dark" just means the background colour is dark. Edit with AI says it cannot do this (`slide_mode` in not-supported.ts).

Every view already gets a slide's colours from one function, `slideTheme(deck, slide)` → `slideBase`: the editor, the slide list, Present, the share view, PDF/PNG and PowerPoint. The per-slide brand already redraws one slide in its own colours this way.

**Structure.**
- **Data.** A slide gets an optional `mode: 'light' | 'dark'`. It is a *pin*: the slide stays in that mode when the deck's mode changes, until the person says "follow the deck" (or resets the slide's look).
- **Colours.** `slideBase` builds the pinned slide's colours with `makeColors` from the deck's own seed colours (primary, accent) in the pinned mode. If the template has its own ground in that mode, that ground is used. `makeColors` guarantees readable pairs, and the result is kept in memory like the brand path. A slide brand and a pinned mode combine: the brand's colours, in the slide's mode.
- **Redraw.** `setSlideMode(doc, slideIds, mode | 'deck')` uses one undo step.
  - A designed slide is drawn again in its new colours, the same way a slide brand redraws.
  - A slide arranged by hand keeps every box where it is. Its colour roles are mapped to the new colours, and then every text box goes through the readability fix.
  - A background colour the person chose is replaced, because they asked for the mode. A background photo is kept, with its shade set for the new mode.
- **Deck mode switch.** `setThemeMode` and `applyThemeObject` keep pinned slides as they are.
- **Edit with AI.** A new task kind, `slide_mode`. It is code only (no model writing), so it is priced like other "action" tasks (one AI edit). The "cannot do" entry and the wording in look.ts are removed.
  - "Make the deck dark but keep slide 1 light" runs the deck change first, then the pin.
  - "Make slide 3 like the rest" means follow the deck.
- **Editor.**
  - Style → Colours gets "This slide: Follow deck / Light / Dark".
  - The slide menu gets Light / Dark / Follow deck.
- **Plans.** Every plan: it is a design choice, with no AI cost beyond the usual AI edit.
- **Proof.**
  - Unit tests: colours, readability, the pin surviving a deck switch, undo.
  - A PowerPoint test (modelled on `pptx-slide-brand.test.ts`), with the file opened in real PowerPoint.
  - A real-browser suite (editor, slide list, Present, PDF).
  - Real-model prompts: "keep slide 1 light", "make slide 4 dark", "make all slides dark except the title", "make slide 4 like the others".


## B. Copy a design from a picture ("make slide 3 look like this", attach a picture)

**Today.**
- No model in Edit with AI looks at an attached picture.
- A picture marked "look" only gives its colours (pixels, `picture-palette.ts`).
- The `layout` task rewrites content into one of *our* layouts. It cannot follow a picture.

**Structure.**
1. **The attachment use `design`.** Next to show / look / logo / read. "Use this layout", "make slide 3 look like this" and "copy this design" mark the picture `design`. "Use these colours" stays `look`. Code turns `design` into a `copy_design` task for the slides named, or the open slide.
2. **Reading the picture: one vision call per picture**, kept with the picture so a second use is free. It returns a *design plan*:
   - the background (colour or gradient, or "photo");
   - a list of regions in 0–1 coordinates. Each region has a role (title, subtitle, body, bullets, number, quote, picture, shape/band, icon, chart or table area), its alignment, and its text size relative to the slide.

   The region colours are taken from the picture's pixels in code, not guessed by the model.
3. **Placing the person's slide into the plan: code, not a model.**
   - Their title goes into the title region, their points into the body regions (split across several when the picture has several), their picture into the picture region, their chart or table into the chart area. Shapes and bands are drawn as shapes.
   - Text is fitted, never under 11 pt. Then the readability fix and the check after every edit (pass E) run.
   - **The words are never changed and nothing is dropped.** If the slide has more than the design can hold, the extra goes into the largest text region. If something still does not fit, the answer says what and leaves that slide unchanged.
   - The slide becomes arranged by hand (its boxes are its own), with exact Undo.
4. **Several slides.** "Make all my slides look like this" uses the plan for every content slide. A title slide uses the plan only if the picture *is* a title slide; otherwise it is named and left alone.
5. **PDF page.** "Use the layout of page 3 of this PDF" uses the page picture the editor already draws (`/sources/:id/page-picture`). A PowerPoint attachment is not a picture: its slide's layout is already exact boxes, so copying from a PowerPoint slide is a later, cheaper path, not part of this pass.

**Plans and credits** (owner, 2026-12-03): Gold and Premium, as a new plan feature `referenceDesign` with a migration for existing databases.
- On Pro and Starter it says so, offers the upgrade, and changes nothing.
- The price is one AI edit plus the usual per-slide price for each slide it lays out. The vision call is inside it (the cost is about one writing call).
- No monthly count. "Clone Slide" (a picture becomes a new slide *with the picture's own words*, Pro 10 / Gold 20 a month) is a different, still-deferred feature. It can reuse this design reader later.

**Proof.**
- Engine tests: every word kept, nothing outside the slide, the fit, the colours from pixels, too much content said honestly.
- Plan gate tests.
- A mock vision answer for the API tests.
- A real-browser suite with real pictures: our own template covers and two hand-made slide pictures.
- Real-model prompts:
  - "make slide 3 look like this"
  - "use this layout for all slides"
  - "copy the design of page 2 of this PDF"
  - a Pro account refused
  - "use the colours from this picture" (still colours only)

## As built (2026-12-18)

### A. Light or dark for one slide (commit 9e9eba5)
- `slide.mode` (pin), `theme.look` (the design's own ground, filled in when a slide gets a mode), `slideBase` builds the pinned slide's colours with `themeInMode`.
- Editor: `setSlideMode` (one undo step), Style → Colours "This slide: Like deck / Light / Dark", slide menu "Make this slide dark / light" and "… again, like the deck".
- Edit with AI: `slide_mode` task (code only, one AI edit), checked after the edit (`slide_mode` expectation: the flag AND what the slide shows). "Theme dark, keep slide 1 light" keeps slide 1 light even when the model plans only the deck part (`keepSlideMode`). The reading step keeps "light"/"dark" said of slides as their look, never a background colour unless a colour or the background is named ("darker"/"lighter" keep their own meaning): QA found "make slide 3 dark" restated as "a dark background colour".
- Proof: slide-mode.test.ts (8), 4 scenarios, pptx-slide-mode.test.ts, suite 160 (6/6 on the real model), screenshots checked by eye (dark slides are the dark version of the design; a light slide in a dark deck gets the design's own warm paper).

### B. Copy a design from a picture
- Attachment use `design` (attachments/roles.ts) → `copy_design` task (capabilities/copy-design.ts), Gold and Premium (`referenceDesign`, migration 0075, refusal from the one `FEATURE_NEEDED` table).
- One vision read per picture (`assist_design`, design-vision.ts), kept in `source_document.design_plan` (design-read.ts): measured, the second and later uses of the same picture make no vision call. Colours from the pixels (design-pixels.ts). The slide's own words placed by code (packages/theme assist/design-copy.ts); the after-edit check proves every word is still on the slide.
- A slide laid out like a picture remembers it (`slide.designFrom`): "do the same for slide 4" / "make slide 4 like slide 3" in a later message copies that same picture (`likeCopiedSlide`), no re-attaching, no second read.
- Undo: the whole slide comes back (`wholeSlides` in the AI undo record).
- What real-model QA found and how it was fixed (structure, not wording patches):
  1. The reading step did not see attachments, so "make slide 3 look like this" became "like slide 2" → the reading step now gets the `<attached>` list (only when something is attached).
  2. "Look like this" was taken as colours only → the attachment rule separates "look" (colours only) from "design" (layout and look).
  3. The model sometimes planned a layout change with no layout named → with a picture to copy, that change IS the copy, on the same slides.
  4. Quality: a title put in a small kicker area (the reader called "THE PROBLEM" the title) → the title takes the design's most prominent heading area; a heading area sized for the picture's own short words → grow into free room before shrinking; a tight box around bold letters read as a coloured panel → a text area has a panel only when one colour covers most of it; an accent line drawn as a thick block → lines stay 4-6 px with the line's own colour; an empty text area's panel is not drawn; one list keeps one colour across columns.
- Proof: design-copy.test.ts (13), design-pixels.test.ts (6), attachments tests (copy design: 6), 4 scenarios, suite 161 (4/4 on the real model), a three-picture sweep checked by eye (title slide, content slide with photo, table slide).
- Measured on the free keys: the whole copy ~9 s; the vision read 3.7-4.8 s, once per picture.
