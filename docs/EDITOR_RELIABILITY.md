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
| Notifications | 7 mechanisms: `flash()` (a timer bug cuts newer messages short), banner, upgrade modal, chat error, inline errors, `alert()`, `confirm()` | No deduplication and no shared style. |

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
| Upload sources (PDF, Office, image) | Synchronous; parsed in a worker; the row is written only when processing is done (never half-ready); magic-byte checks; admission gate | **(Fixed 2026-12-03)** Four upload routes were refused above 256 KB by the global body cap. The client allows 15 MB for a PDF while the server allows 10 MB. No dedupe (same file gives two rows). No retry button; no progress. |
| Video | Chunked, 3 retries per part | A dropped network leaves the job "uploading", blocking new videos for up to 2 h. No resume after refresh. |
| Media library | 8 MB, PNG/JPEG, 300 max | No client size check; no retry. |
| Pictures stored before a DB write that fails | — | Orphan files (small cost). |
| Export PPTX | Synchronous build per click | Can export an older server copy (see `saveNow`). Generic "Export failed". |
| Export PDF/PNG/HTML | In the browser | No timeout on image waits; generic error. |
| Create / duplicate deck | Quota lock; no idempotency | A double submit makes two decks; Duplicate has no busy guard. |
| Delete deck | Soft delete | No error handling in the editor menu (silent failure). |

### 1.6 Editor features

| Area | Gap |
|---|---|
| Viewers | The slide menu, drag, Lock, Delete presentation and Ctrl+S are offered; they do nothing or error silently. |
| Plan slide cap | Not enforced in the editor; the save then fails with a generic error instead of the upgrade prompt. |
| Charts | A pie with a single slice draws nothing. Empty series crashes the slide (white screen, see 1.3). |
| Tables | Long cells overflow the box. |
| Locks | Delete, move and duplicate ignore a slide's lock. |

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
| Page refreshed or crashed | On reopen the AI panel opens. Each entry is looked up. A finished answer is **offered** ("Apply it" / "Dismiss"), never applied unasked, for up to 25 minutes. A dismissed answer is settled by the server: changes not in the saved deck are refunded. |

**Hand edits made while a request ran are kept.** `applyAssistVerified(answer, { base })` leaves out any step that would rewrite a slide, or change an object, the person changed since the request was sent. The check reports `changed_meanwhile`, and the chat says "You changed slide 2 while I was working on it, so I kept your version." The server's settlement refunds that part.

**One id per action** (`apps/editor/src/lib/stable-key.ts`): pictures, rewrites, remixes and new decks keep their id while the inputs are the same. "Try again" after a lost answer gets the first result back (the server is idempotent by that id). A failure the server refunded runs again under the same id. New inputs, or a finished action, get a new id. The create page keeps its key across a refresh (sessionStorage). `untilAnswered` resends the same id, with growing waits, while there is no answer or the server says `IN_PROGRESS`.

**A rewrite still running after a refresh** is found (`GET /presentations/:id/rewrite`), and its progress dialog opens again. Nothing new is started.

### 2.7 Diagnostics

- **Server:** one structured log line per failed request and per AI operation, with request id, operation, duration, category and job id. No document text, keys or emails. Built on the existing console logger; no new service.
- **Client:** the request id is shown as a short reference in error messages that matter.

## 3. Passes (in order of risk)

| Pass | Scope |
|---|---|
| 0 (done) | Body-limit bug on four upload routes plus a guard test |
| 1 (done) | Data safety: error model, timeouts, request ids, connectivity monitor and banner, reliable saving (IndexedDB local copy, honest statuses, retry rules, `saveNow` contract, close prompt, keep-both recovery), error boundaries |
| 2 (done) | AI operations: journal, ai-assist replay and recovery after refresh, stable ids on retry, client timeouts, orphan-reservation and stuck-picture sweepers, honest messages, answer bound to its deck, no overwriting of hand edits made during a request |
| 3 | Files: shared size limits on the client, upload retry that keeps the file, dedupe by content hash, stuck video jobs, export retry and messages |
| 4 | Editor edge cases: viewer UI, lock rules, slide cap with the upgrade prompt, pie with one slice, table overflow, one notification centre (replacing `flash` and `alert`) |
| 5 | Tests: network-failure e2e (offline, slow, 429/500 injection, server down, refresh mid-AI), data-integrity tests |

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
