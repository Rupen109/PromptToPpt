import { z } from 'zod'
import { deckLanguage } from '@prompttoppt/validation/languages'
import type { Extracted, FileKind } from '../sources/extract.ts'
import { clean } from '../sources/limits.ts'

/**
 * Slides as the text AI free tools see them (speaker notes, PPT summary): a number and the words on the slide. They come from a .pptx or a PDF of slides read by the
 * file readers (sources/extract.ts fromPptx / fromPdf, in the parse workers), or from text the visitor pasted, split into slides in the browser.
 */
export const SLIDE_TEXT_CHARS = 4000
export interface SlideText { n: number; text: string }

export const slideTextSchema = (maxChars: number) => z.object({ n: z.number().int().min(1).max(1000), text: z.string().trim().min(1, 'A slide has no text').max(maxChars, `A slide can have up to ${maxChars.toLocaleString('en-US')} characters`) })
/** the slides of one request: numbers never repeat */
export const slidesSchema = (maxSlides: number, maxChars: number) => z.array(slideTextSchema(maxChars)).min(1, 'Add the text of at least one slide').max(maxSlides, `Up to ${maxSlides} slides at a time`)
  .refine((s) => new Set(s.map((x) => x.n)).size === s.length, 'Two slides have the same number')

/** the language the visitor picked in the site header (absent = the language of the slides) */
export const toolLanguage = z.string().trim().max(12).refine((l) => !!deckLanguage(l), 'That language is not offered').optional()

const NOTES_MARK = /\n*Speaker notes: [\s\S]*$/
/**
 * A read file as slides: a PowerPoint gives one part per slide with text ("slide 4"; its own speaker notes, which fromPptx appends, are taken off and counted), a PDF one part
 * per page ("p. 4"). Slides with no words (a picture only) are not in the list, so the numbers can skip.
 */
export function slidesFromFile(kind: FileKind, ex: Extracted): { slides: SlideText[]; withNotes: number } {
  let withNotes = 0
  const slides = ex.parts.flatMap((p, i) => {
    const n = Number(/(\d+)\s*$/.exec(p.locator ?? '')?.[1] ?? i + 1)
    let text = p.text
    if (kind === 'pptx' && NOTES_MARK.test(text)) { withNotes++; text = text.replace(NOTES_MARK, '') }
    text = clean(text).slice(0, SLIDE_TEXT_CHARS)
    return text ? [{ n, text }] : []
  })
  return { slides, withNotes }
}

/** the slides inside a <source> block, each in its own numbered <slide> tag (neutralised text: a slide cannot close the tags early) */
export const slidesBlock = (slides: SlideText[], neutralise: (s: string) => string, title?: string) =>
  `<source id="slides"${title ? ` title="${neutralise(title).replace(/"/g, "'")}"` : ''}>\n${slides.map((s) => `<slide n="${s.n}">\n${neutralise(s.text)}\n</slide>`).join('\n')}\n</source>`

/**
 * An answer must have exactly one entry for every slide asked about: the model's list is checked against the slide numbers (a missing slide is a wrong answer, which
 * the gateway re-asks once), and returned in the slides' order. Extra entries for slides that were not asked about are dropped.
 */
export function everySlide<T extends { slide: number }>(entries: T[], nums: number[], ctx: z.RefinementCtx) {
  const got = new Set(entries.map((e) => e.slide))
  const missing = nums.filter((n) => !got.has(n))
  if (missing.length) ctx.addIssue({ code: 'custom', message: `an entry is missing for slide ${missing.slice(0, 8).join(', ')}`, path: ['slides'] })
}
export const inSlideOrder = <T extends { slide: number }>(entries: T[], nums: number[]): T[] => nums.map((n) => entries.find((e) => e.slide === n)!)
