import { CANVAS, type AspectRatio, type ContentIcon, type SlideContent, type SlideElement, type TextElement, type Theme } from '@prompttoppt/validation'
import { estimateLines, estimateTextHeight, fitFontSize, metricOptsFor, textWidth } from '../text-metrics'
import { TYPE_FLOOR } from './primitives'
import type { IdGen } from './primitives'

/**
 * "An icon for each point" (docs/ICONS.md), one rule for every design: the layouts draw a slide's points; this pass then finds each point's words on the slide and puts its icon
 *   1. on its NUMBER when the slide numbers its points (a "1" in a disc): the number goes; a line icon goes inside the disc in the number's colour, a picture sits on it like a badge;
 *   2. else BESIDE the point's own box, in ONE way for the whole slide (the first of these that works for every point): in free room beside it; beside the words of a one-line label;
 *      in free room above it; the words (and the lines under them) moved over; the icon on top and the point's column pushed down into its spare room. Words keep their size:
 *      an icon never makes them smaller, never leaves its card, never covers other words, pictures or part of a shape, and moved words stay on the colour they were set on;
 *   3. else, when the point is one line of a LIST, one icon per listed line in a column on the left, in place of the bullet, the list moved over.
 * A point it cannot place is reported (`missed`), never forced; and then the slide gets none (all or none: a slide with icons on some points only looks like a mistake). Used when a slide is composed (content.icons: redraws keep the icons on their points) and
 * once on hand-made slides (the assistant).
 */
type Icon = Extract<SlideElement, { type: 'icon' }>
export interface ItemIconsResult { elements: SlideElement[]; placed: number[]; missed: { index: number; why: 'not-found' | 'no-room' }[] }

/** the words that name each point of a slide, in order (what the layouts draw as a point's heading or its line); [] = this kind of slide has no points to mark */
export function itemAnchors(content: SlideContent): string[] {
  switch (content.layout) {
    case 'title-body': case 'split-image-text': return content.bullets
    case 'metrics': return content.metrics.map((m) => m.label)
    case 'process': case 'timeline': return content.steps.map((s) => s.label)
    case 'comparison': return [content.left.heading, content.right.heading]
    case 'roadmap': return content.phases.map((p) => p.heading)
    case 'architecture': return content.layers.map((l) => l.name)
    case 'agenda': return content.items.map((i) => i.label)
    case 'matrix': return content.quadrants.map((q) => q.heading)
    case 'funnel': return content.stages.map((s) => s.label)
    case 'swot': { const l = content.labels; return [l?.strengths ?? 'Strengths', l?.weaknesses ?? 'Weaknesses', l?.opportunities ?? 'Opportunities', l?.threats ?? 'Threats'] }
    case 'pricing': return content.tiers.map((t) => t.name)
    case 'pillars': return content.pillars.map((p) => p.heading)
    default: return []
  }
}

/**
 * Each point's words in full: its name first, then what the slide says about it ("Snap Photograph receipts"), so an icon is picked from what the point is about, not only from a
 * one-word name ("Snap", "Close" matched nothing and four steps got the same tick: round 8, 2026-12-25). A point that is not an item of a list keeps its name.
 */
export function itemWords(content: SlideContent): string[] {
  const anchors = itemAnchors(content)
  const all = (x: unknown): string => (typeof x === 'string' ? x : Array.isArray(x) ? x.map(all).join(' ') : x && typeof x === 'object' ? Object.entries(x).filter(([k]) => k !== 'icon').map(([, v]) => all(v)).join(' ') : '')
  const lists = Object.values(content).filter((v): v is unknown[] => Array.isArray(v))
  const list = lists.find((l) => l.length === anchors.length && l.every((x, i) => !!x && typeof x === 'object' && Object.values(x).includes(anchors[i])))
  return anchors.map((a, i) => {
    if (!list) return a
    const rest = all(list[i]).replace(a, '').replace(/\s+/g, ' ').trim()
    return rest ? `${a} ${rest}` : a
  })
}

