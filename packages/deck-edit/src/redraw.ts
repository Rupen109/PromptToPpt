import type { Draft } from 'immer'
import { PHOTO_LAYOUTS, brandLogoElements, composeDesigned, composeSlide, commonSlideBackground, designById, isDark, slideBase, type Photo } from '@prompttoppt/theme'
import type { Presentation, Slide, SlideContent, Theme } from '@prompttoppt/validation'
import { baseOf, findSlide, newId, ownInputs, plain, type D } from './draft'
import { pruneEffects, remapEffects, snapshotElements } from './effects'
import { ownLookOf, reapplyOwnLook, setSlideBackground } from './look'
import { addSlideAt } from './slides'

/** Puts freshly drawn elements on a slide and moves the slide's effects over to the elements that take their objects' places (the rest are removed). */
export function swapElements(s: Draft<Slide>, fresh: Slide['elements']) {
  const old = snapshotElements(s.elements)
  s.elements = fresh as Draft<Slide>['elements']
  remapEffects(s, old)
  pruneEffects(s)
}

/** The slide's picture background URL, if it has one (kept across theme / content re-composition). */
export const photoOf = (s: Draft<Slide> | Slide): string | undefined => (s.background?.type === 'image' ? s.background.value : undefined)

/** The catalogue/generated picture a photo-styled slide shows (kept across theme / content re-composition), with its photographer's credit: a stock photo may not be shown without it. */
export const slidePhoto = (s: Draft<Slide> | Slide): Photo | undefined => {
  if (!(PHOTO_LAYOUTS as readonly string[]).includes(s.layoutId)) return undefined
  const im = s.elements.find((e) => e.type === 'image' && e.src && !e.decorative) // the company logo is a decorative image: never mistake it for the slide's picture
  return im && im.type === 'image' && im.src ? { src: im.src, alt: im.alt, ...(im.attribution ? { attribution: plain(im.attribution) as NonNullable<Photo['attribution']> } : {}) } : undefined
}

export const colorKey = (theme: Theme, value: string) => (Object.entries(theme.colors).find(([, v]) => v.toLowerCase() === value.toLowerCase())?.[0] as keyof Theme['colors'] | undefined)

/** A hand-edited slide is never redrawn from its content, so its logo is swapped directly: the old one (and its plate) out, the theme's logo in. */
export function placeLogo(s: Draft<Slide>, theme: Theme, aspect: Presentation['aspectRatio']) {
  s.elements = s.elements.filter((e) => !e.brand) as Draft<Slide>['elements']
  if (!theme.brand?.logo) return
  const top = s.elements.reduce((m, e) => Math.max(m, e.zIndex), 0)
  const dark = s.background?.type === 'image' || isDark((s.background?.value as string | undefined) ?? theme.colors.background)
  brandLogoElements(theme, aspect, dark, newId).forEach((e, i) => s.elements.push({ ...e, zIndex: top + 1 + i } as Draft<Slide>['elements'][number]))
}

/** the design's own light/dark look (its mode and ground), from the catalogue: what a slide in that mode is drawn on (Theme.look) */
export function designLookOf(t: Theme): Theme['look'] {
  const des = t.templateId ? designById(t.templateId) : undefined
  if (!des) return t.look
  return { mode: des.look.mode, ...(des.look.bg ? { bg: des.look.bg } : {}), ...(des.look.ground ? { ground: des.look.ground } : {}) }
}

/**
 * Swaps the deck's whole design (colours, fonts, style kit, motion) and re-composes every slide that wasn't hand-edited.
 * The company brand (logo) belongs to the deck, not to a template, so it stays unless `keepBrand` is false.
 */
