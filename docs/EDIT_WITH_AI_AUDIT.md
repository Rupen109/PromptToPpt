# Edit with AI: audit and improvement plan (2026-12-03)

The owner's spec "Complete Edit with AI Intelligence, Feature Gap Analysis, UX Improvements & Performance Optimization" (13 phases) asks for an audit first, then a prioritised plan, then incremental passes that extend what exists. This document is that audit and plan. Nothing in the code was changed for it.

It builds on, and does not repeat, the earlier designs: `AI_ASSISTANT_V2_ARCHITECTURE.md` (the pipeline), `AI_EDIT_V3_ARCHITECTURE.md` (goals, checks, honest replies; W0–W5 built), `AI_EDIT_BIG_REQUESTS.md` (steps and deck lanes), `AI_EDIT_CONTEXT.md` (selection and chat sources), `SOURCE_AWARE_EDITING.md` (sources, versions, extract-all) and `EDITOR_RELIABILITY.md` (saving, recovery, replay by request id).

**How it was checked:** the server pipeline, the capability families and the browser side were read in full. The findings marked ✔ were confirmed line by line. Timings are real numbers from the local usage ledger (39,270 assistant model calls, 2026-11-01 to 2026-12-02).

## 1. What exists today (the short version)

Edit with AI is already a structured system, not one prompt:

| Stage | What it is | Where |
|---|---|---|
| Deck state | Code: one line per slide, focus (current slide, last changed), theme, selection, sources brief, the last 5 AI changes | `assistant/state.ts`, `context.ts` |
| Read | Fast model: restates a messy message, resolves "it"/"that", labels follow-up / correction / undo / chat (optional, skipped on failure) | `assistant/reading.ts` |
| Understand | Fast model, typed answer: up to 10 tasks, each a *family* (32 families) with targets and values; a second call for object operations | `assistant/understand.ts` |
| Resolve | Code: targets → slide and object ids (the model never names ids); one free question when unclear | `assistant/resolve.ts` |
| Do + check | Each capability runs, checks its own result, retries once; writing tasks on different slides run 4 at a time | `assistant/pipeline.ts`, `capabilities/*` |
| Apply + verify | Browser: dry run per step, one undo step, every promised change verified on the live deck, nothing else changed (collateral), reply written from the checks only | `editor/assist-apply.ts`, `packages/theme/src/assist` |
| Settle | Server re-verifies the saved deck, refunds what did not land | `assistant/settle.ts` |
| Recovery | Request ids, replay, journal on the device, offer after refresh | `assistant/operations.ts`, `editor/ai-journal.ts` (Reliability Pass 2) |

Big requests: the *steps* lane (3–10 tasks, in phases and waves) and the *deck* lane (`transform`: deck map, one plan, preview and confirm, waves). Extract-all for sources works in parts with a Continue card.

## 2. The spec's scenarios against the code

S = supported, P = partial, M = missing, R = refused by design (an owner decision).

### 2.1–2.3 Understanding, context, follow-ups

| Scenario | | Notes |
|---|---|---|
| Messy / conversational wording ("this looks boring", "make it better") | S | Read step + default rule ("act with a default when the change is easy to undo") |
| One clarification question instead of a destructive guess | S | `clarity: ask`, several title matches, unclear object; confirm before deleting 3+ slides, rewriting most of the deck, rebuilds, 3+ tasks |
| Selected object(s) only | S | `retargetToSelection` moves a words change onto the selected boxes (code, not prompt) |
| Active slide / whole deck | S | |
| **Selected slides in the rail** | M ✔ | The rail selects one slide; the request always sends `[activeSlide]` (`AiPanel.tsx:339`); the server has no "selected slides" target |
| Attached sources, earlier AI changes, theme | S | Sources brief (8), last 5 changes × 8 lines |
| Brand kit in the model's view | P | Loaded into code, not into prompts |
| Follow-ups ("slightly lighter", "the same on the next slide") | P | The chat is cut to 8 turns; the earlier change is kept only as summary lines (160 characters), not its values, so the model re-derives them. When the slides "just changed" no longer exist it silently falls back to the slide on screen (`resolve.ts:51-55`) |

### 2.4–2.10 What can be asked