/**
 * The icons of a slide's points carried to its new content (another slide type, rewritten words, points added or taken out): each icon stays on its point, found by the
 * point's words (or its head, before a ":"); only when every point was reworded, by place (as many points as before). An icon whose point is gone goes with it.
 */
export function carryIcons<T extends SlideContent>(from: SlideContent | undefined, to: T): T {
  const items = from?.icons?.items
  if (!items?.some(Boolean)) return to
  const old = itemAnchors(from!), now = itemAnchors(to)
  if (!now.length) { const { icons: _gone, ...rest } = to; return rest as T }
  const head = (s: string) => norm(s.split(/:\s|\s[–—-]\s/)[0] ?? s)
  const byWords = now.map((a) => { const k = old.findIndex((b) => norm(b) === norm(a)); return k >= 0 ? k : old.findIndex((b) => head(b) === head(a)) })
  // by place only when every point was reworded (none is found by its words) and they are as many as before
  const next = byWords.some((k) => k >= 0) ? byWords.map((k) => (k >= 0 ? items[k] ?? null : null)) : old.length === now.length ? now.map((_, i) => items[i] ?? null) : []
  if (!next.some(Boolean)) { const { icons: _gone, ...rest } = to; return rest as T }
  return { ...to, icons: { items: next } }
}

interface Box { x: number; y: number; width: number; height: number }
const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase()
const paraText = (p: TextElement['paragraphs'][number]) => p.runs.map((r) => r.text).join('')
const textOf = (e: TextElement) => e.paragraphs.map(paraText).join('\n')
const centre = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 })
const inside = (p: { x: number; y: number }, b: Box) => p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height
const within = (a: Box, b: Box, pad = 0) => a.x >= b.x + pad && a.y >= b.y + pad && a.x + a.width <= b.x + b.width - pad && a.y + a.height <= b.y + b.height - pad
const overlaps = (a: Box, b: Box, pad = 0) => a.x < b.x + b.width + pad && b.x < a.x + a.width + pad && a.y < b.y + b.height + pad && b.y < a.y + a.height + pad
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] ?? 0 }
const NEUTRAL = new Set(['textPrimary', 'textSecondary', 'text'])

/** the number a marker shows ("1", "01", "1.", "Step 1") */
const markerNumber = (e: SlideElement): number | null => {
  if (e.type !== 'text') return null
  const m = /^(?:step\s*)?0?(\d{1,2})[.)]?$/i.exec(textOf(e).trim())
  return m ? Number(m[1]) : null
}

/** the ways an icon goes beside a point's own box, in the order they are preferred */
const WAYS = ['beside', 'inline', 'above', 'corner', 'shift', 'push'] as const
type Way = (typeof WAYS)[number]
interface Option { way: Way; box: Box; move?: () => void }

