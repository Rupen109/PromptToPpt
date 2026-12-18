import {
  CANVAS, DESIGN_MAX_REGIONS, designPlanSchema, elementSchema,
  type AspectRatio, type DesignPlan, type DesignRegion, type DesignRegionRole, type DesignTextSize, type Slide, type SlideElement, type TextElement, type Theme,
} from '@prompttoppt/validation'
import { contrastRatio, isDark, mix, readableOn } from '../color'
import { composeSlide } from '../layout'
import { fitTable } from '../layout/table-fit'
import { slideTheme } from '../slide-theme'
import { estimateTextHeight, fitFontSize, metricOptsFor, type MetricOpts } from '../text-metrics'
import { effectiveBackground, resolveColor, SMALL_TEXT_PX } from '../validate'

/**
 * COPY A DESIGN FROM A PICTURE (docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md section B): "make slide 3 look like this" with a picture attached.
 * One vision call reads the picture into a DESIGN PLAN (regions with roles, positions, alignment, text size: packages/validation design-plan.ts); the colours come from the
 * picture's pixels (services/api assistant/design-pixels.ts). Everything in this file is CODE: the person's own slide is placed into the plan as positioned boxes.
 *
 * The rules, in one place:
 *  · The words are never changed and nothing is dropped. Each paragraph moves whole; a list may be split between paragraphs across several text areas, never inside one.
 *  · Text is fitted to its area and never drawn under 11 pt (22 px). When the text areas of the plan are full, the extra goes into the plan's spare text areas, largest
 *    first ("the extra goes into the largest text region"), then into the largest empty part of the slide. If it still does not fit, the result is REFUSED with a plain
 *    reason naming what does not fit, and no elements: the caller leaves that slide as it was.
 *  · Something the slide has but the plan has no area for: the title and the other text join the text areas (the title leads them); a picture becomes the slide's
 *    background when the plan's background is a photo, else it goes into a spare chart area, else into the largest empty part of the slide; a chart or table the same
 *    way through a spare picture area. If there is no room at all it is refused (never dropped). Icons are the one exception: they are ornaments, not the person's
 *    content, so icons the plan has no icon area for are left out and said in `notes`.
 *  · The old design's own ornaments (decorative elements) are not carried over: the picture's design replaces them. The company logo and hidden objects stay as they were.
 *  · Colours come from the pixels: the background, each area's fill (a band, a card) and its text colour. Then every text is made readable on what is really behind it.
 */

export { designPlanSchema }
export type { DesignPlan, DesignRegion }

/** the colours read from the picture's pixels: the background, and per region (by its index in the NORMALISED plan) the fill under it and the ink of its text */
export interface RegionColour { fill?: string | undefined; ink?: string | undefined }
export interface DesignColours {
  /** one colour, or the two ends of a gradient */
  background?: { from: string; to?: string | undefined } | undefined
  regions?: Record<number, RegionColour> | undefined
}
export interface PlaceInput {
  slide: Slide
  /** the plan as read; it is normalised here again (normalising is idempotent, so a plan the caller already normalised for the pixel sampler keeps its indexes) */
  plan: DesignPlan
  colours?: DesignColours | undefined
  theme: Theme
  aspect: AspectRatio
  newId?: (() => string) | undefined
}
export interface PlaceResult {
  elements: SlideElement[]
  background: NonNullable<Slide['background']>
  /** what went where, in plain words ("the title in the title area") */
  placed: string[]
  notes: string[]
  /** set when the slide cannot be laid out in this design without losing or shrinking words: say this and leave the slide unchanged */
  refused?: string
}

const TEXT_ROLES = new Set<DesignRegionRole>(['title', 'subtitle', 'body', 'bullets', 'number', 'quote', 'caption'])
const isText = (r: DesignRegion) => TEXT_ROLES.has(r.role)
/** a region narrower or shorter than this (2 % of the slide) holds nothing readable */
const MIN_SIDE = 0.02
const round4 = (n: number) => Math.round(n * 10_000) / 10_000
const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
const area = (r: { w: number; h: number }) => r.w * r.h
type Box = { x: number; y: number; w: number; h: number }
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/** a region inside the slide, or null when nothing of it is usable (not a number, outside the slide, too small) */
function clampRegion(r: DesignRegion): DesignRegion | null {
  if (![r.x, r.y, r.w, r.h].every(Number.isFinite) || r.w <= 0 || r.h <= 0) return null
  const x0 = clamp01(r.x), y0 = clamp01(r.y), x1 = clamp01(r.x + r.w), y1 = clamp01(r.y + r.h)
  const w = round4(x1 - x0), h = round4(y1 - y0)
  // a line is thin on purpose: it only has to be long
  const usable = r.role === 'shape' && r.shape === 'line' ? Math.max(w, h) >= 0.05 && Math.min(w, h) > 0 : w >= MIN_SIDE && h >= MIN_SIDE
  return usable ? { ...r, x: round4(x0), y: round4(y0), w, h } : null
}

/** the largest part of `r` that does not overlap `k` (above, below, left or right of it) */
function cutAway(r: DesignRegion, k: Box): DesignRegion {
  const pieces: Box[] = [
    { x: r.x, y: r.y, w: r.w, h: k.y - r.y },
    { x: r.x, y: k.y + k.h, w: r.w, h: r.y + r.h - (k.y + k.h) },
    { x: r.x, y: r.y, w: k.x - r.x, h: r.h },
    { x: k.x + k.w, y: r.y, w: r.x + r.w - (k.x + k.w), h: r.h },
  ].filter((p) => p.w > 0 && p.h > 0)
  const best = pieces.sort((a, b) => area(b) - area(a))[0]
  return best ? { ...r, x: round4(best.x), y: round4(best.y), w: round4(best.w), h: round4(best.h) } : { ...r, w: 0, h: 0 }
}

/**
 * The plan made safe to draw: every region inside the slide (clamped; one that is outside, empty or too small is dropped), text regions that overlap each other
 * untangled by code (the later one in reading order gives way: it keeps its largest part beside the earlier one, or is dropped when under a third of it is left),
 * in reading order with orders 0..n-1, at most DESIGN_MAX_REGIONS. Idempotent: a normalised plan comes back the same, so region indexes stay valid.
 */
