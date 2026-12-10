/**
 * Sections added to nine short guides on 2026-12-10 (SEO audit #18: nine guides were under 300 words). Each one is a "which should I use" table, a few practical tips and a
 * "Questions people ask" block, and every product statement in them restates something the guide itself, the plan data (billing/seed.ts) or the code already says: nothing new is
 * claimed. `after` is the exact last line of the guide as it was first shipped. For a fresh install the section is appended to that line (content/guides.ts); a live guide that still ends
 * with that exact line gets it the same way (seed-guides.ts upgradeGuideText), and one the owner has edited there is left alone. No guide links to a blog article: the articles
 * stay private until the owner publishes them. Delete an entry from the upgrade only after every environment has deployed.
 */
export interface GuideAddition { slug: string; after: string; add: string }

export const GUIDE_ADDITIONS: GuideAddition[] = [
  {
    slug: 'ask-your-deck',
    after: '- When you want something changed, switch back to **Edit**.',
    add: `

## Ask or Edit: which to use

| You want to | Use |
|---|---|
| understand your deck, find a slide, or check what a source says | **Ask** |
| rehearse the questions an audience might put to you | **Ask** |
| change wording, layout, colours or pictures | **Edit** |

Ask never changes a slide, so it is safe to use at any point, even just before you present.

## Use Ask to prepare for questions

Ask about the slide you are least sure of, for example *What would a sceptical manager ask about slide 5?* or *Which figures on this deck come from the attached report?* Treat the answers as a start for your own preparation, and check anything important against your slides and sources.

## Questions people ask

**Does Ask change my slides?**
No. It only answers. Switch to **Edit** to change something.

**Which plans have Ask?**
Pro, Gold and Premium.

**Does Ask cost credits?**
Yes. Each question uses a small amount of credit.

**Can Ask look at a picture?**
Yes. Select the picture first, then ask your question.`,
  },
  {
    slug: 'research-with-wikipedia-and-the-web',
    after: '- Check important figures against the sources listed on your slides before you present them.',
    add: `

## Wikipedia or live web: which to choose

| | Wikipedia | Live web search |
|---|---|---|
| Plans | Pro, Gold and Premium | Gold and Premium |
| Cost | Free | Uses credits (the window shows how many) |
| Good for | Settled background: what something is, how it works, its history | Current facts and recent developments |
| Sources | Up to three Wikipedia articles, cited on the slides | The pages used, listed as sources |

## Ask for the angle, not just the topic

Research gives the deck its facts, but your prompt still decides what the talk is for. Say who it is for and what you want from them, for example *A 6 slide briefing for a school board on how solar panels work.* The research is then used for that purpose.

## Questions people ask

**Does it make things up?**
The deck only uses what the sources say. Check important figures against the sources listed on your slides before you present them.

**What if live web search finds nothing?**
The credits are refunded.

**How many Wikipedia articles are added?**
Up to three matching articles, and the slides cite them.`,
  },
  {
    slug: 'history-and-versions',
    after: 'Press **Restore** next to a version to go back to it. Restoring creates a new version, and nothing is deleted: you can always go forward again.',
    add: `

## Undo or restore: which to use

| Situation | Use |
|---|---|
| You just did something you did not mean to | **Undo** (Ctrl/Cmd + Z) |
| An AI change was not what you wanted | **Undo**: a whole AI change is one step |
| You want the deck as it was before a stretch of work | **History**, then **Restore** |
| You want to begin again from the deck the AI first wrote | **History**, then **Restore** the *As generated* version |

## A safe way to try a big change

Ask the AI for the change you have in mind. If it is not right, press **Undo** once and the whole change is gone. If you have already done more work since, open **History** and restore the version you want.

## Questions people ask

**Does restoring delete anything?**
No. Restoring creates a new version, so you can always go forward again.

**Does Undo work on AI changes?**
Yes. A whole AI change is one Undo step, the same as your own edits and style changes.

**Where is the list of versions?**
Press **History** in the top toolbar. The newest version is at the top.`,
  },
  {
    slug: 'use-your-own-powerpoint-design',
    after: 'PDFs that are only pictures of pages, and portrait documents, are refused with a plain message.',
    add: `

## Before you upload

- Choose a file whose design you want to repeat: the colours, fonts, backgrounds and layouts are what carry over.
- A PowerPoint (.pptx) is the most direct source. A PDF is rebuilt from what each page draws, so the spacing is close but not exact.
- The file can be up to 15 MB.
- Do not expect the file's words or photos to appear: they are never copied.

## Questions people ask

**Which plans have this?**
Pro, Gold and Premium.

**Are my company's words and photos reused?**
No. Only the colours, fonts, backgrounds and slide layouts are kept.

**Can I upload a scanned PDF?**
No. PDFs that are only pictures of pages are refused with a plain message, and so are portrait documents.

**What if I want to write the content myself?**
Choose to get the slides with empty boxes, and type into them.`,
  },
  {
    slug: 'change-templates-colours-and-fonts',
    after: 'Every style change is one step: **Undo** puts the previous look back.',
    add: `

## A good order for restyling

1. Choose the **template** first. It sets the layouts and the overall look.
2. Then the **colour palette**, or go back to the template's **Original** colours.
3. Then the **fonts**.
4. Last, fix single slides with **Background**, or by asking the assistant.

Because changing the look does not change your words, figures or pictures, you can try several looks and keep the one you like.

## Questions people ask

**Do my words change when I change the template?**
No. Your words, figures and pictures stay as they are.

**Will the text stay readable on new colours?**
Every slide is recoloured, and text is kept readable on its background.

**Can I change just one slide?**
Yes. Select it and use **Background** in the top toolbar, or ask the AI assistant, for example *make slide 2 navy*.

**Can I undo a style change?**
Yes. Every style change is one step, and **Undo** puts the previous look back.`,
  },
  {
    slug: 'export-your-presentation',
    after: "- On a computer without one of the deck's fonts, PowerPoint shows a similar font instead.",
    add: `

## Which format to choose

- To keep editing the deck: **PPTX**.
- To send or print it: **PDF**.
- To drop a slide into a document or a message: **PNG** or **JPG**.
- To put the deck on a web page: **HTML**.

## Questions people ask

**Can I export only some slides?**
Yes. At the top of the Export menu choose **All slides**, **This slide**, or **Slides** with a list such as *1-3, 5*.

**Which plans export which formats?**
Pro exports PPTX, PDF and JPG. Gold and Premium export those and also PNG and HTML.

**Can I edit the charts in PowerPoint?**
Yes. Charts in the PowerPoint file are PowerPoint's own charts, with their data, so you can edit the figures there.

**Who can export a deck?**
Only the owner of a deck can export it.`,
  },
  {
    slug: 'make-a-deck-from-pictures-audio-video',
    after: 'Reading a picture or a recording uses credits; the window tells you how many before you add it. If reading fails, nothing is charged.',
    add: `

## Tips for better results

- Photograph notes and whiteboards straight on and in good light, so the writing is sharp.
- For a chart or a table, add the clearest picture you have. The AI writes down the figures it can read and never guesses one it cannot see.
- For a recording, say who the deck is for in your prompt. The deck is made from what was said.

## Questions people ask

**Which picture formats can I add?**
JPG, PNG and WebP.

**Can I paste a screenshot?**
Yes. Paste it straight into the prompt box with Ctrl/Cmd + V.

**Does it guess a number it cannot read?**
No. It never guesses a number it cannot see.

**Can I use a YouTube video?**
Yes, through its transcript or caption file (.srt or .vtt) on the **YouTube / captions** tab, not through the video's link.`,
  },
  {
    slug: 'make-a-deck-from-a-link',
    after: 'See *Make a deck from a picture, audio or video*.',
    add: `

## Tell the AI what to take from the page

A page usually holds more than one deck needs. Say what you want from it, for example *Make a 6 slide summary for new customers from this page. Leave out the pricing table.*

## Questions people ask

**Which links work?**
Public web pages, and Google Docs, Sheets or Slides links that are shared so that anyone with the link can view them.

**Are the tables kept?**
Yes. Tables are read cell by cell, so the figures stay exact.

**What if the page needs a login?**
It cannot be read. Copy the text from the page and use the **Paste text** tab instead.

**Can I paste the link into the prompt?**
Yes. SlidesDone notices it and reads the page.

**Does it read YouTube pages?**
Not directly. Use the **YouTube / captions** tab with the video's transcript or caption file.`,
  },
  {
    slug: 'present-your-deck',
    after: '- To present without internet, export the deck to PowerPoint or PDF first.',
    add: `

## Before you present

1. Press **Present** and click through once to check the animations and transitions.
2. Open **Speaker view** if you have a second screen: the audience sees only the slides, and you see the next slide, your notes and a clock.
3. Press **N** to show or hide your speaker notes.
4. Know two keys: **D** to draw on a slide and **G** to see all slides and jump to one.

## Questions people ask

**Which plans can present?**
Pro, Gold and Premium.

**Can I present without internet?**
Export the deck to PowerPoint or PDF first.

**How do I jump to a slide?**
Press **G**, or choose **View slide thumbnails** in the options.

**How do I point at something?**
Press **D** to draw on the slide, or switch on **Enable highlight in slides** for a soft red dot that follows your mouse.

**How do I leave the slideshow?**
Press **Esc**, or use **Go to editor** to go straight back to editing.`,
  },
]
