import type { SourceBrief } from './context.ts'
import { backgroundState, commonSlideBackground, isDark, slideTitle, validateSlide } from '@prompttoppt/theme'
import type { Presentation } from '@prompttoppt/validation'
import type { RecentChange } from '../ai/ai-assist.ts'

/**
 * STAGE 1 of the assistant (no model, no cost): the facts every later stage works from. "It", "that page", "the new slide" are
 * answered from `focus`, which is built from what the assistant really did, never guessed from the wording of the chat.
 */
export interface SlideRow {
  n: number
  id: string
  layout: string
  /** a copy of a slide of the person's own uploaded template */
  fromFile: boolean
  title: string
  /** what is behind the slide: a hex colour, "picture", "gradient" or "theme" (the deck's own background) */
  background: string
  /** what is ON the background: its overlay ("dark overlay 45%"), a gradient's direction, how the picture sits; empty when nothing */
  backgroundDetail?: string | undefined
  locked: boolean
  /** arranged by hand in the editor (or imported): its words change in place, its layout is the person's (capabilities/in-place.ts) */
  handEdited: boolean
  /** imported from a file (or built by hand) with no layout content at all: only its words can change, in place; its title comes from its title box */
  wordsOnly: boolean
  pictures: number
  /** some text on it does not read on what is behind it */
  lowContrast: boolean
}

export interface DeckState {
  doc: Presentation
  slides: SlideRow[]
  focus: {
    /** the slide on screen (or the one the panel is limited to) */
    current: string | null
    /** slides the assistant's last answer changed or added (newest answer first in `recent`) */
    lastChanged: string[]
    lastChangeKind: 'theme' | 'slides' | null
    lastSummary: string[]
  }
  look: DeckLook
  /** the panel is limited to one slide ("This slide" mode) */
  onlySlideId: string | null
  hasSources: boolean
  /** the documents, pictures and links this chat is about (context.ts): every stage that reads the person's words sees them */
  sources: SourceBrief[]
  /** what the assistant changed earlier in this session, newest first (needed by undo) */
  recent: RecentChange[]
  /** what the person has selected in the editor (slides and elements): the objects "this" and "it" mean */
  selection: { slideIds: string[]; elementIds: string[] }
}

export interface DeckLook {
  theme: string
  mode: 'light' | 'dark'
  colors: { primary: string; accent: string; background: string }
  fonts: { heading: string; body: string }
  style: { card?: string | undefined; decor?: string | undefined; photo?: string | undefined }
  commonBackground: string
  layoutsInUse: Record<string, number>
  /** the company logo: drawn by the deck along the bottom of every slide (theme.brand.logo), never one of a slide's objects */
  logo?: 'bottom-left' | 'bottom-center' | 'bottom-right'
}

/** The background most slides share (ignoring one): the most common solid colour, else the deck's own background colour. */
export const commonBackground = (doc: Presentation, exceptSlideId = ''): string => commonSlideBackground(doc.slides, exceptSlideId) ?? doc.theme.colors.background.toUpperCase()

export function deckLook(doc: Presentation): DeckLook {
  const c = doc.theme.colors
  const layoutsInUse: Record<string, number> = {}
  for (const s of doc.slides) layoutsInUse[s.layoutId] = (layoutsInUse[s.layoutId] ?? 0) + 1
  return {
    theme: doc.theme.name, mode: isDark(c.background) ? 'dark' : 'light',
    colors: { primary: c.primary, accent: c.accent, background: c.background },
    fonts: doc.theme.fonts,
    style: { card: doc.theme.style?.card, decor: doc.theme.style?.decor, photo: doc.theme.style?.photo },
    commonBackground: commonBackground(doc), layoutsInUse,
    ...(doc.theme.brand?.logo ? { logo: `bottom-${doc.theme.brand.logo.align ?? 'left'}` as const } : {}),
  }
}