| Area | Status | The gaps |
|---|---|---|
| Content: rewrite, shorten, expand, tone, grammar, translate, bullets, notes, fact update, verbatim from a source | S | **But every words change refuses a slide marked "edited by hand"** (see 3.1) |
| Slides: add, delete, duplicate, move, merge, split, agenda/summary/thank-you/dividers, change layout | S | Same hand-edited refusal for layout, merge and split |
| Design: redesign keeping content, hierarchy, spacing, balance, "premium" | P | `layout` swaps the layout and may trim words; repair's "design" focus only fixes contrast; no single-slide polish (spacing, hierarchy, alignment as one job) |
| Charts and tables: types, table↔chart, update figures, compare datasets, extract all from a PDF, colours, legend, highlight, never invent | S | 3D for columns and pies only; **no axis titles** (not in the chart schema); charts drawn on a web page's canvas often unreadable |
| Pictures: generate, replace, remove, crop with vision, filters, overlay, stock search | S | No picture from a web address or a reference deck; uploads used only when the message says "my/uploaded"; background removal is dev-only (Photoroom key and terms pending) |
| Icons | R | `not-supported.ts` (stickers were removed by the owner) |
| Theme and background: deck theme, palette, fonts, gradient, picture, overlay, brand, brand kit | S | No template or palette per slide (only brand per slide + backgrounds); fonts from a fixed list; a deck-wide brand clears per-slide brands |
| Reference-based: "look like this image", "layout of page 5 of this PDF" | M | Images are read as text descriptions; only "look like slide N" inside the deck works. Website: colours, fonts and logo only. No notion of design vs content vs data reference: every attachment is treated as facts |
| Several sources: compare, conflicts, missing values | P | Charts and tables ask on conflicting values and name gaps; **prose writers pick silently** (no conflict check) |

### 2.5 Phases 4–11 (planning, accuracy, speed, UX, reliability)

