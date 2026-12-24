import { nanoid } from 'nanoid'
import { applyValidation, composeDeck, designById, slideTitle, type CategoryId } from '@prompttoppt/theme'
import { SCHEMA_VERSION, presentationSchema, type AspectRatio, type Presentation, type Slide, type SlideContent } from '@prompttoppt/validation'
import { assertPresentationQuota, assertSlideLimit, getEntitlements } from '../billing/entitlements.ts'
import { GateError } from '../billing/errors.ts'
import { env } from '../env.ts'
import { sanitizeContent } from '../generation/policy.ts'
import type { PickerDeps } from '../pictures/pick.ts'
import { brandLook } from './brand-look.ts'
import { ContentProblem } from './content-problem.ts'
import { insertDeck } from './create.ts'
import { designsFor } from './designs.ts'
import { asTextSlide, findPictures } from './pictures.ts'


/** What the content schema cannot say by itself: that the parts of one slide fit each other. `at` names the slide in the words of whoever wrote it. */
export function slideProblems(c: SlideContent, at: string): string[] {
  if (c.layout === 'table') return c.rows.flatMap((r, k) => (r.length === c.header.length ? [] : [`${at}: row ${k + 1} has ${r.length} cells, but the table has ${c.header.length} columns.`]))
  if (c.layout !== 'chart') return []
  const round = c.chartType === 'pie' || c.chartType === 'doughnut'
  return [
    ...c.series.flatMap((s) => (s.values.length === c.labels.length ? [] : [`${at}: "${s.name}" has ${s.values.length} values for ${c.labels.length} labels.`])),
    ...(round && c.series.length > 1 ? [`${at}: a ${c.chartType} chart shows one series, not ${c.series.length}.`] : []),
    ...(round && c.series.some((s) => s.values.some((v) => v < 0)) ? [`${at}: a ${c.chartType} chart cannot show a negative value.`] : []),
  ]
}

export const tooLongText = (x: { slide: string; why: string }) => `${x.slide}: ${x.why}. Use fewer or shorter words.`

/** Words that do not fit are never cut (that would change what the person's assistant wrote): the slide is named so it can be written shorter. Slides with small text are only worth a note. */
export function fitOf(doc: Presentation, which: (slideId: string) => boolean = () => true): { doc: Presentation; tooLong: { slide: string; why: string }[]; notes: string[] } {
  const checked = applyValidation(doc)
  const tooLong: { slide: string; why: string }[] = [], notes: string[] = []
  checked.report.slides.forEach(({ slideId, issues }, i) => {
    if (!which(slideId)) return
    const error = issues.find((x) => x.severity === 'error')
    if (error) tooLong.push({ slide: `Slide ${i + 1} ("${slideTitle(checked.doc.slides[i]!.content)}")`, why: error.message })
    else if (issues.some((x) => x.code === 'small_text')) notes.push(`Slide ${i + 1}: a lot of words, so its text is small.`)
  })
  return { doc: { ...doc, slides: doc.slides.map((s, i) => (which(s.id) ? checked.doc.slides[i]! : s)) }, tooLong, notes }
}

export interface WrittenDeck {
  title: string
  /** the subject in a few English words: it finds the pictures, and the design when none was chosen */
  about: string
  /** the kind of deck (a template category) */
  category: CategoryId
  contents: SlideContent[]
  designId?: string | undefined
  /** one of the person's brand kits, put on the design */
  brandKitId?: string | undefined
  aspectRatio?: AspectRatio | undefined
  language?: string | undefined
}
export interface MadeDeck { id: string; title: string; slides: number; design: string; /** what the person may want to look at, by slide */ notes: string[] }

/**
 * Slides whose WORDS already exist → a finished, saved deck: designed, with pictures, checked, under the person's plan. The layout engine, picture search, checks and
 * limits are the ones AI generation uses; only the writing is missing, so no model is called and no credits are used (owner, 2026-12-24: the deck and slide limits count).
 */
export async function createFromContent(userId: string, w: WrittenDeck, deps: Partial<PickerDeps> = {}): Promise<MadeDeck> {
  const problems = w.contents.flatMap((c, i) => slideProblems(c, `Slide ${i + 1}`))
  if (problems.length) throw new ContentProblem(problems)
  const ent = await getEntitlements(userId)
  assertSlideLimit(ent, w.contents.length)
  assertPresentationQuota(ent) // (asked again under a lock when it is saved; here it saves the picture searches)
  const brand = await brandLook(userId, ent, w.brandKitId)
  // (a brand with a light or dark page gets a design made for it)
  const wish = { about: w.about, category: w.category, premiumAllowed: ent.features.premiumTemplates }
  const design = w.designId ? designById(w.designId) : ((brand?.mode && designsFor({ ...wish, mode: brand.mode })[0]) || designsFor(wish)[0])
  if (!design) throw new ContentProblem([`There is no design "${w.designId}". Use an id from find_designs, or leave it out.`])
  if (design.premium && !ent.features.premiumTemplates) throw new GateError('UPGRADE_REQUIRED', `"${design.name}" is a Pro template.`, 403, { feature: 'premiumTemplates' })

  const look = brand ? { ...design, theme: brand.on(design.theme) } : design

  // no sources are attached and no picture address is taken from the writer (policy.ts lockPictures)
  let contents = w.contents.map((c) => sanitizeContent(c, new Set(), true))
  const picks = await findPictures(userId, contents, { topic: w.about, category: w.category }, deps)
  const notes: string[] = []
  // a picture slide with no picture becomes a plain text slide, never an empty frame
  contents = contents.map((c, i) => {
    if (c.layout !== 'split-image-text' || picks[i]) return c
    notes.push(`Slide ${i + 1}: no fitting picture was found, so it is a text slide.`)
    return asTextSlide(c)
  })

  const id = nanoid()
  const aspectRatio = w.aspectRatio ?? '16:9'
  const slides = composeDeck(contents, look, aspectRatio, () => nanoid(10), `${env.WEB_URL}/template-assets`, w.category, picks)
    .map((s): Slide => ({ id: nanoid(12), locked: false, validation: { status: 'pending', issues: [] }, ...s }) as Slide)
  const fit = fitOf({ schemaVersion: SCHEMA_VERSION, id, title: w.title, aspectRatio, language: w.language ?? 'en', theme: look.theme, sources: [], slides })
  if (fit.tooLong.length) throw new ContentProblem(fit.tooLong.map(tooLongText))

  const saved: Presentation = presentationSchema.parse(fit.doc)
  await insertDeck(userId, ent, { id, title: w.title, aspectRatio, doc: saved })
  return { id, title: w.title, slides: slides.length, design: design.name, notes: [...notes, ...fit.notes] }
}
