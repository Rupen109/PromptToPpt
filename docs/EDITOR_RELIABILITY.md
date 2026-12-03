# Editor reliability: audit, architecture and plan

Written 2026-12-03 from a code audit of the editor, the API, the API client, and the jobs and uploads code. File references are as of commit `9b3a2cc`.

Each section below lists, per feature: how it can fail, what handles it today, and the gap. Then come the architecture and the passes it is built in, in order of risk.

## 1. Audit

### 1.1 Saving (autosave, local copy, conflicts) — `apps/editor/src/editor/autosave.ts`, `PUT /presentations/:id`

| Failure | Today | Gap / risk |
|---|---|---|
| Network down while editing | Retry with backoff up to 30 s; status "Offline — will sync"; full document copied to localStorage on every change | Quota and blocked-storage errors are swallowed, so the copy can silently not exist while the UI implies it does. |
| Reopen after closing offline | The local copy is restored only if its revision equals the server's | **If the server moved on (another tab, a collaborator, the AI), the local copy is silently ignored. The edits are lost.** |
| Server 5xx / 502 | Treated as "Offline" | Misleading: the internet is fine and the server is down. |
| 429 / 401 / 413 / 400 on save | Status "Could not save"; **no retry**; no prompt when closing the tab (`beforeunload` ignores `error`/`conflict`) | Rate limit or expired session: edits stay unsaved and closing the tab gives no warning. |
| Save request hangs | No timeout on PUT (only GET has 20 s) | `inflight` stays true forever and every later save is skipped. Stuck at "Saving…". |
| Export / AI / duplicate "save first" | `saveNow()` returns at once if a save is in flight and never reports failure | PPTX export and the AI can work from an older server copy. |
| Ctrl+S / "Save version" | Shows "Version saved." immediately | Shown even when the save failed. |
| Conflict | 3-way merge, up to 8 rebases, then a banner "Load latest" / "Keep mine" | `resolve()` has no error handling. "Load latest" throws away local changes with no copy kept. |
| Older save overwriting newer | Server revision check plus one save in flight at a time | OK. |
| Undo history | In memory, 200 steps; cleared by reload | Acceptable (same as most editors). The recovered local copy is applied without an undo step. |

### 1.2 Network and session — `packages/api-client`, editor

| Failure | Today | Gap / risk |
|---|---|---|
| Offline / unstable / server down | Only three `online` listeners (autosave, live, session) | No connectivity state and no banner. Offline, internet-down and server-down are not told apart. |
| Errors | `ApiError` for HTTP errors; network errors stay raw `TypeError`/`DOMException` | No error model (category, retryable, request id). Each caller guesses. |
| Timeouts | 20 s on GET only | POSTs (AI, uploads, create, export) can hang forever. |
| 429 Retry-After | The server sends it; the client ignores it | |
| Session expiry | Noticed only on window focus | A 401 in the middle of work shows "Sign in required" in the save banner only. |
| Request ids | None | A failure cannot be traced from a user report. |
| Notifications | 7 mechanisms: `flash()` (a timer bug cuts newer messages short), banner, upgrade modal, chat error, inline errors, `alert()`, `confirm()` | **(Fixed in Pass 4, §2.8)** No deduplication and no shared style. |

### 1.3 Crash safety — editor

| Failure | Today | Gap / risk |
|---|---|---|
| A component throws while drawing (bad chart data, bad theme style) | No error boundary anywhere | **White screen.** The work is safe on the server and in the local copy, but the user sees nothing. |
| A new deploy while a tab is open (old code bundle gone) | Lazy pages in `Suspense`, no boundary | White screen on the next page load inside the app. |
| Invalid stored document | Not validated on load | It opens; every save then fails with 400 and never recovers. |

### 1.4 AI operations

