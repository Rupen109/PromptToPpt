# Light or dark per slide, and copy a design from a picture: functional flows (QA 2026-12-18)

The owner asked for a full QA before calling either feature production ready. Each flow says what must be true and how it is proven. "Real AI" means the real model on the free keys (local). The live paid model is checked after the push, in a short run of about 10 requests.

## M: light or dark for one slide

| ID | Flow | Must be true | Proof |
|---|---|---|---|
| M1 | Style → Colours → This slide: Dark | only that slide turns dark (stage and slide list); one undo puts it back; redo again | suite 160 |
| M2 | Slide menu, then the deck's mode switched both ways | the pinned slides keep their mode; "… again, like the deck" follows the deck | suite 160 |
| M3 | Present | each slide is drawn in its own mode | suite 160 |
| M4 | Edit with AI: "make slide 3 dark" / "theme dark, keep slide 1 light" / "slide 1 like the others" | exactly that, said truly | suite 160 (real AI) |
| M5 | Downloads: PDF, picture of one slide, PowerPoint | the pinned slide is drawn in its mode in each; the PowerPoint file opens in real PowerPoint without "Repaired" | suite 162 + real PowerPoint |
| M6 | Shared view (link) | the pinned slide shows in its mode | suite 162 |
| M7 | Viewer (view-only collaborator) | no mode controls; sees the slide in its mode | suite 162 |
| M8 | Two editors at once | the other editor sees the slide change mode live | suite 162 |
| M9 | Phone width (390 px) | the "This slide" choice is reachable and works | suite 162 |
| M10 | Other languages: "slide 2 ko dark kar do", "theme dark karo par slide 1 light rakho" | done as asked | suite 162 (real AI) |
| M11 | A locked slide asked to go dark | said locked, nothing changed, nothing charged | suite 162 (real AI) + scenario slide-mode-locked |
| M12 | A slide arranged by hand / imported from PowerPoint made dark | every box stays where it is; every text readable | slide-mode.test.ts + suite 162 |
| M13 | Credits | the AI change costs one AI edit; "already" costs nothing | suite 162 (ledger) |

## D: copy a design from a picture (Gold, Premium)

| ID | Flow | Must be true | Proof |
|---|---|---|---|
| D1 | Gold: attach a slide picture, "make slide 3 look like this" | slide 3 laid out like it, every word kept, other slides untouched | suite 161 (real AI) |
| D2 | A later message: "do the same for slide 4" | the same picture, no second vision read | suite 161 + ledger |
| D3 | The chat's Undo | the slide comes back exactly | suite 161 |
| D4 | Pro and Starter | said Gold and Premium, upgrade offered, nothing changed, nothing charged | suite 161 (Pro) + suite 162 (Starter, credits) |
| D5 | Credits | one AI edit + the per-slide price for each further slide; a refused slide is not charged; nothing done = nothing charged | suite 162 (ledger) |
| D6 | "Use this layout for all my slides" | content slides laid out, the cover left alone and named, slides whose words cannot fit named with the reason | suite 162 (real AI) |
| D7 | Kinds of picture: a phone photo of a slide (tilted, soft, glare), a slide from another tool, a portrait (9:16) picture, a slide with a full photo background, a photo that is not a slide | a usable layout from each slide picture; a photo that is not a slide is said honestly | suite 162 (real AI) + screenshots checked by eye |
| D8 | Kinds of target slide: arranged by hand, imported from PowerPoint, with a chart, a table, a picture, long text | every word kept or refused with the reason; charts, tables and pictures kept | engine tests + suite 162 |
| D9 | Downloads of a copied slide: PDF, picture, PowerPoint | drawn the same; PowerPoint opens clean in real PowerPoint | suite 162 + real PowerPoint |
| D10 | Present and the shared view | drawn the same | suite 162 |
| D11 | Other languages: "slide 3 ko is picture jaisa banao" | done | suite 162 (real AI) |
| D12 | "Use the colours of this picture" with a slide picture | colours only (the palette), no layout copy | suite 162 (real AI) |
| D13 | After the copy: "shorten slide 3", a new deck design, "make slide 3 dark" | words change in place, the copied slide keeps its layout and stays readable | suite 162 (real AI) |
| D14 | Phone width | attach and send work; the answer shows | suite 162 |

## Results (full QA, 2026-12-18, real model on the free keys)

Every flow above passed: suite 160 6/6, suite 161 4/4, suite 162 15/15, the 40 dark/light/background real-model cases (38/40 at first; BR27/BR28 failed only because raycast.com's button corners went from 10 px to 8 px; updated and re-run, both pass), suite 154 attachments and brand 10/11 (B6: the same raycast change; updated). The three PowerPoint files (a slide with its own mode, a copied slide, a whole deck with copied slides) opened in real PowerPoint without "Repaired".

Found by this QA and fixed (each with a test):

| Found | Why | Fixed |
|---|---|---|
| "Use this layout for all my slides": 3 of 10 slides laid out, 31 credits taken (should be 10) | a task was charged for the slides it was AIMED at | every writing task is charged for the slides it really wrote (pipeline.ts, "pay for the work done") |
| After saving, a copy of several slides would keep only the base price | settlement did not count a copied slide as per-slide work | `design_copy` is a per-slide kind in settle.ts |
| PNG / JPG / PDF of a dark slide in a light deck (and of any slide with its own background colour, also before these features): light background, light text | the picture library painted the DECK's background colour over the slide's own | each slide is drawn on its own colour (export.ts `groundOf`) |
| A phone photo of a slide: the desk became the slide's grey frame, text outside the slide | the picture was read as a whole | the reader finds the slide inside the photo (`slide_box` → plan `crop`); colours are read inside it |
| A photo that is not a slide: a messy layout; and the photo was put on the slide on screen | no "is this a slide?" step; an unsaid picture defaulted to "show" | the reader says when it is not a slide (said honestly, with what can be done); in a copy-design message an unsaid picture is the design, never a photo to place |
| The slide's photo in a thin strip beside a big empty panel; empty dots beside empty rows; a small label drawn on a coloured box; a list's last figure above the title | layout rules | an empty panel takes the picture/chart; markers of empty rows are left out; letters blurred into their ground are not a panel (and colours are read at 480 px); text that runs over continues after the list, never above the title; several figures stay with their labels |

Known limit (said to the owner): how well a copy works depends on the picture and on how much the slide holds. The same picture can be read as one tall list area or as separate one-line rows; read as rows, a slide with more points than the design has rows is refused with the reason (seen 1 run in 4 for the phone photo). Possible later improvement: treat stacked rows of one column as one list.

Still to do after the push: a short live check on the paid model (about 10 requests).
