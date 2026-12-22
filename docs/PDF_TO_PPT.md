# Free PDF → PowerPoint converter (rebuilt 2026-12-22)

Runs entirely in the visitor's browser (pdf.js + pptxgenjs); nothing is uploaded. Code: `apps/web/lib/pdf-to-pptx.ts`, helpers in `apps/web/lib/pdf-editor/*` (the PDF editor's own text, picture and OCR finding) and `apps/web/lib/pdf-graphics*.ts`.

## What a page becomes (each part is its own PowerPoint object)

| Part of the PDF page | In the .pptx |
|---|---|
| Words | One text box per **paragraph** (`groupRuns` from the editor). Body text wraps as you type; a heading (26 pt or bigger) keeps its line breaks; centred paragraphs (table cells, captions) are centred. Turned and right-to-left lines stay one box per line. |
| Photos | Each embedded picture is a `p:pic` of its own (select, move, "Change picture"). Rounded corners are transparent (flooded in from each corner). |
| Charts, diagrams, tables | Drawn shapes that touch (`clusterGraphics`, 3+ shapes, 2-70 % of the page) are one picture each, flat page colour made transparent; their labels are text boxes on top. Not a real PowerPoint chart: the figures are not editable. |
| Background | The page colours and lone shapes only: the places photos/charts/words covered are filled from the surrounding colours, so moving an object never moves the background and nothing is left behind. |
| Scanned pages | No choice to make: a page with no real text is read with OCR automatically (language select on the page) and its words become the same text boxes. The result says how many pages were read with OCR. |

There is no "No OCR / OCR" option any more (owner decision 2026-12-22: nobody converts a PDF to get a flat picture back).

## Why it was rebuilt
The old converter drew the whole page without its text as ONE background picture (photos and charts baked in) and made one text box per line. Moving the background moved the chart and photo, pictures could not be selected or replaced, and clicking a paragraph selected one line.

## Rules that matter
- Objects are cut from the **text-free** drawing BEFORE any cover is painted; every cut is made before the first cover.
- A page with more than 40 objects (a map of tiles) keeps them all in the background; anything that cannot be read as an object stays in the background. `takeObjects` never fails a conversion.
- `extractRuns` waits for the page's operator list so a font's name and weight are known on the first page that uses it (a bold heading used to come out regular on first use).
- The text box width has 4-6 % slack: PowerPoint's Arial is narrower than the PDF's font, so lines wrap at the same words or later, never earlier.

## Proof
Suite 173 (browser, a drawn deck PDF: photo with rounded corners, bar chart, table, headings), suite 106 (300 pages, scans read by OCR, limits), suites 19 and 151 (the free tools), `apps/web/lib/pdf-graphics.test.mjs` (clustering), and a real PowerPoint open + export (`osascript`) with no "Repaired".

## Not done
- A chart is a picture, not a PowerPoint chart (values not editable).
- OCR pages: photos on a scanned page are not separated (they stay in the background).
- The blog article `pdf-to-presentation` and its screenshot still show the old "No OCR / OCR" choice (seeded insert-only: edit the live article).
