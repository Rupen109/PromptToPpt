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

## 4. Known limits (stated, not hidden)

- **PDF.** Read as text by page; tables inside a PDF are not separated and charts are not recovered. "Add all tables" on a PDF says so and asks for the Excel, Word or PowerPoint original, or for the figures. Table detection from PDF layout and reading chart pictures with vision are the next slices; vision is charged per page, so it needs the owner's pricing decision first.
- **Scanned PDFs** are refused with a clear message; pictures of pages are read (charged).
- **Web pages** that draw charts with script: only what is in the page is read (see `AI_DATA_VISUALS.md`, headless browser proposal).
- **More than 8 columns** show the first 8 on the slide.
- The double-click guard is per server process. With several API servers a duplicate is still prevented by the deck being the progress (the second part adds only what is missing), but two truly simultaneous parts could both read the same "left" list; an advisory lock is the follow-up when the API runs on more than one machine.
- No semantic (embedding) search: sources are searched by words and tables, which is exact for figures.

## 5. Next slices (each independent)

1. A sources panel in Edit with AI: status chips (ready, reading, failed with the reason), reuse, detach from this deck (the file and other decks untouched).
2. PDF table extraction from layout (positioned text items) with confidence, so "all tables from this PDF" works; chart pictures through the vision reader as an explicit, charged choice.
3. "Update this chart from the original report": a selected chart is matched to the source table by its own labels and period, with the old and new values shown before applying.
4. Extraction states (reading, tables, ready) per source for large files, from the parse pool.
