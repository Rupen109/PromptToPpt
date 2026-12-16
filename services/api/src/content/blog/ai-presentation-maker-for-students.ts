import type { BlogArticle } from './index.ts'

/**
 * Topic #31 of the blog calendar (docs/BLOG_SEO_STRATEGY.md section 4, brief 5 in docs/blog/first-five-briefs.md). Written 2026-12-16. Product statements come from the guides
 * (plans-and-credits: what a free account can do; research-with-wikipedia-and-the-web: Wikipedia on Pro, Gold and Premium, live web search on Gold and Premium; make-a-deck-from-
 * your-files; make-a-deck-from-pictures-audio-video; edit-with-ai) and the free tools list. No price, credit or speed claim; never "without watermark / login". The rules on AI use
 * belong to each school: the article tells students to read theirs and never states one. Pictures: our own drawing (e2e/make-blog-media-3.mjs) and screens recorded for the guides.
 */
const article: BlogArticle = {
  slug: 'ai-presentation-maker-for-students',
  title: 'How Students Can Use an AI Presentation Maker Well',
  summary: 'From the assignment brief to a deck you can explain slide by slide: start from the rubric, use your own sources, check every fact, make it yours, and follow your school\'s rules on AI.',
  seoTitle: 'AI Presentation Maker for Students',
  seoDescription: 'From the rubric to a finished deck: how students can use an AI presentation maker with their own sources, check the facts, and stay within the rules.',
  tags: ['students', 'ai presentations', 'tutorials'],
  coverUrl: '/blog-media/ai-presentation-maker-for-students/cover.jpg',
  coverAlt: 'An assignment rubric turned into a slide outline: each marking criterion becomes a slide',
  featured: false,
  sortOrder: 5,
  plannedFor: '2026-12-19',
  authorName: 'Rupen Bhimani',
  body: `You have a presentation due, a rubric that says what earns the marks, and not much time. An AI presentation maker can help a lot, or it can hand you twelve slides of polished filler that you cannot explain when your teacher asks a question.

This guide is about getting the first kind of help. It starts from the assignment, not the tool, and every step keeps you in charge of the facts and the argument. It works with any AI presentation maker; where it helps, we show the screens in SlidesDone.

## First: check your school's rules on AI

Schools, colleges and universities have different rules about AI, and they can differ between courses and even between assignments. Some allow AI for drafting and design but not for the content; some ask you to say how you used it; some do not allow it for a particular task.

Before you start, read your course's policy or ask your teacher. If they ask you to disclose AI use, write one honest line on your last slide or in your submission, for example: *"I used an AI presentation tool to draft the slide layout and outline; the research, the sources and the final wording are mine."*

Nothing in this guide replaces your school's rules.

## Step 1: Turn the rubric into an outline

The rubric tells you exactly what the marker is looking for. Most students open the tool first and check the rubric at the end. Do the opposite.

![A rubric turned into an outline: each marking criterion becomes a slide or a section](/blog-media/ai-presentation-maker-for-students/rubric-to-outline.jpg "Each criterion in the rubric becomes a slide or a section, so nothing that earns marks is missing. (An example we made.)")

1. List every criterion in the rubric (for example: *research question*, *method*, *evidence*, *analysis*, *conclusion*, *sources*).
2. Give each one a slide or a short section.
3. Write one sentence per slide saying what you will claim there.

That outline is now the backbone of your prompt. If you want a head start, the free [presentation outline generator](/free-tools/presentation-outline-generator) turns a topic and a few notes into an outline you can edit.

## Step 2: Use your own sources, not the AI's memory

An AI writing from memory produces general statements with no citations, exactly what markers notice. Give it the material instead:

- **Your notes**, typed or as a photo of handwritten pages.
- **The reading**: the paper, the chapter, the article your teacher assigned (as a PDF or a link).
- **A lecture recording** or a video transcript.
- **Research**, when you are starting from nothing: SlidesDone can add encyclopedia articles (Wikipedia) on the Pro, Gold and Premium plans, and live web search on Gold and Premium, with the pages listed as sources.

In SlidesDone, attach them with **Add files or links** on the Home screen. The deck is then built from what they say, and slides that use a fact from your file remember where it came from (the page, the slide or the sheet).

![A file attached under the prompt box on the Home screen](/guide-media/home-with-file.jpg "Attach your reading or notes, then say what the presentation is for.")

Then write the prompt with the outline from step 1:

*Make a 7 slide presentation for my biology class on how antibiotic resistance develops, using the attached chapter. Follow this outline: question, background, how resistance develops, two examples, what can be done, conclusion, sources. Keep the language simple and leave out the history of penicillin.*

More examples in [how to write a prompt that gets a better presentation](/blog/prompt-to-ppt-how-to-write-a-presentation-prompt).

## Step 3: Check every fact and every number

This is the step that protects your grade. AI tools can state things confidently that are wrong, out of date, or not in your sources. SlidesDone is told never to invent statistics, names or results, but you are the one presenting, so check anyway:

- **Every number** against the source it came from.
- **Every name and date**: people, places, studies, years.
- **Every strong claim** ("the main cause", "most scientists agree"): can you point to where it says that?

Finish with a **sources slide**: the author, title, year and link or page for everything you used, in the citation style your course asks for. If a fact has no source, find one or take it out.

## Step 4: Make it yours

A deck you did not write is hard to present. Before you rehearse, go through every slide and ask: *can I explain this in my own words without reading it?*

- **Rewrite** any sentence you would not say yourself. You can also ask the AI to make a slide simpler, shorter or more formal. In SlidesDone, **Edit with AI** does this on every plan, the free one included: *make slide 4 simpler*, *split slide 3 into two slides*, *turn slide 5 into a timeline*.
- **Add your own thinking**: your example, your opinion, the connection to what you learned in class. That is usually what the analysis criterion rewards.
- **Cut** what you do not understand. A slide you cannot explain costs more marks than a missing one.

![Edit with AI: a request and the change it made](/guide-media/ai-panel-done.jpg "Ask for a change in plain words; the reply says what changed, and Undo takes it back.")

## Step 5: Design for the room, not for the screen

- **One idea per slide**, and a title that says the point ("Resistance spreads through gene transfer"), not just the topic ("Resistance").
- **Fewer words**: the details belong in what you say and in your speaker notes.
- **A chart instead of a table of numbers** when you have data; ask for one made from your sources.

Our [presentation design principles](/blog/presentation-design-principles) article shows before-and-after slides.

## Step 6: Rehearse with a timer

Plan about one main slide per minute or two of talking. Read the whole deck out loud once with a timer, then fix what you find: slides you rush through, slides where you have nothing to say, and transitions between sections. Ask the AI for speaker notes if that helps, then rewrite them in your own words.

## What a free account covers

A free SlidesDone account can build decks with AI, edit them in the editor and use Edit with AI. Presenting, sharing and exporting are part of the paid plans, and a free deck carries a small SlidesDone mark. The details are on the [pricing page](/pricing) and in the [plans and credits guide](/guides/plans-and-credits).

Some tools for study material are free without an account, such as [PDF to PPT](/free-tools/pdf-to-ppt), which converts a PDF in your browser, and the [outline generator](/free-tools/presentation-outline-generator).

## A quick checklist before you submit

- I read my school's rules on AI, and I disclosed my use if they ask.
- Every rubric criterion has a slide or a section.
- Every fact and number matches a source, and the sources slide lists them all.
- I can explain every slide without reading it.
- I rehearsed once with a timer.

## Start your first deck

[Make your first deck free](/signup?from=blog-ai-presentation-maker-for-students), or read the full workflow in [how to create a presentation with AI](/blog/how-to-create-a-presentation-with-ai).`,
}
export default article
