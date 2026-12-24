import { produce } from 'immer'
import { nanoid } from 'nanoid'
import { addDesignedSlide, applyThemeObject, cannotDeleteSlide, deleteSlide, moveSlide, replaceContent, slidePhoto } from '@prompttoppt/deck-edit'
import { carryIcons, designById } from '@prompttoppt/theme'
import { presentationSchema, type Presentation, type Slide, type SlideContent } from '@prompttoppt/validation'
import { sanitizeContent } from '../generation/policy.ts'
import type { PickerDeps } from '../pictures/pick.ts'
import { getEntitlements } from '../billing/entitlements.ts'
import { GateError } from '../billing/errors.ts'
import { brandLook } from './brand-look.ts'
import { ContentProblem } from './content-problem.ts'
import { fitOf, slideProblems, tooLongText } from './from-content.ts'
import { asTextSlide, findPictures } from './pictures.ts'
import { saveDeck } from './save.ts'

/** One change to the slides. Slides are named by their id (their number moves as slides come and go); `after` null = at the very start. */
export type SlideChange =
  | { do: 'rewrite'; slideId: string; content: SlideContent }
  | { do: 'add'; after: string | null; content: SlideContent }
  | { do: 'move'; slideId: string; after: string | null }
  | { do: 'remove'; slideId: string }

/** A person's own deck as it was read, with the revision it was read at. */
export interface OpenDeck { id: string; userId: string; doc: Presentation; revision: number }
export interface ChangedDeck { title: string; slides: number; revision: number; added: { id: string; slide: number }[]; /** what the person may want to look at, by slide */ notes: string[] }

const MORPH = new Set<string>(['morph', 'morph-template'])

/** What cannot be done to this deck, each naming its change (counting from one). The changes are followed in order, so one may use a slide only while it is there. */
function changeProblems(doc: Presentation, changes: SlideChange[]): string[] {
  const slides = new Map<string, Slide>(doc.slides.map((s) => [s.id, s]))
  let left = doc.slides.length
  return changes.flatMap((c, i): string[] => {
    const at = `Change ${i + 1}`
    const missing = (id: string) => (slides.has(id) ? [] : [`${at}: there is no slide with the id "${id}". Use the ids from get_presentation.`])
    const out: string[] = []
    if ('after' in c && c.after !== null) out.push(...missing(c.after))
    if ('content' in c) out.push(...slideProblems(c.content, at))
    if (c.do === 'add') { left++; return out }
    out.push(...missing(c.slideId))
    const s = slides.get(c.slideId)
    if (!s) return out
    if (c.do === 'move' && c.after === c.slideId) out.push(`${at}: a slide cannot be moved after itself.`)
    if (c.do === 'rewrite') {
      if (s.locked) out.push(`${at}: the person locked this slide, so it cannot be changed. They can unlock it in SlidesDone.`)
      else if (MORPH.has(s.layoutId)) out.push(`${at}: this slide is part of a moving scene, which can only be changed in SlidesDone.`)
    }
    if (c.do === 'remove') {
      const why = s.locked ? cannotDeleteSlide(doc, s.id) : left <= 1 ? 'A presentation keeps at least one slide.' : null
      if (why) out.push(`${at}: ${why}`)
      else { slides.delete(s.id); left-- }
    }
    return out
  })
}

/**
 * Changes the slides of a saved deck: new words, slides added, moved or removed. All of it or none of it, drawn by the editor's own commands (packages/deck-edit), so the
 * slides that are not named stay exactly as they are, and saved as one version of its own the person can go back from. No model is called and no credits are used.
 */
