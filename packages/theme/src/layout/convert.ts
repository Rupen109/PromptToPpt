import { slideContentSchema, type AspectRatio, type Slide, type SlideContent, type SlideElement, type TextElement, type Theme } from '@prompttoppt/validation'
import { carryIcons } from './item-icons'
import { composeSlide } from './index'
import { ALL_COVERS } from './rounds'
import { EDITORIAL, VARIANTS, type VariantLayout } from './variants'

/**
 * LAYOUT CHOICES: what one slide's words can be shown as, and which of those a template designed itself.
 *
 * A template is a design that names its own composition per slide type (`style.layouts`, the cover through `layouts.title`). The Layouts list of the editor's Style panel
 * offers a slide the slide types its words convert into WITHOUT losing any of them, drawn in the deck's template, and says which ones are that template's own layouts.
 * A conversion that would drop a word, a figure or the person's picture is never offered (`convertContent` returns null).
 */
type Kind = SlideContent['layout']
type Of<K extends Kind> = Extract<SlideContent, { layout: K }>

/** Plain names for slide types (what a person calls them), used wherever a layout is listed. */
export const LAYOUT_LABEL: Partial<Record<Kind, string>> = {
  title: 'Cover', 'section-divider': 'Section opener', 'thank-you': 'Closing slide', 'title-body': 'Bullet points', 'split-image-text': 'Picture and text', agenda: 'Agenda',
  process: 'Process', timeline: 'Timeline', pillars: 'Pillars', comparison: 'Comparison', metrics: 'Key figures', 'big-number': 'Big number', chart: 'Chart', table: 'Table',
  quote: 'Quote', team: 'Team', matrix: '2×2 matrix', roadmap: 'Roadmap', funnel: 'Funnel', swot: 'SWOT', pricing: 'Pricing', quiz: 'Knowledge check',
  architecture: 'Architecture', 'case-study': 'Case study', data: 'Figures', morph: 'Morph scene', 'morph-template': 'Animated scene',
}
export const layoutLabel = (k: string): string => LAYOUT_LABEL[k as Kind] ?? k.replace(/-/g, ' ')

const COVER_KINDS: readonly Kind[] = ['title', 'section-divider', 'thank-you']
/** a deck's usual order, so lists read like a deck (cover first, closing last) */
const DECK_ORDER: readonly Kind[] = ['title', 'agenda', 'section-divider', 'title-body', 'split-image-text', 'pillars', 'process', 'timeline', 'roadmap', 'comparison', 'metrics', 'big-number', 'chart', 'data', 'table', 'funnel', 'matrix', 'swot', 'pricing', 'team', 'case-study', 'architecture', 'quote', 'quiz', 'thank-you']

/**
 * The composition this design names for a slide type, when it has one of its own: the cover (title, section opener and closing share it), or a composition from the
 * variant catalogue (also the older `diagram: 'editorial'` choices). Plain bullet slides have no named composition (they rotate through their looks in every design).
 */
export function ownComposition(theme: Theme, layout: string): string | null {
  const st = theme.style
  if ((COVER_KINDS as readonly string[]).includes(layout)) { const t = st?.layouts?.['title']; return t && (ALL_COVERS as Record<string, unknown>)[t] ? t : null }
  const want = st?.layouts?.[layout] ?? (st?.diagram === 'editorial' ? EDITORIAL[layout as VariantLayout] : undefined)
  const set = (VARIANTS as Record<string, Record<string, unknown>>)[layout]
  return want && set?.[want] ? want : null
}

/** The slide types a design has its own layout for, in deck order: what "this template's layouts" means. */
export function templateLayouts(theme: Theme): Kind[] {
  return DECK_ORDER.filter((k) => ownComposition(theme, k) !== null)
}

// ── words-preserving conversions ─────────────────────────────────────────────

/** every word of the words a slide shows (not its notes, sources or picture search words), lower case */
const SKIP_KEYS = new Set(['layout', 'speakerNotes', 'sources', 'icons', 'imagePrompt', 'imageAlt', 'imageUrl', 'imageAttribution', 'template', 'scene', 'chartType', 'datasetId', 'colors', 'highlight', 'columnWidths'])
export function contentWords(x: unknown, out: Set<string> = new Set()): Set<string> {
  if (typeof x === 'string') { for (const w of x.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []) out.add(w) }
  else if (typeof x === 'number') out.add(String(x))
  else if (Array.isArray(x)) x.forEach((v) => contentWords(v, out))
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (!SKIP_KEYS.has(k)) contentWords(v, out)
  return out
}

/** one point of a list slide: its head and, when it has one, its detail */
interface Point { head: string; detail?: string | undefined }
const LIST_KINDS: readonly Kind[] = ['title-body', 'split-image-text', 'agenda', 'process', 'timeline', 'pillars']
/** "Discovery: we listen first" → head + detail (a bullet without such a break has no detail) */
const splitPoint = (b: string): Point => { const m = /^([^\n]{2,60}?)(?::\s+|\s+[–—-]\s+)([\s\S]+)$/.exec(b); return m ? { head: m[1]!.trim(), detail: m[2]!.trim() } : { head: b } }
const joinPoint = (p: Point) => (p.detail ? `${p.head}: ${p.detail}` : p.head)

