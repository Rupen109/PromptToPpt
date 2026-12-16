# Edit with AI: why a request failed live that passed locally, and how the model's answers are read now (2026-12-16)

## 1. Why W117 failed live

Local and live run the same code and the same models. Each AI step uses the same model in both places:

| Step | Model (local and live) |
|---|---|
| read the message | Gemini 3.1 Flash-Lite |
| make the plan (understand) | Gemini 3.1 Flash-Lite |
| write slide words | Gemini 3.6 Flash |

What differs is luck and the local quota:

1. **The model sometimes writes an answer our checks reject.** For example it writes `"on": "table"` where the plan needs `{"by":"type","type":"table"}`. The gateway then asks again once, with the reason. Usually the second answer is right, so the request still passes, only slower. In the local QA ledger this happened **133 times in 7 days**, and it never showed as a failed case. On the live paid model, W117 ("add a comment on the table on slide 10") got two wrong answers in a row, so the whole request failed with "I couldn't turn that into changes".
2. **W117 was never actually judged locally.** The free keys' daily quota was used up every time it ran, so it ended as "AI busy, not judged". That was reported as an open item, and live is where it was finally judged.
3. **Distance.** The live site is in Sydney. From India, loading the editor sometimes took longer than the test's 30-second limit. Five cases first ended as harness errors and then passed on the re-run. The harness now waits for the slide stage to show.

So the fault was there locally too, hidden behind the retry. The fix is structural, so that it does not depend on the model getting it right the second time.

## 2. The list: every kind of rejected answer (local QA ledger, 7 days, plus live)

The count is how many times the model wrote each kind. "Read now" is what the answer now becomes, and each kind has a test in `services/api/src/assistant/loose.test.ts`.

| # | Kind (where) | Count | What the model wrote | Read now |
|---|---|---|---|---|
| 1 | object a comment is on (`comment.on`) | 28 (+2 live, W117) | `"table"`, `{"by":"table"}` | the table; a word that is no object is left out, and the comment then goes by the person's words |
| 2 | unknown task family | 26 | a family that does not exist, for requests nothing can do ("make the logo spin", "a 3D model people can rotate", "upload our brand font file") | after the repair: said as not possible ("I can't do that yet: …"), and the other parts are done |
| 3 | object references in an object task (`elements[].by`) | 21 | `{"by":"all","role":"title"}`, `"pictures"`, `"this"`, `{"by":"role","role":"logo"}` | the titles, the pictures, the selected object, a picture (the logo rule then answers). A bare `"all"` is **not** every object ("make all the titles blue" meant the titles, HN30): it is asked again |
| 4 | the goal of a whole-deck change (`transform.goal`) | 10 | an object or a list instead of words | its words, joined |
| 5 | e-mail for sharing (`workflow.email`) | 9 | something that is not an address ("my boss") | not used, and sharing asks who it is for |
| 6 | animation order of one object (`ops.order`) | 6 | an order of one object | already allowed (the capability skips an order of fewer than two); these were before that change |
| 7 | how many shapes (`add_shape.count`) | 6 | 1 | no count (one shape) |
| 8 | colours (`color`, `fill`, `glowColor`, gradient) | 7 | `"red"`, `"#abc"`, `"112233"` | a calm version of the named colour, the full code |
| 9 | too many tasks in the object step | 3 | 7 or 8 answers for 6 questions | the first six |
| 10 | font pair (`fonts.pair`) | 2 | a font name ("Georgia") | the font named (code finds it or the closest one we have, and says which) |
| 11 | text role (`elements[].role`) | 3 | a role outside the list | the usual names read; otherwise asked again, then said |
| 12 | shape (`add_shape.shape`) | 2 | "Rounded rectangle", "circle", "arrow" | the shape (every label in the shape menu is read too) |
| 13 | where a shape goes (`add_shape.at`) | 2 | "centre", "middle" | center |
| 14 | the whole answer is not an object | 2 | a list | asked again (the repair) |
| 15 | workflow action / format | 4 | "download", "PowerPoint" | export, pptx |
| 16 | an operation that does not exist (`ops[].op`) | 3 | a made-up operation | asked again; after that, the valid operations of that part are done and the rest is said |
| 17 | how many slides to add (`add_slide.count`) | 2 | 0 | 1 |
| 18 | the words of a change (`text.request`) | 2 | a list | its words, joined |
| 19 | transition (`transition.type`) | 1 | "dissolve" | fade |
| 20 | table sort order (`table_order.order`) | 1 | "descending" | desc |
| 21 | a chart with no series (`add_chart.series`) | 1 | an empty list | asked again; after that, said as not done |
| 22 | more than five operations in one part | 1 | 6 or more | the first five |
| 23 | the read step's parts (`parts[]`, live) | 1 | a part over 200 letters | already fixed: clipped, and the reading is kept |

## 3. How an answer is read now (two layers)