export async function changeSlides(deck: OpenDeck, changes: SlideChange[], opts: { title?: string | undefined; pictures?: Partial<PickerDeps> } = {}): Promise<ChangedDeck | null> {
  const { doc } = deck
  if (doc.slides.some((s) => s.writing)) throw new ContentProblem(['The slides of this presentation are still being written in SlidesDone. Wait until they are finished.'])
  const problems = changeProblems(doc, changes)
  if (problems.length) throw new ContentProblem(problems)

  const old = new Map(doc.slides.map((s) => [s.id, s]))
  const before = (c: SlideChange) => (c.do === 'rewrite' ? old.get(c.slideId)! : undefined)
  // what the writer gave, cleaned like our own generator's words; the picture a slide has stays, and an icon stays on its point
  const written = changes.map((c) => ('content' in c ? carryIcons(before(c)?.content, sanitizeContent(c.content, new Set(), true, before(c)?.content)) : null))
  // a new picture is looked for where there is none yet, or where the writer asked for a different one
  const wants = (c: SlideChange, content: SlideContent) => {
    const s = before(c)
    if (!s) return true
    if (content.layout === 'split-image-text') return !(s.content?.layout === 'split-image-text' && s.content.imageUrl && s.content.imagePrompt === content.imagePrompt)
    return s.layoutId !== content.layout && !slidePhoto(s)
  }
  const asks = changes.flatMap((c, i) => (written[i] && wants(c, written[i]) ? [i] : []))
  const design = doc.theme.templateId ? designById(doc.theme.templateId) : undefined
  const found = await findPictures(deck.userId, asks.map((i) => written[i]!), { topic: doc.title, category: design?.category ?? 'strategy' }, opts.pictures)
  const picture = new Map(asks.map((i, k) => [i, found[k]]))

  const touched = new Map<string, string[]>() // slide → what to tell the person about it
  const added: string[] = []
  const next = produce(doc, (d) => {
    if (opts.title) d.title = opts.title
    const placeAfter = (id: string | null) => (id === null ? 0 : d.slides.findIndex((s) => s.id === id) + 1)
    const lastAfter = new Map<string | null, string>() // several slides added at one place stay in the order they were written
    changes.forEach((c, i) => {
      if (c.do === 'remove') { touched.delete(c.slideId); deleteSlide(d, c.slideId); return }
      if (c.do === 'move') {
        const from = d.slides.findIndex((s) => s.id === c.slideId), to = placeAfter(c.after)
        moveSlide(d, from, from < to ? to - 1 : to)
        return
      }
      let content = written[i]!
      const photo = picture.get(i)
      const says: string[] = []
      if (content.layout === 'split-image-text') {
        if (photo) content = { ...content, imageUrl: photo.src, imageAlt: photo.alt, ...(photo.attribution ? { imageAttribution: photo.attribution } : {}) }
        else if (!content.imageUrl) { content = asTextSlide(content); says.push('no fitting picture was found, so it is a text slide.') }
        else if (photo === null) says.push('no fitting new picture was found, so it keeps the one it had.')
      }
      const cover = content.layout !== 'split-image-text' && photo ? photo : undefined
      if (c.do === 'rewrite') {
        if (d.slides.find((s) => s.id === c.slideId)!.manual) says.push('the person had arranged this slide by hand; it now has the layout of the design. The slide as it was is in Version history.')
        replaceContent(d, c.slideId, content, true, cover)
        touched.set(c.slideId, says)
      } else {
        const id = nanoid(12)
        const near = lastAfter.get(c.after)
        addDesignedSlide(d, placeAfter(near !== undefined && d.slides.some((s) => s.id === near) ? near : c.after), content, id, cover)
        lastAfter.set(c.after, id)
        added.push(id)
        touched.set(id, says)
      }
    })
  })

  const fit = fitOf(next, (id) => touched.has(id))
  if (fit.tooLong.length) throw new ContentProblem(fit.tooLong.map(tooLongText))
  const at = (id: string) => next.slides.findIndex((s) => s.id === id) + 1
  return save(deck, fit.doc, added.filter((id) => at(id)).map((id) => ({ id, slide: at(id) })), [...[...touched].flatMap(([id, says]) => says.map((x) => `Slide ${at(id)}: ${x}`)), ...fit.notes])
}

/** Puts a deck in another template design, in one of the person's brand kits, or both (the brand on the new design). Every word stays; slides a person arranged by hand keep their arrangement and take the new colours and fonts, as in the editor. */
export async function changeDesign(deck: OpenDeck, to: { designId?: string | undefined; brandKitId?: string | undefined }): Promise<(ChangedDeck & { design: string }) | null> {
  const ent = await getEntitlements(deck.userId)
  const design = to.designId ? designById(to.designId) : undefined
  if (to.designId && !design) throw new ContentProblem([`There is no design "${to.designId}". Use an id from find_designs.`])
  if (design?.premium && !ent.features.premiumTemplates) throw new GateError('UPGRADE_REQUIRED', `"${design.name}" is a Pro template.`, 403, { feature: 'premiumTemplates' })
  const brand = await brandLook(deck.userId, ent, to.brandKitId)
  const base = design?.theme ?? deck.doc.theme
  const theme = brand ? brand.on(base) : base
  const next = produce(deck.doc, (d) => applyThemeObject(d, theme))
  const fit = fitOf(next)
  const byHand = next.slides.flatMap((s, i) => (s.manual || !s.content ? [i + 1] : []))
  const saved = await save(deck, fit.doc, [], [
    ...(byHand.length ? [`Arranged by hand, so only their colours and fonts changed: slide ${byHand.join(', ')}.`] : []),
    ...fit.tooLong.map((x) => `${x.slide}: its words do not fit well in this design. It is worth a look in SlidesDone.`), ...fit.notes,
  ])
  return saved && { ...saved, design: theme.name }
}

async function save(deck: OpenDeck, doc: Presentation, added: ChangedDeck['added'], notes: string[]): Promise<ChangedDeck | null> {
  const parsed = presentationSchema.parse(doc)
  const saved = await saveDeck({ deckId: deck.id, ownerId: deck.userId, actorId: deck.userId, doc: parsed, baseRevision: deck.revision, by: 'app' })
  return saved && { title: parsed.title, slides: parsed.slides.length, revision: saved.revision, added, notes }
}