| Operation | Model | Today | Gap / risk |
|---|---|---|---|
| Generate deck | Job (`generation_job`): lease, heartbeat, 3 attempts, checkpoints, idempotency key, refund on final failure, job id kept across refresh | Good base | A refresh before the create call answers gets a new key, so a second job and a second charge. No job deadline. Retries are invisible. |
| Rewrite deck | Job | — | The key rotates on every error, so "Try again" after a dropped answer is a second job and charge. Progress is lost on refresh. |
| Edit with AI | Synchronous POST; the browser applies the answer and saves it; settled server-side (expectations, sweeper refunds after 10 min) | Good checks | **No client timeout; the answer is lost on refresh or a dropped connection, and so is the person's message.** API restart mid-request: credits reserved but no request row, so **never refunded.** A network failure says "You were not charged", which may be false. An answer can land in another deck after navigating. A slide edited by hand meanwhile is overwritten (undo brings it back). |
| Add all charts and tables (parts) | Inventory recomputed from the sources and the deck each time; per-deck lock | Safe to re-run: completed parts are never redone | Lock released before the client has saved the part (second-tab duplicate window). |
| Generate picture | Synchronous; idempotent per request id; `pending` row holds the quota | — | The id rotates on error, so a retry after a dropped answer generates and charges again. API restart: the `pending` row stays, so the same id gets 409 forever and credits are never refunded. |
| Research, read picture, ask | Synchronous; strict reserve plus refund | — | New id per call; no client timeout. |
| Gateway | Retry with jitter, Retry-After, rate-limit wait, fallback chain, circuit breaker, key ring | Good | — |

### 1.5 Files

| Operation | Today | Gap / risk |
|---|---|---|
| Upload sources (PDF, Office, image) | Synchronous; parsed in a worker; the row is written only when processing is done (never half-ready); magic-byte checks; admission gate | **(Fixed 2026-12-03)** Four upload routes were refused above 256 KB by the global body cap. **(Fixed in Pass 3, §2.7)** The client allowed 15 MB for a PDF while the server allows 10 MB. No dedupe (same file gave two rows). No retry. Progress is still shown for videos only. |
| Video | Chunked, 3 retries per part | **(Fixed in Pass 3, §2.7)** A dropped network left the job "uploading", blocking new videos for up to 2 h. No resume after refresh. |
| Media library | 8 MB, PNG/JPEG, 300 max | **(Fixed in Pass 3, §2.7)** No client size check; no retry; the same picture twice made two copies. |
| Pictures stored before a DB write that fails | — | Orphan files (small cost). Accepted for now: the storage layer has no delete. |
| Export PPTX | Synchronous build per click | **(Fixed in Pass 1 / Pass 3)** Could export an older server copy (see `saveNow`). Generic "Export failed". |
| Export PDF/PNG/HTML | In the browser | **(Fixed in Pass 3, §2.7)** No timeout on image waits; generic error. |
| Create / duplicate deck | Quota lock; no idempotency | **(Fixed in Pass 2 / Pass 3)** A double submit made two decks; Duplicate had no busy guard. |
| Delete deck | Soft delete | **(Fixed in Pass 3)** No error handling in the editor menu (silent failure). |

### 1.6 Editor features

| Area | Gap |
|---|---|
| Viewers | **(Fixed in Pass 4)** The slide menu, drag, Lock, Delete presentation and Ctrl+S are offered; they do nothing or error silently. |
| Plan slide cap | **(Fixed in Pass 4)** Not enforced in the editor; the save then fails with a generic error instead of the upgrade prompt. Found while fixing it: a deck over the limit after a plan change could not save any edit at all. |
| Charts | **(Fixed in Pass 4)** A pie with a single slice draws nothing. Empty series crashes the slide (white screen, see 1.3). |
| Tables | **(Fixed in Pass 4)** Long cells overflow the box. |
| Locks | **(Fixed in Pass 4, by rule)** Delete, move and duplicate ignore a slide's lock. |

## 2. Architecture

Each piece is one module, used by every feature, built on what exists rather than beside it.

### 2.1 One error model — `packages/api-client`

Every failure becomes an `ApiError` with:

- `code`
- `category`: `network`, `server`, `ai`, `upload`, `auth`, `limit`, `invalid` or `editor`
- `retryable`
- `retryAfterMs`
- `requestId`

Network failures and timeouts become `ApiError` too: `NETWORK_OFFLINE`, `NETWORK_TIMEOUT` and `NETWORK_UNREACHABLE`. Callers never inspect raw `TypeError`s.

`userMessage(error, operation)` turns any error into the person's words: what happened, whether their work is safe, and what to do. It never exposes provider or stack text; the server already scrubs these.

### 2.2 Timeouts and retries per operation — `packages/api-client`

Each request carries an operation class with its own timeout:

| Class | Timeout |
|---|---|
| read | 20 s |
| save | 30 s |
| ai | 150 s |
| upload | 10 min |
| export | 3 min |

Every request sends an `X-Request-Id`. The server logs it and echoes it back, so a message can show a short reference.

Retrying is the operation's choice, not the client's:

- **Reads:** retried automatically.
- **Saves:** retried by autosave.
- **Operations that cost or create something:** retried only with the same request id. The server then returns the first result instead of doing the work twice.