export function buildState(doc: Presentation, o: { activeSlideId?: string | undefined; onlySlideId?: string | undefined; recent?: RecentChange[] | undefined; hasSources?: boolean | undefined; sourceBrief?: SourceBrief[] | undefined; selection?: { slideIds?: string[] | undefined; elementIds?: string[] | undefined } | undefined }): DeckState {
  const slides = doc.slides.map((s, i): SlideRow => ({
    n: i + 1, id: s.id, layout: s.layoutId, fromFile: !!s.fromFile, title: s.content ? slideTitle(s.content) : boxTitle(s),
    background: s.background?.type === 'color' ? s.background.value.toUpperCase() : s.background?.type === 'image' ? 'picture' : s.background?.type === 'gradient' ? 'gradient' : 'theme',
    ...(Array.isArray(s.elements) ? { backgroundDetail: backgroundDetail(s, doc) } : {}),
    locked: s.locked, handEdited: !!s.manual, wordsOnly: !!s.manual && !s.content,
    pictures: Array.isArray(s.elements) ? s.elements.filter((e) => e.type === 'image' && !e.decorative).length : 0,
    lowContrast: Array.isArray(s.elements) && s.elements.length > 0 && validateSlide(s, doc.theme).some((x) => x.code === 'contrast'),
  }))
  const exists = (id: string | undefined) => !!id && doc.slides.some((s) => s.id === id)
  const recent = o.recent ?? []
  const last = recent[0]
  const current = exists(o.onlySlideId) ? o.onlySlideId! : exists(o.activeSlideId) ? o.activeSlideId! : null
  return {
    doc, slides,
    focus: {
      current,
      lastChanged: (last?.slideIds ?? []).filter((id) => exists(id)),
      lastChangeKind: !last ? null : last.theme && last.slideIds.length === 0 ? 'theme' : 'slides',
      lastSummary: last?.summary ?? [],
    },
    look: deckLook(doc),
    onlySlideId: exists(o.onlySlideId) ? o.onlySlideId! : null,
    hasSources: !!o.hasSources || doc.sources.length > 0,
    sources: o.sourceBrief ?? [],
    recent,
    selection: { slideIds: (o.selection?.slideIds ?? []).filter(exists), elementIds: (o.selection?.elementIds ?? []).slice(0, 200) },
  }
}

/** One line per slide for a prompt: "7 | split-image-text | Architect of Pokhran-II | bg #7C2D12 | locked". */
export const slideIndexText = (s: DeckState) =>
  s.slides.map((r) => [r.n, r.layout, r.title || '(no title)', `bg ${r.background}${r.backgroundDetail ? ` (${r.backgroundDetail})` : ''}`, ...(r.pictures ? [`${r.pictures} picture${r.pictures > 1 ? 's' : ''}`] : []), ...(r.lowContrast ? ['text hard to read'] : []), ...(r.locked ? ['locked'] : []), ...(r.wordsOnly ? ['words only (from a file: no layout)'] : r.handEdited ? ['hand-edited'] : [])].join(' | ')).join('\n')

/**
 * THE one definition of "the title" of a slide (the object resolver, animations, styles, story advice and the deck planner all use it): the text box with role "title"; else, on a slide
 * that has layout content, the text box that holds that content's title (a big-number slide calls its title box a "heading": "slide 2 has no title" was said of a slide that had one);
 * else, on a slide with no layout content (imported, built by hand), its first text box.
 */
type SlideOf = Presentation['slides'][number]
export function titleBoxOf(s: SlideOf): Extract<SlideOf['elements'][number], { type: 'text' }> | undefined {
  const texts = (s.elements ?? []).filter((e) => e.type === 'text' && !e.decorative) as Extract<SlideOf['elements'][number], { type: 'text' }>[]
  const byRole = texts.find((e) => e.role === 'title')
  if (byRole) return byRole
  const flat = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const words = (e: (typeof texts)[number]) => flat(e.paragraphs.map((p) => p.runs.map((r) => r.text).join('')).join(' '))
  const title = s.content ? flat(slideTitle(s.content) ?? '') : ''
  if (title) return texts.find((e) => words(e) === title)
  return s.content ? undefined : texts[0]
}

/** the title of a slide that has only text boxes (imported, built by hand): its title box, else the first line of its first text box */
function boxTitle(s: Presentation['slides'][number]): string {
  const texts = (s.elements ?? []).filter((e) => e.type === 'text' && !e.decorative) as Extract<Presentation['slides'][number]['elements'][number], { type: 'text' }>[]
  const box = titleBoxOf(s) ?? texts[0]
  return (box?.paragraphs[0]?.runs.map((r) => r.text).join('') ?? '').trim().slice(0, 80)
}

export const numberOf = (s: DeckState, id: string) => (s.slides.find((r) => r.id === id)?.n ?? 0)

/** the parts of a slide's background the assistant may be asked to change: its overlay, a gradient's direction, how its picture sits (short: it goes on every row) */
function backgroundDetail(s: Presentation['slides'][number], doc: Presentation): string | undefined {
  const st = backgroundState(s, doc.theme, doc.aspectRatio)
  const parts = [
    ...(st.overlay ? [`${isDark(st.overlay.color) ? 'dark' : 'light'} overlay ${Math.round(st.overlay.opacity * 100)}%`] : []),
    ...(st.kind === 'gradient' && st.gradient ? [st.gradient.radial ? 'radial' : `${st.gradient.angle}°`] : []),
    ...(st.kind === 'image' && st.image?.fit === 'contain' ? ['shown whole'] : []),
    ...(st.cover ? ['drawn as a full-slide panel'] : []),
  ]
  return parts.length ? parts.join(', ') : undefined
}