export function normaliseDesignPlan(plan: DesignPlan): DesignPlan {
  const sorted = plan.regions
    .map(clampRegion).filter((r): r is DesignRegion => !!r)
    .map((r, i) => ({ r, i }))
    .sort((a, b) => a.r.order - b.r.order || a.r.y - b.r.y || a.r.x - b.r.x || a.i - b.i)
    .map((x) => x.r)
  const kept: DesignRegion[] = []
  for (const r0 of sorted) {
    let r = r0
    if (isText(r)) {
      for (const k of kept) if (isText(k) && overlap(r, k) > 1e-6) r = cutAway(r, k)
      if (r.w < MIN_SIDE || r.h < MIN_SIDE || area(r) < area(r0) / 3) continue
    }
    kept.push(r)
  }
  return { background: { ...plan.background }, regions: kept.slice(0, DESIGN_MAX_REGIONS).map((r, order) => ({ ...r, order })), ...(plan.crop ? { crop: { ...plan.crop } } : {}) }
}

/**
 * Whether the picture is a TITLE slide (a cover or a section page): a big title, perhaps a subtitle or a small line, and no body text, list, chart or table.
 * The caller uses a plan on a title slide of the deck only when this is true; a content-slide design is never forced onto a cover.
 */
export function planLooksLikeTitleSlide(plan: DesignPlan): boolean {
  const p = normaliseDesignPlan(plan)
  const title = p.regions.find((r) => r.role === 'title')
  if (!title) return false
  if (p.regions.some((r) => r.role === 'bullets' || r.role === 'chart' || r.role === 'table' || r.role === 'quote')) return false
  const body = p.regions.filter((r) => r.role === 'body').reduce((t, r) => t + area(r), 0)
  return body <= 0.06 && (title.size === 'l' || title.size === 'xl' || title.h >= 0.12)
}

// ─── The slide's own content ────────────────────────────────────────────────

type Para = TextElement['paragraphs'][number]
type Kind = 'title' | 'subtitle' | 'number' | 'quote' | 'caption' | 'body'
interface TextPiece { kind: Kind; paras: Para[]; heading: boolean }
const paraText = (p: Para) => p.runs.map((r) => r.text).join('')
const blank = (p: Para) => !paraText(p).trim()

/**
 * The words a person sees on a slide, one entry per paragraph, plus the text of tables, charts and diagrams (which move whole): what `placeIntoDesign` must keep exactly.
 * Old ornaments (decorative) are not the person's words. Sorted, so the check is "the same words", wherever they now are.
 */
export function designCopyTexts(elements: SlideElement[]): string[] {
  const out: string[] = []
  for (const e of elements) {
    if (e.decorative) continue
    if (e.type === 'text') for (const p of e.paragraphs) { if (!blank(p)) out.push(paraText(p)) }
    else if (e.type === 'table') out.push(JSON.stringify([e.header, e.rows]))
    else if (e.type === 'chart') out.push(JSON.stringify([e.labels, e.series, e.unit ?? '']))
    else if (e.type === 'diagram') out.push(JSON.stringify(e.nodes))
  }
  return out.sort()
}

/** the slide's boxes: a hand-arranged slide's own, a designed slide's composed ones (drawn from its content when it has no boxes yet) */
function sourceElements(slide: Slide, theme: Theme, aspect: AspectRatio): SlideElement[] {
  if (slide.elements.length || !slide.content) return slide.elements
  return composeSlide(slide.content, theme, aspect).elements
}

/**
 * a designed slide: its words are its CONTENT (a composition may show fewer points than the content holds, and adds its own "01", "02" numbering); a hand-arranged one, or a
 * slide of the person's own uploaded file (its boxes are its design): its boxes
 */
const designed = (slide: Slide) => !!slide.content && !slide.manual && !slide.fromFile

/** content fields that are not words on the slide (settings, picture prompts, figures drawn as a chart or table, which move as whole boxes) */
const NOT_WORDS = new Set(['layout', 'speakerNotes', 'sources', 'icons', 'imagePrompt', 'imageAlt', 'imageUrl', 'imageAttribution', 'datasetId', 'chart', 'table', 'chartType', 'series', 'unit', 'header', 'rows', 'columnWidths', 'template', 'scene', 'focus', 'flip', 'swapped', 'images', 'featured', 'answer', 'horizontal', 'stack', 'colors', 'highlight', 'threeD'])
const CAPTION_KEYS = new Set(['attribution', 'kicker', 'note', 'xLabel', 'yLabel', 'client'])
const para = (t: string, list?: 'bullet'): Para => ({ runs: [{ text: t }], ...(list ? { list } : {}) })
const SWOT = ['strengths', 'weaknesses', 'opportunities', 'threats'] as const

/**
 * The words of a designed slide, read from its content in the order a person reads them: the title, the subtitle, then every field (a card's first line as its heading,
 * a figure's `value` as a figure, lists as lists). Generic on purpose, so every slide type, and any added later, keeps all of its words.
 */
function contentPieces(content: NonNullable<Slide['content']>): TextPiece[] {
  const out: TextPiece[] = []
  const push = (kind: Kind, paras: Para[], heading = false) => { const p = paras.filter((x) => !blank(x)); if (p.length) out.push({ kind, paras: p, heading }) }
  const kindFor = (key: string, top: boolean): Kind => (top && key === 'title' ? 'title' : top && key === 'subtitle' ? 'subtitle' : key === 'quote' ? 'quote' : key === 'value' ? 'number' : CAPTION_KEYS.has(key) ? 'caption' : 'body')
  const walk = (key: string, v: unknown, top: boolean) => {
    if (NOT_WORDS.has(key)) return
    if (typeof v === 'string') { push(kindFor(key, top), [para(v)]); return }
    if (Array.isArray(v)) {
      if (v.every((x) => typeof x === 'string')) { push('body', (v as string[]).map((x) => para(x, 'bullet'))); return }
      for (const x of v) walk(key, x, false)
      return
    }
    if (!v || typeof v !== 'object') return // numbers and switches are not words
    const fields = Object.entries(v as Record<string, unknown>).filter(([k]) => !NOT_WORDS.has(k))
    // a card: its first line is its heading when it has more to say
    const strings = fields.filter(([k, x]) => typeof x === 'string' && k !== 'value')
    const headKey = fields.length > 1 ? strings[0]?.[0] : undefined
    for (const [k, x] of fields) {
      if (k === headKey && typeof x === 'string') push('body', [para(x)], true)
      else walk(k, x, false)
    }
  }
  const c = content as Record<string, unknown>
  if (content.layout === 'swot') {
    walk('title', c['title'], true)
    // each quarter under its own label (the person's, or the name the slide shows)
    const labels = (c['labels'] ?? {}) as Record<string, string>
    for (const k of SWOT) { push('body', [para(labels[k] ?? k[0]!.toUpperCase() + k.slice(1))], true); walk(k, c[k], false) }
    return out
  }
  if (content.layout === 'chart') { for (const k of ['title', 'takeaway']) walk(k, c[k], true); return out } // its labels are the chart's own
  for (const [k, v] of Object.entries(c)) walk(k, v, true)
  return out
}

