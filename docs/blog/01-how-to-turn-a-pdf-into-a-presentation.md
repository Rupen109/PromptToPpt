# Article 1: How to Turn a PDF into a Presentation

Status: written 2026-12-07, **not published**. Visuals: seven of eight are made, in `docs/blog/media/01-pdf-to-presentation/` (made by `e2e/make-blog-media.mjs`; real captures of our tools and screens, plus two graphics we drew; none AI-generated). **V4 (a PDF page beside the PowerPoint slide it became) is still to capture**: PowerPoint cannot save a slide as a picture by script, so it needs a manual screen capture of the real converted file. Before publishing: upload the pictures in the dashboard, replace each `[[VISUAL` placeholder in the body with the picture and its caption (below), and search for any `[[VISUAL` left.

---

## SEO package

| Field | Value |
|---|---|
| Title field (renders as the page's single H1) | How to Turn a PDF into a Presentation: Convert It or Rebuild It with AI |
| SEO title (`seoTitle`, the site adds " \| SlidesDone") | Turn a PDF into PowerPoint Slides (2 Free Ways) |
| SEO description (`seoDescription`) | Convert a PDF to an editable PowerPoint for free, or rebuild it as a short talk with AI. How to choose, with the steps for each way. |
| Summary (`summary`, shown on cards and under the title) | A PDF can become slides in two different ways: convert it into an editable PowerPoint that keeps its look, or rebuild it as a short presentation with AI. Here is how to choose, the steps for each, and how to check the result before you present. |
| URL slug | `how-to-turn-a-pdf-into-a-presentation` |
| Primary keyword | how to make a pdf into ppt (3 autocomplete seeds); natural form: "turn a PDF into a presentation" |
| Secondary keywords | pdf to powerpoint editable text; convert pdf to ppt without software; ai ppt maker from pdf; can we convert pdf file to ppt; scanned pdf to ppt with ocr |
| Search intent | Informational, with a commercial path to two free tools |
| Audience | Everyone with a report, paper, plan or set of notes as a PDF: students, professionals, researchers, educators |
| Tags | `pdf`, `ai presentations`, `tutorials` |
| Cover | Custom graphic (V1 reused as cover), 1200 x 630, alt: "A PDF page on the left and a presentation slide on the right, joined by two paths: convert and rebuild" |
| Featured | yes (first article) |
| Reading time | about 8 minutes (the site computes it) |

Character counts are checked: seoTitle 47 (60 with the site suffix, limit 60), seoDescription 132 (limit 160), summary 244 (limit 320). The SEO title and description were reworded on 2026-12-07 after Search Console showed people search "pdf to powerpoint free" and "pdf to ppt online", not "presentation" (BLOG_SEO_STRATEGY.md section 12). The article still targets the how-to question; `/free-tools/pdf-to-ppt` keeps the converter terms. Body: about 1,700 words, 8 visuals (the plan has no V2; the numbering is kept so the IDs match the asset files).

## Product facts this article relies on (verified 2026-12-07)

| Claim in the article | Source |
|---|---|
| Free converter runs in the browser, nothing uploaded; up to 300 pages and 100 MB; no sign-up, no watermark, no daily limit; No OCR and OCR modes; OCR runs on the device; fonts Arial, Times New Roman, Georgia, Courier New | `app/free-tools/pdf-to-ppt/page.tsx`, `lib/pdf-limits.ts` |
| AI route (free PDF to Presentation): text PDFs up to 5 MB without an account; five result types; summary and slide outline; editable outline; scanned PDFs refused with a pointer to the converter; the full designed deck needs a free account | `app/free-tools/pdf-to-presentation/page.tsx`, `services/api/src/routes/free-tools.ts`, `OutlineResult.tsx` |
| In the product: Home, **Add files or links**, **Upload file**; PDF up to 10 MB, must contain real text; **Here's what I understood**; **Start**; slides remember the page a fact came from; the AI is told not to add numbers that are not in the file | `/guides/make-a-deck-from-your-files`, screenshot `create-understood.jpg` |
| Free account builds and edits decks; presenting, sharing, exporting, Edit with AI and Ask are on paid plans; a free deck carries a small mark; PPTX export keeps text, tables and charts editable | `/guides/plans-and-credits`, `/guides/export-your-presentation` |
| Compress PDF and Split PDF are free tools | `lib/free-tool-list.ts` |

**Found while checking:** the product's own *Add sources* dialog says "Documents up to 15 MB" while the PDF limit in code and in the guide is 10 MB. The article says 10 MB. The dialog text should be fixed (small, separate change).

## Visual asset plan

| ID | What | Placement | Purpose | Annotation | Alt text | Type |
|---|---|---|---|---|---|---|
| V1 | Diagram: a PDF page splits into two paths, "Convert: same look, editable" and "Rebuild: new story, designed for talking" | After the introduction (also the cover) | Shows the single decision the article is about | None; labels are part of the graphic | "A PDF page with two paths leading from it: convert to an editable PowerPoint that looks the same, or rebuild as a short presentation" | Custom graphic (SVG we draw) |
| V3 | Screenshot of the free PDF to PPT tool with the **No OCR** / **OCR** choice visible | Method 1, step 2 | Lets the reader find the choice | Numbered circles: 1 file chosen, 2 No OCR or OCR | "The free PDF to PPT converter with the No OCR and OCR options" | Real screenshot, **to capture** |
| V4 | Before and after: one PDF page next to the PowerPoint slide it became, with a text box selected | Method 1, "What you get" | Proves the text is real, editable text | Arrow and label "A real text box" | "A PDF page beside the PowerPoint slide made from it, with the title selected as an editable text box" | Real output of our tool from a sample PDF we write (no confidential content), **to capture** |
| V5 | The **Add sources** window, cropped to the tabs and the file box | Method 2, route B, step 2 | Shows where the PDF goes | Circle on **Upload file** and **Choose File** | "The Add sources window in SlidesDone with the Upload file tab selected" | Real screenshot (`sources-dialog.jpg` exists; crop out the "15 MB" line) |
| V6 | The prompt box with the PDF attached as a chip | Method 2, route B, step 3 | Shows the file is attached before you describe the deck | Arrow to the chip | "The SlidesDone prompt box with a PDF attached below the text" | Real screenshot (`home-with-file.jpg` exists) |
| V7 | **Here's what I understood** card | Method 2, route B, step 4 | Shows the check before slides are made | 1 = About, For, Goal, 2 = "I won't invent numbers…" line | "SlidesDone summarising what it understood about the request before building the deck" | Real screenshot (`create-understood.jpg` exists; note it shows a coffee-shop prompt, not a PDF: use it only for the card, and say so in the caption) |
| V8 | Two prompts side by side: vague and specific, with the missing pieces highlighted | "Tell the AI what the talk is for" | Makes the advice concrete | Highlights: audience, length, decision, what to leave out | "A vague prompt on the left and a specific prompt on the right with audience, length and exclusions marked" | Custom graphic |
| V9 | The free PDF to Presentation result: summary and slide outline | Method 2, route A, step 3 | Shows what the free route returns | Brace around the outline | "The free PDF to Presentation tool showing a summary and a slide-by-slide outline" | Real screenshot, **to capture** |

**Made 2026-12-07 (file in `docs/blog/media/01-pdf-to-presentation/`)**

| ID | File | Caption to use | Notes |
|---|---|---|---|
| V1 + cover | `pdf-to-presentation-two-paths.png` | "One PDF, two ways to get slides." | Drawn by us, 2400 x 1260. Also the cover (1200 x 630 displayed). |
| V3 | `pdf-to-ppt-no-ocr-or-ocr.png` | "The free converter: 1 your file, 2 the No OCR or OCR choice. The sample PDF is one we wrote." | Real capture. The tool shows "0.0 MB" for a very small file: that is the product's own display, left as is. |
| V5 | `add-sources-upload-file.png` | "In the Add sources window, 1 pick Upload file, 2 choose your PDF." | Real screen (guide capture), cropped above the "15 MB" line. Low resolution (the guide capture is 1x): re-record at 2x for a sharper picture. |
| V6 | `prompt-box-with-pdf-attached.png` | "1 The attached file appears under your prompt. (Here a Word file; a PDF looks the same.)" | Real screen from the guide capture, so the file shown is a Word file: the caption says so. |
| V7 | `here-is-what-i-understood.png` | "1 What it understood about the topic, audience and goal. 2 It will not invent numbers. (An example from a prompt, not from a PDF.)" | Real screen from the guide capture. |
| V8 | `prompt-vague-and-specific.png` | "The same PDF, a vague prompt and a specific one." | Drawn by us. The specific prompt is the article's first example. |
| V9 | `pdf-to-presentation-outline-result.png` | "The free PDF to Presentation tool returns a slide outline you can edit, copy or download. (Sample report we wrote.)" | Real run of the real tool on our sample report (6 slides; every figure in it is in the sample file). |

All image files need descriptive names, for example `pdf-to-presentation-two-paths.png`, 1600 px wide at most, compressed, with the captions in the Markdown. No image is AI-generated.

## Internal links to add

In the text: `/free-tools/pdf-to-ppt`, `/free-tools/pdf-to-presentation`, `/free-tools/compress-pdf`, `/free-tools/split-pdf`, `/free-tools/pdf-editor`, `/guides/make-a-deck-from-your-files`, `/guides/edit-with-ai`, `/guides/export-your-presentation`, `/pricing`, `/ai-ppt-maker`.
**Add when published:** the prompts article (`prompt to ppt`) in "Tell the AI what the talk is for", and the pillar (`how to create a presentation with ai`) in the closing paragraph. The pillar and the prompts article must link back to this one (cluster hub).

## External reference

PDF is an open standard: ISO 32000-2:2020 ([iso.org/standard/75839.html](https://www.iso.org/standard/75839.html)), confirmed current by ISO's own page in the 2026-12-07 search. It is used once, for one sentence about what a PDF stores. No statistics are used anywhere.

## CTA plan

Two, both contextual, no popups: (1) in Method 2 the sentence that offers the free outline tool; (2) the end block "Convert a PDF to PowerPoint, free" pointing to the converter. The site's standard end-of-article box then appears automatically. Add `?from=blog-pdf-to-presentation` to the links once source tagging exists (strategy, section 9).

---

## Article body (paste into the dashboard's text box; the title field is the H1)

You have a PDF: a report, a paper, a business plan, a set of notes. You need slides, and you would rather not retype it.

"PDF to PPT" hides two different jobs, and picking the wrong one is why people end up unhappy with the result.

[[VISUAL V1: two paths from one PDF page]]

- **Convert** keeps the PDF exactly as it looks: every page becomes a slide, and the words become text you can edit.
- **Rebuild** reads the document and writes a new, shorter presentation from it: fewer words, a story, a design made for being looked at while someone talks.

This guide shows when to use each, the steps for both, and how to check the result before you stand up and present it.

## First decide: do you need the pages, or a talk?

| | Convert | Rebuild with AI |
|---|---|---|
| What you get | One slide per PDF page, same layout and look | A new deck with a storyline, short points and a matching design |
| Your words | Unchanged | Shortened and restructured, using what is in the document |
| Best for | A deck you only have as a PDF and need to edit; forms, handouts, a presentation someone sent you as a PDF | A report, paper or plan that you have to *present* |
| Watch out for | A PDF page is built to be read, so a slide of it can be crowded | You must check the figures and wording against the original |
| Cost | Free, no sign-up | Free outline without an account; the designed deck needs a free account |

A simple test: if the audience will *read* it, convert. If you will *talk* over it, rebuild.

## Method 1: Convert the PDF into an editable PowerPoint

A PDF records where each piece of text and each shape sits on a page, which is why a plain copy and paste into slides usually produces a mess. ([PDF is standardised as ISO 32000](https://www.iso.org/standard/75839.html).) A good converter rebuilds the lines as text boxes you can change.

SlidesDone's free [PDF to PPT converter](/free-tools/pdf-to-ppt) does that in your browser. Your file is not uploaded, which matters for contracts and anything confidential.

1. **Choose your PDF.** It can have up to 300 pages and be up to 100 MB. There is no sign-up, no watermark and no daily limit.
2. **Pick No OCR or OCR.** Choose *No OCR* when you can select the text in the PDF with your mouse. Choose *OCR* for a scan, or for a deck that was saved as pictures: the words are read from each page on your device.

[[VISUAL V3: the converter with the No OCR and OCR choice]]

3. **Download the .pptx.** Open it in PowerPoint, Google Slides or Keynote.

### What you get

Each page becomes a slide. Its photos, shapes and colours stay as the slide background, and its words become text boxes in the same place, size and colour, so you can edit, move and restyle them.

[[VISUAL V4: a PDF page beside the slide it became, text box selected]]

Three things to know:

- Text uses fonts every computer has (Arial, Times New Roman, Georgia, Courier New), the closest match to the original look. If your PDF used a special font, the look will differ slightly.
- OCR can misread unusual fonts, so check names and numbers afterwards.
- A page with no selectable text, when OCR is off, is kept as a picture so nothing comes out blank. The converter tells you how many pages it kept that way.

### Clean up before you share it

1. Look through every slide for text that wrapped differently.
2. Delete pages you will not present (cover letters, blank pages, appendices).
3. Check every number and name against the original.
4. Fix any slide that is just a full page of small text: split it, or cut it down.
5. Save a copy before you restyle.

## Method 2: Rebuild the PDF as a presentation with AI

A PDF is made for reading at your own pace. A presentation is made for people who are listening to you. Copying the pages across keeps all the words and none of the story. Rebuilding picks what matters, puts it in order, and drops the rest.

There are two ways to do it with SlidesDone.

### Route A: start free, with a slide outline (no account)

1. Open the free [PDF to Presentation](/free-tools/pdf-to-presentation) tool and upload a text PDF of up to 5 MB.
2. Choose the result you want: a professional presentation, a summary in slides, an executive briefing, an academic talk or a business deck.
3. You get a summary and a slide-by-slide outline. You can edit the outline (titles, points and order), copy it, or download it as a text file.

[[VISUAL V9: the summary and outline the free tool returns]]

If the outline is what you needed, you can stop here. If you want the designed deck, the same page opens your edited outline in the editor with a free account. If you only want an outline before you open any tool, the free [outline generator](/free-tools/presentation-outline-generator) starts from a topic instead.

### Route B: build the deck from the PDF in the editor

1. Sign up for a free account and open **Home**.
2. Press **Add files or links** and choose **Upload file**. PDFs can be up to 10 MB and must contain real text, not only pictures of pages.

[[VISUAL V5: the Add sources window with Upload file selected]]

3. Press **Add source**. The file appears under the prompt box.

[[VISUAL V6: the PDF attached as a chip under the prompt box]]

4. Say what the deck is for (see the next section), press the arrow, and read **Here's what I understood**. Fix anything wrong, then press **Start**.

[[VISUAL V7: the Here's what I understood card]]

SlidesDone builds the deck from the facts in your file and is designed not to add numbers or claims that are not in it. Slides that use a fact from the file remember where it came from, such as the page. For the full steps, see the guide to [making a deck from your files](/guides/make-a-deck-from-your-files).

## Tell the AI what the talk is for

The more the AI knows about the occasion, the better the cut it makes. Four things change the result more than anything else: **who is listening, what you want them to do, how long you have, and what to leave out**.

[[VISUAL V8: a vague prompt and a specific prompt side by side]]

Three examples you can adapt (they are examples, not output from a real file):

- *"Make a 7 slide presentation for the finance committee from this report. Lead with the three decisions we need. Leave out the appendix."*
- *"A 10 minute talk for first-year students on the findings of this paper. Explain the method on one slide."*
- *"Turn this business plan into an 8 slide investor overview. Use only the figures in the document."*

Ask for fewer slides than you think you need. It is easier to add a slide than to cut one you have grown fond of.

## Check the result before you present

AI can summarise accurately and still pick the wrong emphasis. Before you present:

1. **Compare every number** with the PDF. The slide should match the source exactly.
2. **Read each title aloud.** It should say what the slide proves, not just name the topic.
3. **Check names, dates and units.**
4. **Cut anything you would not say out loud.** If a point has no spoken explanation, it does not need a slide.
5. **Ask for changes in plain words** in the editor's *Edit with AI* panel: "make slide 3 shorter", "add speaker notes to every slide". Edit with AI is on the paid plans (see the [guide](/guides/edit-with-ai)).

## When something goes wrong

- **"My PDF is a scan."** The AI routes read text, so a scan has none to read. Run it through the [converter](/free-tools/pdf-to-ppt) with OCR to get the words, then use the text to rebuild.
- **"The file is too big."** The free route accepts 5 MB and the editor 10 MB. Shrink it with the free [Compress PDF](/free-tools/compress-pdf) tool, or take only the chapters you need with [Split PDF](/free-tools/split-pdf).
- **"I need to fix something in the PDF itself first."** The free [PDF editor](/free-tools/pdf-editor) works in your browser.
- **"The slides still have too much text."** Convert gives you the PDF's density. Use Rebuild, or ask the editor's AI to shorten each slide.

## What is free and what is not

Converting a PDF to PowerPoint is free, with no account. The summary and outline are free without an account, within a daily limit per visitor. A designed deck needs a free account, and a free deck carries a small SlidesDone mark. Exporting the finished deck as PowerPoint or PDF, presenting, sharing and Edit with AI are on the paid plans; see the [pricing page](/pricing) for what each includes.

## Frequently asked questions

**Can I convert a PDF to PowerPoint for free?**
Yes. The [free converter](/free-tools/pdf-to-ppt) needs no sign-up and adds no watermark.

**Will the text be editable?**
Yes. Each page's words become text boxes you can edit in PowerPoint, Google Slides or Keynote. For a scan, switch OCR on and check the result.

**Can I convert a PDF to PPT without installing software?**
Yes. The converter runs in the browser on Windows, Mac, Linux and ChromeOS.

**Is it safe to use a confidential PDF?**
The free converter does everything on your device and does not upload the file. The AI routes do upload it, because the AI has to read it, so use the converter if the document must not leave your computer.

**What is the difference between converting and rebuilding?**
Converting keeps the PDF's layout and words. Rebuilding writes a new, shorter presentation from the document's content.

## The short version

If people will read it, convert it. If you will talk over it, rebuild it, tell the AI who the audience is and what to leave out, and check every number against the PDF before you present.

**Convert a PDF to PowerPoint, free:** [open the converter](/free-tools/pdf-to-ppt). Want a talk instead? [Try the free PDF to Presentation tool](/free-tools/pdf-to-presentation).