export function placeItemIcons(given: readonly SlideElement[], anchors: readonly string[], icons: readonly (ContentIcon | null)[], o: { theme: Theme; aspect: AspectRatio; idGen: IdGen; /** place what fits even when some points have no room (default: all or none) */ partial?: boolean }): ItemIconsResult {
  const els: SlideElement[] = given.map((e) => ({ ...e }) as SlideElement)
  const { width: W, height: H } = CANVAS[o.aspect]
  const placed: number[] = [], missed: ItemIconsResult['missed'] = []
  const used = new Set<string>()
  const drop = new Set<string>()
  const add: Icon[] = []
  /** the point each icon is for (the icons are returned in point order: the n-th icon is the n-th point's, which redraws rely on) */
  const pointOf = new Map<string, number>()
  const texts = () => els.filter((e): e is TextElement => e.type === 'text' && !e.hidden && !drop.has(e.id))
  const opts = (t: TextElement) => metricOptsFor(t, o.theme)
  const make = (ic: ContentIcon, b: Box, z: number, color: string, anim: SlideElement['animation'], index: number): Icon => { const id = o.idGen(); pointOf.set(id, index); return {
    type: 'icon', id, x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height), rotation: 0, locked: false, zIndex: z, opacity: 1,
    name: ic.name, color: ic.color ?? color, kind: ic.kind, ...(ic.draw ? { draw: ic.draw } : {}), ...(ic.look ? { look: ic.look } : {}), ...(ic.src ? { src: ic.src } : {}), alt: ic.alt ?? ic.name,
    ...(anim ? { animation: anim } : {}),
  } as Icon }
  /** a line icon takes the colour of the words beside it on a coloured card or disc, the deck's main colour next to plain text */
  const colourBy = (t: TextElement) => (NEUTRAL.has(t.color) ? 'primary' : t.color)

  /** the card a point sits on: the smallest shape under its middle that is not most of the slide */
  const cardOf = (t: Box): Box | null => els.filter((e) => e.type === 'shape' && !drop.has(e.id) && inside(centre(t), e) && e.width * e.height < W * H * 0.6 && e.width >= t.width * 0.8).sort((x, y) => x.width * x.height - y.width * y.height)[0] ?? null
  /** the filled shape a text is read against: the topmost one under its middle (validate.ts effectiveBackground), or the slide */
  const backdrop = (t: TextElement): string => els.filter((e) => e.type === 'shape' && !drop.has(e.id) && e.fill !== 'none' && e.zIndex < t.zIndex && inside(centre(t), e)).sort((x, y) => y.zIndex - x.zIndex)[0]?.id ?? 'slide'
  /** a spot is clear: on the slide, inside the point's card, off every other word, picture, chart, table and icon, and never over PART of a shape (a chevron, a divider) */
  /** where a text's words actually are (its box can be much wider: a "42%" in a card-wide box): measured lines, placed by its alignment */
  const ink = (t: TextElement): Box => {
    const mo = opts(t), h = Math.min(t.height, estimateTextHeight(t.paragraphs, t.fontSize, t.width, mo))
    const wide = t.paragraphs.some((p) => estimateLines(paraText(p), t.fontSize, t.width, mo) > 1)
    const w = wide ? t.width : Math.min(t.width, Math.max(...t.paragraphs.map((p) => textWidth(paraText(p), t.fontSize, mo) + (p.list ? t.fontSize * 1.2 : 0))))
    const x = t.align === 'center' ? t.x + (t.width - w) / 2 : t.align === 'right' ? t.x + t.width - w : t.x
    const y = t.valign === 'middle' ? t.y + (t.height - h) / 2 : t.valign === 'bottom' ? t.y + t.height - h : t.y
    return { x, y, width: w, height: h }
  }
  /**
   * A spot is clear: on the slide, inside the point's card, off every other word (where the words ARE, not their whole box), picture, chart, table and icon, and never over PART
   * of a shape (a chevron, a divider), unless the point's own words sit on that shape too (a big ornament behind the content is backdrop, not clutter).
   */
  const clear = (b: Box, skip: ReadonlySet<string>, card: Box | null, own?: Box): boolean => {
    if (b.x < 8 || b.y < 8 || b.x + b.width > W - 8 || b.y + b.height > H - 8) return false
    if (card && !within(b, card, 4)) return false
    for (const e of [...els, ...add]) {
      if (drop.has(e.id) || e.hidden || skip.has(e.id)) continue
      if (e.type === 'shape') { if (e.opacity >= 0.15 && overlaps(b, e) && !within(b, e) && !(own && overlaps(own, e))) return false; continue }
      if (overlaps(b, e.type === 'text' ? ink(e) : e, e.type === 'text' ? 6 : 2)) return false
    }
    return true
  }


  // the points and where their words are
  const nums = new Set(texts().map(markerNumber))
  /** the slide numbers its points (1, 2 and 3, or 1 and 2, as texts of their own): only then is a number a marker, never a figure ("98%", a metric of 3) */
  const numbered = anchors.length >= 2 && Array.from({ length: Math.min(anchors.length, 3) }, (_, i) => i + 1).every((k) => nums.has(k))
  const boxes: { index: number; ic: ContentIcon; own: TextElement }[] = []
  const lists = new Map<string, { el: TextElement; rows: { para: number; index: number; icon: ContentIcon }[] }>()
  anchors.forEach((anchor, index) => {
    const ic = icons[index]
    if (!ic) return
    const a = norm(anchor)
    // the point's own box: its words alone, or its words first (a label with its detail in one box)
    const others = new Set(anchors.map(norm).filter((x) => x !== a))
    const labelWithDetail = (t: TextElement) => norm(paraText(t.paragraphs[0]!)) === a && t.paragraphs.length <= 3 && !t.paragraphs.some((p) => p.list || others.has(norm(paraText(p)))) // (a list's lines are points of their own)
    const own = a ? texts().find((t) => !used.has(t.id) && t.role !== 'title' && (norm(textOf(t)) === a || labelWithDetail(t))) : undefined
    if (own) { used.add(own.id); boxes.push({ index, ic, own }); return }
    const list = a ? texts().find((t) => t.paragraphs.length > 1 && t.paragraphs.some((p) => norm(paraText(p)) === a)) : undefined
    if (list) {
      const entry = lists.get(list.id) ?? { el: list, rows: [] }
      // the first line with these words not taken yet (two points may say the same)
      const para = list.paragraphs.findIndex((p, i) => norm(paraText(p)) === a && !entry.rows.some((r) => r.para === i))
      if (para < 0) { missed.push({ index, why: 'not-found' }); return }
      entry.rows.push({ para, index, icon: ic })
      lists.set(list.id, entry)
      return
    }
    missed.push({ index, why: 'not-found' })
  })

  // 1. on their numbers
  const unnumbered: typeof boxes = []
  for (const p of boxes) {
    const gapTo = (b: Box) => Math.hypot(Math.max(0, b.x - (p.own.x + p.own.width), p.own.x - (b.x + b.width)), Math.max(0, b.y - (p.own.y + p.own.height), p.own.y - (b.y + b.height)))
    const marker = numbered ? texts().filter((t) => !used.has(t.id) && markerNumber(t) === p.index + 1).sort((x, y) => gapTo(x) - gapTo(y))[0] : undefined
    if (!marker || gapTo(marker) > Math.max(W, H) * 0.35) { unnumbered.push(p); continue }
    used.add(marker.id)
    drop.add(marker.id)
    const most = marker.fontSize * 3.5 + 40
    const disc = els.find((e) => e.type === 'shape' && !drop.has(e.id) && inside(centre(marker), e) && e.width <= most && e.height <= most)
    const colour = NEUTRAL.has(marker.color) ? 'primary' : marker.color
    if (disc) {
      const sz = Math.min(disc.width, disc.height) * (p.ic.kind === 'line' ? 0.58 : 0.92)
      add.push(make(p.ic, { x: centre(disc).x - sz / 2, y: centre(disc).y - sz / 2, width: sz, height: sz }, marker.zIndex, colour, marker.animation ?? disc.animation, p.index))
    } else {
      // a bare number: the icon where its digits were, on the side the number was aligned to
      const sz = Math.min(marker.height, Math.max(marker.fontSize * 1.4, 40))
      const x = marker.align === 'center' ? centre(marker).x - sz / 2 : marker.align === 'right' ? marker.x + marker.width - sz : marker.x
      add.push(make(p.ic, { x, y: centre(marker).y - sz / 2, width: sz, height: sz }, marker.zIndex, colour, marker.animation, p.index))
    }
    placed.push(p.index)
  }

  // 2. beside their own boxes, one way for the whole slide; one icon size too (from the points' usual text size)
  if (unnumbered.length) {
    const pictures = unnumbered.some((p) => p.ic.kind !== 'line')
    const full = clamp(median(unnumbered.map((p) => p.own.fontSize)) * (pictures ? 2 : 1.6), 40, 150)
    const fits = (t: TextElement, w: number, h: number) => estimateTextHeight(t.paragraphs, t.fontSize, w, opts(t)) <= h + 1
    const optionsFor = (own: TextElement, s: number): Option[] => {
      const gap = Math.round(s * 0.3)
      const card = cardOf(own)
      const companions = texts().filter((t) => t.id !== own.id && !used.has(t.id) && t.role !== 'title' && Math.abs(t.x - own.x) <= 12 && t.y >= own.y + own.height - 4 && t.y - (own.y + own.height) <= Math.max(60, own.height) && markerNumber(t) === null)
      const need = estimateTextHeight(own.paragraphs, own.fontSize, own.width, opts(own))
      const top = own.valign === 'middle' ? own.y + (own.height - need) / 2 : own.valign === 'bottom' ? own.y + own.height - need : own.y
      const ySide = clamp(top + (own.fontSize * (own.lineHeight ?? 1.25)) / 2 - s / 2, 0, H - s)
      const side = own.align === 'right' ? 'right' : own.align === 'center' ? 'center' : 'left'
      const xAbove = side === 'center' ? own.x + (own.width - s) / 2 : side === 'right' ? own.x + own.width - s : own.x
      const column = [own, ...companions].sort((x, y) => x.y - y.y)
      const last = column[column.length - 1]!
      const all: Option[] = []
      if (side !== 'center') all.push({ way: 'beside', box: { x: side === 'left' ? own.x - s - gap : own.x + own.width + gap, y: ySide, width: s, height: s } })
      const oneLine = own.paragraphs.length === 1 && estimateLines(paraText(own.paragraphs[0]!), own.fontSize, own.width, opts(own)) === 1
      const tw = oneLine ? textWidth(paraText(own.paragraphs[0]!), own.fontSize, opts(own)) : Infinity
      if (oneLine && tw + s + gap <= own.width - 16) {
        // the label's box then starts after the icon (left-aligned there: the pair stands where the words stood, centred words stay centred as a pair)
        const x = side === 'left' ? own.x : side === 'right' ? own.x + own.width - tw - s - gap - 8 : own.x + (own.width - tw - s - gap) / 2
        all.push({ way: 'inline', box: { x, y: ySide, width: s, height: s }, move: () => { const bx = x + s + gap; Object.assign(own, { x: bx, width: own.x + own.width - bx, ...(side === 'center' ? { align: 'left' as const } : {}) }) } })
      }
      all.push({ way: 'above', box: { x: xAbove, y: own.y - s - gap, width: s, height: s } })
      // the top corner of the point's card, on the side away from its words (a figure card: the icon top right, the "42%" top left)
      if (card) { const pad = Math.max(16, Math.round(s * 0.35)); all.push({ way: 'corner', box: { x: side === 'right' ? card.x + pad : card.x + card.width - pad - s, y: card.y + pad, width: s, height: s } }) }
      if (side !== 'center' && own.width - s - gap >= Math.max(160, own.width * 0.45) && column.every((t) => fits(t, t.width - s - gap, t.height)))
        all.push({ way: 'shift', box: { x: side === 'left' ? own.x : own.x + own.width - s, y: ySide, width: s, height: s }, move: () => { for (const t of column) Object.assign(t, { x: side === 'left' ? t.x + s + gap : t.x, width: t.width - s - gap }) } })
      if (last.height - s - gap > last.fontSize && fits(last, last.width, last.height - s - gap))
        all.push({ way: 'push', box: { x: xAbove, y: own.y, width: s, height: s }, move: () => { for (const t of column) Object.assign(t, { y: t.y + s + gap, ...(t === last ? { height: t.height - s - gap } : {}) }) } })
      // keep the ones that work: clear of everything else, and words moved only where they stay on the colour they were set on
      return all.filter((op) => {
        const skip = new Set(op.move ? column.map((t) => t.id) : [])
        if (!op.move) return clear(op.box, skip, card, own)
        const before = column.map((t) => ({ t, was: { x: t.x, y: t.y, width: t.width, height: t.height, align: t.align }, on: backdrop(t) }))
        op.move()
        const ok = before.every((b) => backdrop(b.t) === b.on) && clear(op.box, skip, card, own)
        for (const b of before) Object.assign(b.t, b.was)
        return ok
      })
    }
    // the largest size (full, then 80%, then 65%, never under 32 px) at which one way works for every point; when none does, each point its own best way at full size
    let options = unnumbered.map((p) => ({ p, ops: optionsFor(p.own, Math.round(full)) }))
    let common = WAYS.find((w) => options.every((x) => x.ops.some((op) => op.way === w)))
    for (const k of [0.8, 0.65]) {
      if (common || full * k < 32) break
      const smaller = unnumbered.map((p) => ({ p, ops: optionsFor(p.own, Math.round(full * k)) }))
      const way = WAYS.find((w) => smaller.every((x) => x.ops.some((op) => op.way === w)))
      if (way) { options = smaller; common = way }
    }
    for (const { p, ops } of options) {
      const op = (common ? ops.find((x) => x.way === common) : undefined) ?? ops[0]
      if (!op) { missed.push({ index: p.index, why: 'no-room' }); continue }
      op.move?.()
      add.push(make(p.ic, op.box, p.own.zIndex, colourBy(p.own), p.own.animation, p.index))
      placed.push(p.index)
    }
  }

  // 3. lines of a list: a column of icons in place of the bullets, the list moved over (its words keep their size when they still fit, else down to the role's smallest)
  for (const { el: list, rows } of lists.values()) {
    const s = Math.round(clamp(list.fontSize * 1.3, 32, 110))
    const gap = Math.round(s * 0.4)
    const w = list.width - s - gap
    const paragraphs = list.paragraphs.map((p, i) => (rows.some((r) => r.para === i) ? { ...p, list: undefined } : p)) as TextElement['paragraphs']
    const floor = Math.min(list.fontSize, TYPE_FLOOR[list.role] ?? Math.round(list.fontSize * 0.7))
    const mo = opts(list)
    const fs = w < 160 ? floor : fitFontSize(paragraphs, w, list.height, list.fontSize, floor, mo)
    const total = estimateTextHeight(paragraphs, fs, w, mo)
    if (w < 160 || total > list.height + 1) { for (const r of rows) missed.push({ index: r.index, why: 'no-room' }); continue }
    const lh = (list.lineHeight ?? 1.25) * fs
    let y = list.valign === 'middle' ? list.y + (list.height - total) / 2 : list.valign === 'bottom' ? list.y + list.height - total : list.y
    paragraphs.forEach((p, i) => {
      const r = rows.find((x) => x.para === i)
      if (r) add.push(make(r.icon, { x: list.x, y: clamp(y + lh / 2 - s / 2, 0, H - s), width: s, height: s }, list.zIndex, colourBy(list), list.animation, r.index))
      y += estimateLines(paraText(p), fs, p.list ? w - fs : w, mo) * lh + fs * (mo.paraGap ?? 0.5)
    })
    Object.assign(list, { x: list.x + s + gap, width: w, fontSize: fs, paragraphs })
    for (const r of rows) placed.push(r.index)
  }

  placed.sort((x, y) => x - y)
  // all or none on a slide: icons on three of four points look like a mistake, so a slide where one point has no room keeps its design as it was (the caller says why)
  if (missed.length && placed.length && !o.partial) return { elements: [...given], placed: [], missed: [...missed, ...placed.map((index) => ({ index, why: 'no-room' as const }))].sort((x, y) => x.index - y.index) }
  return { elements: [...els.filter((e) => !drop.has(e.id)), ...add.sort((x, y) => (pointOf.get(x.id) ?? 0) - (pointOf.get(y.id) ?? 0))], placed, missed: missed.sort((x, y) => x.index - y.index) }
}
