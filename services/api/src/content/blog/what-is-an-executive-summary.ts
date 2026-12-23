import type { BlogArticle } from './index.ts'

/**
 * Written 2026-12-24 from the competitor study ("what is an executive summary" brings MagicSlides readers in India); extended the same day against presentations.ai's longer
 * article (when to use one, the format, a step-by-step method, three examples, great vs weak, all written fresh). General writing advice only: no statistic, study or claim
 * about another product, so nothing needs a source. The three examples are invented and say so. No outside links (seed-blog.test.ts).
 */
const article: BlogArticle = {
  slug: 'what-is-an-executive-summary',
  title: 'What Is an Executive Summary? How to Write One, With Examples',
  summary: 'What an executive summary is, when to use one, the format and key parts, how to write one step by step, three short examples, great vs weak summaries, and how to turn it into a presentation slide.',
  seoTitle: 'What Is an Executive Summary? Format & Examples',
  seoDescription: 'What is an executive summary? Learn the format, when to use one, how to write an executive summary step by step, and see 3 short executive summary examples.',
  tags: ['presentations', 'tutorials', 'students'],
  coverUrl: '/blog-media/what-is-an-executive-summary/cover.jpg',
  coverAlt: 'A stack of long report pages, a yellow arrow, and a one-page executive brief slide with a tick',
  featured: false,
  sortOrder: 16,
  plannedFor: '2026-12-24',
  authorName: 'Rupen Bhimani',
  body: `An executive summary is a short section at the start of a report, proposal or business plan that tells a busy reader the whole story in a page or less. If the reader stops after the summary, they should still know what you found, what you recommend and what you need from them.

This guide explains what an executive summary is, when to use one, the format and key parts, how to write an executive summary step by step, three short examples, and how to turn it into a slide.

## What is an executive summary?

An executive summary is a standalone summary of a longer document. It is written for decision makers, such as managers, investors, a bank or a committee, who may not read the whole report. It is not an introduction or a teaser: it gives the conclusions, not just the topic.

Put simply, if someone asks "what is executive summary writing for?", the answer is a decision. The reader should be able to say yes, no or "tell me more" after reading it.

## When should you use an executive summary?

Use one whenever a document is long and the reader has to act on it. Common cases:

| Document | Who reads the summary | What they decide |
| --- | --- | --- |
| Business plan | Investors, a bank, a startup jury | Whether to fund or support the business |
| Project or progress report | Your manager or a steering group | Whether the project continues, changes or gets more resources |
| Proposal or tender | A client or a purchase committee | Whether to accept your offer |
| Research or consulting report | Leaders who asked for the study | Which recommendation to act on |
| Grant application | A funding panel | Whether the work deserves the grant |
| College project or internship report | A guide, examiner or company mentor | How well you understood and delivered the work |

A short email or a two-page note does not need one. If the whole document fits on one or two pages, its first paragraph can do the same job.

## Executive summary format: the key components

A good executive summary format follows the reader's questions in the order they ask them. Most summaries have five parts:

1. **Purpose.** What this document is about, in one sentence.
2. **Problem or opportunity.** Why it matters now.
3. **Findings or proposal.** The main results, or the plan you are putting forward.
4. **Key numbers.** Costs, benefits, dates, the size of the market, the results. Three to five figures are enough.
5. **Recommendation and next step.** The decision, approval or action you want, with a date if there is one.

A business plan usually adds a line on the team and on how the money will be used. A research report may add one line on the method, so the reader can judge how far to trust the findings.

### How long should it be?

A common guide is about one tenth of the document, and rarely more than one page for a report of ten to twenty pages. For a long report or a business plan, one to two pages is typical. If your summary is longer than that, it is probably repeating the body.

### Layout tips

- Use short paragraphs or a few clear subheadings that match the five parts.
- Bold the recommendation, or put it in its own short paragraph, so it is easy to find.
- Use bullet points for the key figures, not for the whole summary. A summary made only of bullets often loses the story that links them.

## How to write an executive summary, step by step

1. **Finish the document first.** You cannot summarise a report you have not written. The executive summary is written last and placed first.
2. **Write down the one decision you want.** If you cannot say it in one sentence, the summary will drift.
3. **Pull out the key points.** Go through each section and note its main finding in one line. You will not use all of them.
4. **Choose the key numbers.** Pick the three to five figures the reader needs to decide. Leave the rest in the body.
5. **Write a first draft in the five-part order.** Purpose, problem, findings, numbers, recommendation. Lead with the conclusion: busy readers want the answer first.
6. **Cut it to length.** Remove background the reader already knows, repeated points and any sentence that does not help the decision.
7. **Use plain words.** Explain abbreviations or drop them. Write for a smart reader who is not an expert in your topic.
8. **Check it against the report.** Every figure, name and date must match the body, and nothing new should appear only in the summary.
9. **Ask someone to read only the summary.** If they can tell you what you want and why, it works.

## A simple template

Copy this and fill in the blanks:

- **Purpose:** This report examines ______ to help ______ decide ______.
- **Background:** ______ is a problem because ______.
- **Findings or proposal:** We found / we propose ______.
- **Key figures:** ______ (cost), ______ (benefit), ______ (timeline).
- **Recommendation:** We recommend ______. The next step is ______ by ______.

## Executive summary examples

Here are three short executive summary examples for different situations. They are made up for this guide, so the names and numbers are only illustrations.

### Example 1: a business plan

**Purpose:** This plan asks for a bank loan to open a second outlet of Tiffin Box, a home-style lunch service for office workers in Pune.

**Problem:** Offices in the Hinjewadi area have few affordable, healthy lunch options, and our first outlet has a waiting list of over 200 customers.

**Proposal:** Open a second kitchen near Hinjewadi, serving lunch boxes by subscription, with delivery through our own riders.

**Key figures:** A loan of 12 lakh rupees for kitchen equipment and the first three months of rent. Our first outlet broke even in its seventh month.

**Recommendation:** Approve the loan, with repayment over three years starting six months after opening.

### Example 2: a project report

**Purpose:** This report reviews the first phase of the school's shift from a paper timetable to a shared online one.

**Findings:** In the trial with two year groups, timetable clashes fell sharply, and teachers reported spending much less time telling classes about changes.

**Key figures:** Two year groups, one term, one training afternoon for staff, no extra software cost.

**Recommendation:** Extend the online timetable to the whole school from next term, and review it again at the end of the year.

### Example 3: a college internship report

**Purpose:** This report describes my eight-week internship in the marketing team of a mid-sized consumer goods company.

**Work done:** I analysed three months of social media data, helped plan a festive-season campaign and wrote a weekly report for the team lead.

**Key results:** The campaign posts I helped plan had higher engagement than the previous quarter's average, and my weekly report format is now used by the team.

**What I learned:** How to turn raw data into a short report a manager can act on, and how a campaign moves from idea to launch.

**Next step:** I plan to build on this in my final-year project on social media analytics.

Notice that each example states a clear result and a next step, not just the topic.

## What makes a great executive summary different from a weak one

| | A weak executive summary | A great executive summary |
| --- | --- | --- |
| Opening | Starts with background or history | Starts with the purpose and the answer |
| Recommendation | Hidden at the end, or missing | Stated clearly, often in bold |
| Numbers | Too many, or none at all | Three to five figures that drive the decision |
| Language | Jargon and unexplained short forms | Plain words a non-expert can follow |
| Length | Repeats the whole report | One page, or about a tenth of the report |
| Standalone | Says "see section 4" | Makes sense without the body |
| Accuracy | Figures differ from the report | Every figure matches the body |
| Ending | "Further details follow" | A clear next step, owner and date |

## Common mistakes to avoid

- **Writing it first.** A summary written before the report usually promises things the report does not deliver.
- **Hiding the ask.** If the reader has to search for what you want, they may not find it at all.
- **Copying the introduction.** The introduction sets up the document; the summary gives its answers.
- **Adding new facts.** Anything in the summary must be backed up in the body, or the reader stops trusting both.
- **Writing for yourself.** Technical terms you use every day may mean nothing to the person who decides.

## Executive summary vs abstract vs introduction

| | Executive summary | Abstract | Introduction |
| --- | --- | --- | --- |
| Used in | Business and project documents | Academic papers | Any document |
| Written for | Decision makers | Researchers | General readers |
| Includes | Findings and recommendation | Method and results | Topic, aim and structure |
| Length | One to two pages | A paragraph | A page or so |

## Turning an executive summary into a slide

When you present the report, one slide can carry the summary. Use the five parts as short headings: the problem, the proposal, the key numbers and the ask. Keep each to a short line. The rest of the report becomes the supporting slides, and it is often worth repeating the ask on your closing slide too.

If you would like a quick draft, add your report to SlidesDone, a PDF or Word file works, and the AI builds a deck from it, with an opening summary slide you can edit. You can also ask Edit with AI to shorten a slide or to add the key figures. Our guide on [how to turn a PDF into a presentation](/blog/how-to-turn-a-pdf-into-a-presentation) walks through it, or start straight from the [PDF to PPT tool](/free-tools/pdf-to-ppt). If your summary is plain text, the [text to PPT tool](/free-tools/text-to-ppt) works too.

For the talk itself, our [presentation skills guide](/blog/presentation-skills) covers delivery, and [types of presentations](/blog/types-of-presentations) explains how a progress report or a pitch is usually shaped. [Try SlidesDone free](/signup?from=blog-what-is-an-executive-summary) with your own document, and check every figure against the source before you present.

## Frequently asked questions

### What is an executive summary in simple words?

It is a short summary at the start of a long document that tells the reader the main points, the result and the recommendation, so they can decide without reading everything.

### How long should an executive summary be?

Usually one page, or about one tenth of the whole document. Longer reports and business plans may need up to two pages.

### Where does the executive summary go?

At the beginning of the document, before the main body. It is written last but placed first.

### What is the format of an executive summary?

Most follow five parts: the purpose, the problem or opportunity, the findings or proposal, the key numbers, and the recommendation with a next step.

### What is the difference between an executive summary and an introduction?

The introduction tells the reader what the document is about and how it is organised. The executive summary gives the conclusions and the recommendation, so it can stand on its own.

### Does a college project or internship report need an executive summary?

Many colleges ask for one, sometimes called a summary or abstract. Check your guidelines. If it is needed, keep it to one page and cover the work done, the results and what you learned.

### Can I use bullet points in an executive summary?

Yes, for the key figures or a short list of recommendations. Keep the rest in short paragraphs so the reader can follow the reasoning.

### Can I use an executive summary in a presentation?

Yes. Turn it into one opening or closing slide with the problem, your proposal, the key numbers and the decision you want.
`
}
export default article
