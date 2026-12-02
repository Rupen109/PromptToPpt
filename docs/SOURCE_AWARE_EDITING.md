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

## 4. Known limits (stated, not hidden)

- **PDF.** Read as text by page; tables inside a PDF are not separated and charts are not recovered. "Add all tables" on a PDF says so and asks for the Excel, Word or PowerPoint original, or for the figures. Table detection from PDF layout and reading chart pictures with vision are the next slices; vision is charged per page, so it needs the owner's pricing decision first.
- **Scanned PDFs** are refused with a clear message; pictures of pages are read (charged).
- **Web pages** that draw charts with script: only what is in the page is read (see `AI_DATA_VISUALS.md`, headless browser proposal).
- **More than 8 columns** show the first 8 on the slide.
- **Scanned and picture pages are read by the picture reader:** printed values only; handwriting it cannot read is marked [unclear] and a number it cannot see is missing, never guessed.
- Search over sources is by words (full-text), not by meaning (see 3d).

## 5. Next slices

Nothing from the owner's list is left open. Candidates if usage shows a need:
1. Embedding search next to the full-text search, only if requests are found to miss on meaning rather than words.
2. Merge a table that continues over two PDF pages; tables of words only in PDFs; cells broken over two lines.
3. Background reading with real UPLOADED / PROCESSING states, if files much larger than today's 15 MB limit are ever accepted.
