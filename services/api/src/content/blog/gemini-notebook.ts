import type { BlogArticle } from './index.ts'

/**
 * "Gemini Notebook" (owner's request, 2026-12-24: "gemini has launched the notebook (notebook.google.com), write a trending post and a blog on it"). Searches it answers:
 * "gemini notebook", "notebooklm gemini notebook", "gemini notebook slide deck", "notebooklm slides", "gemini notebook ppt". Every statement about Google's product was read
 * on Google's OWN pages on 24 December 2026 (no outside link is allowed in an article, so they are named, not linked):
 *  - blog.google, 16 July 2026, "NotebookLM is now Gemini Notebook" (a standalone product, also in the Gemini app and Search; "more than 30 million people and over 600,000
 *    organizations"); Google Workspace Updates, 16 July 2026 (an extended rollout, no admin action, old links redirect);
 *  - Gemini Notebook Help, "Generate Slide Decks in Gemini Notebook" (Studio → Slide Deck; format, output language, length, sources and a description; generate now or review an
 *    outline first; download as PDF or PPTX; Start slideshow; Revise makes a new deck and does not use the sources; 18+; revision limits; "may contain visual or factual
 *    inaccuracies") and "Notebooks in Gemini Apps" (notebooks sync with the Gemini app; Slide Decks are made in Gemini Notebook);
 *  - notebook.google.com ("Understand anything"; Slide decks, Mind Maps, Audio Overviews, Video Overviews);
 *  - Google Workspace Updates posts of 21 October (more control over Slide Decks and Video Overviews), 18 November (sites from notes), 24 November (flashcards) and
 *    18 December 2026 (Immersive Audio Overviews and comics).
 * LEFT OUT: the "Gemini 4" upgrade (only third-party sites say it), prices and plan limits (they change, and the Help pages point to plan pages we did not read), the cloud computer
 * feature (Ultra/Pro rollout details differ by region and date). SlidesDone facts: plan data (services/api/src/billing/seed.ts) and the guides.
 */