interface Collected { pieces: TextPiece[]; pictures: Extract<SlideElement, { type: 'image' }>[]; data: Extract<SlideElement, { type: 'chart' | 'table' | 'diagram' }>[]; icons: Extract<SlideElement, { type: 'icon' }>[]; kept: SlideElement[] }
/** everything of the slide that moves into the design, in reading order */
function collect(slide: Slide, theme: Theme, aspect: AspectRatio): Collected {
  const source = sourceElements(slide, theme, aspect)
  const kept = source.filter((e) => e.hidden || e.brand) // the logo and hidden objects stay exactly as they were
  const content = source.filter((e) => !e.hidden && !e.brand && !e.decorative)
  const pieces = designed(slide)
    ? contentPieces(slide.content!)
    : readingOrder(content.filter((e): e is TextElement => e.type === 'text')).map((el) => ({ kind: kindOf(el.role), paras: el.paragraphs.filter((p) => !blank(p)), heading: el.role === 'heading' || el.role === 'metric' })).filter((p) => p.paras.length)
  // a designed slide's picture is its content's own when its composition does not show it
  const pictures = readingOrder(content.filter((e): e is Collected['pictures'][number] => e.type === 'image'))
  const c = slide.content as { imageUrl?: string; imageAlt?: string; imageAttribution?: Collected['pictures'][number]['attribution']; imagePrompt?: string } | undefined
  if (designed(slide) && c?.imageUrl && !pictures.some((p) => p.src === c.imageUrl)) {
    pictures.push(elementSchema.parse({ type: 'image', id: 'content-picture', x: 0, y: 0, width: 800, height: 600, src: c.imageUrl, alt: c.imageAlt ?? '', ...(c.imageAttribution ? { attribution: c.imageAttribution } : {}), ...(c.imagePrompt ? { prompt: c.imagePrompt } : {}) }) as Collected['pictures'][number])
  }
  const data = readingOrder(content.filter((e): e is Collected['data'][number] => e.type === 'chart' || e.type === 'table' || e.type === 'diagram'))
  const icons = readingOrder(content.filter((e): e is Collected['icons'][number] => e.type === 'icon'))
  return { pieces, pictures, data, icons, kept }
}

/** what `placeIntoDesign` must keep, word for word: the slide's paragraphs (from its content when it is designed), its tables, charts and diagrams, its kept boxes. Compare with `designCopyTexts(result.elements)`. */
export function designCopySourceTexts(slide: Slide, theme: Theme, aspect: AspectRatio): string[] {
  const c = collect(slide, theme, aspect)
  return [...c.pieces.flatMap((p) => p.paras.map(paraText)), ...designCopyTexts([...c.data, ...c.kept])].sort()
}

/**
 * Reading order of boxes: boxes in one column that follow each other closely are one STACK (a card's heading and its text); stacks are read row by row, left to right,
 * and a stack from top to bottom. (Plain top-then-left order would read a row of cards as all the headings, then all the texts.)
 */
function readingOrder<E extends SlideElement>(els: E[]): E[] {
  const parent = els.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)))
  els.forEach((a, i) => els.forEach((b, j) => {
    if (j <= i) return
    const across = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
    const [top, low] = a.y <= b.y ? [a, b] : [b, a]
    const gap = low.y - (top.y + top.height)
    if (across >= 0.5 * Math.min(a.width, b.width) && gap <= Math.max(40, 0.6 * Math.min(a.height, b.height))) parent[find(i)] = find(j)
  }))
  const stacks = new Map<number, E[]>()
  els.forEach((e, i) => stacks.set(find(i), [...(stacks.get(find(i)) ?? []), e]))
  const list = [...stacks.values()].map((s) => s.sort((a, b) => a.y - b.y || a.x - b.x))
  const top = (s: E[]) => s[0]!.y, left = (s: E[]) => Math.min(...s.map((e) => e.x))
  const band = 60 // stacks whose tops are this close (canvas px) are one row
  list.sort((a, b) => (Math.abs(top(a) - top(b)) <= band ? left(a) - left(b) : top(a) - top(b)))
  return list.flat()
}

const kindOf = (role: TextElement['role']): Kind => (role === 'title' ? 'title' : role === 'subtitle' ? 'subtitle' : role === 'metric' ? 'number' : role === 'quote' ? 'quote' : role === 'caption' ? 'caption' : 'body')

// ─── Text sizes and fitting ─────────────────────────────────────────────────

/** the size buckets as a share of the slide's height (1080 px: 26, 32, 43, 63, 92 px) */
const SIZE_SHARE: Record<DesignTextSize, number> = { xs: 0.024, s: 0.03, m: 0.04, l: 0.058, xl: 0.085 }
const SIZE_RANK: Record<DesignTextSize, number> = { xs: 0, s: 1, m: 2, l: 3, xl: 4 }
const DEFAULT_SIZE: Partial<Record<DesignRegionRole, DesignTextSize>> = { title: 'l', subtitle: 'm', body: 's', bullets: 's', number: 'xl', quote: 'm', caption: 'xs' }
const ELEMENT_ROLE: Partial<Record<DesignRegionRole, TextElement['role']>> = { title: 'title', subtitle: 'subtitle', body: 'body', bullets: 'body', number: 'metric', quote: 'quote', caption: 'caption' }
const MIN_PX = SMALL_TEXT_PX // 11 pt: the floor, never below
const targetPx = (r: DesignRegion, H: number) => Math.max(MIN_PX, Math.round((SIZE_SHARE[r.size ?? DEFAULT_SIZE[r.role] ?? 's'] * H) / 2) * 2)

