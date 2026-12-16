import type { BlogArticle } from './index.ts'

/**
 * Topic #9 of the blog calendar, the pillar of the "AI workflow" cluster (docs/BLOG_SEO_STRATEGY.md section 4, brief 4 in docs/blog/first-five-briefs.md). Written 2026-12-16.
 * Every product statement comes from the guides (make-your-first-presentation, make-a-deck-from-your-files, make-a-deck-from-a-link, make-a-deck-from-pictures-audio-video,
 * research-with-wikipedia-and-the-web, edit-with-ai, charts-and-tables-from-your-data, present-your-deck, export-your-presentation, plans-and-credits); UI labels checked against
 * the screens recorded for the guides (apps/web/public/guide-media, current on 2026-12-16). No price, speed or credit number. Pictures: our own drawing (e2e/make-blog-media-3.mjs)
 * and real screens recorded for the guides.
 */
const article: BlogArticle = {
  slug: 'how-to-create-a-presentation-with-ai',
  title: 'How to Create a Presentation with AI: A Step-by-Step Guide',
  summary: 'The whole workflow, from the goal of the talk to the moment you present: material, prompt, outline, design, your own facts, edits by asking, the checks that matter and the mistakes to avoid.',
  seoTitle: 'How to Create a Presentation with AI',
  seoDescription: 'The whole workflow: goal, material, prompt, outline, design, your own facts, edits, checks and delivery, with the mistakes to avoid at each step.',
  tags: ['ai presentations', 'tutorials', 'workflow'],
  coverUrl: '/blog-media/how-to-create-a-presentation-with-ai/cover.jpg',
  coverAlt: 'Nine steps from goal to delivery: goal, material, prompt, outline, design, your facts, edits, checks and rehearsal',
  featured: false,
  sortOrder: 4,
  plannedFor: '2026-12-18',
  authorName: 'Rupen Bhimani',
  body: `An AI presentation maker can turn a topic into a complete first draft of a deck. That is the easy part. The hard part is the same as it always was: a deck that says something worth hearing, to the people in the room, with facts you can stand behind.

This guide walks through the whole workflow in nine steps, from the goal of the talk to the moment you present. Each step says what the AI does well, what it cannot know without you, and where people usually go wrong. The steps work with any AI presentation tool; where it helps, we show the screens in SlidesDone.

![The nine steps of making a presentation with AI, from the goal to the rehearsal](/blog-media/how-to-create-a-presentation-with-ai/workflow.jpg "The workflow at a glance. Steps 1 to 4 happen before any slide exists, and they decide most of the result.")

## Step 1: Decide the goal, the audience and the time you have

Before any tool, answer three questions in one sentence each:

- **Who is listening?** A board, a class, a client, your own team.
- **What should they do afterwards?** Approve a budget, understand a concept, choose an option, remember one idea.
- **How long do you have?** Five minutes and forty minutes are different decks, not the same deck at a different speed.

These three answers decide how many slides you need, how much detail goes on each, and what the last slide asks for. The AI cannot guess them. If you skip this step, it fills the gaps with the most typical answer, which is why so many AI decks feel generic.

A rough guide for length: plan one main slide for every one to two minutes of talking, fewer if each slide carries a chart or a story. A ten-minute talk is usually six to eight content slides plus a title and a closing slide.

## Step 2: Gather your material

The single biggest difference between a generic deck and a useful one is the material you give the AI. Without it, the AI can only write in general terms about your topic. With it, the deck uses your facts, your figures and your words.

Good material includes:

- **Documents**: a report, a plan, a research paper, meeting notes (PDF, Word, PowerPoint, Excel or text).
- **Links**: a web page, a public Google Doc, Sheet or Slides file.
- **Recordings and pictures**: a lecture recording, a photo of a whiteboard, a screenshot of a table.
- **Research**, when you have nothing yet: an encyclopedia article or a web search, with the pages listed as sources.

In SlidesDone all of these go through **Add files or links** on the Home screen. It has tabs for a file, a website link, YouTube captions, pasted text, and Wikipedia and web research.

![The Add sources window with its five tabs](/guide-media/sources-dialog.jpg "Files, links, pasted text, captions and research, all from one window.")

Two habits help:

- **Give the AI less, but the right thing.** The two pages that matter beat a 90-page appendix.
- **Keep tables as tables.** A spreadsheet or a table in a document keeps its exact figures, which matters later for charts.

Turning a document into slides has its own guide: [How to turn a PDF into a presentation](/blog/how-to-turn-a-pdf-into-a-presentation).

## Step 3: Write the prompt

The prompt is where you hand over the answers from step 1. A good one says five things: **who it is for, what it should achieve, how long it is, which material to use, and what to leave out**. Three sentences are usually enough.

Compare:

- *Make a presentation about our new onboarding process.*
- *Make an 8 slide presentation for new team leads on our new onboarding process, using the attached plan. The goal is that they can run the first week themselves. Skip the history of the old process.*

The second prompt leaves almost nothing to guess. There is a full guide with before-and-after examples you can copy: [How to write a prompt that gets a better presentation](/blog/prompt-to-ppt-how-to-write-a-presentation-prompt).

## Step 4: Review the outline before any slide exists

This is the step most people skip, and the cheapest place to fix a deck. Before the AI writes slides, check what it understood: the topic, the audience, the goal, the slide count and the sections it plans to cover.

In SlidesDone this is the **Here's what I understood** card. It appears after you press the arrow, before anything is written.

![The Here's what I understood card, showing the topic, audience, goal, language and sections](/guide-media/create-understood.jpg "Check what the AI understood, then press Start. If something is wrong, change your message first.")

Read it like an editor:

- Is the audience right? "Team leads" and "new hires" need different decks.
- Are the sections the ones you would choose? Missing a section here means a missing slide later.
- Is the length right for your time?

If anything is off, change your message now. Fixing an outline takes one sentence. Fixing eight finished slides takes much longer.

## Step 5: Generate the deck and choose a design

Now let the AI write. Pick a template that suits the setting: calm and plain for a board or a lecture, bolder for a pitch or a marketing review. A dark design reads well on a big screen in a dim room. A light one usually works better printed or in a bright meeting room.

![A first deck in the SlidesDone editor](/guide-media/first-deck.jpg "The first draft: every slide editable, the design applied, ready for your changes.")

If your company has a PowerPoint template, use it instead of a stock design. SlidesDone can [use your own PowerPoint design](/guides/use-your-own-powerpoint-design), and a [brand kit](/guides/your-brand-kit) keeps colours, fonts and logo the same across every deck.

Treat this first version as a draft, never the final deck. It is the starting point for steps 6 to 8.

## Step 6: Replace anything generic with your own facts

Go through the deck once with one question per slide: *could this slide appear in anybody's presentation on this topic?* If yes, it needs something only you can add:

- A real figure from your material instead of a general claim.
- A named example: your customer, your project, your class experiment.
- A decision or a recommendation instead of a list of considerations.

Numbers are clearer as a chart or a table than as a sentence. If your material has the data, ask for a chart built from it, so the figures come from your file and not from the AI's memory. See [Charts and tables from your data](/guides/charts-and-tables-from-your-data).

A good AI tool should never invent statistics, names or results to fill a gap. SlidesDone is told not to: when a figure is not in your material, the slide says it in words instead. That also means the deck is only as specific as what you give it.

## Step 7: Edit by asking

You do not have to fix every slide by hand. Most AI presentation tools now let you ask for changes in plain words. In SlidesDone this is **Edit with AI**, and it is on every plan, the free one included:

- *make slide 3 shorter*
- *turn slide 5 into a timeline*
- *add a slide about pricing after slide 4*
- *make the deck dark and use our brand colours*
- *add speaker notes to every slide*

![Edit with AI: the request, the reply and the change on the slide](/guide-media/ai-panel-done.jpg "Ask in plain words. The reply says exactly what changed, and Undo takes it back.")

Three tips make editing by asking work better:

1. **Name the slide or select the object.** "Make the title bigger" is clear when the title is selected; "make it better" is not.
2. **Ask for one kind of change at a time** when it matters. You can check each change before the next.
3. **Read the reply.** A good assistant says what it did and what it could not do. If it says "partly done", the note tells you which part is left.

More in the [Edit with AI guide](/guides/edit-with-ai).

## Step 8: Check the numbers, names and sources

This step is yours alone, and it is the one that protects your credibility. Before you present:

- **Every figure**: does it match your material? Open the source and look.
- **Every name**: people, companies, products, places. Spelled right, still current?
- **Every claim that sounds strong**: "the leading", "the first", "doubled". Can you show where it comes from?
- **Sources**: slides that used your files remember where each fact came from (the page, the slide or the sheet). Keep a sources slide at the end when your audience expects one.

If you used web research, check the most important facts against the pages listed as sources. Things change, and a search result is not proof.

## Step 9: Rehearse, then present

Read the deck out loud once, from start to finish, with a timer. You will find the slides where you have nothing to say (cut them or add notes) and the ones where you need more than a minute (split them).

- **Speaker notes**: ask the AI to write notes for each slide, then rewrite them in your own words. Notes you did not write are hard to speak naturally.
- **Animations**: use them to reveal points one at a time, not for decoration.
- **Present** straight from the editor, or export: PowerPoint (PPTX) keeps text, shapes, tables and charts editable; PDF is best for sending and printing. See [Present your deck](/guides/present-your-deck) and [Export your presentation](/guides/export-your-presentation).

![Presenting a deck in SlidesDone](/guide-media/present-mode.jpg "Present straight from the editor: full screen, with the controls at the bottom.")

## Three mistakes, and what to do when the AI gets it wrong

**1. Accepting the first draft.** The first version is the average deck on your topic. Steps 6 to 8 are where it becomes yours. Budget more time for them than for generating.

**2. Too many words on each slide.** AI tools tend to write full sentences. Slides are not documents: ask for *shorter* or *one idea per slide*, and move the detail to the speaker notes. Our [design principles article](/blog/presentation-design-principles) has before-and-after examples.

**3. Trusting a figure you cannot trace.** If a number has no source in your material, either find one or take it out.

**When the AI misunderstands you**, it is almost always missing information, not intelligence. Say what you want in one more sentence, name the slide, or attach the material it needs. If it keeps getting one slide wrong, edit that slide by hand. It is often faster.

## Which route fits you

| You are | Start from | Then |
|---|---|---|
| A student with an assignment | the brief or rubric, turned into an outline ([free outline generator](/free-tools/presentation-outline-generator)) | your own sources, then check every fact |
| A professional with a report | the report itself as a file | ask for a short version for the audience you have |
| A teacher with a lesson | your lesson notes or a recording of the lecture | speaker notes and a question slide |
| A founder with a pitch | your numbers and a one-page summary | a clear ask on the last slide |
| Anyone with only a topic | web or encyclopedia research as a source | check the sources listed on the slides |

## Start your first deck

A free SlidesDone account can build decks with AI, edit them in the editor and use Edit with AI. Presenting, sharing and exporting are part of the paid plans, and the [pricing page](/pricing) has the details.

[Make your first presentation](/signup?from=blog-how-to-create-a-presentation-with-ai), or start from the [AI presentation maker](/ai-ppt-maker) page.`,
}
export default article
