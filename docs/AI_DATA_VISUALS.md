# AI charts, tables and dashboards from data — plan (2026-11-30, APPROVED by the owner the same day)

Goal: in Edit with AI, a person describes a chart, table, KPI cards or a dashboard. SlidesDone finds the real figures in their message, their slides, their files or a web page. It turns those figures into one checked dataset and builds **editable** charts and tables from it. If a figure is not in the sources, the AI does not make it up. It says what is missing.

## 1. What exists today (checked in code)

| Area | Today | Gap |
|---|---|---|
| Chart object | bar, line, area, scatter, pie, doughnut; up to 6 series × 24 labels; stacked / percent bars; colours, legend, figures, trend line | no horizontal bars, no negative values (axis starts at 0), no 3D, no source note |
| Chart drawing | our own SVG (no chart library) | — |
| PowerPoint export | **native editable charts** with their data workbook; native tables | the library can also write real 3D column charts (`bar3D`, rotation, perspective); we never use it |
| Table object | header + up to 20 rows × 8 columns, fills, highlights, merges, alignment | no column widths |
| Edit with AI | `add_chart` exists, but only with figures typed in the message; chart_from_table; many chart/table edits | **no add-table**, no KPI cards, no dashboard; the AI step that plans object changes never sees file, page or slide data |
| Files | PDF, Word, PowerPoint, Excel, CSV, e-mail, web page, Google file, image, audio/video, Wikipedia, web search (Gold) | every reader flattens to text: spreadsheet rows become "a \| b \| c" lines, PDF/web tables are lost, PowerPoint tables/charts are not read; files are not kept, only text |
| Figures guard | every number in a new chart must appear in the message or the sources | works on text only: no units, periods or source per value |
| Citations | the deck stores sources per slide | never shown on the slide or in exports |

## 2. The structure (one idea: **dataset first, pictures second**)

```
message / slides / files / web page
        │  (1) READ: code where the structure is known, the model only for prose — every model number checked against its page
        ▼
  DATASETS  (columns with type + unit + period, rows, where each came from: file · sheet · page · slide · URL)
        │  (2) SELECT: the model picks WHICH dataset, columns, rows, top-N, sum/average — code runs that query (the model never types the figures)
        ▼
  ONE CHECKED DATASET  → (3) VALIDATE in code: missing measure, mixed units/currencies/periods, duplicates, conflicts between sources
        │
        ├── chart(s)   (4) chart type: the person's choice if the data allows it, else a code rule (time→line, share of 100%→doughnut, …)
        ├── table      (same dataset ⇒ chart and table can never disagree)
        ├── KPI cards  (figures taken from the dataset: latest, change %, highest)
        └── source note "Source: Annual Report 2025, p. 18" (a normal text box grouped with the chart, so it stays editable and exports everywhere)
        │  (5) PLACE: a code layout engine; if it does not fit readably, it goes on a NEW slide after the current one, in the deck's design
        ▼
  editor applies everything as ONE undo step; the existing verifier checks the saved deck holds exactly the dataset's figures
```

Why this shape:
- **Accuracy.** Spreadsheets, Word tables, PowerPoint tables and charts, and web-page tables are read by code exactly. The model chooses; code calculates. Only PDFs and prose need the model to read figures. Each figure it reads must quote its page, and code checks that the number really is on that page.
- **One dataset, many visuals.** Every element made from one request is built from the same dataset. The dataset is stored in the deck with its sources, so "add a table of the same figures" later reuses it.
- **Honest gaps.** Code compares what the person asked for with what the dataset has. "Profit" with only revenue in the files gives the answer "the reports have revenue but no profit — send profit figures, or shall I chart revenue instead?" No chart is made in that case.
- **No patch work.** This adds new stages (read → select → validate → place) inside the existing assistant, built the same way as today's capabilities: a family, scenarios, a verifier and one undo step. Nothing is keyed on words.

## 3. Genuine 3D