function pointsOf(c: SlideContent): { title: string; points: Point[] } | null {
  switch (c.layout) {
    case 'title-body': case 'split-image-text': return { title: c.title, points: c.bullets.map(splitPoint) }
    case 'agenda': return { title: c.title, points: c.items.map((i) => ({ head: i.label, detail: i.detail })) }
    case 'process': case 'timeline': return { title: c.title, points: c.steps.map((s) => ({ head: s.label, detail: s.detail })) }
    case 'pillars': return c.intro ? null : { title: c.title, points: c.pillars.map((p) => ({ head: p.heading, detail: p.detail })) } // (an intro has nowhere to go on the other list slides)
    default: return null
  }
}

function listAs(to: Kind, title: string, points: Point[], base: { speakerNotes: string; sources: SlideContent['sources'] }): unknown {
  const needDetail = () => points.every((p) => p.detail)
  switch (to) {
    case 'title-body': return { layout: to, title, bullets: points.map(joinPoint), ...base }
    case 'split-image-text': return { layout: to, title, bullets: points.map(joinPoint), imagePrompt: `Illustration for: ${title}`.slice(0, 300), imageAlt: title.slice(0, 200), ...base }
    case 'agenda': return { layout: to, title, items: points.map((p) => ({ label: p.head, ...(p.detail ? { detail: p.detail } : {}) })), ...base }
    case 'process': case 'timeline': return needDetail() ? { layout: to, title, steps: points.map((p) => ({ label: p.head, detail: p.detail })), ...base } : null
    case 'pillars': return needDetail() ? { layout: to, title, pillars: points.map((p) => ({ heading: p.head, detail: p.detail })), ...base } : null
    default: return null
  }
}

/**
 * The same words as another slide type, or null when that would lose anything: every word and figure of the slide must still be there (checked, not assumed), the
 * result must be a valid slide, and a picture the slide shows is never dropped. Notes and sources go along.
 */
export function convertContent(c: SlideContent, to: Kind): SlideContent | null {
  if (c.layout === to) return c
  const base = { speakerNotes: c.speakerNotes, sources: c.sources }
  let out: unknown = null
  if ((COVER_KINDS as readonly string[]).includes(c.layout) && (COVER_KINDS as readonly string[]).includes(to)) out = { ...c, layout: to }
  else if ((LIST_KINDS as readonly string[]).includes(c.layout) && (LIST_KINDS as readonly string[]).includes(to)) {
    if (c.layout === 'split-image-text' && c.imageUrl) return null // the person's picture would go
    if ((c.layout === 'process' || c.layout === 'timeline') && (to === 'process' || to === 'timeline')) out = { ...c, layout: to }
    else { const p = pointsOf(c); out = p ? listAs(to, p.title, p.points, base) : null }
  }
  if (!out) return null
  const parsed = slideContentSchema.safeParse(out)
  if (!parsed.success) return null
  const have = contentWords(parsed.data)
  for (const w of contentWords(c)) if (!have.has(w)) return null
  return carryIcons(c, parsed.data) // (an icon stays on its point in the new slide type)
}

export interface LayoutChoice {
  layout: Kind
  label: string
  /** the slide's words as this slide type */
  content: SlideContent
  /** the design has its own layout for this slide type (it is one of the template's layouts) */
  own: boolean
  current: boolean
}

/** What this slide can be shown as without losing a word: its own type first, then the template's own layouts, then the rest, each in deck order. */
export function layoutChoices(content: SlideContent | undefined, theme: Theme): LayoutChoice[] {
  if (!content) return []
  const out: LayoutChoice[] = []
  for (const k of DECK_ORDER) {
    const converted = convertContent(content, k)
    if (converted) out.push({ layout: k, label: layoutLabel(k), content: converted, own: ownComposition(theme, k) !== null, current: k === content.layout })
  }
  if (!out.some((o) => o.current)) out.push({ layout: content.layout, label: layoutLabel(content.layout), content, own: ownComposition(theme, content.layout) !== null, current: true })
  const rank = (o: LayoutChoice) => (o.current ? 0 : o.own ? 1 : 2)
  return out.sort((a, b) => rank(a) - rank(b) || DECK_ORDER.indexOf(a.layout) - DECK_ORDER.indexOf(b.layout))
}

/** the words a slide's text boxes show (not decorative text or the logo) */
const shownWords = (elements: readonly SlideElement[]) => contentWords(elements.filter((e) => e.type === 'text' && !e.decorative && !e.brand).map((e) => (e as TextElement).paragraphs.map((p) => p.runs.map((r) => r.text).join(' ')).join(' ')))

/**
 * Does the slide's stored content still hold every word the slide shows? A hand-arranged slide whose words were changed in a way that could not be written back into its
 * content (typed into a box drawn from several fields, say) would get OLDER words back if it were drawn again from that content: such a slide is never redrawn.
 */
export function contentHoldsSlideWords(slide: Pick<Slide, 'content' | 'elements'>, theme: Theme, aspect: AspectRatio): boolean {
  if (!slide.content) return false
  let n = 0
  const drawn = shownWords(composeSlide(slide.content, theme, aspect, () => `w${n++}`).elements)
  for (const w of shownWords(slide.elements)) if (!drawn.has(w)) return false
  return true
}
