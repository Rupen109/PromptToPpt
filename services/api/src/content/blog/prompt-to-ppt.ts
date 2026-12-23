import type { BlogArticle } from './index.ts'

/**
 * Article 2 of the blog calendar (docs/BLOG_SEO_STRATEGY.md section 5, brief 2 in docs/blog/first-five-briefs.md). Written 2026-12-10. Every product statement comes from the
 * guides (make-your-first-presentation, make-a-deck-from-your-files, edit-with-ai) or the code (ai/prompts.ts: the AI is told never to invent statistics, names or results);
 * Edit with AI is on every plan since 2026-12-03. No price, speed or competitor claim. The prompts are examples we wrote, labelled as such; no output of a real run is shown.
 * Pictures: our own drawing (e2e/make-blog-media-2.mjs) and real screens recorded for the guides (apps/web/public/guide-media).
 */
const article: BlogArticle = {
  slug: 'prompt-to-ppt-how-to-write-a-presentation-prompt',
  title: 'How to Write a Prompt That Gets a Better Presentation from AI',
  summary: 'A one-line topic gives you a generic deck, because the AI has to guess everything else. Fill in five things (audience, goal, length, material and what to leave out) and see before-and-after prompts you can copy.',
  seoTitle: 'Prompt to PPT: How to Write a Better Prompt',
  seoDescription: 'Fill in five things (audience, goal, length, material, what to leave out) and see before-and-after prompts you can copy for an AI presentation.',
  tags: ['prompts', 'ai presentations', 'tutorials'],
  coverUrl: '/blog-media/prompt-to-ppt-how-to-write-a-presentation-prompt/cover.jpg',
  coverAlt: 'A prompt card for first-year students on how UPI works in 8 slides, with audience, goal and length tags, and four finished slides',
  featured: false,
  sortOrder: 2,
  plannedFor: '2026-12-22',
  // the byline the owner chose on 2026-12-10 (a real name becomes a Person in the article's structured data; the owner can change it per article in Owner → Content)
  authorName: 'Rupen Bhimani',
  body: `You type a topic into an AI presentation maker and the deck that comes back is generic, too long, or about something slightly different from what you meant. The tool did not fail. It had to guess, and a guess is an average.

This guide shows what the AI has to guess when your prompt is one line, the five things that remove the guessing, and three before-and-after prompts you can copy and adapt. It works for any AI presentation tool; the steps at the end show where each part goes in SlidesDone.

## Why a one-line prompt gives a generic deck

"Make a presentation about climate change" leaves out almost everything that decides what a good deck looks like:

- **Who is listening?** Year 9 students and a city council need different slides on the same topic.
- **What should they do afterwards?** Understand, decide, approve, or just remember one idea.
- **How long is the talk?** Five minutes and an hour need different decks.
- **Which facts should it use?** Without yours, it can only write in general terms.
- **What should it skip?** Every topic has a side road you do not have time for.

The AI fills each gap with the most typical answer. That is why the result looks like every other deck on the topic.

![The same talk, written as a vague prompt and as a specific one, with the five parts marked](/blog-media/prompt-to-ppt-how-to-write-a-presentation-prompt/vague-and-specific-prompt.jpg "The same talk, two prompts. The specific one says all five things in three sentences. (An example we wrote, not output from a real run.)")

## The five parts of a good presentation prompt

### 1. Audience

Say who will be in the room, and what they already know. "For year 9 students", "for the finance committee", "for investors who have not seen the product". The audience decides the vocabulary, how much background to include, and which example to pick.

### 2. Goal

Say what you want the audience to think, decide or do when you finish. "By the end they can name two causes and one action." "Ask the committee to approve the budget." A goal turns a topic into an argument, and an argument is what makes slides follow from one another.

### 3. Length

Give a number of slides, or the minutes you have. "A 7 slide presentation" works. If you leave the length out, SlidesDone suggests one and lets you choose before it writes anything. Ask for fewer slides than you think you need: it is easier to add one than to cut one you have grown fond of. As a rough guide, many speakers plan about a minute a slide, then adjust to how much they say per slide.

### 4. Material

Say which facts to use. This is the part that matters most for trust. An AI tool that writes without your facts can only write generally, and a tool that is allowed to guess may guess wrong. SlidesDone is told never to invent statistics, quotations, customer names or research findings, so figures on your slides must come from what you give it. Put them in the prompt, or attach the file that has them (see the next section).

### 5. What to leave out

Name the side roads: "leave out the appendix", "skip the history", "no politics". It is the cheapest sentence in the prompt and often the one that most improves the deck.

## Before and after: three prompts to copy

These are examples we wrote to show the difference. They are not output from a real run, and the numbers in square brackets are yours to fill in.

**A student talk**

- *Before:* "Make a presentation about climate change."
- *After:* "Make a 6 slide talk for year 9 students on how climate change affects farming. By the end they can name two causes and one action. Use only the notes I attach. Leave out politics."

**A quarterly update**

- *Before:* "Quarterly results presentation."
- *After:* "Make an 8 slide quarterly update for the leadership team from the attached spreadsheet. Lead with the one number that changed most, then explain why. Use only the figures in the sheet. Leave out the budget appendix."

**An investor introduction**

- *Before:* "Pitch deck for my startup."
- *After:* "Make a 10 slide introduction for seed investors who have not seen [product name]. Goal: they agree to a second meeting. Use only the facts in the attached one-pager. Leave out the competitor list."

Notice what the "after" prompts share: all five parts fit in three or four sentences. A good prompt is short and specific, not long.

## Put your facts in, and do not ask the AI to invent them

The most common request that goes wrong is "include some statistics". If you give the tool no numbers, there is nothing true to include. Two things work:

1. **Attach the source.** Add a PDF, a Word, Excel or PowerPoint file, an email, a web page link or a pasted set of notes next to your prompt. The deck is built from what the source says, and slides that use a fact remember where it came from. The guide to [making a deck from your files](/guides/make-a-deck-from-your-files) has the steps, and the article on [turning a PDF into a presentation](/blog/how-to-turn-a-pdf-into-a-presentation) shows one in detail.
2. **Type the numbers into the prompt.** "Revenue grew from [last year] to [this year]" is a fact the tool can use as you gave it.

If you want a figure that you do not have yet, leave a placeholder and fill it in before you present.

## Check what the AI understood before it writes

In SlidesDone you do not have to wait for a finished deck to find out the prompt was misread. After you press the arrow, it shows **Here's what I understood**: the topic, the audience, the goal, the style of deck, the language, and the details from your prompt it will use. It also lists the sections the deck must cover, and lets you choose the length.

![The Here's what I understood card, with the topic, audience, goal and style](/guide-media/create-understood.jpg "Check the plan before any slide is written. (An example prompt about a coffee shop, not a document.)")

Read the audience and goal first. If either is wrong, go back with the arrow, change the prompt, and try again. Fixing a misunderstanding here costs one change to the prompt. Fixing it after the slides exist means rewriting them.

## Common mistakes

- **Too many slides for the time.** Thirty slides for five minutes produces a rushed talk. Count the minutes.
- **No audience.** "For everyone" is the same as no audience.
- **A goal that is only a topic.** "About our Q3 results" is a topic. "Get approval to hire two engineers" is a goal.
- **Asking for facts you did not supply.** If the number is not in your prompt or your file, expect a general sentence, not a figure. That is the safe outcome.
- **Writing one very long prompt.** If you have more than a paragraph of instructions, move the facts into a file and keep the prompt to the five parts.

## Prompts for changing a finished deck

A first prompt rarely gets everything right, and that is fine. Once the deck is open in the editor, you can change it by asking, in the **Edit with AI** panel. Edit with AI is on every plan and uses credits. Examples:

- "Make slide 3 shorter."
- "Add speaker notes to every slide."
- "Turn the list on slide 5 into a table."
- "Change the title on slide 2 to say what the slide proves."

Each change appears on the slide and can be undone. There is a guide to [Edit with AI](/guides/edit-with-ai) with more ideas.

## A prompt template to copy

Fill in the brackets and paste it into the prompt box. Delete any line you do not need.

> Make a [number]-slide presentation for [audience]. The goal is [what they should decide, do or understand]. Use only the facts in [the attached file / the notes below]. Leave out [what to skip].

Then check **Here's what I understood**, choose the length, and press **Start**.

## Frequently asked questions

**What is a good prompt for a presentation?**
One that names the audience, the goal, the length, the facts to use and what to leave out, in a few sentences.

**How long should a presentation prompt be?**
Three or four sentences is usually enough. Put long material in an attached file, not in the prompt.

**Can the AI add statistics to my slides?**
SlidesDone is designed not to invent numbers. It uses the figures in your prompt and your files.

**Can I change the deck after it is written?**
Yes. Edit any slide by hand, or ask for the change in the Edit with AI panel.

## The short version

Say who it is for, what you want from them, how long you have, which facts to use and what to skip. Check what the AI understood before it writes. Then [try it with your own topic](/signup?from=blog-prompt-to-ppt-how-to-write-a-presentation-prompt), or read how the [AI PPT maker](/ai-ppt-maker) works first.
`,
}

export default article