- **What we do:** real 3D column charts, with categories across, series in depth and values up.
- **In the editor:** we draw 3D geometry projected through a camera (rotation and perspective). The view can be turned with a drag.
- **In PowerPoint:** the export is PowerPoint's own 3D chart, which stays editable and can be rotated there. PNG and PDF exports are pictures of the same view.
- **Proof:** the export is opened in real PowerPoint before I call it done.
- **Scope:** 3D column and 3D pie only, because those are the types PowerPoint and our renderer can both draw faithfully. No 3D line or area (they are hard to read). No new library: three.js could not export to PowerPoint.
- **Readability:** 3D always shows the figures on the bars. When the data has more than 6 categories × 4 series, the answer explains that 3D would be unreadable and offers 2D grouped bars.

## 4. Stages (each one built, tested and shown before the next)

| # | Stage | Contents | Proof |
|---|---|---|---|
| D1 | Data model | `datasets` in the deck (columns, units, periods, sources per row); chart/table link `datasetId`; horizontal bars; negative values; table column widths (screen + PowerPoint) | schema + renderer + PowerPoint tests; real PowerPoint opens it |
| D2 | Structured reading | Excel/CSV sheets, Word tables, PowerPoint tables + native charts (reusing the design importer's reader), web-page `<table>`s, image tables → stored tables; existing sources rebuilt from their text | reader tests on real files (multi-sheet, merged headers, %/currency, dates) |
| D3 | "Visualise" capability | new assistant family: request → find datasets (message, slides, selected object, files, links) → select → validate → honest gaps; `add_table` op; chart-type rule | scenarios 1, 3, 5, 7, 10, 12 with the mock model |
| D4 | Layout + dashboard | placement engine (chart+table side by side / stacked, KPI row + chart, 2 charts); new slide when it does not fit; KPI cards; source notes; one undo | scenarios 9 + screenshots in every aspect ratio |
| D5 | PDF / prose / several sources | model reading with page quotes checked by code; matching companies/periods across reports; unit/currency normalisation; conflicts asked, never silently picked | scenarios 2, 8 on real annual-report PDFs |
| D6 | 3D | §3 | scenario 6; real PowerPoint |
| D7 | Ask mode | "which chart fits this data?" answered from the dataset, no change; Ask can attach a file | scenario 11 |
| D8 | Real model | the 12 scenarios as a real-model e2e suite + browser run | run once with your OK (costs credits / key quota) |

Website data (scenario 4) is covered by D2 (web tables) and D5 (web prose). It uses the existing safe page reader, so blocked or paywalled pages get a plain message and are never bypassed. Web *search* stays Gold-only at its current price.

## 5. Not doing (and why)
- **Radar, waterfall, treemap, histogram and combination charts.** The screen and PowerPoint cannot yet both draw them faithfully. Each one is its own small job later, if you want it.
- **A slide "dashboard" layout inside every template.** Dashboards are placed objects on a slide, so they work with all 167 templates without changing them.
- **Live link between chart and table after creation.** Editing one does not change the other. Both keep the dataset link, so "update the table from the chart" can be added later.

## 6. Owner decisions (2026-11-30)

Answered: **build now** (behind a flag), **credits as proposed**, **3D column + pie on every plan with Edit with AI**, **source note on by default**.

The questions as asked:
1. **Credits.** Proposed:
   - A visual made from typed or slide figures costs one Edit with AI message, as today.
   - Reading figures from a PDF or prose adds one write unit (one extra model call).
   - Each new slide costs a write unit, as today.
2. **3D scope.** 3D column and pie as in §3, on every plan that has Edit with AI?
3. **Source note on the slide.** On by default when the figures come from a file or page (removable), or off by default?
4. **Timing vs the 1 December launch.** This is a large build (D1–D8). I suggest building it after launch, stage by stage, behind a flag, and not touching what goes live.

## 7. Build status

**D1 data model: done 2026-11-30.**

What was built:
- `Presentation.datasets` (`datasetSchema`, packages/validation presentation.ts). It holds typed columns with units, rows where a missing figure is `null` (never 0), a period, its origin, sources and per-row sources, and estimated cells with the method used.
- `datasetId` on charts and tables.
- Charts:
  - `horizontal` (sideways bars) on screen, in PowerPoint (`barDir=bar`, categories reversed so the first item is at the top), in the chart dialog ("Sideways bars") and in PowerPoint import.
  - Negative figures: bars hang below a labelled zero line, and the figures stay clear of the item names.
  - Round axis steps (`valueScale`), which every chart on screen now uses.
- Tables: `columnWidths` on screen (colgroup) and in PowerPoint (`colW`).

Rules:
- Sideways bars carry no trend line, because PowerPoint cannot combine a line with sideways bars.
- A scatter with a negative figure is no longer cut off at 0 in PowerPoint.

Proof:
- Unit tests: renderer, helpers, editor commands, PowerPoint XML, import round-trip, schema.
- Browser suite 91: 9/9, including sideways bars.
- Real PowerPoint opened the export without repair.

Not proven: the sideways look *inside* PowerPoint. The scripting interface cannot export a picture, and Quick Look draws charts wrongly. Open one exported chart by hand once.

**D2 structured reading: done 2026-11-30.**

How tables are read and kept:
- Every reader now also returns its **tables as rows and columns** (`services/api/src/sources/tables.ts`, pure, runs in the file worker).
  - Excel: each block on a sheet, split at empty rows or row-number gaps, with the sheet's own row numbers; a title line above a block is not taken as its header.
  - CSV.
  - Word tables, located by section.
  - PowerPoint tables, plus the figures cached inside native charts; a missing point stays empty.
  - Web-page tables from the main content only, so menus and adverts are left out; a merged header is named across its columns; a table without a caption is named by the heading above it.
  - Tables a picture shows (the picture reader's "a | b" lines).
- They are stored in `source_table` (migration 0056), with each column's kind and unit worked out by `profileColumns` (packages/validation `figures.ts`).

Figure reading (`parseFigure`):
- Reads plain figures, currencies, percentages, accounting negatives and units.
- Never scales a value, and never guesses: "12,5", "40-50" and "about 40" are not figures.
- A gap stays `null`.
- One word in a figure column makes the column text.

Older sources:
- Spreadsheets, Word files and pictures are rebuilt from their kept text on first use, once (`tables_version`).
- That is exact for a sheet holding one table; two blocks on one sheet come back joined.
- Older web pages and PowerPoints cannot be rebuilt. Adding them again reads their tables.

Other changes:
- Landing-page attachments keep their tables through sign-up (migration 0057).
- `GET /sources/:id/tables` returns a source's tables.
- PowerPoint zip-bomb caps: slides and notes keep their own cap; charts and links are counted apart.
- The drizzle snapshot was stale (hand-written earlier migrations); it is now in sync, so `db:generate` produces only real changes.

Proof:
- `tables.test.ts`: 13 tests, plus every source reader test (188).
- All API tests: 1,720.
- Live server: a real xlsx (2 blocks), a CSV, and a real Wikipedia page (11 tables, revenue read as figures in "USD M").

Not covered:
- PDF tables (D5).
- E-mail tables.
- ~~Reading a picture live~~: done the same day, see below.

**D2 follow-up, live picture reading with the real AI and credits: done 2026-11-30.**

What changed:
- The picture reader now also writes a chart's **printed** values as a table: the item column, then one column per series. Values are never estimated from bar heights, and no table is written when no values are printed.

Proof (browser suite 34, real Gemini, 13/13):
- A table picture is stored as a table with exact cells (Region / Units / Revenue (Cr)), column kinds and the "Cr" unit, with 4 credits charged.
- A chart picture becomes Q1 12, Q2 18, Q3 27, Q4 31 (first column dates, the rest figures), with 4 credits charged.
- A blank JPG or PNG is kept as a picture to show, with nothing invented about it.
- A blank WebP is refused and refunded.

Suite fixes:
- It was out of date (credit wording folded away; blank PNG now kept).
- It now waits out the 8-pictures-a-minute limit.
- Its uploads wait up to 2 minutes: one AI read took 37 s. The app itself has no time limit on uploads, so a person just waits.

**D3 + D4 core: done 2026-11-30, after the owner's real chat failed.**

What went wrong (deck `0fAPt861u_hyIW4YkDOSp`):
1. "add the exact chart and table after slide 8, here is the data <v3cars link>": the page reader kept only Readability's "article", a 600-character intro, and the sales table sat outside it. The slide writer then invented figures; the figure guard rightly refused them, so the person got a dead end.
2. The same request with the link attached: no task type covered "chart/table from data", so the model chatted and claimed "I cannot access external websites" (false).

Built:
- **Page reader**: tables come from the whole page minus menus, header, footer and side bars. A spanning title row names the table, and link menus are skipped. Each table is also added to the page text (`table N`), so writers and the figure check see it. Linked pages put tables first within their cap.
- **`data` slide type** (`packages/theme` content.ts `dataSlide`): title, intro, up to 4 figure cards, chart, table and source line, composed for every design, base theme and aspect ratio (tested).
  - `dataFitsTogether`: a chart shares its slide with a table of up to 6×6, or a strip of up to 2 rows × 8 columns. A bigger table gets its own slide right after.
  - Not offered to the deck generator.
- **Assistant family `visual`** (`assistant/capabilities/visual.ts`):
  - FIND by code: typed figures and tables in the message, the deck's tables and charts, the tables of attached files, deck sources and linked pages (route `dataTables`). An older link source without tables is read again once.
  - CHOOSE: one fast call answers with names only (table, rows or columns, which way round).
  - BUILD by code: cells become the dataset, a gap stays a gap, a total row is left out of the chart, units are kept apart.
  - Chart type: the person's choice when the data allows it, else a code rule.
  - READABLE: at most 24 bars or 4 series. Months across the top turn round into lines for the 5 biggest items.
  - Figure cards are worked out by code.
  - Honest refusals: nothing found; a missing measure such as "profit"; 3D "not available yet".
- **Fold** (pipeline `foldVisualSlides`): a plain add_slide that a data task is aimed at is folded into the data task, and data tasks for the same place merge into one.
- `Step.traced`: tables read by code count for the figure check; the dataset id and source line are not figures.
- Datasets are kept in the deck (`changes.datasets` → editor `upsertDataset`).

Charts everywhere:
- Thousands separators.
- The left margin fits the axis figures.
- The last sideways tick no longer runs off the edge.
- A line chart with 3 or more lines hides its figures unless asked.

Proof:
- Unit tests: visual.test.ts (14), data-slide.test.ts (all designs), 4 scenarios.
- All tests: API 1,734, editor 802, theme 1,200, ui 165.
- **Browser suite 123 with the real model and the owner's two messages word for word, 3/3**: the link pasted, the link attached, and "profit" said to be missing. Every figure is compared with the page's table read live.
- Suites 114 and 91 pass.
- Real PowerPoint opens the data slides without repair.

Still to do from the plan:
- D5: PDF and prose tables; several sources compared.
- D6: true 3D.
- D7: Ask mode recommendations.
- "this_slide" placement: today a new slide after the current one, said as such.

**Blank-slide failure, fixed 2026-11-30 (owner: "it gives blank page").**

What happened:
- The owner's editor tab was opened before the data slide existed. Its old code had no composer for `data`, so it drew only the background shapes and saved the slides blank.
- The editor's check and the server's settlement both judged a new slide by its existence, so the reply said "Done" and the owner was charged.

Fixes (structural, for every future slide type and every deploy):
1. **Checks:** `undrawn` (theme assist `evaluate.ts`) makes a new slide done only when it is drawn from its content. It needs real objects, and a chart, table or data slide must carry its chart or table with the same figures. The editor's check and the server's settlement share it, so a blank slide is failed and refunded.
2. **Handshake:** the editor sends `canDraw` (its own `LAYOUT_IDS`). The server never sends a slide kind the page cannot draw; a page without `canDraw` is treated as older (`LAYOUTS_BEFORE_DATA_SLIDES`). That page is told to reload, with nothing changed and nothing charged.
3. **Repair on open:** a slide holding its content but drawn blank is drawn again from its content when the deck opens, and saved. The owner's slides 9 and 10 are repaired when they reload.

Proof:
- `drawn.test.ts`.
- Suite 123 checks 4 (outdated page told to reload, no charge) and 5 (blank data slide redrawn on open): 5/5 with the real model.

## 8. Next: plan for "charts and tables from my data", covering every prompt

| # | Gap | Today | Plan |
|---|---|---|---|
| P1 | **Real-prompt coverage** | 3 real phrasings tested | ~30 real phrasings as a real-model suite: the spec's 12 scenarios plus Hinglish, typos and "same as before" follow-ups. Measure routing (visual vs add_slide vs element) and fix by structure, never by keyword rules |
| P2 | **On THIS slide** ("add a chart to this slide") | goes on a new slide after it, said as such | place the chart or table into the current slide's free space (`freeSpot`, as `add_chart` does); a new slide only when it would not be readable |
| P3 | **PDFs and prose** ("revenue grew from 100 to 150") | PDF text has no tables | the model reads candidate tables from page text and must quote the page; code checks every number against that page (D5) |
| P4 | **Several sources compared** (3 annual reports): **built** | one table per chart | one dataset from several tables, with companies and periods matched by code, units normalised, conflicts asked (D5) |
| P5 | **Change a chart made from data** ("add the expenses too"): **done** | chart edits accept only typed figures | read the figures from the chart's own dataset (`datasetId`) |
| P6 | **Ask mode** ("which chart fits this data?"): **done** | Ask cannot see attached tables | answer from the same tables, no change (D7) |
| P7 | **3D**: **done** | said as not available | true 3D column and pie (D6) |
| P8 | **Waiting and duplicates**: **done** | no progress line for this step; the same link attached twice appears twice | progress lines "Reading the page…" and "Choosing the figures…"; an attached link already in the deck is not added again |

**P1 real prompts: done 2026-11-30.** Browser suite 124: 31 real phrasings with the real model; the scorecard prints each case (`P1_ONLY=H1,C1` reruns some cases).

| Run | Expected-to-work cases right |
|---|---|
| First run | 18/25 |
| After the fixes | 24/24 |

Fixes made (all structural):
- **Second look:** a false "I can't" beside real work also gets the second look (it was only given when nothing else was found).
- **Examples:** data-request phrasings added to the catalogue, including the owner's message.
- **Typed figures:** years as items ("2022 100"), and several series one after another ("Shop A Jan 10…; Shop B Jan 8…").
- **Names:** a name the model writes is matched to the table's own ("Revenue" = "Revenue ($m)"; the one column containing it).
- **Columns** are described to the choosing call as name, kind and unit, with an example answer.
- **Forgiving answers:** a list or an object answer is read (fewer retries, so faster).
- **Positions:** a slide position the person never wrote ("after slide 12") is not used.
- **Failed choice:** when the choosing call fails, the assistant ASKS which figures to use (one button per column) and never guesses. A guess built a revenue chart for a profit request in a test.
- **Selected chart:** a chart selected plus only a type asked ("make it a line chart") changes that chart.

Still open:
- C5: design wishes inside a data request ("blue and purple, highlight the highest"). The model splits them into separate tasks; once it answered 503. Goes into P5.
- G1: PDF prose (P3).

**P2 "on this slide": done 2026-11-30.**

What it does:
- "Add a chart / table to this slide" puts them on the slide on screen.
- A chart and a table are laid out as ONE under the slide's title: side by side when the table has up to 4 columns, else stacked, with the table text as large as its share allows (18-30).
- Otherwise each goes in free room (`freeSpot`).
- When they do not fit readably, they go on a new slide right after it, said ("Slide N has no free room…"); nothing is shrunk.
- Figure cards always get a slide of their own.

Built:
- New wire change `addTable` (validation assist-types), applied by the editor's element command and checked by the verifier (exact cells).
- `addChart` carries sideways bars and its dataset id.
- `planDataOnSlide` (theme assist element-ops).
- Handshake token `el:add-table`: an older page is told to reload.

Bug found by the live run: the step returned no `applied` line, so the route treated it as "nothing changed" and dropped it. Fixed, with a test.

Proof:
- Unit tests: placement, side-by-side, full slide, locked slide.
- Scenarios: on this slide; full slide → new slide.
- Browser suite 123 check 6 with the real model: chart and table on slide 3 with exactly the typed figures, no new slide. 6/6.

Small follow-up: a table made from typed pairs has the plain headers "Item | Value".

**P3 figures written in text: done 2026-11-30.**

What it does: PDF pages, Word sections, pasted text, web prose, slide text and the message's own sentences are read when no table answers the request.

How:
- The route passes `dataTexts`: the passages of the deck's sources, attached files and linked pages, from the full loaded text (up to 40,000 characters per source), each with its place ("p. 1").
- `rankPassages` picks the passages with figures that share the request's words, within about 9,000 characters.
- One fast-model call (`visual_extract`) copies figures into tables, one passage each.
- Code (`extractedProblems`) checks that every figure in every cell is written in that passage and every item is a word of it. One retry names the problems; what is still wrong is dropped, never used.
- The checked tables join the normal choose → build flow (gaps, units, layout, source line).
- The reply says "The figures were read from the text of annual-report — p. 1, and each one was checked against it."
- Reading text costs one more unit (owner decision); it happens at most once per request.

Rules learned live:
- **What the person points at comes first.** A file attached to this message, or a linked page, whose figures are only in its text is read before choosing among the deck's own tables, and it is all the reader sees ("use the attached PDF" once charted the template's sample chart, and once a slide's sentence).
- A sentence is not typed figures: an item never ends with a linking word ("…was 120 in" before "2023"); such text is read as text.
- The text reader uses the fast model. The free keys' quota for the quality model ran out during testing, and copying is simple work that code checks anyway.

Proof:
- Unit tests: 5 new, plus a scenario reading slide text.
- Real model (suite 124): G1 PDF line chart (210, 245, 290, 340, 410), G2 PDF summary table, G3 slide sentence, G4 message sentence all pass.

Full run after P3: 22/28. The failures were Google overload (UNAVAILABLE / timeouts on every model: D4, E1 and H1 got 503 and pass on rerun) and one test mistake (A3: the suite's canDraw list lacked `el:add-table`, so the server rightly answered "reload"; fixed).

Test fixture lesson: a PDF string is written inside brackets, so a bracket in the text ends it, and a line wider than the page is clipped. The fixture PDF now has wrapped lines without brackets.

**P4 several sources compared: built 2026-11-30.**

What it does: "compare the revenue of Acme, Beta and Gamma from the three attached reports", "one chart of our revenue from the 2024 and 2025 reports", "revenue from this sheet and profit from that one" make ONE dataset, then the usual chart, table, figure cards and source line.

How:
- The choosing call may answer `combine`: one part per table (which rows and columns, as for one table) and `as`, the name of each series in the joined chart. The same name means the same measure continuing across tables (one company's report per year); different names mean different things (one per company). It still writes names only.
- Code (`buildCombined`) picks each part exactly as for one table, then:
  - **Items matched:** "FY2024" = "2024", "FY 2023-24" = "2023-24", a footnote mark dropped, a company without its legal form ("Acme Ltd." = "Acme"), else the one name that starts the other. Years are put in order.
  - **One scale:** figures in one currency are put on the most common scale ($bn to $m, crore to lakh), said on the slide notes ("… is shown in USD m (× 1,000)"). Converted figures are written into the trace, so the figure guard still checks every figure on the slide.
  - **Joined:** series with the same name become one; two series with one name and no `as` keep apart, each named after its source.
  - **Missing:** an item one source lacks is a gap, said, never 0.
- **Asked, never decided:**
  - two sources giving different figures for the same thing (a restated year): one button per source. With the person's choice (`prefer`), that source's figure is used and said.
  - different currencies (no exchange rate is ever invented): "Only <source>" buttons.
  - yearly beside quarterly figures (they cannot share an axis without adding up): "Only <source>" buttons.
- The source line names every source ("Sources: a; b; c"), and the dataset keeps each one.
- The text reader is told to give one table per document when the request compares several.

Proof:
- Unit tests: 9 new (three reports with $bn and FY years; a continuing measure; a restated year asked, then preferred; currencies asked; yearly versus quarterly asked; companies matched across a revenue and a profit table; same names kept apart; a wrong name named per table; units and item keys).
- Scenarios (mock model, whole assistant path): two report tables joined (`visual-several-sources`); sources that disagree are asked (`visual-sources-disagree`).
- Real model (suite 124, cases I1-I4, fixtures `e2e/fixtures/data/*-revenue.csv`, `acme-report-202{4,5}.csv`): **I2** (two reports disagreeing on 2024 → asked, naming 1,350 and 1,320) and **I3** (the same, naming the 2025 report → chart 1,200 / 1,320 / 1,500) pass. **I1** (three companies, $bn converted) and **I4** (two currencies asked) pass too (run 2026-12-01, after Google's outage of 2026-11-30).

**P5 change a chart made from data + design wishes: done 2026-12-01.**

Built (all tested):
- **Change in place** (`where: "update"`, `updateFromData`): the selected chart, else the one chart made from data on the slide on screen. The choosing call sees the chart as it is now (`input.current`) plus where its figures came from (its dataset's sources, else every table within reach) and answers the WHOLE chart after the change ("add the expenses too" = the current table combined with the other table's column, or the one table holding both). Code builds it and changes the chart and EVERY table of the same dataset in place, keeping the dataset id; the table always shows exactly the chart's figures. Its colours stay; a highlight is kept where it can still show. "update" with no chart at all to change makes a new chart, and says so.
- **Code routing:** a data task with a chart MADE FROM DATA selected becomes an update; a type-only request stays the direct type change (no model call).
- **Highlight** (new chart feature, `chart.highlight` = item names, one-series bar charts, second colour; chart-style.ts `canHighlight`): drawn on screen, in the chart dialog, and in PowerPoint as its own per-bar colours (`<c:dPt>`). As a chart edit: `chart_style` `highlight` ("highest" / "lowest" worked out by code, an item, "none") and `highlightColor`; colour WORDS ("purple") are the shared named colours.
- **Design wishes inside a data request** ("blue and purple, highlight the highest"): read by the chart's own choosing call (`colors`, `highlight`), applied by `chartLook`; a colour word it cannot use, extra colours and a highlight that cannot show are said.
- **Figure guard:** colour codes are not figures (`colors` skipped: "#2563EB" had been read as the figure 2563).

Routing, WITHOUT growing every message's prompt (the always-sent guide was at 3,699.75 of its 3,700-token guard; the object guide was already a second call):
- **Rule 12, only when a chart is in focus** (selected, or the one chart made from data on screen): a chart's LOOK is an object change (never the deck palette); its FIGURES are a data update. The selection summary marks a chart "made from data".
- **The object call** (no guard: sent only for object edits) explains highlight / highlightColor and "a chart's colours are never the deck palette".
- **Per-message examples** (catalogue): the C5 request, "add the expenses too", "show only the top 3 regions", "make it blue and purple and highlight the highest bar", "highlight the highest bar".
- **The reading step** (rule 7): the details of ONE thing being made (a chart with its colours, highlight and table) are ONE part (C5 was being split into 3-4 confirmed tasks).

Tests: visual unit tests (chartLook 4, update 5 with exact figures, routing), highlight planner, screen drawing, PowerPoint `<c:dPt>`, rule 12 only in focus, 4 scenarios. Real model (suite 124): C5, J1 (add Q2: 120/95/80/140/60 + 135/102/91/138/72), J2 (top 3), J3 (blue and purple + highest), J4 (highlight) and H1: 6/6. Before the routing work: 1/6 (the deck was recoloured for "make it blue and purple"; "only the top 3" sorted the chart).

Full suite 124 after P5: 36/40 on the first run (55 of 216 AI calls timed out or were refused by Google that hour), then every failure fixed or explained:
- **A3, G2 (test gap):** a table placed on the slide on screen was not counted by the suite; now it is.
- **B3:** the choosing call timed out, so the assistant asked instead of guessing; passes on rerun.
- **G4 (real, fixed):** figures written in the MESSAGE ("our revenue was 120 in 2023 and 150 in 2024") are now what the text reader reads, like an attached file; it had read a slide saying "2023 150, 2024 210" instead.
- **G2 (real, fixed):** a name the choosing call gives several series joins them only when their own columns agree; "Revenue" and "Employees" both called "Key statistics" are kept apart, and said.
- **P4 I1 and I4 now pass with the real model** (three companies with $bn converted; two currencies asked), so P4 is fully proven.

Lessons: a test helper named like the suite's own (`num`) shadowed it and broke the figure check only on cases that change a chart. When the reading step splits a message, the understanding is held to every part: details of one thing must stay one part.

**P6 Ask mode: done 2026-12-01.** The Ask digest (`deckDigest`) now carries each slide's table cells and chart figures (`[data: ...]`), and the Ask prompt says how to recommend a chart type from the data's shape (time → line, parts of 100 → doughnut, comparing items → bars, two measures → scatter), naming the slide, never changing anything. Real model through `/ask`: "which chart fits slide 4" (doughnut for shares), "the highest value on slide 3" (170, April). One weak answer: it called a bar chart of monthly visitors suitable where a line would also fit; its answer is a judgement, not a figure.

**P7 true 3D: done 2026-12-01.** `chart.threeD`, for upright columns (side by side) and pies (`canThreeD`); a trend line and a highlight come off with it (PowerPoint's 3D bars colour differently).
- **Screen:** 3D columns (lit top, shaded side, labels lifted above), a tilted pie with a wall; checked by looking at the render (the first pie overflowed its legend and the labels sat on the tops; fixed).
- **PowerPoint:** native `bar3D` for columns; a pie is turned into PowerPoint's own `pie3DChart` with a 3D view after the file is built (`export/pie-3d.ts`, as for scatter trend lines). Opened in the real PowerPoint: no repair, both charts present.
- **Assistant:** "a 3D bar chart / pie" builds one (it said "not available yet" before); "make it 3D" is a chart edit (`chart_style threeD`); other kinds (line, doughnut, sideways, stacked) stay flat and the reason is said. Editor: a 3D checkbox in the chart window.
- Tests: rule, screen drawing, PowerPoint XML, planner, 3 scenarios, real model F2 (3D bars), F4 (3D pie), J5 (make it 3D) pass.

**P8 waiting and duplicates: done 2026-12-01.** A data request reports "Reading the figures in your sources", "Choosing the figures", "Building the chart and table from the figures" (and "Reading the text of your documents for figures" when it does). A link in the message that the deck or the message already has as a source (same page, ignoring case, #fragment and trailing slash) is not read and charged again.

## 9. Chart gallery and combo charts (2026-12-25, owner: "advanced charts, 3D, multi-line are not there")

Everything except combo charts already existed (3D column and pie, stacked and 100% bars, sideways bars, up to 6 series), but only inside the chart window after a chart was inserted: the Chart menu offered six flat, one-series charts. Now:

- **Chart menu = a gallery in groups**, as PowerPoint's Insert Chart (`apps/editor/src/editor/chart-presets.ts`, one list): Column (column, clustered, stacked, 100% stacked, 3D column, 3D clustered), Bar (sideways: bar, clustered, stacked, 100% stacked), Line (line, several lines), Area (area, several areas), Pie (pie, 3D pie, doughnut), Scatter, Combo (columns and a line, stacked columns and a line). Each starts with sample figures for 1 to 3 series (`addChart` `ChartStart`); the six old menu test ids are kept.
- **Combo charts (new):** a series of a bar chart has `as: 'line'` and is drawn as a line with a dot on each figure over the bars (`chart-style.ts` `canCombo`, `lineSeries`: upright, flat bars that are not 100% shares, and at least one series stays bars; stacked bars stack only the bar series). The legend shows a line for it. PowerPoint: the chart's own bar chart and line chart in one chart (`pptx.ts`). Chart window: "As bars / As a line" under each series name.
- **Edit with AI:** "add a second line to the chart for X: …" on a bar chart adds X as a line (code reads "line" from the words, `elements.ts` `lineSaid`; a trend line or a line chart is not this); "show X as a line" / "make X bars again" is `chart_series_as` (said.ts `chartSeriesAs`). The check step reads "(drawn as a line over the bars)".
- Every op that rebuilds a chart's series keeps the series' own settings (`{ ...s }`), so a line stays a line through renames, sorting, a figure set or an item added.
- **Not done:** a second value axis for a line on a very different scale (a percentage line over money bars); 3D line or area (hard to read, §3).
- Tests: `chart-render.test.ts` (screen), `pptx-chart-style.test.ts` (file), `toolbar-commands.test.ts` (gallery and series as a line), scenarios `chart-add-line-series`, `chart-add-series-not-line`, `chart-series-as-line`, `chart-series-as-line-last-bars`.