### 2.3 Connectivity monitor — `apps/editor/src/lib/connectivity.ts`

A small state machine fed by:

- the outcome of every real API request (through an api-client hook),
- the browser's `online` and `offline` events,
- a probe of `GET /health`. The probe runs only while something is wrong, with backoff (2 s, then 4 s, … up to 30 s), and stops when the tab is hidden.

It reports one of these states:

| State | Meaning |
|---|---|
| connected | Normal |
| unstable | Slow responses or some failed requests |
| offline | The browser has no network |
| server_unavailable | The browser is online but the API does not answer, or answers 502/503/504 |
| reconnecting | A failure was seen and the probe is retrying |
| restored | Back online; shown briefly while saves catch up |

One `ConnectionBanner` shows the state in the editor. Its text depends on what is true: "preserved locally" appears only when the local copy was actually written (see 2.4).

### 2.4 Reliable saving (built in Pass 1)

**The copy on this device** (`apps/editor/src/editor/local-drafts.ts`). Every edit is written to IndexedDB about 0.3 s after it is made, and on the spot when the tab is hidden or a save fails. localStorage is the fallback where IndexedDB is blocked, and also takes a last synchronous write while the page is closing. A draft holds:

- the document,
- the server revision it started from,
- that revision's document (`base`, needed for merging),
- the time.

`putDraft` returns whether the write worked. The editor says "saved on this device" only when it did. The draft is deleted only after the server confirms a save that holds every edit.

**Recovery when a deck opens** (`EditorPage.recoverDraft`):

| What is found | What happens |
|---|---|
| The draft equals the server copy | It is deleted |
| Same revision | The edits are put back and saved: "Recovered unsaved changes from your last session." |
| The server moved on, the draft has its `base` | `recoverDocs` (packages/validation docdiff.ts) puts my changes on top of the newer copy. Slides changed on both sides keep my version and are counted. A slide I edited that they deleted comes back. The result is saved with `keepPrevious`, so the server's copy stays in Version history. The person is told. |
| No `base` (drafts written before this change) | A bar asks: "Restore them (the current version is kept in history)" or "Discard". |

**`keepPrevious`** (`PUT /presentations/:id`). The copy the server holds now is kept as a version of its own, guaranteed, unlike `snapshot`, which is best effort. It allows 6 a minute per account. Over that it answers 429 with `Retry-After` and the client retries. It is never quietly folded into the newest version.

**Statuses**, from one pure function, `saveStatusText(status, local)`, tested so that no state claims more than is true:

| Status | Header | When |
|---|---|---|
| saved | Saved | The server confirmed every edit |
| dirty / saving | Unsaved changes… / Saving… | Normal debounce or a save in flight |
| offline | Offline · saved on this device, or Offline · not saved | No connection; the second part depends on the local write |
| retrying | Sync pending · saved on this device | 5xx or 429: retried with backoff or after `Retry-After` |
| auth | Sign in to sync | 401: retried every 60 s and on focus |
| conflict | Conflict | The 3-way rebase failed 8 times: the person chooses, and both choices keep the other copy in Version history |
| error | Not saved | The server refused this copy (too large, invalid, over the plan). Not retried until the next edit; "Try again" is offered. Plan refusals open the upgrade window. |

When the connection monitor sees the API answer again, waiting edits are sent at once instead of after the backoff.

**`saveNow(): Promise<boolean>`** waits for a save already in flight and says whether the server has everything. `requireSaved()` throws `NotSavedError` with a plain sentence ("You're offline, so this could not start. Nothing was charged…"). Export, Edit with AI, Remix and Duplicate use it, so they never work from an older copy. Ctrl+S and "Save version" say "Version saved." only when it was.

**Closing the tab** with edits the server does not have shows the browser's "leave site?" prompt, after a last synchronous local write.

### 2.5 Crash safety (built in Pass 1)

- `AppErrorBoundary` wraps the whole app. Instead of a white page it shows a plain screen with Reload. The words promise only what is true: saved work is safe, and unsaved edits are offered back on reopen (from the draft).
- **A page file that is gone** (a deploy happened while the tab was open) reloads once (`vite:preloadError` plus the boundary). A second failure within a minute shows the screen instead of looping. While offline, it waits for the connection and then reloads.
- `RenderGuard` (packages/ui) sits around every slide object (`ElementView`), so it covers the editor canvas, thumbnails, Present mode and the share viewer. An object that fails to draw shows a striped placeholder in its own place. It is drawn again when the object changes (an edit or an undo).

### 2.6 Recoverable AI operations (built in Pass 2)

