# Attachments, "use these pictures / this theme", and brand import: QA flows

Written BEFORE the runs (2026-12-13), from the owner's request:
- when a person attaches pictures and says "use these images" or "use the theme from these", the deck must do exactly that;
- other attached sources must work;
- importing a brand from a link or a file must bring the fonts, colours, logo and look (layout style), properly.

"Real" means: real browser, real API + database, the real AI model where the flow uses it, and real photos (from the repo's own photo library; no AI pictures are generated).

Status: ✅ pass · ❌ fail · ⚠️ works with a gap (described).

## P. Pictures attached to a NEW deck (Home prompt box)
| ID | Flow | Must be true | Proven by |
|---|---|---|---|
| P1 | 3 photos attached + "Make a 6-slide deck about our bakery. Use these photos." | All 3 of the person's photos appear on the slides; no stock photo replaces them | real AI + DB read of the deck |
| P2 | 1 photo attached, prompt does not mention it | The photo is kept and can be used; the deck builds | real AI |
| P3 | A picture of notes or a table attached | Its facts are on the slides; the picture of text is not shown as a photo | real AI (suite 34) |
| P4 | 2 photos + a Morph or picture template | The photos replace the template's photos (template own product) | real AI (suites 77-81) |
| P5 | Picture + "use the colours / theme of this picture" | The deck's colours come from the picture | real AI + theme read |
| P6 | PowerPoint or PDF + "use the design / theme of this file" | The deck takes that file's design (layouts, fonts, colours) | real AI (suite 69 covers the button; this flow is the prompt words) |

## E. Pictures and files in Edit with AI (an open deck)
| ID | Flow | Must be true | Proven by |
|---|---|---|---|
| E1 | Attach 1 photo + "use this picture on slide 2" | That photo is on slide 2 | real AI + deck read |
| E2 | Attach 3 photos + "use these images in the deck" | All 3 photos are placed, on different slides | real AI + deck read |
| E3 | Attach a photo + "use the colours of this image for the deck" | The deck's palette comes from the photo; the photo is NOT made the logo | real AI + theme read |
| E4 | Attach a PDF report + "add a slide with the key numbers from this" | The numbers on the new slide are the PDF's | real AI (suites 12, 27, 140) |
| E5 | A source attached earlier, then "add a chart from it" in a later message | The earlier source is used, no re-upload | real AI (suite 12) |

## S. Other sources (Home prompt box)
| ID | Flow | Must be true | Proven by |
|---|---|---|---|
| S1 | Word, Excel/CSV, email, PDF, web link, pasted text | Each is read; the deck's facts and figures match the file; refusals are plain sentences | suites 26, 27, 117, 129 |
| S2 | A PDF and a photo together | Facts from the PDF, the photo used as a picture | real AI |

## B. Brand import
| ID | Flow | Must be true | Proven by |
|---|---|---|---|
| B1 | Style → Brand → a website (e.g. stripe.com) → Apply | Colours, fonts, logo of that site on every slide | suites 23, 70 |
| B2 | Same from a PowerPoint | Colours, fonts, logo, AND its slide layouts can be used as a design | suite 70, 69 |
| B3 | Same from a PDF | Colours, fonts, logo; the layout limit is said plainly | suite 70 |
| B4 | Edit with AI: "match the brand of stripe.com" | Colours, fonts and logo applied, what was missing is said | real AI |
| B5 | Home prompt: "Make a pitch deck for Acme, in the brand of stripe.com" | The NEW deck is built in that site's colours, fonts and logo | real AI |
| B6 | The look (layout style) follows the brand: a dark site gives a dark deck, the brand's corner and type style are reflected where we can read them | The deck's light/dark and style match the site, or the limit is said | real AI + theme read |
| B7 | A saved kit, "Build it in my brand" on the create screen | Kit's colours, fonts and logo on the new deck | suite 25 |

## Results (2026-12-13, local, free Gemini keys, real photos from apps/web/public/template-assets)

| ID | Status | What happened |
|---|---|---|
| P1 | ❌ | 3 photos + "Use these photos in the slides": the deck used 2 Unsplash and 2 library photos, **none of the person's**. The photos were read into text and kept, but the deck builder never looks at them (only template decks do: `productSwap`). |
| P2 | ❌ | Same cause: an attached photo is never shown on a prompt-built deck. |
| P3 | ✅ | Suite 34 13/13 (pictures of notes, tables, charts read exactly). |
| P4 | ✅ | Template decks put the person's photos in the template's photo places (suites 77-81, earlier run). |
| P5 | ❌ | Sunset photo + "use the colours and theme of this picture": deck got coral/yellow on dark. Nothing reads the picture's colours: the reader wrote "a warm, colorful sky" and the topic palette guessed. |
| P6 | ❌ (by the code; not run) | A PowerPoint's design is used only when "Use its design too" is clicked (suite 69, 15/15). The words "use the design of this file" alone leave it as content: the build request takes a design only from that button. |
| E1 | ❌ | Photo attached + "use this picture on slide 2": an **Unsplash** photo was put on slide 2. The attached picture was also recorded on the deck as a "text" source. |
| E2 | ❌ | 3 photos + "use these images in the deck": one Unsplash photo, "At most 2 photos can be added at once", and an AI-generated picture was offered instead. |
| E3 | ❌ | Photo + "use the colours of this image": bakery browns (#8B4513) chosen by the model for the topic, not the photo's colours. |
| E4/E5 | ⚠️ not judged | Suites 12 (2/7) and 27 (2/4) timed out or came back thin while the free keys ran out (QA2, then QA3 used up their daily Flash quota mid-run). Re-run on the paid key before calling them pass or fail; they passed on 2026-12-02. |
| S1 | ✅ | Suites 26 (14/14), 117 (34/34), 129 (8/8). |
| B1 | ✅ | Suite 23 18/18 (after the plan update below). |
| B2/B3 | ✅ | Suite 70 12/12. |
| B4 | ✅ | "match the brand of stripe.com": #533AFD, font mapped ("sohne-var" → Plus Jakarta Sans, said), logo. |
| B5 | ❌ | "pitch deck … in the brand of stripe.com" on the Home screen: the site is **not read**. The model guessed from memory: Stripe's navy as accent, a wrong main colour (#0A00CC), generic fonts, no logo. Only a saved brand kit works on the Home screen. |
| B6 | ❌ | The website reader takes colours, fonts and logo only. It never reads whether the site is dark or light, or its corner and type style, so the "look" never follows the brand. (Slide layouts can only come from a PowerPoint or PDF; that part is said honestly today.) |
| B7 | ✅ | Suite 25 11/11 (two real decks built in a kit and a looked-up brand). |

### Fixed during the QA
1. **Suites out of date, not product bugs:** the brand suites made Pro accounts (Brand is Gold and Premium since plans v5): 23, 24, 25, 70 updated, and 24's downgrade check now proves kits are hidden on Pro and all come back on Gold. Suite 70 T8 saves a second kit (Gold keeps 5). Suite 23 C7 accepts the current offline wording. Suite 34 A2/C3 expected a picture read before to be charged again (it is reused free now). Suite 25 E10 assumed a dark deck.
2. **Keyboard users could not reach "Apply" in the Brand tab, or any download in Export.** Tabbing through the "Slides" range box switched the choice to "Slides" just by focusing it, which disabled the button. Now the choice switches when a range is typed (BrandTab.tsx, ExportMenu.tsx).
3. **A refused oversize upload broke the next request on the same connection** ("socket hang up"). The server now answers every 413 with `Connection: close` (app.ts, test in app-body-limit.test.ts).

## The structure (owner approved 2026-12-13: "yes build it, use paid key for testing"; BUILT the same day)

**The cause, in one line:** every attachment is treated as *something to read*. Nothing records what the person wants done with it (show it, copy its look, use it as the logo), so the picture step, the design step and the brand step never get the attachment.

**1. One decision: what each attachment is FOR.** Roles: `read` (facts), `show` (put this picture on slides), `look` (take its colours / design / brand), `logo`.
- Decided inside the understanding call that already runs (the Home screen's analysis, the editor's UNDERSTAND step): the model reads the person's words, which is meaning, its job.
- Code checks the answer against what each item can do: only kept JPG/PNG can be `show` or `logo`; a picture, a PowerPoint, a PDF or a website can be `look`.
- When the words say nothing, code decides from facts: a photo (the reader's own `kind`, now stored) is `show` + `read`; a picture of text or a table is `read`; files and links are `read`.
- A website written in the prompt ("in the brand of stripe.com") becomes an item with role `look`; the address must be literally in the message (the existing `addressIsInMessage`), never guessed.

**2. One engine per role, shared by new decks and Edit with AI.**
- `show`: the outline is told "the person gave N photos: <descriptions>" so it plans enough picture slides. The picture step fills slots with the person's photos FIRST (best match of description to slide, then order) and uses stock only for what is left. Every photo is used once if the slides allow; otherwise the report says which were not. In the editor, photos attached to the message ARE the target of a picture request (decided in code from the state), all of them, across slides. The "at most 2" limit is for stock searches only, and no AI picture is offered when the person attached their own.
- `look` from a picture: colours read from the pixels in code (no model, free): the main vivid colours become main and accent; overall lightness picks light or dark. The exact colours go through the same theme path as brand kits. This replaces the model's guessed palette whenever a look source exists.
- `look` from a website: the existing reader (colours, fonts, logo) also runs for new decks. It gains style signals from the same CSS: page background dark or light, corner roundness of buttons and cards, heading weight. These steer light/dark and which template is picked. Slide layouts cannot come from a website, and the reply says so.
- `look` from a PowerPoint or PDF: the existing "use a file's design" path (its layouts, fonts, colours). Today it needs a tick box; the role makes the words alone work.
- `logo`: the existing logo path.

**3. One report line per attachment**, e.g. "Used your 3 photos on slides 1, 3 and 5", "Colours taken from sunset.jpg", "stripe.com: colours, fonts and logo; slide layouts can't come from a website".

**Cost:** no new AI calls. Roles ride in calls that already run; picture colours and website reading are code.
**Plans:** `read` and `show` on every plan. Picture colours on every plan (the same as choosing colours). Website and file brand stay Gold and Premium (as the Brand tab today). Copying a full layout from a picture is the separate pass H (Gold/Premium, already decided) and is not part of this.
**Proof:** eval cases for the role decision; unit tests for picture colours and photo placement; a new real-AI browser suite running exactly P1-P6, E1-E3 and B4-B6 above.

## What was built (2026-12-13)

| Piece | Where |
|---|---|
| What each attachment is for: the uses, the checks, the defaults from facts, the line the model sees | `services/api/src/attachments/roles.ts` |
| The picture reader's verdict stored with each picture (photo, table, chart…) | column `source_document.picture_kind` (migration 0071), written by `POST /sources/image` |
| New decks: uses read with the request (no extra call), website named for its brand (`lookSite`) | `analyzePrompt` + `promptAnalysisSchema.attachmentUses / lookSite`; `/generation/analyze` and the pipeline pass the attachments |
| New decks: own photos first, picture colours, website brand (colours faithful, fonts, logo, dark/light, corners), notes | `generation/attachments.ts`, `pictures/pick.ts` (own pictures handed out before any stock search), outline told about the photos, `design-pick.ts` (`preferMode`), job `quality.notes` shown as toasts when the deck opens |
| Colours of a picture, from its pixels | `brand/picture-palette.ts` (sharp, no model) |
| A website's look: page background dark/light, root marked dark, button roundness | `brand/extract.ts detectSiteLook` → `BrandProfile.look` → `SiteBrand.look` |
| A PowerPoint's / PDF's design asked in words | `/analyze` returns `designSourceId`; the Home screen keeps the file in memory (`pending-prompt.ts`), the create screen sends it to "Use a file's design" (the existing path) |
| Edit with AI: attached photos placed (replace or add, one per slide, more slides when needed), colours from an attached picture, an attached picture as the logo, an attached link's brand | `assistant/attachments.ts` (code decides the task), `understand.ts` (`attachments` answer, rule only when something is attached), `capabilities/look.ts` (`placeAttached`, palette `fromPicture`, brand `logoFrom`) |
| A picture attached in the chat is recorded on the deck as a picture (was "text") | `routes/presentations.ts` |

**Cost:** no new AI calls (the uses ride in the analysis and the understanding the request already runs; picture colours and website reading are code).
**Plans:** own photos and picture colours on every plan; a website's brand on a new deck is Gold and Premium (as the Brand tab), said plainly otherwise; a file's design keeps its own gate (`templateFromFile`).

**Proof:** unit tests `attachments/roles.test.ts`, `brand/picture-palette.test.ts`, `brand/site-look.test.ts`, `pictures/own-pictures.test.ts`, `generation/attachments.test.ts`, `assistant/attachments.test.ts`; real-AI browser suite `e2e/suites/154-attachments-brand.mjs` (flows P1, P2, P5, P6, E1-E3, B4-B6).

## Results after the build (2026-12-13, paid key, real AI, real photos and websites)

Suite 154: **11/11** (P1 3 photos all drawn + "Used your 3 photos on slides …" when the deck opens; P2 an unmentioned photo shown; P5 sunset colours (orange + teal) with a note, the photo not shown; B5 stripe.com → #533AFD exact, Plus Jakarta Sans for "sohne-var" said, logo, layouts limit said; B6 raycast.com → dark deck, radius 10; P6 a PowerPoint attached as a source + "in the design of this PowerPoint" → its design, no button; E1 the AI panel puts the attached photo on slide 2 after saving; E2 3 photos placed on 3 slides, no "at most 2", no AI picture; E3 colours from the photo; B4 the chat's stripe.com brand).

Found by the real runs and fixed: a photo handed to a slide whose design draws no picture there was lost (now every attached photo is checked on the drawn deck and moved onto a picture slide); the model splitting "use these images" into one task per slide asked for a confirm and placed one photo (now one task places all); a pasted document listed as an attachment changed the prompt of ordinary source chats (now only pictures, PowerPoints and links are listed); `.5rem` radii; a CSS reset's `border-radius:0`.

Neighbouring suites: 34 13/13, 27 4/4, 69 15/15, 25 11/11, 23 18/18, 24 23/23, 70 12/12. Suite 12: 5/7: on "add more content using the document I attached" the model now offers to rewrite all 10 slides and asks first, where the suite expects detail added without a question (the prompt for that message is unchanged by this work: a pasted document is not listed; follow-up). API tests 2128/2128, editor 915/915.

## Round 2: every brand prompt, honest "can't do", and the final check (owner, 2026-12-13)

The owner asked: (1) handle every brand request people make, (2) when Edit with AI cannot do something, say so, (3) check at the end that the answer is what the person asked for, without breaking anything.

### What already existed for (2) and (3), and what this round strengthened

Edit with AI already checks its own answers in layers (docs/AI_EDIT_V3_ARCHITECTURE.md, docs/EDIT_WITH_AI_AUDIT.md): every part of a message must get a task or a named refusal (`uncoveredParts`); a refusal gets a second look against what can really be done; feasibility is checked before anything changes; every promised change is verified on the live deck in the editor and again on the saved deck by the server before credits are settled; the reply ("Done / Partly done / I couldn't do that / Nothing needed changing") is written by code from those checks, never by the model. The real runs found these gaps in that chain, all fixed:

| Gap (found live) | Fix (structure, not wording) |
|---|---|
| "Undo that" after "apply my brand" left the logo on and still said "put it back"; the check only proved "something changed" | the undo restores the earlier design exactly (`revertAssist` → `applyThemeObject(..., { keepBrand: false })`); the check now holds an undo to the design it must put back (`applyAssistVerified` `revertTheme`) |
| a design change + an object change in one message ("apply my brand and make the title italic"): the redraw gave the title a new id, so the object change "was no longer there" | a planned object change carries what the object IS (`ElementChange.stand`: kind, role, place); one pure rule (`standIn`, theme element-ops) finds it or the object that took its place, used by the editor step, the editor check and the server's settle check |
| the object step did not know which part of the message each object task was for (it put "my brand" on the title as a shape colour) | each object task carries its phrase (`about`) into the second step |
| a failed optional re-check (the second look) threw away a good first answer and showed "AI service is busy" | optional re-asks keep the first answer on failure (`optional()`; a Stop still stops) |
| the second look turned a deliberate refusal by its listed id ("a white version of the logo") into a nearby action, said as "Done" | only free-worded refusals get the second look |
| "I can't do: apply my brand theme" next to the task that did it | a refusal fully covered by a task of the same answer is dropped (`doneByATask`) |
| a new theme part (footer) had no check and passed as "not met" | the check's table is typed by every theme part, so a part without a check does not compile |

### Brand prompts: the list, and what each does now

Edit with AI (e2e/ai-full-qa-cases.mjs **BR01–BR26**, real browser, real model, judged on the saved deck):

| # | Request | Now |
|---|---|---|
| BR01 / BR08 | "apply my brand", "use my Acme Live kit" | colours, fonts, logo; the brand's exact main colour on a **dark** deck too (it was lightened to #EA7C5C) |
| BR02 | "use only our brand fonts, keep the colours" | fonts only (it added the logo, and read "keep" as unlocking slides) |
| BR03 | "add our company logo to all slides" | the saved kit's logo goes on (it refused: "no logo yet") |
| BR04 | "move the logo to the top right" | honest: the logo sits along the bottom (it moved a photo) |
| BR05 | "remove the logo" | taken off (it re-applied the colours and said "Done") |
| BR06, BR21, BR22 | logo bigger / white version / spinning | refused with the way forward (it resized a photo, swapped the logo, animated photos) |
| BR07 | "make the title our brand colour" | the saved kit's colour, even when the model wrote the deck's word |
| BR09 | a kit that does not exist | said, with the kits there are |
| BR10 | apply → "undo that" | the deck exactly as before, logo included |
| BR11, BR14 | a website's brand; "layouts like stripe.com" | applied; layouts said as not possible from a website |
| BR12, BR13 | a brand without an address; a site that does not exist | the address asked for; said, nothing charged |
| BR15–BR17 | typed colour codes; "our font Montserrat"; "Circular Std" | used exactly or explained; a missing font replaced by the closest AND said (it swapped silently) |
| BR18, BR19 | footer company name; brand + dark + slide numbers | done (3 parts asked first) |
| BR20 | "upload our font file" | refused; a font name the person never typed is never used |
| BR23, BR24 | shadow on the title / a shape | done (the prompt still called them unsupported) |
| BR25 | save the deck's colours as a kit | asked first, saved, deck unchanged |
| BR26 | brand + "make the title italic" | both done |
| W116 | "my brand on slides 3 to 99" | "this deck has 10 slides" even when the model trimmed the range |

New deck from the Home screen (e2e suite **155-brand-prompts-new-deck**): typed colour codes used exactly (checked against the message), typed fonts (closest one said), an attached picture called the logo on every slide (Gold/Premium, said otherwise), a brand named without its address asks for it. One rule: what the request itself names goes on LAST, over the topic's, a kit's or a website's look (`themeWithRequest`).

The company logo is part of the deck, never an object: the model sees where it is (`<look>` logo), the footer step puts the saved logo on, moves it along the bottom or takes it off, and its size, a top position, a second version and animation are one entry on the "cannot do" list with the way forward. The catalogue gained the real phrasings that went wrong (the model sees the closest ones as examples).

### Results (2026-12-13, local, free Gemini keys, real browser)

- Edit with AI: BR01–BR26 **26/26**, regressions R07, C12, C24, W73, W74, W114–W116, W121, W122 **10/10** (first full run 28/36; every failure fixed and re-run).
- New decks: suite 155 **4/4**. Neighbours: 154 **11/11**, 23 **18/18**, 24 **23/23**, 25 **11/11**, 70 **12/12**, 136 **3/3**.
- Unit: API 2150, theme 1988, editor 919 (scenarios 467, incl. `logo-off` through the real editor path), UI 182, api-client 28; typecheck and build clean.
- Model variance seen and covered: the same words were read differently between runs (BR02, BR07, BR22, W121); each now has a catalogue example and, where the result would be wrong, a code guard.

### A website's light/dark and corners on a deck that already exists (owner, 2026-12-13)

Before, only a NEW deck took a site's dark or light page and its buttons' corner roundness; the Brand tab and Edit with AI applied colours, fonts and the logo only. Now one rule does it on every path: the site's look is an optional input of `applyBrandToTheme` (packages/theme brand.ts: `BrandInput.look`, `BrandPick.look`, `siteLookChange`, `siteRadius` capped at 40 px). The light/dark is switched first, so the brand's colours are then worked out for that ground (its exact main colour where readable).

| Path | What it does now |
|---|---|
| New deck (`themeWithSite`) | the same rule (the template is already picked in the site's light/dark; corners set by it); a light or dark the person asked for stands |
| Brand tab, website lookup | a "Look" choice in the review card ("Dark page · rounded corners (10 px)"), ticked by default; Apply turns the open deck dark/light with those corners and says so; one undo step. On some slides only it is not applied, and that is said (light/dark and corners belong to the whole presentation) |
| Edit with AI "match the brand of raycast.com" | the same, said in notes ("raycast.com has a dark page, so the presentation is dark now", "Corners are rounded like raycast.com's buttons (10 px)"); "only the fonts" leaves the look; a light or dark named in the message ("… but keep it light") stands; slides with their own background colour keep it, said |

Rules that hold on all three: the look comes only WITH the site's brand (a page with no brand colours, fonts or logo, like example.com, offers nothing); corner roundness is now a part the final check verifies (`corners` theme part, said as "corner roundness" in the reply). Saved brand kits still hold colours, fonts and logo only (a kit has no light/dark).

Proof: theme brand.test (light→dark, dark→light, 40 px cap, look off), editor editor.test (Brand tab command, one undo step), API brand-prompts.test (Edit with AI notes, asked mode stands, fonts-only, some slides, no-brand site) and generation attachments.test; live: suite 23 **19/19** (new B10: raycast.com from the Brand tab turns the open deck dark with 10 px corners, said; B5 example.com offers nothing), BR27 / BR28 (Edit with AI, real model), suite 154 **11/11** (new decks, stripe.com and raycast.com), 24 23/23, 25 11/11. Unit: API 2155, theme 1992, editor 920.

### A saved brand kit keeps the brand's look too (owner, 2026-12-13)

Before, a kit held colours, fonts and logo only, so a website's dark/light and corners were lost the moment it was saved as a kit. Now a kit holds a **look**: `brand_kit.look_mode` ('light' | 'dark' | null) and `look_radius` (px, capped at 40 like a website's), migration 0072; null = the presentation's own. Every path that uses a kit hands the look to the same `applyBrandToTheme` rule:

| Path | What happens |
|---|---|
| Brand tab → website → "Save as brand kit" | the site's look is saved with the kit (when "Look" is ticked) |
| Brand tab → kit editor | a "Look" row: Light or dark (Keep the presentation's / Light / Dark) and Corners (px; empty = the design's own) |
| Brand tab → apply a kit | a "Look" part next to Colours / Fonts / Logo; the open deck turns light/dark with the corners, said; one undo step |
| Edit with AI "apply my brand", "use my Acme kit" | the kit's look comes with its colours ("Your brand is dark, so the presentation is dark now", "Corners are rounded as in your brand (12 px)"); "only our fonts" leaves it; a light/dark named in the message stands; some slides only: said as whole-deck |
| Edit with AI "save this deck as a brand kit" | the kit keeps the deck's light/dark and corners (said in the confirm question) |
| New deck built in a kit | the template is picked in the kit's light/dark, its corners applied; a light/dark the person asked for stands |
| A theme made from a kit | the kit's corners; the theme keeps the light/dark chosen for it |

One server mapping (`kitBrand`, brand/apply.ts) and one note wording (`lookNotes`, shared by the website and the kit paths). Proof: API kits.test (saved, capped, cleared, refused bad mode; `themeWithKit` look + asked mode), brand-prompts.test (kit look notes, keep-it-light, fonts only, kit without a look, kit from the deck keeps its look), theme brand.test (a kit theme takes corners, not mode); live: suite 24 **24/24** (new B8: Dark + 14 px saved, kept after reload, applied), 23 **19/19** (B10 also saves raycast.com as a kit with dark + 10 px), 25 **11/11**, 155 **5/5** (new N5: a new deck in a dark 12 px kit), Edit with AI BR29 ("apply my brand" with a dark kit), BR30 (a kit saved from the deck keeps its look), BR25, BR01, BR08, BR27, W121, W122 (a catalogue example "use my Acme Night theme" keeps that reading apart from making a kit theme). Unit: API 2160, theme 1993, editor 920.
