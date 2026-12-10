import type { BlogArticle } from './index.ts'

/**
 * Topic 20 of the blog calendar (docs/BLOG_SEO_STRATEGY.md section 5; planned for week 6), brought forward to week 3 on 2026-12-10 in place of the ChatGPT article (topic 12), which needs a
 * dated test of ChatGPT first. It needs no competitor or product-limit claims, so it can be fully verified now. Written 2026-12-10. The only outside facts are the WCAG 2 contrast minimum (W3C's own page, checked 2026-12-10) and the way a chart's bars should start at zero, a
 * long-standing charting rule. The two numbers on the contrast picture are computed from its colours (e2e/make-blog-media-2.mjs). Product statements come from the guides
 * (change-templates-colours-and-fonts, edit-with-ai). No price, speed or competitor claim; no statistic about audiences or attention.
 */
const article: BlogArticle = {
  slug: 'presentation-design-principles',
  title: 'Presentation Design Principles: 7 Rules for Clear, Readable Slides',
  summary: 'Seven plain rules that make slides easier to read and follow: one idea per slide, a title that makes the point, clear hierarchy, strong contrast, room to breathe, consistency, and honest charts. With before-and-after examples and a checklist.',
  seoTitle: 'Presentation Design Principles: 7 Clear Rules',
  seoDescription: 'Seven presentation design principles with before-and-after examples: one idea per slide, clear hierarchy, contrast, spacing, consistency and honest charts.',
  tags: ['design', 'presentations', 'tutorials'],
  coverUrl: '/blog-media/presentation-design-principles/cover.jpg',
  coverAlt: 'The same slide twice: before, a title and six long bullet points; after, one clear claim with a simple chart',
  featured: false,
  sortOrder: 3,
  plannedFor: '2026-12-29',
  // the byline the owner chose on 2026-12-10 (a real name becomes a Person in the article's structured data; the owner can change it per article in Owner → Content)
  authorName: 'Rupen Bhimani',
  body: `Most bad slides are not ugly. They are crowded, unclear about what matters, or hard to read from the back of the room. Good slide design is mostly the opposite of decoration: it removes the things that make the audience work to understand you.

These seven principles apply whether you build slides in PowerPoint, Google Slides, Keynote or an AI tool, and whether the deck is for a classroom, a board meeting or an investor. Each one comes with a quick test you can run on any slide.

## 1. One idea per slide

A slide that tries to say four things says none of them well. Give each idea its own slide, even if that means more slides. Three clear slides are easier to follow than one crowded one.

**Test:** finish the sentence "This slide shows that…". If you need the word "and", split the slide.

## 2. Make the title the point

"Quarterly results" names a topic. "Revenue grew in every region" makes a claim the slide then proves. A title that states the point lets someone who looks away for ten seconds still know where you are. Write titles as short sentences, and read them in order: they should tell the whole story on their own.

**Test:** read only the titles. Does the talk make sense?

## 3. Give the eye one place to start

When everything is the same size and weight, nothing leads. Decide what a person should read first, second and third, and show it with size and weight, not with colour alone. The title is largest, the key number or phrase is next, and supporting text is smallest.

**Test:** squint at the slide until the words blur. Something should still stand out, and it should be the right thing.

## 4. Check contrast, then check it again

Pale grey text on a white or light background looks elegant on a laptop and disappears on a projector. The W3C's accessibility guidelines (WCAG 2) ask for a contrast ratio of at least 4.5 to 1 for normal text, and 3 to 1 for large text. You do not need to calculate it for every slide, but you should look at your slides the way the room will: from a distance, on a bright screen.

![Two versions of the same slide: pale grey on light grey with a contrast of 2.3 to 1, and dark text on white with 14.7 to 1](/blog-media/presentation-design-principles/contrast-low-and-high.jpg "Contrast: can the back row read it? The ratios are computed from the colours shown. (An example we wrote.)")

You can read the rule in the W3C's own explanation of [minimum contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

**Test:** view the slide at a small size, as if from the back of the room. If you have to lean in, the text is too small or too pale.

## 5. Leave room to breathe

Empty space is not wasted space. It is what separates one idea from the next and tells the eye where to rest. A slide filled edge to edge reads as noise. Keep margins, keep space between groups, and keep the words to the ones you would say out loud.

**Test:** for each line of text, ask "would I say this?" If not, cut it. If you would say it but nobody needs to read it, move it to your speaker notes.

## 6. Be consistent

Use the same fonts, the same colours for the same jobs, and the same positions for titles and pictures from slide to slide. Consistency tells the audience how to read your deck, so they can spend their attention on the content, not on working out the layout each time. Two fonts, one for headings and one for body text, are plenty.

The easiest way to stay consistent is to start from a designed template and change the look for the whole deck at once instead of slide by slide. In SlidesDone the **Style** panel does that: another template, a colour palette, light or dark, and fonts, applied to every slide, with text kept readable on its background. See the guide to [changing templates, colours and fonts](/guides/change-templates-colours-and-fonts).

![The Style panel in SlidesDone with its template choices](/guide-media/style-templates.jpg "The Style panel restyles the whole deck at once: templates, layouts, colours, fonts, design and brand.")

**Test:** flick through the deck quickly. Titles should land in the same place, and nothing should jump.

## 7. Show data honestly

A chart should make a number easier to understand, not more impressive. A few habits keep it honest:

- **Start bars at zero.** A bar chart that begins above zero makes small differences look large.
- **One message per chart.** Title the chart with what it shows ("Revenue grew in every region"), and highlight the bar or line that matters.
- **Label directly.** Put values on or next to the data instead of making people match colours to a legend.
- **Use a table when exact numbers matter.** A chart shows shape; a table shows values.

Do not draw a chart you cannot defend. If a figure is an estimate, say so on the slide.

**Test:** cover the title. Could someone tell what the chart is about?

## A quick checklist before you present

1. Each slide has one idea and a title that states the point.
2. The titles, read in order, tell the story.
3. The most important thing on each slide is the first thing you notice.
4. All text is dark enough and large enough to read from the back.
5. There is space around every group of items.
6. Fonts, colours and positions are the same on every slide.
7. Every chart starts at zero where it should, and says what it shows.

## Fixing a deck you already have

You do not have to start again. Work in this order, because each step makes the next easier:

1. **Cut first.** Delete every line you would not say out loud.
2. **Split crowded slides** into one idea each.
3. **Rewrite the titles** so they make points.
4. **Restyle once** with a template or a palette so fonts and colours match.
5. **Check contrast and size** from a distance.

In an editor with AI, the cutting and rewriting can be a request: in SlidesDone the **Edit with AI** panel (on every plan, using credits) can act on what you ask, such as "make slide 3 shorter" or "rewrite the title on slide 2 so it says what the slide proves", and each change can be undone. The [Edit with AI guide](/guides/edit-with-ai) has more examples. If you are starting a new deck, a clear prompt helps too: see how to [write a prompt that gets a better presentation](/blog/prompt-to-ppt-how-to-write-a-presentation-prompt).

## Frequently asked questions

**How many words should be on a slide?**
There is no magic number. Use only the words you would say out loud, and keep the rest for your speaker notes or a handout.

**What is the best font for a presentation?**
A plain, widely available sans serif font is easy to read at a distance. What matters more is using at most two fonts and sizing them to be read from the back of the room.

**Should slides be dark or light?**
Either works if the contrast is strong. A dark background can suit a dim room and a light one a bright room. Test on the screen you will use.

**How many slides should I have?**
As many as your ideas, one idea each, fit in the time you have. See the note on length in the [prompt guide](/blog/prompt-to-ppt-how-to-write-a-presentation-prompt).

## The short version

One idea per slide. Titles that make the point. One clear place to start. Strong contrast. Room to breathe. The same look throughout. Honest charts. Start from a [designed template](/templates) and you have the last three done before you type a word. Then [try it with your own topic](/signup?from=blog-presentation-design-principles).
`,
}

export default article