const article: BlogArticle = {
  slug: 'gemini-notebook',
  title: 'Gemini Notebook: What It Is, What Changed From NotebookLM, and How to Make Slides From Your Sources',
  summary: 'Gemini Notebook is the new name for NotebookLM. What it does, what the Slide Deck feature makes from your sources, how to download a PPTX, and how to turn your notes into a deck you can design and edit.',
  seoTitle: 'Gemini Notebook: NotebookLM, Renamed, Explained',
  seoDescription: 'What is Gemini Notebook? The new name for NotebookLM: what it does, how its Slide Deck feature works, how to get a PPTX, and how to edit your deck.',
  tags: ['ai presentations', 'tools', 'google'],
  coverUrl: '/blog-media/gemini-notebook/cover.jpg',
  coverAlt: 'A card labelled your sources listing a PDF, class notes and a web link, a dotted arrow, and four finished slides labelled slides you need',
  featured: false,
  sortOrder: 18,
  plannedFor: '2026-12-24',
  authorName: 'Rupen Bhimani',
  body: `**Gemini Notebook** is Google's research notebook: you add your own sources (PDFs, documents, links, notes) and Gemini answers questions, writes summaries and makes study material from them, quoting the sources it used. It is the product that used to be called **NotebookLM**. Google renamed it Gemini Notebook in July 2026, and it can now also make a **slide deck** from your sources.

This guide explains what Gemini Notebook is, what changed from NotebookLM, how its Slide Deck feature works, and how to get from a notebook full of sources to a presentation you can design, edit and present. Everything about Google's product below was read on Google's own pages (the Google blog, Google Workspace Updates and the Gemini Notebook Help Center) on 24 December 2026. Google updates the product often, so check the screen in front of you for the latest options and limits.

## What is Gemini Notebook?

Gemini Notebook is an AI notebook that works from the material you give it. You create a notebook, add sources, and then ask questions in a chat. Answers come from your sources and point back to them, so you can check where each line came from. Its home page at notebook.google.com sums it up as "Understand anything" and lists what it can make from your files: **Slide decks, Mind Maps, Audio Overviews and Video Overviews**.

People use it to:

- read and question a long report, a set of research papers or a textbook chapter
- turn class notes into a study guide, flashcards or a quiz
- get a spoken summary (an Audio Overview) to listen to on the way to college or work
- make a first set of slides from the sources in a notebook

## NotebookLM is now Gemini Notebook: what changed

On 16 July 2026, Google announced on its blog that **NotebookLM is now Gemini Notebook**. The post describes it as a standalone product that also appears inside the Gemini app and in Google Search, and says it is used by more than 30 million people and over 600,000 organisations.

For people who already used NotebookLM, Google Workspace Updates said on the same day that:

- the change rolls out over an extended period
- admins do not need to do anything
- old links keep working, because they redirect to the new name

So if you had notebooks in NotebookLM, they are still yours. What changed is the name and the place you can open them from. Google's Help page on notebooks in Gemini Apps says notebooks sync between Gemini Notebook and the Gemini app, so a notebook you start in one shows up in the other.

## What is new in Gemini Notebook (October to December 2026)

Google Workspace Updates has announced a steady run of features since the rename:

| Date (Google Workspace Updates) | What was added |
|---|---|
| 21 October 2026 | More control over Slide Decks and Video Overviews |
| 18 November 2026 | Sites made from your notes |
| 24 November 2026 | Flashcards |
| 18 December 2026 | Immersive Audio Overviews and comics |

Several of these, like the comics and the sites, are only for people over 18, as Google's posts say. If a feature is missing for you, it may still be rolling out to your account or country.

## How to make a slide deck in Gemini Notebook

Google's Help page "Generate Slide Decks in Gemini Notebook" describes the steps. In short:

1. Open a notebook and add your sources: PDFs, documents, links or pasted notes.
2. In the **Studio** panel, choose **Slide Deck**.
3. Pick the options: the **format**, the **output language**, the **length**, and which **sources** to use. You can also type a short description of what you want, for example "a 10-minute class presentation for first-year students".
4. Generate the deck straight away, or review an **outline** first and change it before the slides are made.
5. Look through the deck. You can **Start slideshow** to present it, or download it.

The Help page lists two download formats: **PDF** and **PPTX**. The PPTX opens in PowerPoint, so you can carry on working on it there.

### Things the Help page tells you to know

The same Help page is open about how the feature works, and these points are worth knowing before a deadline:

- **Revise makes a new deck.** The Revise control creates an entirely new deck from your request, and revisions do not use your sources. If you want a small change on one slide, plan to make it yourself in the downloaded file.
- **There are limits on revisions.** The page mentions quota limits, so do your thinking in the outline step, before you generate.
- **It is for adults.** Slide Decks are for users over 18.
- **Check the facts.** Google says generated decks "may contain visual or factual inaccuracies". Read every number and name against your sources before you present.
- **Sharing depends on the account.** Public links are only for consumer (personal) accounts, not work or school accounts.

## From a notebook to a presentation you can edit

Gemini Notebook is very good at the reading part: understanding your sources, pulling out the key points and checking where they came from. A presentation you stand up and give has a second half: a design that fits your topic, slides you can change one at a time, and room for your own voice.

A simple way to get both:

1. **Read and question in Gemini Notebook.** Add your sources, ask for the five key points, the main numbers and the open questions. Keep the answers that point to a source.
2. **Write a short brief.** Who is the audience, what should they do or know at the end, how long is the talk. Our guide on [how to write a presentation prompt](/blog/prompt-to-ppt-how-to-write-a-presentation-prompt) shows a five-part brief that works.
3. **Make the deck in SlidesDone.** Paste your brief and key points into the [AI PPT maker](/ai-ppt-maker), or attach the same PDF and Word files you used in the notebook. SlidesDone builds a designed first draft from them, with a template that suits the topic.
4. **Change any slide by asking.** With **Edit with AI** you select a slide or a box and type what you want: "make this slide shorter", "turn these numbers into a bar chart", "add a thank you slide". It changes just that part, and it is on every plan, the free one included.
5. **Present it.** Rehearse with your speaker notes, then present from the editor or take the deck with you as a PowerPoint file.

If your sources are PDFs, our [PDF to PPT tool](/free-tools/pdf-to-ppt) and the guide on [turning a PDF into a presentation](/blog/how-to-turn-a-pdf-into-a-presentation) walk through that route step by step.

## Gemini Notebook, Gemini Canvas and Gemini in Google Slides: which one when?

Google now has several places where Gemini can help with slides. A quick way to choose:

| You want to | A good place to start |
|---|---|
| Understand a pile of sources and make study material | Gemini Notebook |
| A first slide deck made only from your notebook's sources | Gemini Notebook, Slide Deck |
| Chat your way to a draft deck in the Gemini app | Gemini Canvas |
| Add or change slides inside a Google Slides file | Gemini in Google Slides |
| A designed deck you change slide by slide by asking, from a topic or your own files | The [Gemini AI PPT maker](/gemini-ppt-maker) on SlidesDone |

Our guide on [how to make a presentation with Gemini](/blog/how-to-make-a-presentation-with-gemini) covers Canvas and Google Slides in detail, with prompts you can copy.

## Prompts to try in Gemini Notebook before you make slides

These work well in the notebook chat. Their answers make a strong brief for any slide maker:

- "List the five most important points in these sources, each with the source it comes from."
- "Which numbers in these sources would make a good chart? Give each number with its unit and source."
- "Write a 10-slide outline for a 10-minute talk to first-year students. One idea per slide."
- "What questions might the audience ask after this talk, and what is the short answer to each?"
- "Which points do the sources disagree on?"

## Frequently asked questions

### Is Gemini Notebook the same as NotebookLM?

Yes. Google announced on 16 July 2026 that NotebookLM is now Gemini Notebook. Old NotebookLM links redirect to it, and your notebooks carry over.

### Can Gemini Notebook make a PowerPoint?

Yes. Its Slide Deck feature makes a deck from your sources, and Google's Help page lists PPTX as a download format, along with PDF. The PPTX opens in PowerPoint.

### Can I edit a slide deck in Gemini Notebook?

The Revise control makes a new deck from your request rather than editing one slide, and revisions do not use your sources, as Google's Help page explains. For slide-by-slide changes, download the PPTX and edit it, or build the deck in an editor where you can change any slide, such as SlidesDone with Edit with AI.

### Where do I open Gemini Notebook?

At notebook.google.com, and your notebooks also show up in the Gemini app, because notebooks sync between the two.

### Is Gemini Notebook free?

What you can use, and how much, depends on your Google account, plan and country. Google's Help pages point to its own plan pages for the details, so check those for your account before you rely on a feature for a deadline.

### Does Gemini Notebook check facts?

It answers from your sources and points to them, which makes checking easier. Google still says generated slide decks may contain visual or factual inaccuracies, so read each slide against your sources before you present.

### What is the best way to make a presentation from my notes?

Use the notebook to understand and organise the material, write a short brief, then build the deck in a slide maker that lets you edit every slide. You can [start free on SlidesDone](/signup?from=blog-gemini-notebook) and turn your notes, PDFs or Word files into a designed deck.

## The short version

Gemini Notebook is NotebookLM under a new name, with more ways to learn from your sources and a Slide Deck feature that downloads as PDF or PPTX. Use it to understand your material. When you need a deck you can design, change slide by slide and present with confidence, take your key points to SlidesDone and [make your presentation](/signup?from=blog-gemini-notebook).`,
}

export default article
