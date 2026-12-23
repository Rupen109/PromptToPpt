import type { BlogArticle } from './index.ts'

/**
 * Written 2026-12-24 from the competitor study (MagicSlides' Gemini PPT maker page and its "how to use gemini canvas" blog), and widened the same day for the India keyword data
 * ("gemini ai ppt maker", "gemini ppt maker", "gemini ppt", "gemini ai ppt", "gemini canvas"). Every statement about Google's features was read on Google's own help pages on
 * 24 December 2026: support.google.com/gemini answers 16047321 (Canvas), 13275745 (Gemini Apps: files from chats) and 17094507 (tasks: files Gemini can create), and support.google.com/docs
 * answers 16961475 (Gemini in Google Slides), 17111393 (generate presentations), 16443280 (images in Slides and Vids), 6055139 (Office files) and 49114 (download a file). Where a page did
 * not say something (for example a direct .pptx export from Canvas) the article says so. No outside links (seed-blog.test.ts).
 */
const article: BlogArticle = {
  slug: 'how-to-make-a-presentation-with-gemini',
  title: 'How to Make a Presentation with Gemini: Gemini Canvas, Google Slides and PowerPoint',
  summary: 'Three ways to make a Gemini PPT: Gemini Canvas, Gemini in Google Slides, or a Gemini AI PPT maker. What Google\'s own help pages say each can do, how to get a PowerPoint file, prompts to copy, and what to check.',
  seoTitle: 'Gemini PPT Maker: Make Slides with Gemini AI',
  seoDescription: 'Use Gemini as a PPT maker: make slides in Gemini Canvas or Google Slides, get a PowerPoint file, and copy prompts, with what Google\'s help pages say about each.',
  tags: ['tutorials', 'ai presentations', 'prompts'],
  coverUrl: '/blog-media/how-to-make-a-presentation-with-gemini/cover.jpg',
  coverAlt: 'Make a presentation with Gemini: three steps, ask in Canvas, build the slides, download and edit, each with a finished slide',
  featured: false,
  sortOrder: 11,
  plannedFor: '2026-12-24',
  authorName: 'Rupen Bhimani',
  body: `Google's Gemini can help you build a presentation, but there is more than one place to do it, and they do not all give you the same kind of file. A Google Gemini PPT can mean slides made in Gemini Canvas, slides made inside Google Slides, or a PowerPoint file made by a tool that runs on Gemini models. If you simply want a designed deck you can edit, the [Gemini AI PPT maker](/gemini-ppt-maker) lets you type a topic and start straight away.

This guide covers the three common routes, what Google's own help pages say about each, how to end up with a PowerPoint file, and prompts you can copy. Everything about Google's features below was read on Google's help pages on 24 December 2026. Gemini changes quickly, so check the page in front of you for the latest limits, plans and languages.

## Three ways to make slides with Gemini

| Way | Where | You get |
|---|---|---|
| 1. Canvas | In the Gemini app | A slide deck you can edit with Gemini, then send to Google Slides or save as PDF |
| 2. Gemini in Google Slides | Inside Google Slides | Slides generated and edited in your own Slides file |
| 3. An AI PPT maker built on Gemini | A separate website | A designed deck you can edit and download |

## Way 1: make slides in Gemini Canvas

Gemini Canvas is a workspace inside the Gemini app. As Google's Canvas help page says (read 24 December 2026), you can collaborate with Gemini in Canvas to create or edit a doc, an app, slides or code. You need to be signed in to Gemini Apps.

**How to start a deck in Canvas**

1. Go to gemini.google.com and sign in.
2. Choose **Canvas** from the options below the text box.
3. Ask for slides in your prompt. The help page's example prompt begins "Create a slide presentation about…", so include that instruction to get a deck rather than a document.
4. Read the draft, then ask Gemini to change what you want: shorter text, a different order, a new slide.

When the deck is ready, the same page says you can click **Export to Slides** to open it in Google Slides, or export the slides as a PDF. The Canvas page does not mention PowerPoint (.pptx) as an export choice, so the route to PowerPoint is through Google Slides, covered below.

**What Canvas is good for**

Canvas suits early drafts: you see the deck take shape beside the chat and can keep asking for changes. It is a good place to try a structure, test a title or turn rough notes into a first set of slides. For a deck you will present to a class or a client, plan to finish it in an editor made for slides.

## Way 2: use Gemini in Google Slides

Google also has Gemini inside Google Slides. As its help pages say (read 24 December 2026), you can create a new slide or several slides at once in an existing presentation, and edit the design or content of one or more slides with a prompt. Google's examples include changing bullet points across slides into concise summaries and making the tone of all slides more formal.

A separate page says Gemini can generate a whole presentation in Slides. It first drafts a plan, with an overview, reference sources and an outline for each slide, which you can edit before you approve it. The page asks you to keep the tab open until the presentation is ready, as this may take a few minutes.

For pictures, Google's page on images says you can open **Insert**, then **Help me visualize**, then **Image**, to generate a picture with Gemini. It also says generated images are for use only within Google Slides and Google Vids.

Google's pages also set the conditions. They say these features require an eligible Google Workspace or Google AI plan, that they are available in Google Workspace Experiments (a trusted-tester programme for personal accounts), and that they are currently available on desktop and in English only. If you do not see them, one of those is the likely reason.

## From Gemini to a PowerPoint file

Many people need a .pptx file for a classroom computer, a client or a company template. There are two routes in Google's help.

**Through Google Slides.** Google's page on creating, viewing and downloading files says to open the file, click **File**, then **Download**, and choose a file type. Its page on working with Office files lists presentations (.pptx) among the file types you can download or save to an Office format. After downloading, open the file in PowerPoint and check the fonts, spacing and any animations, because they can differ between the two apps.

**From a Gemini chat.** Google's Gemini Apps help page says Gemini can create and edit files in your chats, lists "Slide decks like Google Slides or PPTX" among them, and says that for most formats you can download the file to your device. A separate page on tasks lists presentations (.pptx) among the files Gemini can create, with its own conditions: you must be 18 or over and signed in with a personal Google Account, and it names the countries where it is not available. Check that page for your account.

## Way 3: use a Gemini AI PPT maker

A presentation maker built on Gemini takes the same family of AI models and puts a design system and an editor around them, so you do not have to arrange slides yourself. SlidesDone's AI runs on Google's Gemini models. You describe the deck, or start from a PDF, a Word file, a spreadsheet, a web link or a YouTube video, and get a designed, editable first draft. You can then change any slide by asking in plain words with **Edit with AI**, which is on every plan, the free one included.

On the [Gemini PPT maker](/gemini-ppt-maker) page you type your topic and start straight away. If you already have a Gemini answer, paste it into the free [ChatGPT and Gemini to PPT tool](/free-tools/chatgpt-to-ppt), which removes the chat formatting and shows you a clean slide-by-slide outline before you build the deck. The free [text to PPT tool](/free-tools/text-to-ppt) does the same for your own notes.

A Gemini AI PPT made this way stays editable: you can change the words, pictures, layout and design of any slide, by hand or by asking.

## Gemini PPT prompts you can copy

Fill in the brackets and delete what you do not need. These work in Canvas, in Gemini in Slides, and in a presentation maker. For the thinking behind them, read [how to write a prompt that gets a better presentation](/blog/prompt-to-ppt-how-to-write-a-presentation-prompt).

**For a class or college project**

> Create a slide presentation about [topic] for my [class 12 / BBA first-year] project. It should be [10] slides for an [8]-minute talk to my classmates. Include an introduction, [3] main points with one real example each, a summary and a references slide. Use simple English, and do not add numbers you cannot name a source for.

**For work**

> Create a slide presentation about [project or proposal] for [my manager / the client]. The goal is [the decision you want]. Make it [8] slides: the situation, the problem, our recommendation, the cost and benefit, the plan and the next step. Use only the facts in these notes: [paste notes].

**From your own material**

> Create a slide presentation from the notes below. Keep my headings as slide titles, keep each slide to a headline and at most four short points, and suggest one chart or picture for each slide. Notes: [paste notes]

If you have not settled on a topic, the [PPT topic lists](/ppt-topics) have hundreds of ideas, each with an angle.

## Which way is right for you?

- **You live in Google's apps and want to stay there:** Canvas or Gemini in Slides, then export.
- **You need PowerPoint:** Google Slides and its **Download** menu, or a presentation maker that gives you a PowerPoint file.
- **You want a designed deck quickly without arranging anything:** a presentation maker built on Gemini.
- **You want a free way to start:** SlidesDone's free plan makes and edits decks every month with no card, and the paid plans add downloads as PowerPoint and PDF.

## Checks before you present a Gemini deck

AI-written slides need the same checks as any draft.

- **Verify every fact, number and name.** If you cannot find a source, remove it or call it an estimate.
- **One idea per slide.** Cut anything that does not serve the point. [Seven rules for clear, readable slides](/blog/presentation-design-principles) explains how.
- **Look at the pictures.** Make sure they say what you mean and that you are allowed to use them where you are presenting.
- **Open the final file where you will present.** Fonts and animations can change when a deck moves between apps.
- **Say it your way.** Add one story or example only you can tell, and rehearse with notes. The free [speaker notes generator](/free-tools/speaker-notes-generator) drafts what to say for each slide.

## Frequently asked questions

### Can Gemini make a PowerPoint?

Google's pages say Gemini can make slide decks in Canvas and in Google Slides, that you can download a Google Slides deck as a PowerPoint (.pptx) file, and that Gemini Apps can create PPTX slide decks in chats. Which of these you can use depends on your account, so check the current pages.

### What is Gemini Canvas?

It is a workspace in the Gemini app where you create and edit a doc, an app, slides or code together with Gemini. For slides, Google's page says you can then send the deck to Google Slides or save it as a PDF.

### Is Gemini free for making presentations?

Google's Canvas page names no plan, but its Slides pages say Gemini in Google Slides requires an eligible Google Workspace or Google AI plan, with access for personal accounts through Google Workspace Experiments. Check Google's pages for your account. SlidesDone's free plan also makes and edits decks every month.

### What is a Gemini AI PPT maker?

It is a presentation tool that uses Google's Gemini models to write the slides and its own design system to lay them out. On SlidesDone you type a topic, get an editable deck, and change any slide by asking.

### Can Gemini make slides in Hindi or other languages?

Google's Slides pages say the Gemini features in Slides are currently available in English only. SlidesDone writes decks in more than 100 languages, including Hindi, so you can describe your deck in your own language.

### Can I use Gemini's generated images in PowerPoint?

Google's page on images in Slides says generated images are for use only within Google Slides and Google Vids. If your deck is going to PowerPoint, use pictures you have the right to use there.

### What is the quickest way to try it?

Open the [Gemini PPT maker](/gemini-ppt-maker), type your topic and see the first draft. [Create a free SlidesDone account](/signup?from=blog-how-to-make-a-presentation-with-gemini) to keep editing it.

*Statements about Google's features were read on Google's own help pages on 24 December 2026. They change often, so check the current pages and your account. Gemini, Google Slides, Canvas and PowerPoint are trademarks of their owners.*`,
}
export default article