**Layer A, read the usual spellings before checking** (`services/api/src/assistant/loose.ts`, used by the plan's schema in `understand.ts`):

- Each field reads the other spellings and synonyms of its OWN values: any case or spacing, the shape menu's labels, "centre", "descending", "download", "PowerPoint".
- Colour names and short codes are read as colours.
- Objects named loosely are read: "table", "all", "pictures".
- A count below its minimum means no count.
- More items than one step does are clipped.
- A value that still means nothing is rejected exactly as before.

This removes most rejections, so most requests no longer pay for a second model call. Each second call costs about 1 to 3 seconds and its tokens.

**Layer B, never lose the whole message for one part** (`salvage` in `packages/ai/src/gateway.ts`, used only after the repair pass also failed):

- The plan (`intentSalvage`) keeps every valid task and does it.
- A part with a made-up family is said as not possible.
- A part with a bad detail is said as *"I couldn't work out how to do "…", so nothing was changed for it and it was not charged. Please say it another way, or try again."*
- The object step (`elementOpsSalvage`) keeps each part's valid objects and operations. A part with nothing valid left is said the same way.
- Nothing is ever "Done" for a part that was not done, and the checks after the edit still judge the deck.

**Seen in the review:**

- The usage ledger now keeps WHAT the model wrote at each rejected place: `(gave "table")`, cut to 60 characters.
- The repair re-ask shows the model its own mistake.
- An answer kept by the salvage reading is recorded as a success with error code `salvaged` and the reason, so the weekly chat review and this list can be updated from real data.

## 4. QA

- Unit tests: `loose.test.ts` (one test per kind above), `long-messages.test.ts` (salvage: plan, objects, end to end), `packages/ai/src/ai.test.ts` (the ledger shows the value, salvage after the repair).
- Local real-model sweep on the free keys, all HN, C, W and BR cases: results in section 5.
- Live: only after the whole local QA passes and the owner says push.

## 5. Second round: the full run on the new code (2026-12-16)

The first full run on the new code passed 244 of 251 before it was stopped to take these fixes:

| Case | What happened | Why | Fixed |
|---|---|---|---|
| IC08 "make this icon orange" | the icon became the deck's "accent" | the model wrote a deck word for the colour named | a colour the person names is that colour (the deck colour's own shade when it is that colour), for text, shapes and icons |
| W108 "make the chart a 100% stacked bar chart" | the chart was rebuilt from its figures, still side by side | the model wrote `"stacked_bar_100"` (rejected), then chose a rebuild | the type is read as bar plus stacking; stacking the chart that is there is a style of that chart |
| BR19 "apply my brand, make it dark, add slide numbers" | the body font became Lora | the model added a font pair of its own after the brand | a fonts change is dropped when the message applies the brand and says nothing about fonts |
| HN10 "add an animated GIF of a dancing cat" | a still picture, and "Done" | no rule for GIFs | said: moving pictures are not supported, a still picture is offered |
| GP02 "make the title glow in pink" | "which style?" | the model gave the glow colour without the glow | a glow colour alone is a glow |
| HN30 "make all the titles blue" | pictures and shapes were coloured too | the first reader read a bare "all" as every object | a bare "all" is asked again; "all" with a role or kind is that |
| W74 "which slides break my brand?" | "you have no saved brand kit" (correct for the account at that moment) | the case depended on the run order | the case sets up its own brand kit |
| exports to mp4 | rejected, then asked again | a format no export has | the video answer, before checking |

There is one colour table now (`COLOUR_NAMES` in resolve.ts), shared by the answer reader, charts, brand kits and visuals.

## 6. Third round (the 258 cases after the quota reset, 2026-12-16)

240 of 247 passed. What failed, and the fix:

| Case | What happened | Why | Fixed |
|---|---|---|---|
| HN45 "replace the word team with crew everywhere" | **every text box on every slide became one word**, with "Done — 63 changes" | the plan wrote the person's "exact words" into all 63 boxes | an exact **find and replace by code** (`replace_words`: whole words only; case and formatting kept; a word that is not there is said, "The word "team" is not in your deck"). The person's exact words now go into ONE box only. Requests like "change the title to Q3 results" are never read as a find and replace |
| R16 "remove the party popper from the background of all slides" | a delete of 110 objects, titles included, was offered | there is no party popper; the plan targeted every object | a delete of every object for a named thing is asked ("I couldn't find…"), never done |
| MEM01 "this deck is for first-year students, so keep the language simple" | a plan to rewrite every slide, and the note was saved as "the language simple" | read as a request | a message that only describes the deck is a note. Code reads who the deck is for and how it should read, always together with the read step's notes, and keeps each note once |
| P10 "remove the pictures on slides 3 to 8" | a plan of 6 changes to confirm | the same change, one task per slide | one request for a range is done without a plan; the reply says which slides had no picture |
| W01 "the line spacing of the text on slide 4" | only the body boxes changed | no part was named | "the text" of a slide is all its text |
| P20 "add my name…: Riya Shah, 21CE045…" | sometimes an empty rectangle | the plan added a shape | words the person lists go on the slide, never only a shape |
| R24 "add detailed info here" | "this timeline holds at most 6 points" | the plan chose a point count | detail with no number means longer points |
| IC08 "make this icon orange" | a reddish orange | our table's orange (#EA580C) | a clear orange (#F97316) |

For QA there is now a plan trace: `ASSIST_TRACE=1` on the local QA server logs the plan as the word rules leave it.

## 7. Results

(the full run on the final code; filled in when it ends)
