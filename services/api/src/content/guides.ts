/**
 * The Guides shown on the website (/guides): written with the product, shipped with it, and put into the `post` table on deploy when a guide with that address is not there yet
 * (content/seed-guides.ts). After that they are ordinary posts: the owner edits them in Owner → Content, and an edit is never overwritten. To take one off the site, unpublish it
 * (a deleted guide is added again on the next deploy).
 * Pictures and videos live in the website's own folder (apps/web/public/guide-media), recorded from the real app by e2e/make-guide-media.mjs. In the text, a video is written like a
 * picture whose address ends in .mp4; the quoted title after an address is its caption. `sortOrder` runs across all sections (the website orders sections by their lowest number).
 */
import { GUIDE_ADDITIONS } from './guide-additions.ts'

export interface Guide { slug: string; section: string; sortOrder: number; title: string; summary: string; seoDescription: string; body: string }

const S1 = 'Getting started', S2 = 'Create from your material', S3 = 'Edit your deck', S4 = 'Brand and design', S5 = 'Present and share'

const BASE_GUIDES: Guide[] = [
  // ─── Getting started ──────────────────────────────────────────────────────────────────────────────
  {
    slug: 'make-your-first-presentation', section: S1, sortOrder: 1,
    title: 'Make your first presentation',
    summary: 'Describe your topic in a sentence, check what the AI understood, press Start, and get a designed, editable deck in under a minute.',
    seoDescription: 'How to make a presentation with AI in SlidesDone: write a prompt, check the plan, choose the length, and open your finished deck in the editor.',
    body: `SlidesDone turns a short description into a finished, designed deck that you can edit like any presentation. This guide walks through your first one, from the home screen to the editor.

![Making a deck from a prompt, start to finish](/guide-media/first-deck.mp4 "From a one-line prompt to a finished deck: type, check, start, edit.")

## Before you start: the welcome question

The first time you sign in, SlidesDone asks what you make presentations for (for example *Business owner or founder*, *Teacher or trainer* or *Student*). Pick the one closest to you and press **Continue**. It only helps us suggest better starting points; you can make any kind of deck afterwards.

![The welcome question](/guide-media/welcome-question.jpg "Answer once: pick what you make presentations for, then Continue.")

## 1. Describe your presentation

On the **Home** screen, make sure **Create with AI** is selected and type what the presentation is about in the big box. Good prompts say three things:

- **The topic**: "how to grow a local coffee brand with social media".
- **Who it is for**: "for a coffee shop owner", "for year 7 students", "for investors".
- **How long**: "a 7 slide presentation". If you leave it out, the AI suggests a length.

Under the box you can also:

- **Add files or links**: give the AI your own material (see *Make a deck from your files*).
- **Language**: the deck is written in the language you pick here.
- **Start from**: *Your prompt* (the usual way), or the design of your own PowerPoint (see *Use your own PowerPoint's design*).
- Use one of the starter ideas (*Startup pitch deck*, *Lesson plan*, ...) to fill the box with an example.

![The home screen with a prompt](/guide-media/home-prompt.jpg "Type the topic, the audience and the length, then press the arrow.")

Press the arrow (**Create Presentation**).

## 2. Check what the AI understood

Before writing anything, SlidesDone shows **Here's what I understood**: the topic, the audience, the goal, the style of deck, the language, and the details from your prompt it will use. It also lists the sections the deck must cover.

![Here's what I understood](/guide-media/create-understood.jpg "Check the plan before any slide is written.")

- If something is wrong, use the back arrow and change your prompt.
- Choose the length (for example **As you asked, 7 slides**).
- **Morph animation** (Gold and Premium plans) builds the slides from the same pieces so they move into each other when you present.

The AI never invents numbers, names or results you did not give it. If you want real figures on your slides, put them in the prompt or attach the file that has them.

## 3. Press Start and watch it build

Press **Start**. You can follow each step (planning the outline, writing and designing the slides) and cancel at any time. When it is ready, the deck opens in the editor.

![The deck being built](/guide-media/create-building.jpg "The slides are written and designed while you watch.")

## 4. Your deck in the editor

![A finished deck in the editor](/guide-media/editor-overview.jpg "Your new deck: slides on the left, the slide in the middle, tools on top and at the bottom.")

- **Left**: all your slides. Click one to open it; the **...** button on a slide duplicates it, adds a slide below, changes its layout, moves it or deletes it.
- **Top**: insert text, shapes, tables, pictures and charts, change the background, add animations and transitions, undo and redo.
- **Bottom**: **Insert**, **Style** (templates, colours, fonts, brand), **Edit with AI**, **Quick edits** and **Comments**.
- **Top right**: **Present**, **Share** and **Export**.

Everything saves automatically: the word **Saved** next to the title tells you so.

## Next steps

- Change any slide by asking: *Edit with AI*.
- Restyle the whole deck in one click: *Change templates, colours and fonts*.
- Show it: *Present your deck*.`,
  },
  {
    slug: 'choose-a-template', section: S1, sortOrder: 2,
    title: 'Choose a template',
    summary: 'Start from a ready-made template, or switch the design of any deck in one click without losing your words.',
    seoDescription: 'Browse SlidesDone templates by category, start a deck from one, and switch the design of an existing deck while keeping its content.',
    body: `Templates decide how your slides look: the layouts, colours, fonts, picture frames and decorations. Every template is fully editable, and you can change it at any time.

## Browse templates

Open **Templates** in the left menu of the home screen. Templates are grouped by what they are for (Pitch, Sales, Marketing, Education, Business & Strategy and more), and the newest ones are shown first.

![The templates page](/guide-media/templates-page.jpg "Templates by category, the newest first.")

Click a template to see all its slides, then press **Use this template**. You get a ready-made story in that design, and the editor opens offering to fill it with your own content. You can also search templates by name or mood.

## Change the template of a deck you already have

In the editor, press **Style** at the bottom, then the **Templates** tab. Click any template and the whole deck is redrawn in it. Your words, pictures and figures stay; only the look changes. If you do not like it, press **Undo** (or Ctrl/Cmd + Z).

![Templates in the Style panel](/guide-media/style-templates.jpg "Your deck's own category comes first; click a template to restyle every slide.")

## Free and premium templates

A free account includes three templates in every category. The others carry a **PRO** label and are part of the Pro, Gold and Premium plans; choosing one on a free account shows what the plans include, and nothing changes.

## Tips

- Light and dark templates exist in every category: pick the one that suits the room you present in.
- A template is only the starting look. You can still change colours, fonts and backgrounds (see *Change templates, colours and fonts*).`,
  },
  {
    slug: 'plans-and-credits', section: S1, sortOrder: 3,
    title: 'Plans and credits',
    summary: 'What credits are, what uses them, how to see what you have left, and how to change or cancel your plan.',
    seoDescription: 'How SlidesDone plans and credits work: what uses credits, where to see your balance, upgrading, top-ups and cancelling.',
    body: `SlidesDone has three paid plans, **Pro**, **Gold** and **Premium**, and a free account to try it. The current prices and everything each plan includes are always on the [pricing page](/pricing).

## What a free account can do

A free account can build decks with AI, edit them in the editor and use Edit with AI. Presenting, sharing, exporting and Ask are part of the paid plans, and a free deck carries a small SlidesDone mark.

## What credits are

Credits pay for AI work. Each plan includes an amount of credits every month, shown on your billing page.

- **Uses credits**: writing a deck, Edit with AI, Quick edits, Ask, reading pictures and recordings, making pictures with AI, and live web research.
- **No credits**: everything you do yourself in the editor (typing, moving, styling, adding tables and charts by hand), presenting, sharing, comments and exports.

The assistant and the menus show what an AI action costs, and credits for AI work that fails are given back.

## See your plan and credits

Open **Billing** in the left menu. The **Plan & credits** page shows your plan, when it renews, the credits you have left this period, and your plan limits (decks a month, slides per deck).

![The billing page](/guide-media/billing-page.jpg "Your plan, your credits, and when they reset.")

## Change plan, buy credits, cancel

- **Change plan**: press **Change plan**. Payments are handled securely by Razorpay.
- **Buy credits**: ran out before the reset? **Buy credits** buys your plan's credits again; your plan and renewal date stay the same, and bought credits do not expire.
- **Cancel subscription**: whenever you like. You keep your plan until the end of the period you paid for. Plan credits do not roll over to the next period.

## What the paid plans add

| | Pro | Gold | Premium |
|---|---|---|---|
| Present, share, Ask | yes | yes | yes |
| Export | PowerPoint, PDF, JPG | + PNG and HTML | + PNG and HTML |
| All templates, Use a file's design, Wikipedia research | yes | yes | yes |
| Brand kits, Morph animations, live web research | | yes | yes |

Credits, deck limits and prices are on the [pricing page](/pricing).`,
  },

  // ─── Create from your material ────────────────────────────────────────────────────────────────────
  {
    slug: 'make-a-deck-from-your-files', section: S2, sortOrder: 11,
    title: 'Make a deck from your files',
    summary: 'Attach a PDF, Word, PowerPoint, Excel or CSV file and the AI builds the deck from what is in it, citing where each fact came from.',
    seoDescription: 'Turn a PDF, Word document, PowerPoint, Excel or CSV file into a presentation with SlidesDone, using only the facts in your file.',
    body: `When you attach your own material, the AI builds the deck from it: your facts, your figures, your words. It does not add numbers or claims that are not in your file.

![Making a deck from a Word file](/guide-media/from-file.mp4 "Attach a file, say what you want, and press Start.")

## 1. Attach the file

On the **Home** screen press **Add files or links**. In the window that opens, choose your file.

![The Add sources window](/guide-media/sources-dialog.jpg "Files, links, pasted text and more, all from one window.")

The window has five tabs: **Upload file**, **Website link**, **YouTube / captions**, **Paste text** and **Wikipedia & web**. On **Upload file** you can add:

| Kind | Up to |
|---|---|
| PDF | 10 MB (it must contain real text, not only pictures of pages) |
| Word (.docx), PowerPoint (.pptx), Excel (.xlsx), CSV and e-mail (.eml) | 15 MB |
| Text and Markdown | 1 MB |
| Pictures, audio and video | see *Make a deck from a picture, audio or video* |

**More about file types and credits** in the window lists the details. Press **Add source**. The file appears as a chip under the prompt box. You can attach several files to one deck.

![A file attached to the prompt](/guide-media/home-with-file.jpg "The attached file shows under the prompt box.")

## 2. Say what you want from it

Type what the deck should be, for example *Make a 6 slide project update from this plan* or *A 10 minute training on the safety rules in this document*. Then press the arrow, check **Here's what I understood**, and press **Start**.

## What happens with your file

- Spreadsheets keep their rows and columns, Word and PowerPoint tables keep their cells, so figures stay exact.
- Slides that use facts from the file remember where they came from (the page, the slide or the sheet).
- Sources are private to you. The AI treats them as reference data only, and cites them on slides.

## Tips

- Old .doc, .xls and .ppt files: open them and save them in the newer format first.
- To keep the look of your own PowerPoint, see *Use your own PowerPoint's design*.
- Later, in the editor, you can attach more files in the **Edit with AI** panel (the paperclip) and ask for charts and tables from them.`,
  },
  {
    slug: 'make-a-deck-from-a-link', section: S2, sortOrder: 12,
    title: 'Make a deck from a website or Google link',
    summary: 'Paste a web page, Google Doc, Sheet or Slides link and the AI builds the deck from that page, including its tables.',
    seoDescription: 'Paste a web page or a Google Docs, Sheets or Slides link into SlidesDone and the AI builds an editable presentation from that page, tables included.',
    body: `A link works like a file: the AI reads the page and builds the deck from it.

## Add a link

1. On the **Home** screen press **Add files or links**.
2. Choose the **Website link** tab and paste the address of a public web page, or a Google Docs, Sheets or Slides link.
3. Press **Add source**, then describe the deck you want and press the arrow.

You can also paste a link straight into the prompt; SlidesDone notices it and reads the page.

## What is read

- The main text of the page, without menus, adverts and footers.
- The **tables** on the page, cell by cell, so figures stay exact (useful for charts later).
- Google files must be shared so that anyone with the link can view them.

## When a page cannot be read

Some sites refuse automated reading, need a login, or draw their content with scripts. SlidesDone tells you in plain words and never works around it. Copy the text from the page and use the **Paste text** tab instead.

## YouTube

YouTube pages are not read directly as a source. For a public video, paste its link into the free **YouTube to PPT** tool on the website (/free-tools/youtube-to-ppt) and press *Make slides*; or use the **YouTube / captions** tab: paste the video's transcript (YouTube's *Show transcript*) or upload its caption file (.srt or .vtt). See *Make a deck from a picture, audio or video*.`,
  },
  {
    slug: 'make-a-deck-from-pictures-audio-video', section: S2, sortOrder: 13,
    title: 'Make a deck from a picture, audio or video',
    summary: 'Turn notes, a whiteboard photo, a screenshot, a recording or a video transcript into a presentation.',
    seoDescription: 'Turn a photo, whiteboard picture, screenshot, audio recording or video transcript into a presentation with SlidesDone. Here is how it works.',
    body: `Not everything starts as a document. SlidesDone can read pictures and listen to recordings.

## Pictures

Add a JPG, PNG or WebP picture with **Add files or links**, **Upload file**: handwritten notes, a whiteboard, a printed page, a screenshot, a table or a chart. The AI writes down what it can read exactly, including the figures of a table or a chart, and never guesses a number it cannot see. A plain photo is kept so it can be shown on your slides.

You can also paste a screenshot straight into the prompt box (Ctrl/Cmd + V).

## Audio and video

Upload your own recording (a lecture, a meeting, a voice note) the same way. The recording is transcribed, videos are also read off the screen, and the deck is made from what was said. Long recordings take a little while; the window shows the progress.

## YouTube videos

Choose the **YouTube / captions** tab and paste the video's transcript, or upload its caption file (.srt, .vtt). Timestamps are kept so slides can point at the moment in the video.

## Credits

Reading a picture or a recording uses credits; the window tells you how many before you add it. If reading fails, nothing is charged.`,
  },
  {
    slug: 'research-with-wikipedia-and-the-web', section: S2, sortOrder: 14,
    title: 'Research with Wikipedia and the web',
    summary: 'Let SlidesDone find facts for you: Wikipedia articles on Pro, live web search on Gold and Premium, always with sources.',
    seoDescription: 'Add facts to a presentation with Wikipedia on Pro, or live web search on Gold and Premium, always with the sources shown, in SlidesDone.',
    body: `When you do not have material of your own, SlidesDone can research the topic.

## Wikipedia (Pro, Gold and Premium)

In **Add files or links** choose the **Wikipedia & web** tab, type the topic and pick **Wikipedia**. Up to three matching articles are added as sources, and the slides cite them. This is free.

## Live web search (Gold and Premium)

Pick **Live web search** to get current facts from the web, with the pages used listed as sources. It costs credits (the window shows how many) and is refunded if nothing is found.

## Good to know

- Research results are sources like a file: the deck only uses what they say.
- Check important figures against the sources listed on your slides before you present them.`,
  },
  {
    slug: 'use-your-own-powerpoint-design', section: S2, sortOrder: 15,
    title: "Use your own PowerPoint's design",
    summary: "Upload your company's PowerPoint and make new decks in the same colours, fonts, backgrounds and layouts.",
    seoDescription: "Upload your company's PowerPoint and make new SlidesDone presentations in the same colours, fonts, backgrounds and layouts. For Pro, Gold and Premium.",
    body: `On the Pro, Gold and Premium plans you can make new decks that look like your own PowerPoint.

## How

1. On the **Home** screen, open **Start from** under the prompt box and choose **Use a file's design**.
2. Upload a PowerPoint (.pptx) or a PDF made in PowerPoint, Google Slides, Canva or Keynote (up to 15 MB), or pick one you uploaded before.
3. Describe the new deck and press the arrow. The AI writes your topic into the file's layouts. Or choose to get the slides with empty boxes to type into yourself.

## What is kept, and what is not

- **Kept**: colours, fonts, backgrounds and slide layouts.
- **Never copied**: the original words and photos.
- A PDF is rebuilt from what each page draws, so spacing is close to the original but not exact. PDFs that are only pictures of pages, and portrait documents, are refused with a plain message.`,
  },

  // ─── Edit your deck ───────────────────────────────────────────────────────────────────────────────
  {
    slug: 'the-editor', section: S3, sortOrder: 21,
    title: 'The editor: text, tables, charts and pictures',
    summary: 'Edit every slide yourself: type, move and resize, add tables, charts, shapes and pictures, and change backgrounds. No credits needed.',
    seoDescription: 'How to use the SlidesDone editor: edit text, add tables, charts, shapes and pictures, and change slide backgrounds.',
    body: `Everything on a slide is a real object you can change: text boxes, shapes, pictures, tables and charts. Working in the editor yourself never uses credits.

![Adding a table and a chart](/guide-media/editor-basics.mp4 "A new slide, a table from the grid, a bar chart, and its figures changed in the chart window.")

## Text

- **Click** a text box to select it; **double-click** to type in it.
- Drag to move it, drag a corner to resize it.
- When text is selected, the toolbar shows font, size, colour, bold, alignment, lists and spacing.
- Press **Text** in the top toolbar to add a new text box.

## Slides

- **+ New slide** adds a slide after the one you are on; the arrow next to it opens the layout gallery (*Title and content*, *Two content*, *Title only* and more).
- Drag slides in the list on the left to reorder them; the **...** button on a slide duplicates, moves or deletes it, changes its layout or colours, and downloads it.
- **Speaker notes** under the slide are for you only; they show in the speaker view when you present.

## Tables

Press **Table** and choose the size on the grid (for example 4 rows by 3 columns). Click a cell to type. Select the table to add or remove rows and columns, merge cells, change colours and align text.

## Charts

Press **Chart** and choose a type: bar, line, area, scatter, pie or doughnut. **Double-click** the chart to open its data window: each row is a category, each column a series. The preview shows the chart as it will look on the slide.

![The chart data window](/guide-media/chart-dialog.jpg "Type your figures; add a category or a series with the plus buttons; choose the type, colours, legend and more.")

In the same window you can choose bars side by side, stacked or sideways, show or hide the figures, add a trend line and pick colours.

![A slide with a table and a chart](/guide-media/editor-table-chart.jpg "Tables and charts are real, editable objects, also in PowerPoint.")

## Pictures and shapes

- **Media**: upload a picture, choose one from your media library or the template's pictures, or create one with AI.
- **Shapes**: rectangles, circles, arrows, lines, callouts and more.
- Select a picture to crop it, replace it, make one with AI, or remove its background.

## Background, grid, undo

- **Background**: a colour, a gradient, a pattern or a picture, for one slide or all of them.
- **Grid**: show a grid and snap objects to it.
- **Undo / Redo** (Ctrl/Cmd + Z, Ctrl/Cmd + Shift + Z) undo any change, including changes made by the AI.`,
  },
  {
    slug: 'edit-with-ai', section: S3, sortOrder: 22,
    title: 'Edit with AI',
    summary: 'Change your deck by asking: rewrite, shorten, add slides, change layouts, colours, pictures and animations, in plain words.',
    seoDescription: 'Use the SlidesDone AI assistant to edit slides by chat: rewrite text, add slides, change layouts, colours and pictures.',
    body: `**Edit with AI** is an assistant that changes your deck when you ask. It is on every plan, the free one included, and each change uses credits.

![Asking the AI to change a slide](/guide-media/edit-with-ai.mp4 "Ask in plain words; the change appears on the slide, and Undo takes it back.")

## Open it

Press **Edit with AI** at the bottom of the editor. The panel opens on the right with ideas to start from.

![The AI assistant panel](/guide-media/ai-panel.jpg "Start from an idea, or type your own request.")

The line above the message box shows what the assistant is working on: the slide on screen, or the objects you have selected. Select a text box first and say *rewrite this* to change only that box.

## What you can ask

- **Words**: *make slide 3 shorter*, *rewrite this in a friendlier tone*, *translate the deck into Hindi*, *add speaker notes to every slide*.
- **Slides**: *add a slide about pricing after slide 4*, *delete slide 6*, *move slide 2 to the end*, *merge slides 3 and 4*.
- **Layouts**: *make slide 5 a timeline*, *show this as two columns*.
- **Look**: *make the deck dark*, *use our brand colours*, *give slide 2 a navy background*.
- **Pictures**: *add a photo of a coffee cup to slide 3*, *remove the background of this picture*.
- **Objects**: *make the title bigger*, *align these to the left*, *add a shadow to the picture*.
- **Motion**: *animate every slide*, *make the bullets appear one by one*.
- **Data**: *make a chart and a table from my attached sheet* (see *Charts and tables from your data*).
- **The whole deck**: *make the whole deck more formal*, *give every slide a shorter title*.

![The result of an AI edit](/guide-media/ai-panel-done.jpg "The reply says exactly what changed; Undo takes it all back in one step.")

## You stay in control

- Every reply says exactly what changed, checked on your deck. If something could not be done, it says so and why.
- **Undo** takes back a whole AI change in one step.
- Locked slides are never changed by the AI.
- The assistant never invents figures: numbers must come from you, your slides or your attached sources.

## Quick edits

**Quick edits** (next to Edit with AI) has one-click actions for the slide on screen: **Improve writing**, **Expand text**, **Make shorter**, **Simplify language**, three tones, **Rewrite text**, **Fix spelling and grammar**, **Generate speaker notes**, and **Redesign slide (new layout)**. The menu shows what each one costs.

![The Quick edits menu](/guide-media/quick-edits.jpg "One-click edits for the slide on screen.")

## Attach material while editing

Press the paperclip in the message box to attach a file or link, or paste a link into your message, and ask the assistant to use it.`,
  },
  {
    slug: 'charts-and-tables-from-your-data', section: S3, sortOrder: 23,
    title: 'Charts and tables from your data',
    summary: 'Ask for a chart or table and SlidesDone builds it from your real figures: typed, on your slides, in an attached file or PDF, or on a web page.',
    seoDescription: 'Create charts and tables with AI in SlidesDone from your own data: typed figures, Excel and CSV files, PDFs, web pages and existing slides.',
    body: `Ask the AI assistant for a chart or a table, and it finds the real figures, checks them and builds editable charts and tables. It never invents a number.

![A chart and a table from typed figures](/guide-media/chart-data.mp4 "Type the figures in your message; a new slide with the chart and the table appears.")

## Where the figures can come from

| You say | The figures come from |
|---|---|
| *Create a bar chart of quarterly sales: Q1 40, Q2 60, Q3 80, Q4 100* | your message |
| *Turn the table on slide 4 into a chart* | your slides |
| *Read the attached Excel file and chart sales by region* | an attached sheet or CSV |
| *Use the attached PDF and make a line chart of revenue over five years* | the text of a PDF or document |
| *Use this page and make a chart of the monthly sales* plus a link | a web page and its tables |

## How to ask

Open **Edit with AI** and say what you want to see:

- **What to make**: a chart, a table, or both; figure cards (key numbers) for a dashboard.
- **Which figures**: *monthly sales*, *the top five regions*, *Nexon and Punch month by month*.
- **The kind of chart**, if you have one in mind: bar, line, area, pie, doughnut, scatter, sideways bars. If you do not say, a fitting one is chosen: a line for figures over time, a doughnut for shares of a whole, bars to compare.
- **Where**: by default it goes on a new slide after the one on screen; say *after slide 8* or *on this slide* to choose.

![A chart and a table made from data](/guide-media/chart-data-result.jpg "The chart and the table show the same figures, and the source is named at the foot of the slide.")

## Checked, not guessed

- Figures are copied from the source by code, not typed by the AI; figures read from a PDF or a sentence are each checked against the page they came from.
- A missing figure stays missing: it is left out of the chart (never shown as 0) and the reply says so.
- If the figures you ask for are not there (for example *profit* when the file only has revenue), the reply says what is missing and nothing is made up.
- The source is named at the foot of the slide (for example *Source: annual-report, p. 1*), and you can delete that line.

## Big tables and readable charts

- A small table sits beside or under its chart; a big one gets its own slide right after the chart.
- When there are too many bars for one chart, the chart shows the biggest items and the table keeps them all.

## Change them afterwards

The chart and the table are ordinary, editable objects: double-click the chart to change figures, colours or the type, or ask *make it a line chart instead* with the chart selected. Undo takes the whole change back.

## Good to know

- **3D**: ask for "a 3D bar chart" or "a 3D pie", or tick **3D** in the chart window. 3D is for upright columns and pies; for other kinds you get a flat chart with the same figures, and the reply says so. A 3D chart has no trend line or highlighted bar.
- Reading figures out of PDFs or sentences uses a little more credit than charting a table.`,
  },
  {
    slug: 'ask-your-deck', section: S3, sortOrder: 24,
    title: 'Ask your deck questions',
    summary: 'Use the Ask tab to get answers about your presentation and its sources without changing anything.',
    seoDescription: 'Use the Ask tab in SlidesDone to get answers about your presentation and its sources, without changing a single slide. For Pro, Gold and Premium.',
    body: `The **Ask** tab of the AI assistant answers questions about your deck and its sources. It never changes your slides. It is on the Pro, Gold and Premium plans.

## How

Open **Edit with AI** and switch to **Ask**. Type a question, for example:

- *What is the main message of this deck, in one sentence?*
- *Which slide talks about pricing?*
- *What does the attached report say about costs?*
- *What questions might the audience ask about slide 5?*

![An answer in the Ask tab](/guide-media/ask-answer.jpg "Answers come from your slides and your sources; nothing on the slides changes.")

## Good to know

- Answers use your slides and the sources attached to the deck.
- Select a picture and ask about it, and the assistant looks at the picture itself.
- Each question uses a small amount of credit.
- When you want something changed, switch back to **Edit**.`,
  },
  {
    slug: 'animations-and-transitions', section: S3, sortOrder: 25,
    title: 'Animations, transitions and Morph',
    summary: 'Make objects appear, move and disappear, choose how slides arrive, and use Morph to move objects smoothly between slides.',
    seoDescription: 'Make objects appear, move and disappear, choose how slides arrive, and use Morph to move objects smoothly between slides in SlidesDone.',
    body: `Motion helps people follow your story. SlidesDone has three kinds.

## Animations: objects on a slide

Select an object and press **Animations** in the top toolbar. Choose an effect: how it **enters** (Appear, Fade In, Fly In, Zoom In, Rise Up, Bounce In and more) or how it is **emphasised** (Pulse, Grow / Shrink, Spin, Shake and more). Then, under **Timing**, set when it starts (on click, or with or after the one before), its duration, delay, easing and repeats.

![The animations panel](/guide-media/animations-panel.jpg "Choose an effect, then when it starts and how long it takes.")

Animations play in order: **Earlier** and **Later** change the order, **Animation pane** lists them all, **Add animation** gives one object several effects, and **Preview** plays the slide.

## Transitions: how a slide arrives

Press **Transitions** and choose how the slide arrives: **None**, **Fade**, **Slide**, **Zoom**, **Push**, **Wipe** or **Morph**, the direction it comes from, its duration and easing. Tick **After** to move on by itself after some seconds. **Apply to all slides** copies it to every slide.

![The transitions panel](/guide-media/transitions-panel.jpg "Choose how the slide arrives, and for how many slides.")

## Morph (Gold and Premium)

Morph moves objects that appear on two slides smoothly from where they are on one to where they are on the next, like PowerPoint's Morph. Choose **Morph** as the transition of the second slide (the first slide has nothing to morph from); **Morph check** shows which objects will move. For decks made to morph from start to finish, tick **Morph animation** when you create the deck, or start from a Morph animation template.

## By asking

You can also ask the AI assistant: *animate every slide*, *make the bullets appear one by one*, *use a fade between all slides*.`,
  },

  // ─── Brand and design ─────────────────────────────────────────────────────────────────────────────
  {
    slug: 'change-templates-colours-and-fonts', section: S4, sortOrder: 31,
    title: 'Change templates, colours and fonts',
    summary: 'Use the Style panel to restyle the whole deck: another template, a colour palette, light or dark, and fonts.',
    seoDescription: 'Restyle a whole deck in SlidesDone with the Style panel: switch the template, pick a colour palette, go light or dark, and change the fonts.',
    body: `The **Style** panel changes the look of the whole deck at once. Your words, figures and pictures stay as they are.

## Open the Style panel

Press **Style** at the bottom of the editor.

![The Style panel](/guide-media/style-templates.jpg "Tabs for Templates, Layouts, Colors, Fonts, Design and Brand.")

## Templates

Click any template to redraw every slide in its design. Your deck's own category is listed first. See *Choose a template*.

## Colours

Open **Color palette** at the top of the panel and pick one of the palettes, grouped by colour (blues, greens and more), or go back to the template's **Original** colours. Every slide is recoloured, and text is kept readable on its background. The **Colors** tab has more choices.

![Colour palettes](/guide-media/style-palettes.jpg "Pick a palette, or go back to the template's original colours.")

## Fonts

The **Fonts** tab sets the fonts for headings and body text across the deck.

## One slide only

To change just one slide, select it and use **Background** in the top toolbar, or ask the AI assistant (*make slide 2 navy*).

## Undo

Every style change is one step: **Undo** puts the previous look back.`,
  },
  {
    slug: 'your-brand-kit', section: S4, sortOrder: 32,
    title: 'Your brand kit: logo, colours and fonts',
    summary: 'Save your logo, brand colours and fonts once, then apply them to any deck in one click (Gold and Premium).',
    seoDescription: 'Save your logo, brand colours and fonts once in SlidesDone and apply them to any presentation in one click. Included with Gold and Premium.',
    body: `A brand kit keeps your company's look in one place: your colours, logo, pictures and fonts. Brand kits are on the Gold and Premium plans.

## Create a brand kit

In the editor, press **Style** and open the **Brand** tab.

![The Brand tab](/guide-media/style-brand.jpg "Create a kit, or read your brand from your website or a file.")

1. Press **New brand kit** and give it a name.
2. Pick your **Main** and **Accent** colours.
3. Upload your **logo** (PNG or JPEG, up to 2 MB; a wide logo on a transparent background works best) and, if you like, pictures you use often.
4. Tick **Default kit for new presentations** if new decks should start in it, and press **Save kit**.

## Or read it from your website or a file

Open **Get brand from a website, PowerPoint or PDF**, type your company website or choose a file. SlidesDone finds your colours and logo and shows what it found before you save. A file is read once and not kept; only the logo is saved.

## Apply it

Choose your kit and **Apply to** every slide or only this slide. The colours, fonts and logo are applied; **Back to the presentation's look** undoes it, and **Remove logo from every slide** takes the logo off.

## Themes from your brand

**Themes from your brand** shows templates in your brand colours, ready to apply to the whole deck.

You can also ask the AI assistant: *use my brand colours*, *put our logo on every slide*.`,
  },

  // ─── Present and share ────────────────────────────────────────────────────────────────────────────
  {
    slug: 'present-your-deck', section: S5, sortOrder: 41,
    title: 'Present your deck',
    summary: 'Show your slides full screen with animations, a speaker view, a highlight pointer and a drawing pen, right from the browser.',
    seoDescription: 'Present from the browser in SlidesDone: full screen with animations, a speaker view, a highlight pointer and a drawing pen for live emphasis.',
    body: `Press **Present** at the top right of the editor. The slideshow opens with your animations, transitions and Morph effects. Presenting is part of the Pro, Gold and Premium plans.

![Present mode](/guide-media/present-mode.jpg "Move the mouse to see the controls: slide number, play, full screen and options on the left; Go to editor, Share and Download on the right.")

## Keys

| Key | What it does |
|---|---|
| Right arrow, Space, Enter, Page Down | next step or slide |
| Left arrow, Backspace, Page Up | back |
| Home / End | first / last slide |
| N | show or hide your speaker notes |
| F | full screen |
| D | draw on the slide (Esc stops) |
| G | see all slides and jump to one |
| Esc | leave the slideshow |

## Slideshow options

The **...** button at the bottom left opens the options:

- **Speaker view**: a second window with the current slide, the next one, your notes and a clock, while the audience sees only the slides.
- **Speaker notes**: show your notes under the slide.
- **Draw**: draw on the slide to point something out.
- **Enable highlight in slides**: a soft red dot follows your mouse, like a laser pointer.
- **View slide thumbnails**: see all slides and jump to one.
- **Restart** and **Go to end**.
- Play on its own: every second, 3 or 5 seconds, and **Loop** to start again at the end.

## Tips

- **Go to editor** brings you straight back to editing.
- To present without internet, export the deck to PowerPoint or PDF first.`,
  },
  {
    slug: 'share-and-collaborate', section: S5, sortOrder: 42,
    title: 'Share, comment and work together',
    summary: 'Invite people to edit or comment, share a view-only link, and discuss slides with comments pinned where they belong.',
    seoDescription: 'Invite people to edit or comment on a SlidesDone presentation, share a view-only link, and discuss slides with comments pinned where they belong.',
    body: `Sharing and comments are part of the Pro, Gold and Premium plans.

## Share

Press **Share** at the top right of the editor.

![The Share window](/guide-media/share-dialog.jpg "Invite people by e-mail, or share a view-only link.")

- **Invite people**: type an e-mail address and choose **Can edit** or view and comment only, then press **Invite**. You can invite up to 10 people to a deck.
- People who can edit change the presentation with you. Anything the AI does while they edit uses your credits.
- People who can view and comment can look, present and comment.
- Nobody you invite can export, share, delete or rebuild the whole deck.
- **View-only link**: anyone with the link can view the deck. You can turn the link off at any time.
- People you invited find the deck under **Shared with me** on their home screen.

## Comments

Press **Comments** at the bottom of the editor. Write a comment on the slide on screen, or use **Pin to a spot** to attach it to one place on the slide. Others can reply, and you resolve a thread when it is done. **Open**, **Resolved** and **All** filter the list, and **Only this slide** shows the comments on the slide on screen.

![The comments panel](/guide-media/comments-panel.jpg "Comments are working notes: they never appear on the slides, in Present mode or in exports.")

You can also ask the AI assistant to summarise the comments or list the open ones.

## Working at the same time

Changes are saved as you go, and the word **Saved** next to the title confirms it. If someone else saved the deck while you were editing, SlidesDone tells you, and you choose between loading their version and keeping yours.`,
  },
  {
    slug: 'export-your-presentation', section: S5, sortOrder: 43,
    title: 'Export to PowerPoint, PDF and pictures',
    summary: 'Download your deck as an editable PowerPoint, a PDF, pictures of each slide, or a web page.',
    seoDescription: 'Download a SlidesDone presentation as an editable PowerPoint (PPTX), a PDF, a picture of each slide (PNG or JPG), or a web page (HTML).',
    body: `Exporting is part of the Pro, Gold and Premium plans.

## How

Press **Export** at the top right of the editor and choose a format.

![The Export menu](/guide-media/export-menu.jpg "Choose the format; the whole deck, or only some slides.")

| Format | Best for | Plans |
|---|---|---|
| **PPTX** | editing further in PowerPoint, Keynote or Google Slides: text, shapes, tables and charts stay editable | Pro, Gold, Premium |
| **PDF** | sending and printing, one page per slide | Pro, Gold, Premium |
| **JPG** | one picture per slide, smaller files | Pro, Gold, Premium |
| **PNG** | one sharp picture per slide | Gold, Premium |
| **HTML** | a web page of the deck | Gold, Premium |

At the top of the menu choose **All slides**, **This slide**, or **Slides** with a list such as *1-3, 5*. The slide menu (**...** on a slide) also has **Download this slide...**. Only the owner of a deck can export it.

![Sharing and exporting](/guide-media/share-export.mp4 "Share, Export and Comments, all at the top and bottom of the editor.")

## Good to know

- Charts in the PowerPoint file are PowerPoint's own charts, with their data, so you can edit the figures there.
- On a computer without one of the deck's fonts, PowerPoint shows a similar font instead.`,
  },
  {
    slug: 'history-and-versions', section: S5, sortOrder: 44,
    title: 'Undo, history and versions',
    summary: 'Undo any change, including AI changes, and go back to an earlier version of your deck without losing anything.',
    seoDescription: 'Undo any change in SlidesDone, including changes made by the AI, and go back to an earlier version of your deck without losing anything.',
    body: `## Undo and redo

**Undo** (Ctrl/Cmd + Z) and **Redo** (Ctrl/Cmd + Shift + Z) work for everything: your own edits, style changes and AI changes. A whole AI change is one undo step.

## Version history

Press **History** in the top toolbar. **Version history** lists the versions of the deck, newest first: *Your edits* (the current one), the deck *As generated*, and the versions around AI changes.

![Version history](/guide-media/history.jpg "Earlier versions of the deck; restore any of them.")

Press **Restore** next to a version to go back to it. Restoring creates a new version, and nothing is deleted: you can always go forward again.`,
  },
  {
    slug: 'one-deck-many-customers', section: S5, sortOrder: 45,
    title: 'One deck, many customers',
    summary: 'Fill one presentation from an Excel or CSV list: each customer gets a PowerPoint file or a private link with their own name, price and details.',
    seoDescription: 'Personalise one presentation for every customer in an Excel or CSV list: a PowerPoint file for each one, or a private link that shows who opened it.',
    body: `Making a version for every customer is part of the Gold and Premium plans.

You write the deck once. The words that change, such as the company or the price, come from your list.

## Prepare the list

Use an Excel file (.xlsx) or a CSV file: one row of column names, then one row for each customer. For example *Company*, *Contact*, *Price*. Prices and dates appear on the slides as they look in Excel.

## Mark what changes

1. Open the deck and press **Export**, then **One for each customer**.
2. Choose your file.
3. In **Match**, see which column fills each gap. A gap is a column's name in curly brackets, like {Company}, written anywhere on a slide.

Is the deck already written for one customer? Under **Turn words into a gap**, type their name as it is on the slides, choose the column and press **Replace**. Every place it appears becomes a gap.

![Matching gaps to columns](/guide-media/customers-match.jpg "Each gap on the slides is filled from a column of your list.")

## Check every version

**Check** shows the slides that change, customer by customer. Empty cells and words that are too long are pointed out, and you can correct a customer's details right there.

## Send

- **PowerPoint files**: one editable file for each customer, together in one download.
- **Private links**: each customer opens only their own version. You can add a password or an end date, and you see who opened theirs.

![Files and links for each customer](/guide-media/customers-send.jpg "Copy a customer's link, download their file, or end a link.")

## Good to know

- Change the deck or the list later, and the links show the change.
- Upload a corrected file with **New file**: customers with the same name keep the link you already sent.
- Only you can see the list. The people you invite to the deck cannot.`,
  },
]

/** the shipped guides: the guides above, with the sections of guide-additions.ts appended to the nine they were written for */
export const GUIDES: Guide[] = BASE_GUIDES.map((g) => {
  const a = GUIDE_ADDITIONS.find((x) => x.slug === g.slug)
  if (!a) return g
  if (!g.body.endsWith(a.after)) throw new Error(`Guide "${g.slug}" no longer ends with the line its added sections follow`)
  return { ...g, body: g.body + a.add }
})
