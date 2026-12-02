# Source-aware Edit with AI: assessment, what is built, what is next (2026-12-02)

The owner's brief asks for sources that stay with a presentation, exact figures from them, charts and tables from them, and big extractions done in parts. This page records what SlidesDone already had, what was missing, what was built in this pass, and what is honestly still open.

## 1. What already existed (reused, not rebuilt)

| Brief | Already in the code |
|---|---|
| Source registry per user | `source_document` (id, user, type, title, url, status ready/failed, error, tables_version), `source_chunk` (text with locators "p. 4", "part 3"), `source_table` (rows and columns of every table found). Ownership is checked on every read (`loadSources`, `sourceTables` filter by user). |
| Sources stay with the deck | `Presentation.sources` cites source ids. A source attached in the chat is added to the deck (`C.addSources`), so it is there after a refresh. |
| Processing pipeline | `sources/extract.ts` and friends: PDF text by page, Word, Excel and CSV (sheet blocks), PowerPoint (text, tables, native chart figures), e-mail, web pages (readable text plus tables), YouTube and recordings (transcripts), pictures (vision reader, charged). Heavy parsing runs in worker threads (`parse-pool.ts`) with size, page and zip-bomb limits. |
| Safe web reading | `safe-fetch.ts` / `ssrf.ts` (private addresses blocked), the page text is stored at attach time, so the source is a snapshot. |
| Exact data | Source tables keep the cells as written (`DataTable`), figures are parsed by one rule (`parseFigure`), every figure written in prose is checked against its passage, datasets carry `sources` (id and place). |
| Charts and tables | The `visual` capability (find, choose, build by code) makes native, editable chart and table elements; the editor's own pipeline validates and applies them. |
| Prompt-injection safety | Source text is wrapped as data (`neutralise`), models only choose names and copy figures; code checks every figure. |

## 2. What was missing

1. A later message did not know which sources the chat was about (fixed earlier today: `assistant/context.ts`, see `AI_EDIT_CONTEXT.md`).
2. No way to say "add ALL the charts and tables of this source": a request made one chart; there was no inventory, no parts, no continuation button, no progress.
3. PDF tables and charts: a PDF is read as page text only. Its tables are not separated, a scanned PDF is refused.
4. A source panel inside Edit with AI (status chips, reuse, detach) beyond the one line "Using N sources".
5. Semantic search (embeddings). Retrieval is by words and by tables.

## 3. Built in this pass: every chart and table of a source, in parts

**Structure** (`services/api/src/assistant/capabilities/extract-all.ts`).
- **Inventory.** The source's own tables from `source_table`, in the source's order. A native chart (PowerPoint or Word chart figures) is a chart; a table of figures is a chart with its exact table; a table of words is a table. Asking only for charts leaves out tables of words (counted and said); asking only for tables leaves out native charts.
- **Progress is the deck.** A table is done when a dataset in the deck cites its source and its place. There is no second job record that can drift. Refresh, a second tab, a failed request: nothing to recover. An item counts only when its slide is in the saved deck. An item the person deleted stays done (it was added once).
- **Parts.** An answer may add at most 5 slides (`MAX_ADDED_SLIDES`, shared with `compileAssist`). A part is the next items that fit in 5 slides in the source's order; an item is never split across parts. One part is one ordinary, validated deck change with one undo step.
- **Exact.** Built by code from the source's cells. No model call, no re-wording, no rounding. A table of more than 16 rows is split over slides with the header repeated and "(1 of 3)" in the title, every row in order. More than 8 columns: the slide shows 8 and says so; the dataset keeps all (up to 24).
- **Provenance.** Each slide's dataset records the source id and the place (sheet, slide, table), and a note with the URL or file. The original source tables are never changed.
- **The button.** The answer carries `continuation` (progress, label "Part 2 – Add more charts & tables"). The click sends a structured `confirm: { kind: 'proceed', tasks: [visual all sourceId] }`, the same confirmation path other plans use, so the next part is never guessed from words and no model call is made to understand it. A repeated click re-reads what is left and adds only that; while a part is being added, a second request for the same deck is answered "still being added" (`EXTRACTING` guard in the route).
- **Ambiguity.** Two sources with tables and none attached to this message: it asks which, with a button per source. Never mixes sources, never picks silently.
- **The end.** The last part shows the final totals and "All charts and tables have been added successfully."; no button.