export function applyThemeObject(d: D, incoming: Theme, opts: { keepBrand?: boolean } = {}) {
  const old = d.theme as Theme
  const next: Theme = opts.keepBrand !== false && old.brand && !incoming.brand ? { ...incoming, brand: old.brand } : { ...incoming }
  // a slide given a mode of its own needs the design's own light/dark ground to be drawn in it (theme.look): kept up to date with the design in force
  if (d.slides.some((s) => s.mode)) { const look = designLookOf(next); if (look) next.look = look; else if (next.look && next.templateId !== old.templateId) delete next.look }
  d.theme = next as Draft<Theme>
  const aspect = d.aspectRatio
  const themeOf = (s: Draft<Slide>) => slideBase(next, ownInputs(s)) // (a slide with its own brand or its own light/dark mode keeps it)
  const oldOf = (s: Draft<Slide>) => slideBase(old, ownInputs(s))
  // Every designed slide is drawn again by the deck engine (packages/theme layout/designed.ts): the new design's own layout for each slide type, bullet slides rotating
  // through their looks, one type size per kind of text across the deck. These are the slides the new template builds from the same words; the pictures they show stay.
  const designed = d.slides.filter((s) => !s.manual && s.content)
  const fresh = composeDesigned(designed.map((s) => ({ content: plain(s.content) as SlideContent, theme: themeOf(s), opts: { backgroundImage: photoOf(s), photo: slidePhoto(s), keepPhoto: true } })), aspect)
  designed.forEach((s, i) => {
    const f = fresh[i]!
    const look = ownLookOf(s)
    swapElements(s, f.elements)
    s.background = f.background
    if (!s.transition?.own) s.transition = f.transition as Draft<Slide>['transition'] // a transition a person chose stays
    // a colour chosen from the old palette (the deck's own background, its primary…) follows the new palette; any other colour stays
    reapplyOwnLook(d, s, look, (value) => { const k = colorKey(oldOf(s), value); return k ? themeOf(s).colors[k] : value })
  })
  // A slide arranged by hand keeps its objects where the person put them: it takes the new colours (its background maps to the same colour role, text uses theme tokens) and fonts.
  for (const s of d.slides) {
    if (!s.manual && s.content) continue
    if (s.background?.type === 'color') {
      const k = colorKey(oldOf(s), s.background.value)
      if (k) s.background = { type: 'color', value: themeOf(s).colors[k] }
    }
    // A hand-edited slide is never redrawn from its content, so its logo is swapped directly: the old one (and plate) out, the new one in.
    placeLogo(s, themeOf(s), aspect)
    pruneEffects(s)
  }
}

/** Puts new words (already validated) on a slide and draws it again. Its picture stays, unless a new one (`photo`) comes with the words. */
export function replaceContent(d: D, slideId: string, content: SlideContent, allowLayoutChange = false, photo?: Photo) {
  const s = findSlide(d, slideId)
  if (!s || s.locked || (content.layout !== s.layoutId && !allowLayoutChange)) return
  const look = ownLookOf(s)
  const fresh = composeSlide(content, baseOf(d, s), d.aspectRatio, undefined, { backgroundImage: photoOf(s), photo: photo ?? slidePhoto(s), keepPhoto: !photo })
  s.layoutId = fresh.layoutId
  s.content = fresh.content
  swapElements(s, fresh.elements)
  s.background = fresh.background
  if (!s.transition?.own) s.transition = fresh.transition as Draft<Slide>['transition']
  if (content.speakerNotes) s.speakerNotes = content.speakerNotes
  s.manual = false
  reapplyOwnLook(d, s, look)
}

/**
 * A new designed slide in the deck's own design, at a place in the deck. Bullet slides take their turn in the design's looks, so a new one differs from the one before it, and
 * the slide takes the background colour most of the other slides share (a deck whose slides carry their own colour should not get a plain page in the middle).
 */
export function addDesignedSlide(d: D, index: number, content: SlideContent, id: string = newId(), photo?: Photo) {
  const at = Math.max(0, Math.min(index, d.slides.length))
  const variant = content.layout === 'title-body' ? { variant: d.slides.slice(0, at).filter((s) => s.layoutId === 'title-body' && !s.manual).length } : {}
  addSlideAt(d, at, { locked: false, validation: { status: 'pending', issues: [] }, ...composeSlide(content, plain(d.theme) as Theme, d.aspectRatio, newId, { ...variant, ...(photo ? { photo } : {}) }), id } as Slide)
  matchDeckBackground(d, id)
}

/** A slide the assistant adds takes the background colour most of the other slides share (a deck whose slides carry their own colour should not get a plain-theme page at the end). */
export function matchDeckBackground(d: D, slideId: string) {
  const s = findSlide(d, slideId)
  if (!s || s.background?.type !== 'color') return
  const shared = commonSlideBackground(d.slides, slideId)
  if (shared && shared !== s.background.value.toUpperCase()) setSlideBackground(d, slideId, shared)
}