interface Area { region: DesignRegion; index: number; px: Box; role: TextElement['role']; target: number; opts: MetricOpts }
/** measured as drawn: a paragraph with bold words is measured at a bold weight (it is wider) */
const optsFor = (a: Area, paras: Para[]): MetricOpts => (paras.some((p) => p.runs.some((r) => r.bold)) ? { ...a.opts, weight: Math.max(a.opts.weight ?? 400, 700) } : a.opts)
/** the paragraphs as an area draws them: a list area draws its points as a list (headings among them stay plain lines) */
const shown = (a: Area, paras: Para[]): Para[] => (a.region.role === 'bullets' ? paras.map((p) => (p.list || p.runs.every((r) => r.bold) ? p : { ...p, list: 'bullet' as const })) : paras)
const fitsAt = (a: Area, paras: Para[], size: number) => estimateTextHeight(shown(a, paras), size, a.px.w, optsFor(a, paras)) <= a.px.h
const sizeFor = (a: Area, paras: Para[]) => fitFontSize(shown(a, paras), a.px.w, a.px.h, a.target, MIN_PX, optsFor(a, paras))

/**
 * Body paragraphs shared out over several text areas in reading order, each area taking a share as large as its part of the total area; a break between two
 * boxes of the old slide (a card and the next) is preferred to a break inside one list, when it is about as even.
 */
function balanced(units: Para[], starts: Set<number>, areas: Area[]): Para[][] {
  const n = units.length, R = areas.length
  if (R === 1 || n <= 1) return [units, ...Array.from({ length: R - 1 }, () => [])]
  const len = units.map((p) => paraText(p).length + 20)
  const cum = [0]; len.forEach((l) => cum.push(cum.at(-1)! + l))
  const total = cum[n]!, weights = areas.map((a) => area(a.px)), wsum = weights.reduce((s, w) => s + w, 0)
  const cuts: number[] = []
  let prev = 0, share = 0
  for (let k = 0; k < R - 1; k++) {
    share += weights[k]! / wsum
    const target = total * share
    let best = Math.min(prev + 1, n), bestCost = Infinity
    // each later area keeps at least one paragraph when there are enough of them
    const hi = Math.min(n, Math.max(prev + 1, n - (R - 1 - k)))
    for (let j = prev + 1; j <= hi; j++) {
      const cost = Math.abs(cum[j]! - target) + (starts.has(j) ? 0 : total / R / 4)
      if (cost < bestCost) [best, bestCost] = [j, cost]
    }
    cuts.push(best); prev = best
  }
  const groups: Para[][] = []
  let from = 0
  for (const c of [...cuts, n]) { groups.push(units.slice(from, Math.max(from, c))); from = Math.max(from, c) }
  return groups
}

/** paragraphs poured into the areas in order, each taking as many as fit at `size` (never above the area's own size); what is left over is returned */
function pour(units: Para[], areas: Area[], size = MIN_PX): { groups: Para[][]; rest: Para[] } {
  const groups: Para[][] = areas.map(() => [])
  let i = 0
  areas.forEach((a, k) => { while (i < units.length && fitsAt(a, [...groups[k]!, units[i]!], Math.min(size, a.target))) groups[k]!.push(units[i++]!) })
  return { groups, rest: units.slice(i) }
}

// ─── Free room ──────────────────────────────────────────────────────────────

/** the largest empty rectangle of the slide (fractions), clear of every occupied box and of the slide's edge, or null when nothing roomy is left */
function freeArea(occupied: Box[], min = { w: 0.15, h: 0.12 }): Box | null {
  const G = 24, M = 0.04, step = (1 - 2 * M) / G
  const busy = Array.from({ length: G }, (_, gy) => Array.from({ length: G }, (_, gx) => {
    const cell = { x: M + gx * step, y: M + gy * step, w: step, h: step }
    return occupied.some((o) => overlap(o, cell) > 1e-9)
  }))
  let best: Box | null = null
  for (let y0 = 0; y0 < G; y0++) for (let x0 = 0; x0 < G; x0++) {
    if (busy[y0]![x0]) continue
    let maxX = G
    for (let y1 = y0; y1 < G && !busy[y1]![x0]; y1++) {
      let x1 = x0
      while (x1 < maxX && !busy[y1]![x1]) x1++
      maxX = x1
      const b = { x: M + x0 * step, y: M + y0 * step, w: (maxX - x0) * step, h: (y1 - y0 + 1) * step }
      if (!best || area(b) > area(best)) best = b
    }
  }
  if (!best || best.w < min.w || best.h < min.h) return null
  const pad = step / 2 // a little air around it
  return { x: best.x + pad, y: best.y + pad, w: best.w - 2 * pad, h: best.h - 2 * pad }
}

// ─── Placing ────────────────────────────────────────────────────────────────

const refuse = (slide: Slide, theme: Theme, why: string, notes: string[] = []): PlaceResult => ({ elements: [], background: slide.background ?? { type: 'color', value: slideTheme(theme, slide).colors.background }, placed: [], notes, refused: why })
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/**
 * The person's slide placed into the design plan. Pure: the same slide, plan and colours give the same layout (ids aside).
 * Returns the new boxes and background, or `refused` (with no boxes) when the slide does not fit the design without losing or shrinking words.
 */
