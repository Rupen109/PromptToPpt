import type { BlogArticle } from './index.ts'

/**
 * Article 1 of the blog calendar (docs/BLOG_SEO_STRATEGY.md section 5). Written 2026-12-07, claims re-checked 2026-12-10 against the code and the plan data: limits in
 * apps/web/lib/pdf-limits.ts and services/api/src/routes/free-tools.ts, plans in services/api/src/billing/seed.ts. Pictures: apps/web/public/blog-media/how-to-turn-a-pdf-into-a-presentation
 * (real captures of our own tools plus two graphics we drew; none AI-generated; made by e2e/make-blog-media.mjs). The only external link is the ISO page for the PDF standard.
 */
const article: BlogArticle = {
  slug: 'how-to-turn-a-pdf-into-a-presentation',
  title: 'How to Turn a PDF into a Presentation: Convert It or Rebuild It with AI',
  summary: 'A PDF can become slides in two different ways: convert it into an editable PowerPoint that keeps its look, or rebuild it as a short presentation with AI. Here is how to choose, the steps for each, and how to check the result before you present.',
  seoTitle: 'Turn a PDF into PowerPoint Slides (2 Free Ways)',
  seoDescription: 'Convert a PDF to an editable PowerPoint for free, or rebuild it as a short talk with AI. How to choose, with the steps for each way.',
  tags: ['pdf', 'ai presentations', 'tutorials'],
  coverUrl: '/blog-media/how-to-turn-a-pdf-into-a-presentation/cover.jpg',
  coverAlt: 'A PDF report page with a bar chart, a yellow arrow, and the same content as a finished presentation slide with a tick',
  featured: true,
  sortOrder: 1,
  plannedFor: '2026-12-15',
  // the byline the owner chose on 2026-12-10 (a real name becomes a Person in the article's structured data; the owner can change it per article in Owner → Content)
  authorName: 'Rupen Bhimani',
  body: `You have a PDF: a report, a paper, a business plan, a set of notes. You need slides, and you would rather not retype it.

"PDF to PPT" hides two different jobs, and picking the wrong one is why people end up unhappy with the result.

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

![The free PDF to PPT converter with the No OCR and OCR options](/blog-media/how-to-turn-a-pdf-into-a-presentation/converter-no-ocr-or-ocr.jpg "The free converter: 1 your file, 2 the No OCR or OCR choice. The sample PDF is one we wrote.")

3. **Download the .pptx.** Open it in PowerPoint, Google Slides or Keynote.

### What you get

Each page becomes a slide. Its photos, shapes and colours stay as the slide background, and its words become text boxes in the same place, size and colour, so you can edit, move and restyle them.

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

![The free PDF to Presentation tool showing a summary and a slide-by-slide outline](/blog-media/how-to-turn-a-pdf-into-a-presentation/free-tool-outline-result.jpg "The free PDF to Presentation tool returns a slide outline you can edit, copy or download. (A sample report we wrote.)")

If the outline is what you needed, you can stop here. If you want the designed deck, the same page opens your edited outline in the editor with a free account. If you only want an outline before you open any tool, the free [outline generator](/free-tools/presentation-outline-generator) starts from a topic instead.

### Route B: build the deck from the PDF in the editor

1. Sign up for a free account and open **Home**.
2. Press **Add files or links** and choose **Upload file**. PDFs can be up to 10 MB and must contain real text, not only pictures of pages.

![The Add sources window in SlidesDone with the Upload file tab selected](/blog-media/how-to-turn-a-pdf-into-a-presentation/add-sources-upload-file.jpg "In the Add sources window, 1 pick Upload file, 2 choose your PDF.")

3. Press **Add source**. The file appears under the prompt box.

![The SlidesDone prompt box with a file attached below the text](/blog-media/how-to-turn-a-pdf-into-a-presentation/prompt-box-with-file-attached.jpg "1 The attached file appears under your prompt. (Here a Word file; a PDF looks the same.)")

4. Say what the deck is for (see the next section), press the arrow, and read **Here's what I understood**. Fix anything wrong, then press **Start**.

![SlidesDone summarising what it understood about the request before building the deck](/blog-media/how-to-turn-a-pdf-into-a-presentation/here-is-what-i-understood.jpg "1 What it understood about the topic, audience and goal. 2 It will not invent numbers. (An example from a prompt, not from a PDF.)")

SlidesDone builds the deck from the facts in your file and is designed not to add numbers or claims that are not in it. Slides that use a fact from the file remember where it came from, such as the page. For the full steps, see the guide to [making a deck from your files](/guides/make-a-deck-from-your-files).

## Tell the AI what the talk is for

The more the AI knows about the occasion, the better the cut it makes. Four things change the result more than anything else: **who is listening, what you want them to do, how long you have, and what to leave out**.

![A vague prompt on the left and a specific prompt on the right with audience, length and exclusions marked](/blog-media/how-to-turn-a-pdf-into-a-presentation/prompt-vague-and-specific.jpg "The same PDF, a vague prompt and a specific one.")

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
5. **Ask for changes in plain words** in the editor's *Edit with AI* panel: "make slide 3 shorter", "add speaker notes to every slide". Edit with AI is on every plan and uses credits (see the [guide](/guides/edit-with-ai)).

## When something goes wrong

- **"My PDF is a scan."** The AI routes read text, so a scan has none to read. Run it through the [converter](/free-tools/pdf-to-ppt) with OCR to get the words, then use the text to rebuild.
- **"The file is too big."** The free route accepts 5 MB and the editor 10 MB. Shrink it with the free [Compress PDF](/free-tools/compress-pdf) tool, or take only the chapters you need with [Split PDF](/free-tools/split-pdf).
- **"I need to fix something in the PDF itself first."** The free [PDF editor](/free-tools/pdf-editor) works in your browser.
- **"The slides still have too much text."** Convert gives you the PDF's density. Use Rebuild, or ask the editor's AI to shorten each slide.

## What is free and what is not

Converting a PDF to PowerPoint is free, with no account. The summary and outline are free without an account, within a daily limit per visitor. A designed deck needs a free account, and a free deck carries a small SlidesDone mark. Exporting the finished deck as PowerPoint or PDF, presenting and sharing are on the paid plans; see the [pricing page](/pricing) for what each includes.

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
`,
}

export default article