**Server: every Edit with AI request is recorded** (`services/api/src/assistant/operations.ts`, table `ai_operation`). The `recordsOperation` middleware on `POST /presentations/:id/ai-assist` inserts the row (sender, request id, deck, owner) before any credit is reserved. It stores the exact answer that went back, errors included.

| The same request id again | Answer |
|---|---|
| finished | the stored answer (`X-Replayed: 1`); no model run, no charge |
| still running | 409 `IN_PROGRESS` with `Retry-After: 3` |
| used for another deck | 409 `DUPLICATE_REQUEST` |

- `GET /presentations/:id/ai-assist/:requestId` reads the request back: `running`, `done` (status and answer), or `unknown`. `unknown` means it never reached the server, so nothing was done or charged. Only the sender can read it.
- **Sweepers** (every 5 min, `index.ts`):
  - A request still `running` after 15 min was lost with the server. It is finished as `AI_INTERRUPTED`, and every credit it reserved (base, `:pages`, `:more`, `:enrich`) is refunded. If its answer already reached `ai_assist_request`, settlement decides instead.
  - A picture still `pending` after 10 min gives back its slot and credits, so the same id can run again.
  - Rows are kept for a day.

**Client: a journal of requests on this device** (`apps/editor/src/editor/ai-journal.ts`, IndexedDB store `ai-ops` next to the drafts). Each entry is written before the request is sent. It holds the id, the deck, the words, and `base`: the deck the server read.

| What happened | What the chat does |
|---|---|
| Answer arrived | Applied to the deck it was asked about only (another deck open: kept for later); entry removed |
| No answer (connection dropped, timed out) | Never claims "not charged". Asks the server by id for up to 2 minutes. A finished answer is applied with "The connection dropped, but your request finished:". `unknown` says it never arrived, nothing was charged, and puts the words back in the box. Still unknown after 2 minutes: looked up again when the connection returns. |
| Page refreshed or crashed | On reopen the AI panel opens. Each entry is looked up; one the server is still working on shows "Finishing your earlier request…" and is looked up again every 5 s until it ends. A finished answer is **offered** ("Apply it" / "Dismiss"), never applied unasked, for up to 25 minutes. A dismissed answer is settled by the server: changes not in the saved deck are refunded. |

**Hand edits made while a request ran are kept.** `applyAssistVerified(answer, { base })` leaves out any step that would rewrite a slide, or change an object, the person changed since the request was sent. The check reports `changed_meanwhile`, and the chat says "You changed slide 2 while I was working on it, so I kept your version." The server's settlement refunds that part.

**One id per action** (`apps/editor/src/lib/stable-key.ts`): pictures, rewrites, remixes and new decks keep their id while the inputs are the same. "Try again" after a lost answer gets the first result back (the server is idempotent by that id). A failure the server refunded runs again under the same id. New inputs, or a finished action, get a new id. The create page keeps its key across a refresh (sessionStorage). `untilAnswered` resends the same id, with growing waits, while there is no answer or the server says `IN_PROGRESS`.

**A rewrite still running after a refresh** is found (`GET /presentations/:id/rewrite`), and its progress dialog opens again. Nothing new is started.

### 2.7 Files (built in Pass 3)

**One list of size limits** (`packages/validation/src/source-limits.ts`, `UPLOAD_MAX_BYTES`). The server takes its limits from it, and the editor checks every upload against it before sending, with the same sentence (`uploadTooBig`). A 12 MB PDF is refused in the browser ("larger than 10 MB") instead of being uploaded and refused afterwards. It is dependency-free so the file-reading worker can load it.

**One way to upload a source file** (`apps/editor/src/lib/source-upload.ts`, used by the Sources dialog and the home page box). It picks the route (picture read by AI, short recording, video or long recording, document), gives the file one id while it is being sent, and resends by itself while there is no answer (`untilAnswered`, 2 minutes). The file stays picked after any error, so "Add source" sends it again.

**One copy per file.** An upload is hashed (sha256 of the bytes):

| Where | What a repeat gets |
|---|---|
| Source (`source_document.file_hash`, unique per person) | The source the person already has: 200 with `reused: true`; no second read, no second charge (`creditsCharged: 0`). Two copies saved at the same moment: the database refuses the second, and it returns the first. A deleted source is gone, so the file is read again. |
| Picture read by AI, recording (`/sources/image`, `/sources/media`) | Also guarded while the first copy is still being read: the credits are reserved under the browser's id (`up:<id>`), and a second copy gets 409 `IN_PROGRESS`, then the finished source. |
| Media library picture (`generated_asset.file_hash`) | The asset the person already has. Only uploads share; a brand-kit or template picture keeps its own asset, because those are removed with their kit or template. |