export function placeIntoDesign(input: PlaceInput): PlaceResult {
  const { slide, theme, aspect } = input
  const newId = input.newId ?? (() => globalThis.crypto.randomUUID())
  const parsed = designPlanSchema.safeParse(input.plan)
  if (!parsed.success) return refuse(slide, theme, 'I could not read a usable design from that picture, so I left the slide as it was.')
  const plan = normaliseDesignPlan(parsed.data)
  const colours = input.colours ?? {}
  const { width: W, height: H } = CANVAS[aspect]
  const pal = slideTheme(theme, slide).colors
  const toPx = (b: Box): Box => ({ x: Math.round(b.x * W), y: Math.round(b.y * H), w: Math.max(1, Math.round(b.w * W)), h: Math.max(1, Math.round(b.h * H)) })
  const fillOf = (i: number) => colours.regions?.[i]?.fill
  const inkOf = (i: number) => colours.regions?.[i]?.ink
  const notes: string[] = [], placed: string[] = []

  // ── the slide's content
  const { pieces, pictures, data, icons, kept } = collect(slide, theme, aspect)

  // ── background, from the pixels (the theme's own when the sampler gave nothing)
  const bgFrom = colours.background?.from ?? pal.background
  let background: NonNullable<Slide['background']> = plan.background.kind === 'gradient' && colours.background?.to
    ? { type: 'gradient', value: bgFrom, gradient: { from: bgFrom, to: colours.background.to, angle: plan.background.angle ?? 135 } }
    : { type: 'color', value: bgFrom }
  const bgHex = background.type === 'gradient' && background.gradient ? mix(background.gradient.from, background.gradient.to, 0.5) : bgFrom

  // ── the regions, by what they take
  const regions = plan.regions.map((region, index) => ({ region, index }))
  const byRole = (...roles: DesignRegionRole[]) => regions.filter((r) => roles.includes(r.region.role))
  const used = new Set<number>()
  const areaOf = (r: { region: DesignRegion; index: number }, role: TextElement['role']): Area => {
    // text on a filled area (a card, a band) keeps off its edges
    const filled = !!fillOf(r.index) && contrastRatio(fillOf(r.index)!, bgHex) >= 1.15
    const px = toPx(r.region), inset = filled ? Math.round(Math.min(36, 0.1 * Math.min(px.w, px.h))) : 0
    return { region: r.region, index: r.index, px: { x: px.x + inset, y: px.y + inset, w: px.w - 2 * inset, h: px.h - 2 * inset }, role, target: targetPx(r.region, H), opts: metricOptsFor({ role, bullet: '•' } as TextElement, slideTheme(theme, slide)) }
  }

  // ── text with an area of its own: the title, the subtitle, quotes, big figures, captions (in order: the first of each into the first area of that role)
  const textOut: { area: Area; paras: Para[]; kind: Kind | 'body' }[] = []
  const toBody: TextPiece[] = []
  const dedicated: Record<Exclude<Kind, 'body'>, DesignRegionRole> = { title: 'title', subtitle: 'subtitle', number: 'number', quote: 'quote', caption: 'caption' }
  // The HEADLINE area. A slide picture's reader often calls a small kicker ("THE PROBLEM") the title and the real headline a big figure ("1 in 5") or a large lead line.
  // A title put in the kicker reads as a label and leaves the headline area empty (copy design QA, 2026-12-18). So the title takes the design's most prominent heading
  // area: its title area, unless a larger figure, quote or subtitle area (size l or xl) has nothing of this slide's own to hold.
  const has = new Set(pieces.map((p) => p.kind))
  const prominence = (r: DesignRegion) => SIZE_RANK[r.size ?? DEFAULT_SIZE[r.role] ?? 's'] * 10 + Math.min(9, area(r) * 40)
  const titleArea = byRole('title')[0]
  const headline = byRole('number', 'quote', 'subtitle')
    .filter((r) => !has.has(r.region.role as Kind) && SIZE_RANK[r.region.size ?? DEFAULT_SIZE[r.region.role] ?? 's'] >= SIZE_RANK.l)
    .sort((a, b) => prominence(b.region) - prominence(a.region))[0]
  const titleTo = headline && (!titleArea || prominence(headline.region) > prominence(titleArea.region)) ? headline : titleArea
  // GROW BEFORE SHRINKING. A heading area in the picture is the size of ITS words ("Sprigly"); a longer title squeezed into it comes out small with the slide around it
  // empty (copy design QA 2026-12-18). Like a designer, the area first takes the free room beside it (the way its text is aligned), then below it, before the text gets
  // smaller than the design's size. Inside a card it stays inside the card; it never runs into another area, the slide's margins or the footer.
  const M = 0.04, GAP = 0.02
  const growToFit = (a: Area, paras: Para[]): Area => {
    if (fitsAt(a, paras, a.target)) return a
    const r = a.region
    const holder = plan.regions.find((o) => o !== r && o.role === 'shape' && area(o) <= 0.5 && o.x <= r.x && o.y <= r.y && o.x + o.w >= r.x + r.w && o.y + o.h >= r.y + r.h)
    const lim = holder ? { x0: holder.x + GAP, x1: holder.x + holder.w - GAP, y1: holder.y + holder.h - GAP } : { x0: M, x1: 1 - M, y1: 0.9 }
    const others = plan.regions.filter((o) => o !== r && o !== holder && !(o.role === 'shape' && area(o) > 0.5))
    const rowsMeet = (o: DesignRegion, y0: number, y1: number) => o.y < y1 && o.y + o.h > y0
    const colsMeet = (o: DesignRegion, x0: number, x1: number) => o.x < x1 && o.x + o.w > x0
    const right = Math.min(lim.x1, ...others.filter((o) => rowsMeet(o, r.y, r.y + r.h) && o.x >= r.x + r.w - 1e-6).map((o) => o.x - GAP))
    const left = Math.max(lim.x0, ...others.filter((o) => rowsMeet(o, r.y, r.y + r.h) && o.x + o.w <= r.x + 1e-6).map((o) => o.x + o.w + GAP))
    let x0 = r.x, x1 = r.x + r.w
    const align = r.align ?? 'left'
    if (align === 'left') x1 = Math.max(x1, right)
    else if (align === 'right') x0 = Math.min(x0, left)
    else { const d = Math.min(right - x1, x0 - left); if (d > 0) { x0 -= d; x1 += d } }
    const at = (box: { x: number; y: number; w: number; h: number }) => areaOf({ region: { ...r, ...box }, index: a.index }, a.role)
    let grown = at({ x: x0, y: r.y, w: x1 - x0, h: r.h })
    if (!fitsAt(grown, paras, a.target)) {
      const below = Math.min(lim.y1, ...others.filter((o) => colsMeet(o, x0, x1) && o.y >= r.y + r.h - 1e-6).map((o) => o.y - GAP))
      if (below > r.y + r.h) grown = at({ x: x0, y: r.y, w: x1 - x0, h: below - r.y })
    }
    return grown
  }
  // a figure gets the design's big-figure area only when it is the slide's ONE figure: figures that belong to a list (a funnel's stages, a card's value) stay with
  // their labels in the text (full QA 2026-12-18: "5,100" was pulled away from "Weekly customer" to the top of the slide)
  const figures = pieces.filter((p) => p.kind === 'number').length
  for (const p of pieces) {
    if (p.kind === 'body' || (p.kind === 'number' && figures > 1)) { toBody.push(p); continue }
    const free = p.kind === 'title' ? (titleTo && !used.has(titleTo.index) ? titleTo : undefined) : byRole(dedicated[p.kind]).find((r) => !used.has(r.index))
    if (!free) { toBody.push(p); continue }
    const a = growToFit(areaOf(free, p.kind === 'title' ? 'title' : ELEMENT_ROLE[free.region.role]!), p.paras)
    if (!fitsAt(a, p.paras, MIN_PX)) {
      // the title must be the title: one that does not fit its area at 11 pt is said, not spread around
      if (p.kind === 'title') return refuse(slide, theme, 'The title is too long for the title area of the design in the picture, even at 11 pt. Shorten the title, or pick a design with a larger title.')
      toBody.push(p); continue
    }
    used.add(free.index)
    textOut.push({ area: a, paras: p.paras, kind: p.kind })
  }
  if (pieces.some((p) => p.kind === 'title') && !textOut.some((t) => t.kind === 'title')) notes.push('The design in the picture has no title area, so the title leads the text.')

  // ── the rest of the text: into the body and list areas, then the spare text areas (largest first), then the largest empty part of the slide
  // (the title, when it had no area, keeps its place at the start: pieces are in reading order and the title is read first)
  const ordered = [...toBody].sort((a, b) => (a.kind === 'title' ? -1 : b.kind === 'title' ? 1 : 0))
  const units: Para[] = [], starts = new Set<number>()
  for (const p of ordered) {
    starts.add(units.length)
    // a heading, a figure or a fallen-back title reads as a heading among the points: bold (the words themselves are untouched)
    for (const para of p.paras) units.push(p.heading || p.kind === 'title' || p.kind === 'number' ? { ...para, runs: para.runs.map((r) => ({ ...r, bold: r.bold ?? true })) } : para)
  }
  const bodyAreas = byRole('body', 'bullets').map((r) => areaOf(r, 'body'))
  // text that runs over continues in a spare text area AFTER the text areas in reading order (below or beside them), never one above them: the last point of a list must not
  // appear above the title (full QA 2026-12-18: a funnel's last stage went into the kicker area at the top)
  const lastBody = Math.max(-1, ...byRole('body', 'bullets').map((r) => r.region.order))
  const spare = () => regions.filter((r) => isText(r.region) && r.region.role !== 'body' && r.region.role !== 'bullets' && !used.has(r.index) && r.region.order > lastBody).sort((a, b) => area(b.region) - area(a.region))
  const occupied = (): Box[] => plan.regions.filter((r) => !(r.role === 'shape' && area(r) > 0.5)) // a band covering most of the slide is a background, text may sit on it
  const freeBoxes: Box[] = []
  const takeFree = (): Box | null => { const b = freeArea([...occupied(), ...freeBoxes]); if (b) freeBoxes.push(b); return b }
  let bodyGroups: { area: Area; paras: Para[] }[] = []
  if (units.length) {
    let areas = bodyAreas
    // the body text is ONE size in every column: the largest at which the even split fits, or else the in-order fill (from the plan's own size down to 11 pt)
    let groups: Para[][] | null = null
    for (let size = Math.max(MIN_PX, ...areas.map((a) => a.target)); areas.length && size >= MIN_PX && !groups; size -= 2) {
      const even = balanced(units, starts, areas)
      if (even.every((g, k) => !g.length || fitsAt(areas[k]!, g, Math.min(size, areas[k]!.target)))) groups = even
      else { const p = pour(units, areas, size); if (!p.rest.length) groups = p.groups }
    }
    // GROW BEFORE SPILLING: the last text area first takes the free room beside and below it (as a heading does), so a list that runs over stays one list, in order
    // (full QA 2026-12-18: a funnel's last stage landed at the top of the slide)
    if (!groups && areas.length) {
      const last = areas[areas.length - 1]!, grown = growToFit(last, units)
      if (grown !== last) {
        const wider = [...areas.slice(0, -1), grown]
        for (let size = Math.max(MIN_PX, ...wider.map((a) => a.target)); size >= MIN_PX && !groups; size -= 2) { const p = pour(units, wider, size); if (!p.rest.length) { groups = p.groups; areas = wider } }
      }
    }
    if (!groups) {
      const first = pour(units, areas)
      let rest = first.rest
      groups = first.groups
      if (rest.length) {
        // the extra goes into the spare text areas, largest first
        const extra = spare().map((r) => areaOf(r, 'body'))
        const second = pour(rest, extra)
        areas = [...areas, ...extra]; groups = [...groups, ...second.groups]; rest = second.rest
      }
      if (rest.length) {
        const room = takeFree()
        if (room) {
          const a: Area = { region: { role: 'body', ...room, order: 99 }, index: -1, px: toPx(room), role: 'body', target: targetPx({ role: 'body', ...room, order: 99 }, H), opts: metricOptsFor({ role: 'body', bullet: '•' } as TextElement, slideTheme(theme, slide)) }
          const third = pour(rest, [a])
          areas = [...areas, a]; groups = [...groups, ...third.groups]; rest = third.rest
          if (third.groups[0]!.length) notes.push('The design in the picture had no room left for all the text, so part of it is in a free space of the slide.')
        }
      }
      if (rest.length) {
        const what = rest.length === units.length ? 'The text of this slide does' : rest.length === 1 ? 'The last paragraph of this slide does' : `The last ${rest.length} paragraphs of this slide do`
        return refuse(slide, theme, `${what} not fit the text areas of the design in the picture, even at 11 pt. Shorten the text or split the slide in two, or pick a design with more room for text.`)
      }
    }
    const final = groups
    bodyGroups = areas.map((area, k) => ({ area, paras: final[k] ?? [] })).filter((g) => g.paras.length)
    for (const g of bodyGroups) if (g.area.index >= 0) used.add(g.area.index)
  }
  for (const t of textOut) placed.push(t.kind === 'title' ? 'the title in the title area' : t.kind === 'subtitle' ? 'the subtitle in the subtitle area' : t.kind === 'quote' ? 'the quote in the quote area' : t.kind === 'number' ? 'a figure in a figure area' : 'a caption in a caption area')

  if (bodyGroups.length) placed.push(bodyGroups.length > 1 ? `${plural(units.length, 'paragraph')} across ${bodyGroups.length} text areas` : `${plural(units.length, 'paragraph')} in the text area`)

  // ── pictures, charts, tables: their own areas, then each other's spare ones, then (pictures) the photo background, then the largest empty part of the slide
  const pictureSpots: { el: (typeof pictures)[number]; box: Box; region?: DesignRegion }[] = []
  const dataSpots: { el: (typeof data)[number]; box: Box; region?: DesignRegion }[] = []
  const takeRegion = (roles: DesignRegionRole[]) => { const r = byRole(...roles).find((x) => !used.has(x.index)); if (r) used.add(r.index); return r }
  const leftPictures: typeof pictures = [], leftData: typeof data = []
  // an EMPTY PANEL (a large card with nothing of the design's inside it) is where a design shows its picture: a slide picture read as a "shape". The slide's picture,
  // chart or table goes there before a free space (copy design QA 2026-12-18: the slide's photo went into a thin strip beside a big empty panel)
  const inside = (o: DesignRegion, c: DesignRegion) => o.x >= c.x - 0.01 && o.y >= c.y - 0.01 && o.x + o.w <= c.x + c.w + 0.01 && o.y + o.h <= c.y + c.h + 0.01
  const takePanel = () => { const r = regions.find((x) => x.region.role === 'shape' && x.region.shape !== 'line' && !used.has(x.index) && area(x.region) >= 0.08 && area(x.region) <= 0.5 && !plan.regions.some((o) => o !== x.region && o.role !== 'shape' && inside(o, x.region))); if (r) used.add(r.index); return r }
  for (const el of pictures) { const r = takeRegion(['picture']); if (r) pictureSpots.push({ el, box: r.region, region: r.region }); else leftPictures.push(el) }
  for (const el of data) { const r = takeRegion(el.type === 'table' ? ['table'] : ['chart']) ?? takeRegion(['chart', 'table']); if (r) dataSpots.push({ el, box: r.region, region: r.region }); else leftData.push(el) }
  let photoBackground = false
  for (const el of leftPictures) {
    if (plan.background.kind === 'photo' && !photoBackground && el.src) {
      // the design's background is a photo: the person's own picture is that photo, under a see-through colour so the text reads on it
      const veil = isDark(colours.background?.from ?? '#000000') ? '#0B0F1A' : '#FFFFFF'
      background = { type: 'image', value: el.src, fit: 'cover', overlay: { color: veil, opacity: 0.7 }, ...(el.attribution ? { attribution: el.attribution } : {}) }
      photoBackground = true
      placed.push('the picture as the background, as in the design')
      continue
    }
    const r = takeRegion(['chart', 'table']) ?? takePanel()
    const box = r?.region ?? takeFree()
    if (!box) return refuse(slide, theme, 'The design in the picture has no room for the slide\'s picture. Pick a design with a picture area, or remove the picture first.')
    pictureSpots.push({ el, box, ...(r ? { region: r.region } : {}) })
    if (!r) notes.push('The design in the picture has no picture area, so the picture is in a free space of the slide.')
  }
  for (const el of leftData) {
    const what = el.type === 'table' ? 'table' : el.type === 'chart' ? 'chart' : 'diagram'
    const r = takeRegion(['picture']) ?? takePanel()
    const box = r?.region ?? takeFree()
    if (!box) return refuse(slide, theme, `The design in the picture has no room for the slide's ${what}. Pick a design with a chart or table area.`)
    dataSpots.push({ el, box, ...(r ? { region: r.region } : {}) })
    if (!r) notes.push(`The design in the picture has no ${what} area, so the ${what} is in a free space of the slide.`)
  }
  if (plan.background.kind === 'photo' && !photoBackground) notes.push('The design\'s background is a photo; this slide has no spare picture for it, so the photo\'s main colour is used.')

  // ── build: fills and shapes first (under everything), then pictures, scrims, charts and tables, icons, text, and on top the kept logo
  const out: SlideElement[] = []
  let z = 0
  const base = (b: Box) => { const p = toPx(b); return { id: newId(), x: p.x, y: p.y, width: p.w, height: p.h, rotation: 0, locked: false, zIndex: z++, opacity: 1 } }
  const radiusOf = (r: DesignRegion | undefined, b: Box) => (r?.shape === 'rounded' ? Math.round(0.08 * Math.min(toPx(b).w, toPx(b).h)) : 0)
  let shapes = 0
  // a small marker (a dot, a numbered circle, an icon tile) BESIDE a text row this slide has nothing for is left out with its row: an empty dot reads as a missing point
  const unusedRows = regions.filter((r) => isText(r.region) && !used.has(r.index)).map((r) => r.region)
  const markerOfUnused = (m: DesignRegion) => area(m) <= 0.02 && unusedRows.some((t) => { const cy = m.y + m.h / 2; return cy >= t.y && cy <= t.y + t.h && m.x + m.w <= t.x + 0.02 && t.x - (m.x + m.w) <= 0.12 })
  for (const { region, index } of regions) {
    const fill = fillOf(index)
    if ((region.role === 'shape' || region.role === 'icon') && markerOfUnused(region)) continue
    if (region.role === 'shape') {
      // a line is drawn as a thin bar (4 to 6 px across, centred in the box the reader gave, which holds the line with room around it), so it shows the same in every
      // renderer and export; a box read loosely around a thin accent line must not become a thick block
      const thin = (n: number, of: number) => Math.min(Math.max(n * of, 4), 6) / of
      const b = region.shape !== 'line' ? region
        : region.w * W >= region.h * H
          ? { ...region, w: Math.max(region.w, 4 / W), y: region.y + region.h / 2 - thin(region.h, H) / 2, h: thin(region.h, H) }
          : { ...region, h: Math.max(region.h, 4 / H), x: region.x + region.w / 2 - thin(region.w, W) / 2, w: thin(region.w, W) }
      out.push({ type: 'shape', ...base(b), shape: region.shape === 'circle' ? 'ellipse' : 'rect', fill: fill ?? (region.shape === 'line' ? 'accent' : 'surface'), radius: radiusOf(region, b) })
      shapes++
      continue
    }
    // an area with a colour of its own in the picture (a card, a band behind a title): drawn under what it holds; a picture area that got a picture needs none,
    // and a TEXT area this slide has nothing for draws no empty panel (copy design QA 2026-12-18: a subtitle's band showed as a grey block under the title)
    if (!fill || (region.role === 'picture' && used.has(index)) || (isText(region) && !used.has(index)) || contrastRatio(fill, bgHex) < 1.15) continue
    out.push({ type: 'shape', ...base(region), shape: region.shape === 'circle' ? 'ellipse' : 'rect', fill, radius: radiusOf(region, region) })
    if (region.role === 'picture' && !used.has(index)) notes.push('The design has a picture area; this slide has no picture for it, so it shows as a block of its colour.')
  }
  if (shapes) placed.push(`${plural(shapes, 'shape')} of the design`)
  const placedPictures: Box[] = []
  for (const s of pictureSpots) {
    const { crop: _crop, ...rest } = s.el // a crop is shown stretched to its frame: in a new frame the whole picture is cover-fitted instead
    const b = base(s.box)
    out.push({ ...rest, ...b, fit: 'cover', clip: s.region?.shape === 'circle' ? 'circle' : 'none', ...(s.region?.shape === 'rounded' ? { radius: radiusOf(s.region, s.box) } : {}) })
    placedPictures.push(s.box)
    if (s.region) placed.push('the picture in the picture area')
  }
  for (const s of dataSpots) {
    const b = base(s.box)
    if (s.el.type === 'table') {
      // a table keeps its rows and words: the size is the largest at which it fits its area, never under 11 pt
      const fit = fitTable({ theme: slideTheme(theme, slide) }, s.el.header, s.el.rows, b.width, b.height, { max: s.el.fontSize ?? 30, min: MIN_PX })
      if (!fit.fits) return refuse(slide, theme, 'The slide\'s table does not fit the table area of the design in the picture, even at 11 pt. Pick a design with a larger table area, or split the table.')
      out.push({ ...s.el, ...b, height: Math.min(b.height, Math.ceil(fit.h)), fontSize: fit.f })
    } else out.push({ ...s.el, ...b })
    if (s.region) placed.push(`the ${s.el.type} in the ${s.region.role === 'picture' ? 'picture' : s.region.role} area`)
  }
  const iconRegions = byRole('icon')
  icons.forEach((el, k) => { const r = iconRegions[k]; if (r) out.push({ ...el, ...base(r.region) }) })
  if (icons.length > iconRegions.length) notes.push(`Left out ${plural(icons.length - iconRegions.length, 'icon')}: the design in the picture has no place for ${icons.length - iconRegions.length === 1 ? 'it' : 'them'}.`)
  else if (icons.length) placed.push(`${plural(icons.length, 'icon')} in the icon areas`)

  // text over a picture of the slide gets a see-through panel under it, so it reads whatever the picture shows
  const allText = [...textOut.map((t) => ({ area: t.area, paras: t.paras })), ...bodyGroups]
  for (const t of allText) {
    const c = { x: (t.area.px.x + t.area.px.w / 2) / W, y: (t.area.px.y + t.area.px.h / 2) / H }
    if (!placedPictures.some((p) => c.x >= p.x && c.x <= p.x + p.w && c.y >= p.y && c.y <= p.y + p.h)) continue
    const tone = fillOf(t.area.index) && !isDark(fillOf(t.area.index)!) ? '#FFFFFF' : '#0B0F1A'
    out.push({ type: 'shape', ...base({ x: t.area.px.x / W, y: t.area.px.y / H, w: t.area.px.w / W, h: t.area.px.h / H }), shape: 'rect', fill: tone, radius: 0, opacity: 0.72 })
  }
  // one size for the body text (each area's own size, if smaller, still caps it)
  const bodySize = Math.min(...bodyGroups.map((g) => sizeFor(g.area, g.paras)))
  const mostBody = [...bodyGroups].sort((x, y) => y.paras.length - x.paras.length)[0]
  const bodyInk = mostBody && mostBody.area.index >= 0 ? inkOf(mostBody.area.index) : undefined
  for (const t of allText) {
    const a = t.area, paras = shown(a, t.paras)
    const single = a.region.role !== 'body' && a.region.role !== 'bullets'
    // one list keeps ONE colour in every column it runs over (the ink of the area holding most of it), as it keeps one size
    const ink = bodyGroups.includes(t as never) ? bodyInk : a.index >= 0 ? inkOf(a.index) : undefined
    out.push({
      type: 'text', id: newId(), x: a.px.x, y: a.px.y, width: a.px.w, height: a.px.h, rotation: 0, locked: false, zIndex: z++, opacity: 1,
      role: a.role, paragraphs: paras, fontSize: bodyGroups.includes(t as never) ? Math.min(bodySize, a.target) : sizeFor(a, paras), align: a.region.align ?? (a.region.role === 'number' || a.region.role === 'quote' ? 'center' : 'left'),
      color: ink ?? (a.role === 'subtitle' || a.role === 'caption' ? 'textSecondary' : 'textPrimary'), valign: single ? 'middle' : 'top', bullet: '•',
    })
  }
  const keptIds = new Set(kept.map((e) => e.id))
  for (const e of kept) out.push({ ...e, zIndex: z++ })

  // ── readable on what is really behind each text (the slide's background, a band, a panel): the picture's ink first, then the deck's text colours, then white / near-black
  const after = { ...slide, background, elements: out } as Slide
  for (const e of out) {
    if (e.type !== 'text' || e.hidden || e.brand) continue
    const bg = effectiveBackground(after, theme, e)
    const fg = resolveColor(e.color, theme, after)
    const need = e.fontSize >= 32 || ((e.weight ?? 400) >= 700 && e.fontSize >= 24) ? 3 : 4.5
    if (!fg || contrastRatio(fg, bg) < need) e.color = readableOn(bg, [...(fg ? [fg] : []), pal.textPrimary, pal.textSecondary, '#FFFFFF', '#0B0F1A'], Math.max(need, 4.5)) as TextElement['color']
    // words with a colour of their own keep it, moved toward white or black only as far as they need to read
    const toward = isDark(bg) ? '#FFFFFF' : '#000000'
    e.paragraphs = e.paragraphs.map((p) => ({ ...p, runs: p.runs.map((r) => {
      if (!r.color || r.highlight) return r
      const c = resolveColor(r.color, theme, after)
      if (!c || contrastRatio(c, bg) >= need) return r
      for (let k = 0.1; k <= 1.001; k += 0.1) { const m = mix(c, toward, k); if (contrastRatio(m, bg) >= need) return { ...r, color: m as typeof r.color } }
      return r
    }) }))
  }

  // ── the hard rules, checked on the result (a bug here must refuse, never ship a slide that lost a word or left the slide)
  const before = designCopySourceTexts(slide, theme, aspect), now = designCopyTexts(out)
  if (before.length !== now.length || before.some((t, i) => t !== now[i])) return refuse(slide, theme, 'I could not lay this slide out in that design without changing its words, so I left it as it was.')
  const outside = out.filter((e) => !keptIds.has(e.id) && (e.x < 0 || e.y < 0 || e.x + e.width > W + 0.5 || e.y + e.height > H + 0.5))
  const invalid = out.filter((e) => !elementSchema.safeParse(e).success)
  if (outside.length || invalid.length) return refuse(slide, theme, 'I could not lay this slide out in that design cleanly, so I left it as it was.')
  return { elements: out.map((e) => elementSchema.parse(e)), background, placed, notes: [...new Set(notes)] }
}