| Requirement | Status | Finding |
|---|---|---|
| Plan with targets, order, dependencies | P | Fixed phases + message order; a later task can target slides an earlier task added. No status per operation |
| **One failure keeps the rest** | M ✔ | A wave is `Promise.all(wave.map(execute))` with no per-task catch (`pipeline.ts:393`): one writing call that fails on every model loses the whole message, finished tasks included (refunded, but nothing kept) |
| **Dependent task when its slide was not added** | wrong ✔ | `added_by_task` with nothing added → empty targets → the resolver's default puts the change on the **current slide** (`resolve.ts:85-89`) |
| Update vs add vs replace vs remove | S | Closed lists of task kinds and operations; code enforces (selected chart is updated, not added; layout must stay for a rewrite) |
| Stale targets | P | Ids are resolved by code against the saved deck. **But "Yes, go ahead" sends back slide *numbers*** (`pipeline.ts:298,315`), re-resolved against a deck that may have changed; `baseVersion` is stored and never compared |
| Retry only the failed part | P | Writers retry only failed slides; the browser lists failures but has no "retry the failed ones" action |
| **Cancel** | M | No Stop button, no cancel endpoint, the request's abort signal is not passed to the models (the gateway accepts one). Closing the panel still applies the answer |
| Progress from real events | S/P | Real server-sent stages, but only the latest line is shown, nothing stays on the finished message; the stream closes at 3 min while the browser waits 4 min |
| Overall deadline | M | Per-call timeouts only (read 8 s, understand 25 s, write 30 s, each times the model chain) |
| Completion summary | S | Built from checks on the live deck (never the model's words): "Done", "Partly done — X of Y", reasons per slide. No separate "needs your attention" |
| **Chat "Undo"** | wrong ✔ | Calls the editor's global undo (`AiPanel.tsx:436`): on any older message, or after a hand edit, it undoes the newest step, not that answer; it repeats per click; `recent` still tells the server the change is in place |
| Hand edits during a request | P | Guarded for words and object steps only; theme, background, add, remove and move steps can overwrite what was done meanwhile; the older answer path has no guard |
| Panel closed and reopened mid-request | wrong | The new panel can send a second request, and its journal check can offer an answer the old one already applied |
| Buttons after a reload | P | Question options, "next step" and upgrade buttons are dropped when the chat is saved |
| Quality check after an edit | P | Overflow, small text, contrast, missing content exist (`validate.ts`) but **do not run after an AI edit**; no overlap, off-slide, table overflow, chart readability checks |
| Model by task | P | By *stage* (fast for read/understand/objects, the plan's quality model for writing), not by difficulty. Fine for cost; no change proposed without measurement |

### 2.6 Speed: real measurements (local ledger)

| Model call | Calls (all) | Median | Slowest 10% | Tokens in / out |
|---|---|---|---|---|
| Read | 528 | 1.3 s | 3.9 s | 774 / 61 |
| Understand | 29,541 | 1.2 s (1.7 s last 10 days) | 4.0 s (8.1 s) | 1,177 / 36 |
| Write | 9,197 | 1.6–1.8 s | 4.5 s (10.4 s) | 672 / 111 |

- **A simple object change is 3 fast calls in a row** (read → understand → objects): about 4 s at the median before anything is applied. A slide redesign adds 1–4 quality calls.
- **Whole requests cannot be timed today.** Assistant calls are written to the ledger without the request id, so the calls of one request cannot be put together. Nothing measures context building, applying or saving.
- **Before the first model call**, about 9 lookups run one after another (brand, kits, themes, flags…), sources are loaded twice, and every source's full text is loaded for every message, even "make the title bold". Links in the message are fetched before anything is understood.
- **In the browser,** the editor page subscribes to the whole deck, so every change (each keystroke, each AI answer) re-renders every thumbnail in the rail; `SlideCanvas` is not memoised. Each answer runs every step twice (dry run, then real) and makes several whole-deck JSON comparisons, and writes a full deck copy to IndexedDB for the journal.
- Local failures are mostly the free keys (`UNAVAILABLE`, timeouts). 4% of answers needed the "invalid output" repair.

## 3. What matters most, and why

### 3.1 The biggest functional gap: "edited by hand" locks a slide's words ✔

Every object change, by a person **or by the AI**, marks the slide `manual` (`commands.ts:36`, `touch`). From then on the words, layout, merge, split and repair capabilities refuse it ("Slide 3 was edited by hand, so I left its words alone", `writing.ts:54`). Imported PowerPoint and PDF pages start that way. So "make the title bigger" followed by "shorten this slide" fails, and every imported deck is mostly closed to words changes. `manual` exists to stop a *re-layout* from undoing a person's placement. It was never meant to stop the words from changing.

**Structure:** separate "keep my placement" from "may change the words". On a hand-edited slide, a words change is done *in place*: the existing `rewrite_text` operation on each text box (it keeps positions, styles and every figure), driven by the same writer. A *layout* change on such a slide is offered with a preview and confirmation ("this will re-arrange your slide"), never refused silently. No new flag, no data migration.

### 3.2 Answers that do the wrong thing (trust)

1. Chat "Undo" undoes the wrong thing (2.5).
2. One failed task loses the whole message.
3. A dependent task lands on the current slide when its slide was not added.
4. "Yes, go ahead" by slide number after the deck changed.
5. Concurrent hand edits overwritten by theme/background/remove/move steps.
6. Reopening the panel mid-request: a second request or a double apply.

### 3.3 Cancel, deadline, progress

There is no way to stop, and no promise of when it ends.

### 3.4 Speed you can feel

Three round trips before anything happens, serial lookups, sources loaded when not needed, and a rail that re-renders on every change. None of this can be shown to improve today because nothing measures a whole request.

## 4. Plan (passes in order of risk; each ships with tests and a real-browser check)

| Pass | Scope | Size |
|---|---|---|
| **0. Measure** | Request id on every ledger row of an assistant request; one log line per request with time per stage (context, read, understand, resolve, do, answer) and size of what was sent; a browser-side timing of apply and save. A free benchmark: mock provider, a 5-slide and a 50-slide deck, the spec's 38 cases where they can run offline. This is the "before" for every later pass. No behaviour change | S |
| **1. Answers you can trust** | Chat Undo undoes *that* answer (the existing per-answer undo record, refused with a reason when the slide changed since; the button only on answers still in place). Tasks fail one by one (the rest kept, the failed one named and refunded). A dependent task without its slide is refused, never moved to the current slide. Confirmations carry slide ids and the deck revision; a changed deck asks again. The "changed meanwhile" guard covers every step kind. One request per deck in a store outside the panel (no double send, no double apply). Question and next-step buttons survive a reload | M |
| **2. Hand-edited and imported slides** | 3.1: words changes in place on hand-edited slides; layout changes offered with a preview. Imported decks become editable by words | M |
| **3. Stop, deadline, progress** | A Stop button: the server cancels the request (abort signal to the model calls, nothing applied, unused credits back, the record says "cancelled"); the browser says "Stopped" only when the server confirms, otherwise "it had already finished" and offers it. One overall deadline per request, the same in browser and server. Progress as a short list of real stages that stays on the finished message ("Read your message · Planned 3 changes · Wrote slides 2–4 · Checked"), no percentages | M |
| **4. Speed** | Lookups in parallel, sources loaded once and only for tasks that use them, links fetched only when a task needs them, a cap on the slide index for big decks; measure whether the read step can be merged into understand for short messages without losing quality (decided by Pass 0 numbers, not guessed). Browser: thumbnails and canvas re-render only for changed slides (per-slide selectors + memo), no double run of steps, cheaper collateral check, no full deck copy per journal entry. Every change measured against Pass 0 | M |
| **5. Context** | Several slides selected in the rail, sent and used as the target ("apply the same design to these"). The last change's real values kept with it, so "slightly lighter" and "the same on the next slide" are computed from what was done, not re-guessed; a referent that no longer exists is asked about, not swapped for the slide on screen | M |
| **6. Quality after every edit** | After an answer is applied, the existing checks (overflow, small text, contrast, missing content) plus new ones (overlap, off-slide, table overflow, picture distortion) run on the changed slides; only problems this answer *introduced* are reported under "Needs your attention", with a one-click fix where one is certain; nothing is changed unasked. Failed items get a "Try these again" button that re-runs only them under a new id | M |
| **7. Capability gaps** | Single-slide polish (spacing, hierarchy, alignment, balance as one job, content kept); chart axis titles (schema + canvas + PPTX + assistant); prose writers detect conflicting source values and ask; per-slide palette | L |

### Agreed order (owner, 2026-12-03)

The owner chose 2, 3 and 7 and asked me to add what users need. Added: the trust fixes (they give wrong results), the speed wins users feel, and the check after every edit. Rail multi-select and follow-up values (Pass 5) come later; icons and reference designs are not in scope for now.

| Order | Pass | From the table above |
|---|---|---|
| A | Answers you can trust | 1 |
| B | Hand-edited and imported slides: words changed in place | 2 |
| C | Stop, one deadline, real progress steps kept on the message, request id on every ledger row (needed to time the steps) | 3 + the ledger part of 0 |
| D | Speed: parallel lookups, sources only when used, thumbnails re-render only when their slide changes; measured before and after | 4 |
| E | Check after every edit ("Needs your attention", "Try these again") | 6 |
| F | Single-slide polish (including what "make slide N more professional" means: found in pass B), chart axis titles, conflicting source values asked about in text | 7 (without the per-slide palette) |

Phase 13's 38 test cases are spread over the passes: each pass adds its cases as offline scenarios (free, the real pipeline with a perfect model) and, where the model's choice matters, a small real-model browser suite on the free keys.

### Pass A as built (2026-12-03)

| Problem | What changed | Where | Proof |
|---|---|---|---|
| Chat "Undo" took back the newest step (a hand edit, a later answer) | Undo under an answer undoes *that* answer: the editor's own undo when it is still the newest step, else only its slides put back from its record; refused with the slides named when something it touched changed since. The button shows only on answers still in place | `apps/editor/src/editor/assist-undo.ts`, `AiPanel.tsx` | `assist-undo.test.ts` (6); suite 132 check 2 |
| One failed task lost the whole message | Tasks run with `allSettled`: an AI failure leaves that part, names it, and charges only for the parts done (the reserved "more" credits re-reserved to match); only when nothing was done does the request fail as before | `assistant/pipeline.ts`, `routes/presentations.ts` | `assistant.test.ts` "one task failing never loses the others" (4) |
| A task for a slide that was not added landed on the current slide | Refused: "The new slide that part was meant for was not added" | `assistant/resolve.ts` | same describe |
| "Yes, go ahead" ran by slide number on a deck that changed | The question stamps the slide ids (and the slide on screen); slides added, moved or deleted since = not done, asked again; words changed since = goes ahead on the same slides | `pipeline.ts runAssistant`, `ai-assist.ts`, `assist-types.ts` | "Yes, go ahead answers the deck as it was" (5) |
| Background/transition/lock/remove steps overwrote a hand edit made while the AI ran | The "changed meanwhile" guard covers every step kind: a slide changed meanwhile is never removed; a property the person set is kept | `editor/assist-apply.ts` | `assist-apply.test.ts` (2 new) |
| Panel closed and reopened mid-request: a second send, the earlier-requests card offering the answer being applied | One request per deck in a store outside the panel; the journal check skips the request running on this page; the reopened panel shows "Working" and reloads the chat when it ends | `AiPanel.tsx` | suite 132 check 1 (exactly 1 POST, no recovered card) |
| Question buttons lost after a reload | `options`, `askAbout`, `continueWith`, `upgrade`, `action` saved with the message (too big = dropped, the message still saved) | `routes/presentations.ts` | `presentations.test.ts` (1) |
| **Found by suite 132:** "Change the title of slide 1 to "Trust check title"" wrote "Trust Check" (the writer shortens titles), and the check passed against its own words | `rewrite_text` gets `text` = the words the person typed; code writes them letter for letter, no writing call (also faster and not counted as written); the writer's rules say quoted new words are kept exactly | `capabilities/elements.ts`, `understand.ts` | `assistant.test.ts` (3); suite 132 re-run: the real model sent `text`, saved title exact |

Verification: whole-repo `pnpm test` (ai 77, ui 177, api-client 22, theme 1359, editor 888, api 1931, all pass); suites 132 (2/2, one real call each run), 127 (11/11), 128 (4/4, one real call), 130 (8/8); typecheck and lint clean (the 7 lint warnings are older, in `CommentsPanel.tsx` and `autosave.ts`). Suites 129 (files) and 131 (chaos) were not re-run: Pass A does not touch uploads or saving.

### Pass B as built (2026-12-03)

A slide is "arranged by hand" (`manual`) once its boxes were moved or resized; a slide **imported** from a file (or built by hand) has `manual` and no layout content at all. Both used to be refused for words ("edited by hand, so I left its words alone"). Now:

| Request | Slide moved by hand (has its layout content) | Slide imported (text boxes only) |
|---|---|---|
| Words: rewrite, tone, shorter, longer, translate | Changed **in place**: one writing call per slide for all its text boxes; each box keeps its place, size and styling; goal checked (shorter/longer by word count) with one retry; "I changed the words of slide N where they are, so its layout stays as you made it." | Same |
| Add points | Into its list box; when its points are separate boxes: refused, with "give slide N a new layout" offered | Same |
| Speaker notes | Written as a change of their own (`speakerNotes` → `speaker_notes`), checked not empty and changed | Same |
| Whole-deck goal ("more professional for investors") | The planner sees its real words and `keepLayout`; it is rewritten in place; a plan that gives it a layout is refused and re-planned | Same |
| New layout | **Asked first** ("…your own placement and sizes go (Undo brings them back). Nothing was changed yet. Go ahead?"); "Yes, new layout" re-lays it out (`restructure_slide` with `overHand`, set only by code from the confirmation); Undo under the answer puts the whole hand-arranged slide back exactly | No layout to change. A named layout: said, with "rewrite the words of slide N" offered. No layout named: the words change is **offered** ("Yes, change the words", the person's own request, written in place) |
| Words AND layout read for one imported slide | — | The layout part is left out before pricing ("…so I kept its layout"), the words are done, no "do the rest?" question |

Where: `capabilities/in-place.ts` (new: the in-place writer and its checks), `writing.ts` (text, notes and layout), `transform.ts`, `pipeline.ts` (relayout confirm, the soft drop), `state.ts` (an imported slide is listed by its own title, marked "words only (from a file: no layout)"; it used to read "blank | (no title)"), `ai-assist.ts` (`overHand`, `relayout`), the editor's apply, undo and claims (`commands.ts`, `assist-apply.ts`, `packages/theme/src/assist/*`).

**Found by suite 134 (real model):**
- An answer whose only changes were in place had no "applied" line, so the reply read "I couldn't do that — see the note below" while the note said the words were changed. Each in-place slide now has its own line ("Rewrote slide N", "Wrote the speaker notes of slide N").
- **"Make slide 2 more professional"** on one slide is read differently on every run: a new layout (with an invented layout name), a whole-deck transform, or a design repair. The reading step restated it as "Apply a professional layout to slide 2". What "more professional" means for ONE slide (words, looks or both) is the single-slide polish of **Pass F**. Until then an imported slide gets the offer or the honest note above, and suite 134 asks for the words plainly.

Proof: `assistant.test.ts` "pass B" (15), `assist-apply.test.ts` (speaker notes; exact undo of a re-laid-out hand slide); suite 134 (2/2, real model: an imported slide's words change with every box in place, "Done — 2 changes applied" + the in-place note; a hand slide asked first, re-laid out on "Yes", Undo exact).

Verification: whole-repo `pnpm test` (ai 77, ui 177, api-client 22, theme 1359, editor 890, api 1949, all pass); suites 134 (2/2) and 132 (2/2); typecheck and lint clean (the same 7 older warnings).

### Pass C as built (2026-12-03)

| Problem | What changed | Where | Proof |
|---|---|---|---|
| No way to stop a request | A **Stop** button on the working bubble. The server keeps ONE abort signal per request (`assistant/runs.ts`) that every model call of it carries (read, understand, objects, writing). Stop answers `stopping` (the bubble says "Stopping…"; the request's own answer then says "Stopped. Nothing was changed and no credits were used."), `finished` (it had already finished: its answer is delivered as it is, with "It had already finished when you pressed Stop." and Undo), or `unknown`. Only the sender can stop it. **A point of no return** after planning: a request is stopped only before it; from it on the answer is finished, so "Stopped" is never said about a change that was made, and a change is never half made. A panel opened again while the request runs offers Stop too | `assistant/runs.ts`, `routes/presentations.ts` (`POST …/ai-assist/:id/stop`, v1 and v2), `AiPanel.tsx`, `api-client` | `runs.test.ts` (5); route tests "pass C" (Stop mid-request, another person's Stop refused, late Stop); suite 135 checks 1 and 3 |
| No overall deadline; the progress stream closed at 3 min while the browser waited 4 | ONE limit, `ASSIST_LIMITS.deadlineMs` = 150 s (from the request records: slowest real request 122 s, p99 114 s), the same for server and browser: the server aborts the request at it, gives everything back and says "This was taking too long, so I stopped it…"; the browser waits the limit + 20 s for that answer, then asks for it by its id (as after a dropped connection); the progress stream lives as long | `packages/validation` `assistant-limits.ts`, `runs.ts`, route, `api-client` | `runs.test.ts`; route test "the deadline stops a request…" (a 400 ms deadline) |
| Only the latest stage was shown, nothing stayed on the message | While it works: the stages done so far (ticked) and the current one. On the finished answer: what it did, in the past, each once ("Read your request · Rewrote 1 slide"), built on the server from the stages that really ran and saved with the chat (it survives a reload). A task's "Working on: …" is kept only when the task said nothing more exact. No clock (the owner's call). Stage texts: the long catalogue labels are replaced by the task in a few words; a whole-deck change is "the whole deck" (it used to say "this slide", also in the plan preview); a check that sends work back says "Retrying what the first try missed" | `progress.ts` (`keptSteps`, `pastOf`), `pipeline.ts` (`describeTask`, stages), `AiPanel.tsx` | `progress.test.ts` (every stage text in the code has a past form); route test; suite 135 check 2 |
| A request's model calls could not be put together | `ai_usage_event.request_id` (migration 0066, indexed): every model call of an assistant request carries the editor's request id. One log line per request (`assist_request`): total time and time per stage, a stage named by its first word only (stage texts can carry the person's words, which are never logged) | `packages/ai` gateway ctx, `ai/ledger.ts`, `schema.ts`, `endsProgress` | route test (read, understand and write rows under the id); real run: all 11 calls of suite 135 carried it |

First real timings from the new log line (free keys, local): "Reading" (read + understand) 2.9–11.8 s, writing 7.3 s. This is the "before" for pass D.

Verification: whole-repo `pnpm test` (ai 77, ui 177, api-client 22, theme 1359, editor 890, api 1961, all pass); suites 135 (3/3, real model), 132 (2/2), 134 (2/2); typecheck and lint clean (the older warnings only: 7 editor, 4 web).

### Pass D as built (2026-12-03): measured first, then only what the numbers support

**Where the time goes (server).** The request records (`ai_operation` start and end) and the ledger rows of the same request (`request_id`, pass C) give each request's timeline. Model calls are 90–99% of the wall time. Everything before the first model call (access, plan, flags, deck, sources, brand, kits, prices) takes **10–22 ms** locally. The rest of the "other" time is the pause between key-ring retries on the free keys, which is dev-only. The waits that matter are:
- the read and understand calls, one after the other (1.5–8 s each on free keys, about 1.3 s each at production medians);
- a second understanding call now and then (the "second look" or "every part" check), 2–9 s;
- the writing;
- links in a message, read before anything else started (up to 15 s each).

**Where the time goes (browser).** Bench: a 60-slide Premium deck in the real editor, 30 nudges of an object (each is one change), dev build. One change cost **108 ms** of main-thread work (12 slides: 44 ms; about 1.3 ms per thumbnail): every change redrew every thumbnail in the rail. Applying an AI answer itself (the dry run, the commit, the checks and the hand-edit comparison) takes **5–8 ms** on 60 slides (vitest bench), so that path was left as it is.

| Item | Decision | Before → after | Where | Proof |
|---|---|---|---|---|
| Rail redraws every thumbnail on every change | Each thumbnail is a memoised item. The store keeps every unchanged slide as the same object, so only the changed slide's thumbnail is drawn again. Its actions are one stable object that reads the latest state through a ref | Per change on 60 slides: **108 → 18 ms** of work (median 139 → 49 ms including the two frames); long tasks over 30 nudges **4.1 s → 0.16 s**. With the AI panel open: 53 ms | `components/editor/SlideRail.tsx` (`RailItem`) | Bench above; suite 04's rail checks (click, menu, right-click, drag to reorder) |
| Links read before anything started | The pages linked in the message are read **while** the message is understood. The pipeline waits for them only once tasks will really run, after the plan preview (`materialLater`), and says "Reading the page you linked" only if it is still waiting. A page is charged only then. A question, a chat or a plan to confirm never waits for its links | The time of the page read is hidden behind read and understand (2.5–4 s at production medians). A question back with a link that never loads: answered at once instead of after the reader's 15 s limit | `routes/presentations.ts` (`linkReads`, `pagesNow`), `assistant/pipeline.ts` | Route test "pass D: … never waits for it and costs nothing"; the two existing link-charging tests; suite 135 check 4 (real page, real model) |
| Sources loaded twice, lookups one after another | Sources loaded once (their links, text and tables). Prices, versions, uploads, brand, kits, brand themes and flags are looked up together | Saves a few ms (the whole pre-model time was 10–22 ms), so honest gain ≈ 0; done because it is also the simpler code | `routes/presentations.ts` | Route tests |
| Wait for the reading before understanding | **Measured, not shipped.** I tried understanding the message on its own while it is read, and using that when the reading adds nothing (a new single request, no default chosen, no new word). On 20 recent real messages the reading added nothing for only **3**: it nearly always chose a default or reworded ("Make" became "Change", "words" became "text"). So 17 of 20 messages would pay an extra call for nothing. Reverted | — | — | The 20-message reading run (free key) |
| A cap on the slide index for big decks | **Not done.** 60 slides add about 630 tokens to a 4,100-token understanding prompt, too little to change the wait. A cap would lose references like "slide 47" | — | — | Measured on the prompt builder |
| Journal copy of the deck per request | **Kept.** It is written once per request, before sending, and is what keeps hand edits after a refresh | — | — | — |

**Still open (needs the paid model to measure):** merging the reading into the understanding call (one call that writes the restatement first, then the tasks) would remove one round trip from every request. It changes what the model is asked, so it is decided only by a side-by-side evaluation on the production model (the R cases in `e2e/ai-full-qa.mjs`, reading on and off), not on the free keys, whose times swing from 1 s to 70 s.

### Pass E as built (2026-12-03): the check after every edit

After an answer is applied, the slides it changed are checked by code (`packages/theme/src/assist/after-edit.ts`), and only the problems **this answer brought in** are reported under it as **"Needs your attention"**: a problem the slide already had is not the answer's doing and is not repeated. The check changes nothing; where a fix is certain the item offers it, applied through the editor's own commands as one undoable step (`apps/editor/src/editor/attention.ts`).

| Problem | Looked at | Fix offered (only when certain) |
|---|---|---|
| Words don't fit their box | every changed slide (the editor's own text measure) | the largest text size that fits, never under 11 pt |
| Text too small to read | every changed slide (captions only on hand-arranged slides) | the readable size, when it still fits |
| Text hard to read on its background | every changed slide | the slide's readability pass |
| Empty slide, empty "Click to add" box | every changed slide | remove the empty box |
| Something partly off the slide | hand-arranged slides | moved back on (when it fits) |
| Words, a chart or a table on top of each other | hand-arranged slides | none (Show only) |
| A table running past the bottom | hand-arranged slides | the largest text size at which every row fits |
| A picture squeezed into a strip | hand-arranged slides | none (pictures are cropped, never stretched, so this is the only way one looks wrong) |

Decisions, measured:
- **Composed slides are trusted for their geometry.** On 2,153 freshly composed template slides the geometry checks found 190 "overlaps", 58 "off the slide", 20 small captions and 3 "tables too big", every one of them designed closeness, not a problem. So geometry is checked on hand-arranged slides (a person's or an answer's object changes); the words checks run everywhere. A test keeps it at zero false alarms on every template's slides.
- **The table check is a lower bound** (one line per row): a wrapping estimate was 40% too tall against the browser (Flight Plan's table). The editor already grows a table's box to its real rows, so a box past the bottom is caught too.
- **Fixes run places first, colours last** ("Fix all"): a box moved back onto a dark panel needs light words, so the readability pass runs after the move. Found by the editor test.
- Each item has **Show** (goes to the slide, selects the objects). An item the deck no longer has shows as fixed, so the list stays true after a reload, a hand fix or Undo. Saved with the chat (ids and codes only; re-checked on the live deck).
- The answer's steps end with "Checked the changed slides" (with the count when something needs a look).

**Try again.** A part whose AI call failed (pass A: named, not charged) now comes back with its own words and the slide it was for (by id, so a slide that moved is still found). "Try again" sends just those parts as a new request; a part whose slide was deleted is left out and that is said.

Proof: `after-edit.test.ts` (each problem, each fix, only-new, no false alarms on every template), `attention.test.ts` (fixes through the store, one undo step, locked objects untouched, fix order), `assistant.test.ts` "pass E" (retry parts), e2e suite **136-ai-attention** (real browser, real AI: a long title typed into a small box on a hand-arranged slide is reported, "Make it fit" fixes it, Undo takes the fix back, the list survives a reload; an edit with no problem shows no list). "Try again" cannot be forced against the real model, so it is proved offline only.

### Pass F as built (2026-12-03): single-slide polish, chart axis titles, conflicting source values

**F1. "Make slide N more professional" on one slide** (the question found in pass B) is now one job with one meaning: **the looks, by code, every word kept; the words offered as the next step.** A new family `polish` ("make slide 3 more professional", "tidy this slide", "this slide looks messy"); the whole deck stays `transform`, a layout the person names stays `layout`, a selected text box's words stay `element`.

| The slide | What polish does |
|---|---|
| Arranged by hand or imported | Brings anything partly off the slide back inside the margins; makes words that overflow fit (never under 11 pt) and raises reading text under 11 pt when it fits; lines up left edges that are within a small step of each other (onto the margin when they are near it); gives body text in nearly the same size one size (only when every box still fits); makes a title no bigger than its body clearly bigger (1.25–1.5×, only when it fits); evens out the gaps of three or more boxes stacked in a column (the title keeps its own gap); hard-to-read text gets the readability fix |
| Laid out by its design | Keeps its layout (spacing, alignment and sizes come from the template and are tested): only real problems are fixed (words that do not fit, hard-to-read text). With nothing to fix the answer says so and suggests another layout |
| Locked, morph-template, own-template, still being written | Refused with the reason |

Nothing locked, turned, grouped or decorative is moved, and a move that would put two boxes on top of each other is not made. What polish cannot fix for certain (two boxes on top of each other, a squeezed picture, an empty slide) is said, not guessed. The answer lists what was done ("lined up 4 boxes, evened out the gaps between the boxes, gave the body text one size, made the title stand out more. Every word is kept.") and offers **Do the next step: "Rewrite the words of slide N so they read more professionally"** (a priced writing task, only when the person presses it). One Undo puts the slide back exactly.

Where: `packages/theme/src/assist/polish.ts` (the plan, pure), `services/api/src/assistant/capabilities/polish.ts`, `understand.ts` (family + guide), `catalogue.ts` (5 real phrasings, needed: without them the real model read "more professional" as a new layout), `meta.ts`, `registry.ts` (Design chip), `Step.next` → the existing "Do the next step" button.

Found by suite 137: a capability that returns only element changes must name an applied line per slide, or the route answers "I couldn't do that" (the offline scenarios read the editor's verified claims and did not see it); the pipeline test now checks the line.

Proof: `polish.test.ts` (4: a messy slide tidied with every word kept; locked, turned and grouped boxes untouched and no clashing move; a designed slide unchanged; a locked slide), scenarios `polish-hand-slide`, `polish-designed-already`, `polish-locked` (461 pass), `assistant.test.ts` "pass F"; suite 137 (2/2, real model).

**F2. Chart axis titles.** A chart (every type but pie and doughnut) can have a title for each axis: `axisTitles: { category, value }` on the chart (the items' axis and the figures' axis), placed by one rule for the screen and the file (`chart-style.ts axisTitlePlaces`: the figures' title turned up the side, the items' title under the bottom axis; sideways bars swap them, as PowerPoint does). Set three ways: the Chart dialog ("Axis titles: Along the bottom / Up the side", one undo step each); Edit with AI (`chart_style` with `xTitle` / `yTitle` as the person sees them: their exact words, `"auto"` = from the chart's own data (its dataset's item column, its one series and unit; refused with "tell me the words" when the data does not say), `""` takes one off; a pie is refused, "already like that" is said); and the PowerPoint file writes PowerPoint's own axis titles (`catAx` / `valAx` `<c:title>`). The chart makes room for each title (the item names move up, nothing leaves the box).

**F3. Sources that disagree.** When a prose writer (slide text, words in place, speaker notes, a new slide, a deck transform's text or new slides) gets two or more sources, it also reports any fact they give different values for (`conflicts`: what, and each value with its source id). Code then checks each report (`assistant/conflicts.ts checkedConflicts`). A report is kept only if:
- each value is really written in the source it names;
- the values really differ (not the same figure written two ways);
- at least two sources are involved;
- the person's message does not already name one of the values.

A checked disagreement stops the message before anything is applied or charged. The person is asked: "Your sources disagree on revenue in 2024: ₹4.2 cr in "Annual report 2024", but ₹3.9 cr in "Investor update". Which should I use? Nothing was changed yet." The buttons are "Use ₹4.2 cr", "Use ₹3.9 cr" and "Show both, with where each comes from". Each button sends their request with the choice added; the writer is told the choice, and the same disagreement is not asked about again.

One source: no rule, no report, nothing asked. Charts and tables keep their own figure check (`capabilities/visual.ts`).

Tests:
- `conflicts.test.ts` (3);
- the pipeline test "pass F: two sources that disagree…" (asked first, the answer settles it, one source is never asked);
- e2e suite 140 (real model).


Proof: `chart-render.test.ts` (placement, sideways swap, pie none, inside the box), `chart-data-commands.test.ts` (set, clear, undo, pie), `pptx-area-scatter.test.ts` (PowerPoint's own titles on the right axes), scenarios `chart-axis-titles` (+ sideways, auto, off, pie refused); suite 139 (3/3, real model: asked in words, edited in the dialog, in the file); the exported file opened clean in real PowerPoint.

### Not proposed (and why)

- **Rewriting the pipeline, a second task engine, a new source registry**: the spec forbids them, and the existing stages are sound; the gaps are in the joints.
- **Streaming the model's text**: answers are typed data checked before anything is applied; streaming half an answer would show changes that may be refused. Real stage progress (Pass 3) gives the feedback without that risk.
- **Choosing a cheaper or dearer model by guessing difficulty**: decided only after Pass 0 shows where time and money go.

## 5. Decisions for the owner (answered 2026-12-03)

1. **Edit with AI on lower plans.** `advancedEditor` was already on for every plan. The owner then gave **Starter (free) Edit with AI** too (2026-12-03, migration 0065), on its 150 monthly credits, so free users try it and then buy a plan. A free user cannot cost more than before (the credits cap it). Pictures, export, present and share stay paid. Proof: suite 133-starter-ai, `billing.test.ts`, route tests.
2. **Icons: yes, professional 3D icons.** Two kinds, both added by the AI and from Insert in the editor:
   - **3D icons** from [3dicons](https://3dicons.co) (CC0: free for commercial use, may be shipped inside the product; about 120 subjects in 4 styles and 3 angles). They are rendered pictures (transparent PNG), not vectors; stored in our own storage, never hotlinked; export to PowerPoint as pictures.
   - **Line icons** (lucide, ISC licence, already used in our UI): true vectors in the deck's colours, for subjects the 3D set does not have.
   - Not IconScout: its licence forbids redistributing icons inside tools or templates without a custom agreement.
   - Plans: every plan, Starter included (it now has Edit with AI). It costs us nothing per use (no image generation); the icon is picked by code from the slide's words.
3. **Reference design from a picture or PDF page: yes, Gold and Premium.** One vision call per request, about the cost of one write call, so it is charged as an AI edit plus the usual per-slide price. A new plan feature `referenceDesign` (on for Gold and Premium); Pro sees the upgrade. Same line as Brand Kit and Morph, and it keeps Pro's 50% margin safe.

These become passes **G (icons)** and **H (reference design)**, after F.