The home page never deletes a reused source when its chip is removed: it may be cited by another deck.

**Video uploads continue instead of starting over** (`media_job.client_key`, `POST /media/uploads` with `key`). The same file (name, size, date; the id is kept in this tab's session, so a refresh keeps it) gets its job back: an upload still being sent goes on from the parts the server already has; one being prepared or ready is followed and never charged twice. A dropped connection no longer cancels the job: the person is told "The connection dropped at 50% of the upload. Choose the same file and press Add source again to continue from there." An upload of another file that has had no part for a minute is closed, so it no longer blocks new videos for two hours. Only a cancel or a refusal cancels a job.

**Export.** Each slide waits at most 15 s for its pictures and fonts (`PICTURE_WAIT_MS`), and the picture library's own fetch of each picture and font has the same limit, with a blank pixel for a picture it cannot get. A picture that never answers therefore costs a slide about 30 s at most and is left out, instead of hanging the export (inlining for HTML has the same limit). A slide that cannot be drawn says which slide and what to do (`ExportError`: too big for this browser, a picture that refuses copying, or a general failure); the owner's Exports report gets the technical reason. A request that gets no answer is asked again for 30 s (an export charges nothing). A server failure says "The PPTX could not be made on our side … (reference abcd1234)".

**New deck, copy, delete.** `POST /presentations` and `POST /presentations/:id/duplicate` take a `requestId` and go through the same `recordsOperation` middleware as the AI (kinds `create` and `duplicate`; `ai_operation.presentation_id` is empty for a new deck). A lost answer asked again gets the deck already made, never a second one. Duplicate ignores a second click while the first runs. Delete says when it fails ("The presentation was not deleted: …") instead of failing silently; a 404 (already deleted) goes home.

**Not done (accepted):** a picture stored before its database row fails to write leaves an orphan file (rare, small cost; the storage layer has no delete yet). Upload progress is shown for videos only; documents and pictures are small enough to show "Reading…".

### 2.8 Notifications and editor edge cases (built in Pass 4)

**One notification centre** (`apps/editor/src/lib/notify.ts`, drawn once at the app root by `components/Notifications.tsx`). Every message to the person goes through `notify(text, { tone, key, sticky })`:

- each message has its own timer, so a newer one never cuts an older one short (the old toast's bug);
- the same message again (same key, or the same words) is shown once with a count (×3), and its time starts again;
- errors stay 9 s instead of 5 s, are red, and are announced at once to screen readers (`role=alert`);
- work in progress (`sticky`, e.g. "Preparing PDF… slide 3 of 9") stays until its outcome replaces it under the same key; at most three are shown, the oldest news going first.

It replaces the editor's toast, the export pill that was drawn on top of it, and every `alert()`. Not through it, by design: the connection (ConnectionBanner), this deck's save problems (the save bar), questions that need an answer (`confirm()` and dialogs), and errors that belong next to a field (inline).

**Roles.** A viewer is offered nothing that changes the deck: no New slide, no slide options or dragging in the rail, the slide's right-click menu and More menu hold Speaker notes only, and Ctrl+S does nothing (the store refused every change already; now nothing invites one). A collaborator is not offered Duplicate, Remix or Delete presentation, which are the owner's (the server refuses them anyway).

**Locks, as a rule.** A locked slide keeps its content and its existence: it cannot be changed or deleted (`cannotDeleteSlide`, one rule for the menu and the assistant), and the menu shows "Delete slide — Unlock first". Its place in the deck can change, and a copy can be made (the copy is unlocked): the assistant already reorders locked slides and copying changes nothing on the original. Deleting, pasting or duplicating objects on a locked slide (or one still being written) now says why nothing happened, instead of doing nothing silently.

**The plan's slide limit.** `GET /presentations/:id` sends `maxSlides`, the OWNER's limit (a collaborator works under it; a viewer gets none). The document store refuses any change that would take the deck past it, whatever part of the editor asks (New slide, duplicate, paste, a template layout, an assistant answer), and records nothing: the owner gets the upgrade window, a collaborator a message (they cannot change the owner's plan). The server refuses the same at save, but only when slides are ADDED past the limit: a deck over it after a plan change keeps every slide, can still be edited, and can be trimmed. (Before, every save of such a deck was refused.)

**Charts** (`packages/ui/src/charts.tsx` `drawableChart`). A pie or doughnut with one slice is drawn as a whole circle (two half arcs: an arc that ends where it starts draws nothing). A figure that is not a number counts as 0. A chart with nothing to draw (no items, no series, no figures, or a pie with no slice above zero) shows a dashed frame saying "No data to show" or "No figures above zero to show", never an empty or broken drawing.

**Tables.** Long words and addresses break inside their cell, so a table is never wider than its box. Its frame follows its rows, as in PowerPoint: after a change made in this editor leaves a table on the slide taller than its box (longer words, a row added, a bigger size, a narrower table), the box grows to the drawn table in the same undo step (`useTableFit` + `store.amend`), so one undo takes back both. The drawn table is measured rather than estimated, because the browser sizes columns by their words and no estimate matches it. Opening a deck, a collaborator's version, undo and redo never resize anything, and a box is never made smaller. When the table becomes taller than the slide, the person is told.

**Not done (accepted):** a table changed by the assistant on a slide that is not open is fitted only when it is next changed with that slide open (the fit measures the drawn table, which exists only for the open slide). The slide limit is checked against the plan as it was when the deck was opened; a plan change during the session takes effect on the next open (the server checks every save).

### 2.9 Diagnostics

- **Server:** one structured log line per failed request and per AI operation, with request id, operation, duration, category and job id. No document text, keys or emails. Built on the existing console logger; no new service.
- **Client:** the request id is shown as a short reference in error messages that matter.

## 3. Passes (in order of risk)

| Pass | Scope |
|---|---|
| 0 (done) | Body-limit bug on four upload routes plus a guard test |
| 1 (done) | Data safety: error model, timeouts, request ids, connectivity monitor and banner, reliable saving (IndexedDB local copy, honest statuses, retry rules, `saveNow` contract, close prompt, keep-both recovery), error boundaries |
| 2 (done) | AI operations: journal, ai-assist replay and recovery after refresh, stable ids on retry, client timeouts, orphan-reservation and stuck-picture sweepers, honest messages, answer bound to its deck, no overwriting of hand edits made during a request |
| 3 (done) | Files: shared size limits on the client, upload retry that keeps the file, dedupe by content hash, stuck video jobs, export retry and messages; plus create/duplicate replay and delete errors |
| 4 (done) | Editor edge cases: viewer UI, lock rules, slide cap with the upgrade prompt, pie with one slice, table overflow, one notification centre (replacing `flash` and `alert`) |
| 5 (done) | Tests: network-failure e2e (offline, slow, 429/500 injection, server down, refresh mid-AI), data-integrity tests |

Each pass ships with its tests, and is verified in a real browser with controlled network failures (Playwright offline mode, request abort, delayed responses, injected 429/500/503).

### Pass 1 verification (2026-12-03)

- **Unit tests:** `apps/editor/src/editor/reliability.test.ts` (18). It covers `recoverDocs` cases, that no status claims more than is true, the connection-monitor state machine with probes and backoff, and chunk-error detection.
- **API tests:** `presentations.test.ts` covers keepPrevious (version kept, restore-on-top, 429 + Retry-After). `app-body-limit.test.ts` covers the upload routes.
- **Real browser, against the running servers,** 17 checks, run 4 times in a row with all passing:
  1. normal save;
  2. offline: the IndexedDB draft has its base, the status and banner wording are right, it syncs when back, and the draft is cleared;
  3. proxy 502 plus failing `/health`: the "on our side" banner, "Sync pending", and a sync after "Try now" without a reload;
  4. Ctrl+S during an outage does not say "Version saved.";
  5. the tab is killed (renderer crash) with unsent edits: they are recovered on reopen;
  6. the tab is killed, another device saves, then the deck is reopened: the two are merged, the person is told, and the other copy is kept as a version.
- **Not driven in a browser yet:** the crash screen and the object placeholder (both unit-level only); a 401 mid-session; a 413 refusal with the upgrade window.
- **Harness note:** Playwright stops routing and emulating offline for a page while it closes, so a test that "closes the tab with unsent edits" sees the close-time save land. That is correct product behaviour. Tests of recovery kill the renderer instead (`Page.crash`, sent without awaiting: the call never answers).

### Pass 2 verification (2026-12-03)

- **API:** `assistant/operations.test.ts` (6). It covers replay (one run, one charge), stored errors, IN_PROGRESS / DUPLICATE_REQUEST / sender-only reads, the lost-request sweeper (refunds every part once, leaves slow requests alone), the stuck-picture sweeper (slot freed, same id can run again), and the running-rewrite lookup with the same key giving the same job.
- **Editor:**
  - `assist-apply.test.ts` (3 new): a slide or object changed meanwhile is kept, the rest applies, and the wording is right.
  - `reliability.test.ts` (2 new): stable ids, and `untilAnswered` resends only on no-answer or IN_PROGRESS.
- **Real browser, local servers, real Gemini for the charged case,** 10/10:
  1. an answer lost on the way back is recovered and shown;
  2. a request that never arrived is said plainly and its words go back in the box;
  3. the tab is killed while a real request runs. The server finishes it; on reopen the assistant opens and offers it. Apply puts the change in the saved deck; the same id again is a replay; credits were charged once.
- **Not driven in a browser:** the picture retry (no picture model on the local key), the rewrite resume dialog (API-tested only), "Dismiss" settlement (covered by the existing settlement tests), and the 25-minute expiry.

### Pass 3 verification (2026-12-03)

- **API:** `routes/files-reliability.test.ts` (7). It covers: the same bytes again return the first source (`reused`, 200), another person's identical file stays theirs, a deleted source is read again; two copies saved at the same moment end as one row; a picture read by AI is charged once, a copy still being read gets `IN_PROGRESS` and then the finished source; the Media library keeps one copy; create and duplicate with the same id give the same deck (`X-Replayed`), an id reused for another deck is refused, duplicate without a body still works; a video upload with the same key continues from the parts received, and a quiet upload of another file is replaced instead of blocking.
- **Editor:** `lib/source-upload.test.ts` (4): limits match the server (PDF 10 MB, Office 15 MB, text 1 MB, pictures 8 MB, recordings 200 MB), unknown types are left to the server, and the route follows the type and size.
- **Full suites:** API 1897 passed before the duplicate-without-body fix; the 2 tests that failed on it pass after the fix, and the one file that failed to load (a seed race between parallel workers) passes on rerun. Editor 868/868. Typecheck and lint clean; editor build OK.
- **Real browser, local servers,** 12/12:
  1. a 12 MB PDF is refused before anything is sent, with the server's limit;
  2. the answer to a document upload is lost: the browser asks again by itself, one chip, one server copy; the same file again stays one chip;
  3. a video upload loses its connection at part 2: "The connection dropped at 50%…"; pressing Add source again sends only the missing part;
  4. a JPG export with a picture that never answers finishes (about 30 s: both 15 s limits) with the picture left out;
  5. a server export failure shows "could not be made on our side" with a reference;
  6. Duplicate with the answer lost and a second click makes exactly one copy and opens it;
  7. a refused delete is said and the deck stays open; an allowed delete goes home; no page errors.
- **Not driven in a browser:** a real video that completes after a resume (the API test covers following a finished job; the browser test used random bytes, refused at the end as not a recording), the picture/recording `IN_PROGRESS` path (API-tested), and the new-deck replay from the Templates and Scratch pages (API-tested).

### Pass 4 verification (2026-12-03)

- **Editor:** `lib/notify.test.ts` (5): own timers (the old toast bug), one message with a count for repeats, errors stay longer, work in progress until its outcome, at most three. `editor/edges.test.ts` (7): a locked slide is never deleted but can be moved and copied; the last slide stays; object actions on a locked slide say why; the slide limit refuses adding (and records nothing) but keeps an over-limit deck editable; a viewer changes nothing and gets no lock messages; `store.amend` joins the undo step and never follows an undo.
- **UI package:** `chart-render.test.ts` (3 new): the one-slice pie and doughnut, the empty frames, figures that are not numbers.
- **API:** `routes/editor-edges.test.ts` (2): the limit is sent with the deck; adding past it is refused with `UPGRADE_REQUIRED`; a deck over it after a plan change can still be edited and trimmed; a collaborator gets the owner's limit and a viewer none.
- **Found while running every package's tests:** 30 tests of `packages/ui` had been failing since Pass 1 and the backgrounds commit (they called the drawing functions directly, and those now return the crash guard, or a background with its overlay layer). Passes 1 to 3 had run only the editor and API suites. The tests now read `ElementDrawing` (the unguarded drawing, exported for this) and the current background layers; all 177 pass. From now on every pass runs `pnpm test` for the whole repository.
- **Full repository (`pnpm test`):** ai 77, api-client 22, ui 177, editor 880, theme 1359, API 1916 of 1917. The one failure was an older test that saved a deck already over the Starter limit and expected a refusal; under the new rule that save is allowed, so the test now adds slides past the limit (refused). It passes, with the new API tests (17/17 in those two files).
- **Pass 3's browser checks again,** after moving messages to the notification centre: 12/12.
- **Real browser, local servers,** 19/19:
  1. Ctrl+S three times shows one "Version saved." with ×3; no `alert()` anywhere;
  2. a locked slide offers "Delete slide — Unlock first", and Delete on its objects says why while nothing is deleted;
  3. at the Pro limit (15), New slide opens the upgrade window, with no 16th slide and no failed save;
  4. moved to Starter (10) with 15 slides, renaming saves, deleting works, and adding is refused with the limit;
  5. a viewer sees no New slide, slide options or dragging, the menus hold Speaker notes only, and Ctrl+S does nothing; a collaborator can lock and save versions but is not offered Delete or Duplicate presentation;
  6. a one-slice pie is a whole circle, and an all-zero pie says so;
  7. a long cell grows the table box to exactly the drawn table, a long address stays inside the box width, and one undo takes back the words and the size;
  8. no page errors.


### Pass 5 verification (2026-12-03)

The throwaway browser scripts of Passes 1–4 are now permanent suites in `e2e/suites/` (run with `pnpm e2e <name>`), extended with what Pass 1 left undriven.

- **`127-reliability-saving`** (11, no AI): a normal save; offline (IndexedDB copy with its base, banner, sync, copy cleared); the server down (proxy 502 + failing `/health`, "Try now"); every answer 8 s late ("slow or unstable" banner, the edit still saved, the banner clears once answers are fast); a 429 with `Retry-After: 3` (the next try waits the 3 s); three 500s in a row (kept on the device, retried, nothing lost); the session ending (401: "Sign in to sync", synced on return to the tab); a 413 ("Not saved" with the reason, not retried on its own, "Try again" works); Ctrl+S during an outage; the tab killed with unsent edits (recovered); the tab killed while another device saves (merged, told, the other copy kept as a version).
- **`128-reliability-ai`** (4, one real AI call): an answer lost on the way back is read back by its id, not sent again; a message that never arrived is said plainly and put back in the box; **the page refreshed while a real request runs**: the server finishes it, the answer is offered (not applied unasked), applied it is saved, the same id again is a replay, and it was charged once.
- **`129-reliability-files`** (8, no AI) and **`130-reliability-editor-edges`** (8, no AI): Pass 3's and Pass 4's browser checks; the collaborator is now invited through the real invite and accept routes.
- **`131-reliability-chaos`** (3, no AI, seeded: `E2E_SEED=<n>` replays a run): 30 edits (title, notes on any slide, slides added and deleted at the end) while each save is, at random, let through, dropped before the server, done with the answer lost, refused with a 500 or a 429, or slowed, with offline spells. Afterwards the server holds exactly the expected deck (title, slide count, every slide's notes, no slide twice, the original slides in place), the page shows the same, and reopening finds nothing to recover and no copy left. Then two devices of one person edit different slides at once with failures on both: both edits are kept and both devices end on the same deck.
- **API: `routes/data-integrity.test.ts`** (4): eight saves racing on one revision (one wins, seven get 409, the stored deck is the winner's whole); 24 saves with stale, invalid and over-limit ones mixed in (each accepted save moves the revision by one, each refused one changes nothing: revision, versions, document); history (the generated version untouched by later saves, the latest version always there, version numbers unique, a restore adds one and changes none); credits (a retry and a burst of five copies of one request charged once, a failure refunded exactly, the ledger adds up to the balance, never below zero).
- **Bug found by `128`:** after a refresh, a request the server was still working on showed "Finishing your earlier request…" for ever. The re-check was keyed on the list of unfinished requests, and a check that found the same request still running left the list unchanged, so the timer never started again (Pass 2's test missed it: it waited for the server to finish before reopening). It now looks every 5 s for as long as anything is unfinished (`AiPanel.tsx`).
- **Runs:** 127 11/11, 128 4/4 (after the fix; 3/4 before it), 129 8/8, 130 8/8, 131 3/3 on six seeds (a random one, then 1, 2, 3, 42, 777). The API integrity tests passed 4 times in a row.
- **Full repository (`pnpm test`):** ui 177, ai 77, api-client 22, theme 1359, editor 880, API 1920 of 1921. The one failure was `sources/render.test.ts` "the time limit holds", which took 128 s instead of under 15 s. It drives a real headless Chromium, and in the full parallel run that Chromium is starved for time. Run on its own, the file passes 13/13 in 27 s. Pass 5 does not touch that area. Typecheck clean; lint 0 errors.