**UI** (`AiPanel.tsx`): a progress box in the chat (done of total, charts and tables, left, a bar) and the part button on the last message.

**Tests.** `extract-all.test.ts` (inventory, parts, exactness, ordering, double click, ambiguity), `extract-all-route.test.ts` (the real route and database: part 1, part 2, a click after the end, another person's source never read), `context.test.ts`.
**Real run.** A 12-sheet workbook attached in the real editor, "add all the charts and tables from the attached excel file", then the part button until done.

## 3b. Built in the second pass (2026-12-02)

- **Sources panel in Edit with AI** (`apps/editor/.../DeckSources.tsx`, `GET /presentations/:id/sources`, `sources/registry.ts`). Every source the deck cites: its kind, title, status (Ready, Couldn't be read with the reason, No longer exists), what can be taken from it ("2 tables found, 1 part of text"; a PDF with none says charts drawn as pictures are not read), and the slides already made from it. "Add another source" opens the attach dialog. "Detach" takes the source off THIS deck only (the file, its extracted content and other decks stay; slide citations stay as history). Another person's source id, or a deleted one, shows as "No longer exists" and never reveals anything.
- **PDF tables of figures** (`sources/pdf-tables.ts`, called by `fromPdf`). Read from where the words sit on each page: lines split into cells by gaps, columns that line up (left or right edges), cells mostly short and numeric, at least a header and two rows. Every cell is the text as printed; a header row is used when the first line is words over figures, otherwise the columns are named "Column 1…". Deliberately conservative: two-column prose, captions and tables made only of words are NOT taken (a wrong table is worse than a missing one). Checked on a real reportlab PDF (two figure tables found, a word table skipped) and in the editor ("add all the charts and tables from the attached pdf": 2 of 2 added, exact figures). Applies to PDFs added from now on (the original file is not kept, so an older PDF source cannot be re-read).
- **Update a chart from the report shows what changed.** The existing chart-update path (select the chart, "update it from the report") now lists, by code, the figures that changed (old → new), items added or removed and a changed unit, or says every figure already matches (`changeReport`).

## 3c. Built in the third pass (2026-12-02): charts drawn as pictures inside a PDF

The decision was made WITHOUT keeping originals: the server still discards uploaded files (the privacy promise stays true) and the page is drawn by the person's own browser.
- **Flow.** In the sources panel a PDF source has "Read charts on PDF pages…". The person chooses the same PDF again and names up to 5 pages. The browser (pdf.js, loaded only then, `apps/editor/src/lib/pdf-pages.ts`) draws each page as a PNG and sends the picture, the page's text and the file's page count to `POST /sources/:id/page-picture`. The file never leaves the computer.
- **Same document check** (`sources/pdf-page.ts`): the page count must cover the pages the source has, and the page text must share at least half its words with the text kept for that page. A different file is refused before anything is read or charged.
- **Reading.** The existing picture reader (printed values only, never estimated; a number it cannot see stays missing). One picture's price per page that has something; a page with nothing is not charged. Daily picture limit and rate limit are shared with picture sources.
- **Result.** The tables are added to THIS source as "p. N (chart picture)" or "p. N (picture)", replacing an earlier reading of that page; the source's text and other tables are never changed. They are then ordinary source tables: "add all the charts and tables" and "chart the revenue on page 9" use them, and a chart picture counts as a chart.
- **Tests.** `pdf-page.test.ts`, `pdf-page-picture.test.ts` (charged once, replaced not doubled, text untouched, a different file refused free, someone else's source 404, a blank page free). **Real run:** a reportlab PDF with a bar chart (values printed on the bars) read in the editor: the table `2023 120.5, 2024 150, 2025 171.25` came back exactly, 4 credits.

## 3d. Built in the fourth pass (2026-12-02): the remaining items

- **Scanned PDFs.** An upload that has no text at all is now answered `SCANNED_PDF` (before, the sentence never reached the person). The editor counts the pages in the browser, makes an EMPTY free source (`POST /sources/pdf-scanned`) and opens the page reader with the file already chosen. Each page read gives the page's text, kept as "p. N (picture)", and its tables. A page that already has text keeps it untouched. Checked in the editor with an image-only PDF: page 1 gave its text, page 2 its text and a table, 4 credits each. Sources made this way and never read stay as empty sources the person can delete.
- **Partly read.** `source_document.pages_total / pages_read / truncated` (migration 0060). The panel says "Partly read" when pages of a PDF gave no text and have not been read as pictures (it lists them, and the button pre-fills them), or when the text was cut at the size limit. This is the spec's PARTIALLY_READY. READY and FAILED were already there; UPLOADED and PROCESSING are the moments the upload request is in flight (a file is read within the request, in seconds; a half-read source cannot be used, so there is no background state to show).
- **Retrieval for large documents** (`sources/search.ts`). The loaded text of a source is capped (about 40,000 characters), so a figure deep in a 100-page report was invisible to the prose stages. The pieces that match a request are now searched in the database: full-text search (`source_chunk.tsv`, GIN index, the 'simple' configuration so every language and exact spelling matches), ranked, at most 10 added to the passages. Only the person's own sources; pieces already inside a loaded passage are not repeated. This is lexical, not embedding-based, on purpose: for figures and names exact matching is what is wanted, it needs no extra service or per-call cost, and it works in every language the product offers. Embeddings would add cost and approximation where fidelity matters most; revisit only if requests are found to miss on meaning rather than words.
- **Which table is this chart from?** (`rankForChart`). When a chart is updated "from the report" without naming the table, the candidates are ranked by what they share with the chart (its items, its series names, its title); a table that shares nothing is not offered when another does; two sources matching equally well are asked about ("matches more than one source: A and B. Which one?"). Before, the choosing call saw every table.
- **Several API servers.** The one-part-at-a-time guard is now a database row (`extraction_lock`, taken over after 2 minutes if its holder crashed), not process memory.
- **A figure label made of the passage's own word family** ("Client borrowing" for "clients have borrowed") is accepted by the reading check. This had made "chart the MTF book and borrowing" fail on a first try about half the time; it now worked 2 of 2 on the paid model.

## 3e. Closing the gaps: versions, browser rendering, and the ten scenarios (2026-12-02, fifth pass)

### Phase 1: source versions and web page re-fetching
- **Schema (migration 0061).** `source_document` gains `version`, `root_id` (the family: the first version's id), `previous_id`, `content_hash`, `retrieved_at`, `last_accessed_at`, `last_checked_at`, `change_summary`. Existing rows became version 1 of their own family.
- **Rule: a version is a new row; a row is never changed after it is made.** Replacing a file (`POST /sources/:id/replace`, same kind of file) or fetching a page again (`POST /sources/:id/refetch`) stores the NEXT version. The same content (a fingerprint of the normalised text and tables, not the file name) is not a new version: nothing is stored and the person is told. The version a deck was built from is always still there with its own text, tables and date.
- **The deck keeps citing the version it used** until the person presses "Use version N for this deck" (the citation is replaced in place; slides and datasets keep citing the version they were made from, so provenance never changes retroactively). Nothing is silently replaced.
- **Comparison** (`sources/versions.ts`, `GET /sources/:id/diff`): paragraphs added, modified (60% word similarity) and removed; tables matched by title (else by columns), compared cell by cell on the first column (rows added/removed, cells changed with before/after examples). The editor shows it in a dialog ("See what changed").
- **The assistant can tell the two apart.** The source brief says which version the deck uses and that a newer one exists with what changed (`describeChange`); the rule tells it to use only the listed version, never mix the two, and to point the person to the button when they want the newer figures. `last_accessed_at` is written at most once an hour per source.
- **Modules.** `sources/versions.ts` (comparison, saving a version, newer versions, access time), `sources/hash.ts`, routes in `routes/sources.ts`, `DeckSources.tsx` and `VersionDiffDialog.tsx`.

### Phase 2: pages that draw their content with script (a headless browser)
- **`sources/render.ts`** renders a page in headless Chromium (playwright-core) as a fallback and on request ("The page draws its charts or tables with script" in the Website link tab; "Read charts drawn by script (browser)" in the sources panel; automatically once when a plain fetch finds nothing readable). The result is stored as a new VERSION (`read_mode = 'browser'`, `limitations` listed; migration 0062); the page as first fetched stays.
- **What it reads.** The page's text and tables AFTER its script ran (the same reader as a plain fetch); the exact data objects of Chart.js, ECharts, Highcharts and Plotly charts; SVG shapes that name their values ("2024: 150"); JSON the page fetched to draw its charts (`sources/chart-data.ts`: rows of objects, pairs, {labels, datasets}); content that appears on scrolling (up to 8 steps) and after loading settles.
- **What it will not do.** A chart drawn on a canvas that exposes no data gives NO values: the answer lists "N charts are drawn on a canvas that does not expose its data" (nothing is estimated from the picture), and so do SVG graphics that name no values, refused requests and the time limit. The assistant is told these limits and must not give a value for them.
- **Safety.** The browser never touches the network: every request is answered by our own safe fetcher (private and metadata addresses refused at the connected address, redirects re-checked) and started with a dead proxy as a second wall; service workers, downloads, popups, permissions, WebSockets, images, media and fonts are off; 25 s per page, 80 requests, 12 MB total, 3 MB per resource; one render at a time with a short queue then "busy"; a throw-away context per render; the browser is closed after a minute idle. Limits per person: 4 per minute, 30 per day.
- **Real-site proof.** The page that started this work (stockcircle.com Zomato total revenue), read with the real fetcher: the quarterly series (26 rows, latest 241,380,000,000 for 2026-09-30) and the annual series (7 rows) came out of the page's own data requests, the three canvas charts were reported as unreadable. Added to a deck with "add all the charts from the attached source": two charts with the source's own figures (the chart shows the latest 24 of 26 quarters; the table keeps all).

### Phase 3: the ten scenarios, executed
| # | Scenario | How it is tested | Result |
|---|---|---|---|
| 1 | Large PDF: 150 pages, 40 charts, 25 tables | `source-intelligence.test.ts` on a generated real PDF with a ground-truth file (`sources/fixtures/large-report.pdf`, `scripts/make-large-pdf.py`) | read in about 0.3 s; 150 of 150 pages; **all 25 tables equal the ground truth cell for cell**; the 40 chart pages named exactly (registry `chartPages`); a fact on page 140 found by search. The 40 vector charts are NOT read automatically: they are pictures, read on request (one picture's price each, up to 60 pages per run from the panel). |
| 2 | Compare two reports | test with two real CSV files + a real run with the AI | each series from its own file, values exact, both sources cited; "make a chart of the revenue" with two reports charted both, labelled (never one silently) |
| 3 | Website pricing extraction and update | pricing page served through the real reader | table added exactly; after the page changed, the deck (still on version 1) gets nothing new; after "use version 2" the 350 is added citing version 2 |
| 4 | Version replacement and historical retrieval | `versions.test.ts`, `source-versions.test.ts` | version 1 keeps its words after version 2 exists; both loadable by id |
| 5 | Website change detection | same | unchanged = no version; changed = version 2 with the exact cell change (300 → 350) |
| 6 | JavaScript-rendered chart extraction | `render.test.ts` (12 tests, real Chromium, real Chart.js and ECharts), `source-render.test.ts`, real run on stockcircle.com | exact data; canvas limit reported; hostile page refused (every private request blocked); request, time and queue limits hold |
| 7 | Verbatim text of a PDF page | new family `source_text` (`capabilities/source-text.ts`, by code, no model) | page 12 added word for word with its place; a missing page is said; long pages continue by button; via the real model: "add the exact text of page 12 of the pdf" gave a slide whose text contains the file's paragraph exactly |
| 8 | Source ambiguity across request types | tests | "add all" (asks which source), "exact text of page N" in two sources (asks), update a chart from the report (ranks by items/series, asks when two sources match equally), a chart chosen from one of two sources holding the same figure (asks) |
| 9 | Batch continuation after failures and refresh | `e2e/source-intelligence-large.mjs` in a real browser, plus route tests | 25 tables in 5 parts with a page refresh after part 1: the button came back, each click saved exactly 5 slides, no duplicates; a part asked twice before it is saved gives the same items; a held lock refuses a second click; a crashed holder is taken over |
| 10 | Duplicate prevention and accurate progress | same | counts 5/10/15/20/25 of 25 matched the saved deck after every click; two simultaneous clicks produce one part |

**Bugs the real runs found and fixed:** the saved conversation dropped the Part button (a refresh lost it); a deck passing the plan's slide limit (Pro: 15 slides) showed slides in the editor that the server refused to save, so progress looked ahead of the deck: parts and text now stop at the plan limit and say so; the source brief made the model name the first source on its own; the caption regular expression of the chart-page finder was broken by a template-string escape; a constant-number column ("revision 1") was taken as a chart series.

## 4. Known limits (stated, not hidden)

- **PDF tables** are read from the layout and only tables of FIGURES are taken (a wrong table is worse than a missing one). Tables of words only, a table that continues over two pages, cells broken over two lines and merged cells are not. PDFs added before 2026-12-02 were not re-read for tables (the original file is not kept: replace the file with a new version to re-read it).
- **Charts inside a PDF** are pictures: they are read on request, page by page, in the browser, by the picture reader (printed values only, never estimated, charged per page that has something). A chart with no printed values gives no figures. The panel lists the pages whose caption names a figure (up to 60 per run).
- **Scanned PDFs** are read the same way (their text and tables come from the picture reader). Handwriting it cannot read is marked [unclear]; a number it cannot see is missing.
- **Web pages drawn by script:** the browser reads the DOM after the script ran, the data the page fetched, and chart-library data (Chart.js, ECharts, Highcharts, Plotly) and SVG shapes that name their values. A canvas chart that exposes no data, an SVG that names no values, and anything past the time, request or size limits give no values and are listed as limitations. Apex Charts, Google Charts and custom canvas renderers are not read. Pages behind a login or that block automated browsers are refused plainly.
- **A chart shows at most 24 items** (the latest 24 when the items are dates) and a table slide 16 rows and 8 columns: a table over 16 rows is split over slides with the header repeated; one over 8 columns shows the first 8 (said) and the saved data keeps up to 24.
- **Versions.** A file can only be replaced by the same kind of file; images and recordings are not versioned (they are charged readings). Comparison is by paragraphs and table cells, not by layout.
- **Plan limits apply to parts:** an "add all" or "add the page" part stops at the plan's slide limit per deck (Pro 15, Gold 25, Premium 60) and says so.
- **Search over sources** is by words (full-text), not by meaning (see 3d).
- **The assistant picks the source for general requests** from the source list; it is asked about only in the cases listed in the scenario table (§3e, #8).

## 4b. Production dependencies and infrastructure

- **Page reader container (2026-12-03).** Chromium is in the API image (`apk add chromium` + fonts for Latin, Indian scripts, CJK and emoji). It runs ONLY in its own container `renderer` (`node dist/render-server.js`, port 4200, not published, 768 MB limit, read-only files, no capabilities, no new privileges, 256 processes): a heavy or hostile page can at worst restart that container, never the API. The API calls it at `RENDER_URL=http://renderer:4200` with `RENDER_TOKEN` (made once on the server by `infra/compose/render-env.sh`, root only). When the reader is stopped or busy, the person is told to add a screenshot of the chart as a picture instead. In development (no `RENDER_URL`) the page is rendered in the API process with Playwright's own Chromium.
- **Chart pictures.** A chart drawn on a canvas that exposes no data is photographed by the reader (up to 4 per page) and read by the picture reader: printed values only, never estimated; 4 credits per chart that gave values, nothing for one that gave none; within the daily picture limit; without credits the chart stays listed as not read, with the reason.
- **Migrations 0060 to 0062** (see the commits): lock table, coverage columns, full-text index on `source_chunk`, versions, read mode and limitations. The full-text column is a generated `tsvector` with a GIN index: it needs a Postgres with `to_tsvector` (any).
- **Dev dependencies** `chart.js` and `echarts` (test fixtures only); `pdfjs-dist` is now also in the editor bundle, loaded only when a PDF page is read as a picture.
- **No new service, queue or storage.** Uploaded files are still not kept.

## 5. Next slices

Nothing from the owner's list is left open. Candidates if usage shows a need:
1. Embedding search next to the full-text search, only if requests are found to miss on meaning rather than words.
2. Merge a table that continues over two PDF pages; tables of words only in PDFs; cells broken over two lines.
3. Background reading with real UPLOADED / PROCESSING states, if files much larger than today's 15 MB limit are ever accepted.
