import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, fmt, inkOn, solid, inner, mix, n2, pal, para, picture, shape, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 9, Sales (docs/TEMPLATE_REDESIGN_PLAN.md "Round 5"–"Round 7" rules): the compositions of one template, none shared with any other.
 *  · RAMP PLAN (dark)  rmp-*  a sales-onboarding deck on deep navy: a soft lighter glow, serif headings in warm ivory, gold hairlines and rings, numbered gold circles on a path
 *    (the last one filled gold), and pictures cut into circles inside a gold ring.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
/** the type scale enlarges body, caption and heading text (layout/primitives.ts scaledSize); these compositions give every size as the size it is drawn at */
const unscale = (role: TextElement['role'], px: number) => (role === 'body' ? px / 1.4 : role === 'caption' ? px / 1.25 : role === 'heading' || role === 'subtitle' ? px / 1.2 : px)
const T = (c: Ctx, role: TextElement['role'], ps: Para, x: number, y: number, w: number, h: number, px: number, o: NonNullable<Parameters<typeof text>[8]> = {}) => text(c, role, ps, x, y, w, h, unscale(role, px), o)
const need = (c: Ctx, role: TextElement['role'], ps: Para, w: number, px: number) => textNeed(c, role, ps, w, unscale(role, px))
const W = { fits: wide }
const P = (c: Ctx) => pal(c).primary
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** the first colour that shows on the slide body (3:1), else the text colour */
const visible = (c: Ctx, ...xs: string[]) => xs.find((x) => contrastRatio(x, c.bodyBg) >= 3) ?? ink(c)
/** the gold of the rings, hairlines and figures (the design's accent) */
const gold = (c: Ctx) => visible(c, pal(c).accent, P(c))
/** the warm ivory of headings: white warmed by the accent (the design's own ink on a light slide) */
const ivory = (c: Ctx) => (isDarkBg(c) ? mix('#FFFFFF', pal(c).accent, 0.1) : ink(c))
/** the quiet blue-grey of supporting text */
const quiet = (c: Ctx) => (isDarkBg(c) ? mix(mix('#FFFFFF', P(c), 0.4), c.bodyBg, 0.18) : pal(c).textSecondary)
/** the navy of the panels: a little of the primary's light mixed into the ground */
const panel = (c: Ctx) => mix(c.bodyBg, P(c), isDarkBg(c) ? 0.2 : 0.08)
/** a gold hairline, softened into what it sits on */
const goldLine = (c: Ctx, on: string, t = 0.55) => mix(gold(c), on, t)
/** the ink of a figure on a gold disc */
const onGold = (c: Ctx, fill = gold(c)) => (contrastRatio(c.bodyBg, fill) >= 4.5 ? c.bodyBg : inkOn(c, fill))
/** the parts of a subtitle written with separators ("Sales onboarding · Harbor & Pine") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)

// ── the signature ────────────────────────────────────────────────────────────

/** a soft lighter glow in the navy: see-through ellipses stacked so their light rises to the centre with no edge (PowerPoint-safe, no blur filter) */
function glow(c: Ctx, cx: number, cy: number, rx: number, ry: number, power = 1) {
  if (!isDarkBg(c)) return
  const N = 16
  const t = Math.min(0.85, 0.62 * power)
  const each = 1 - (1 - t) ** (1 / N)
  const col = mix(c.bodyBg, P(c), 0.42)
  for (let i = 0; i < N; i++) {
    const p = 1 - (i / N) * 0.92
    shape(c, col, Math.round(cx - rx * p), Math.round(cy - ry * p), Math.round(2 * rx * p), Math.round(2 * ry * p), { shape: 'ellipse', opacity: each, decorative: true })
  }
}
/** a straight bar between two points (a rotated rectangle) */
function seg(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, th: number) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  shape(c, color, (x1 + x2) / 2 - len / 2, (y1 + y2) / 2 - th / 2, len, th, { rotation: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, decorative: true })
}
/** a gold path from x1 to x2 at y; `fade` lets its far end die away into the navy */
function path(c: Ctx, x1: number, y: number, x2: number, fade = false, th = 3) {
  const g = gold(c)
  shape(c, g, x1, y - th / 2, x2 - x1, th, { decorative: true, ...(fade ? { gradient: { from: g, to: mix(g, c.bodyBg, 0.88), angle: 90 } } : {}) })
}
/** a vertical gold path */
const vpath = (c: Ctx, x: number, y1: number, y2: number, on = c.bodyBg) => shape(c, goldLine(c, on, 0.45), x - 1.5, y1, 3, y2 - y1, { decorative: true })
const ring = (c: Ctx, cx: number, cy: number, r: number, color: string, th: number) => shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: color, strokeWidth: th, decorative: true })
const disc = (c: Ctx, cx: number, cy: number, r: number, fill: string) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })
/** a numbered circle on the path: a gold ring on the navy, or (the milestone reached) a gold disc with a navy figure */
function stop(c: Ctx, cx: number, cy: number, r: number, label: string, o: { filled?: boolean; face?: string; size?: number } = {}) {
  const face = o.face ?? c.bodyBg
  // a disc that carries a figure is pushed until its figure reads (a mid-tone accent on a light design)
  const fill = label ? solid(gold(c)) : gold(c)
  if (o.filled) shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' })
  else shape(c, face, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: gold(c), strokeWidth: Math.max(2.5, r / 12), animate: 'card' })
  if (!label) return
  const size = o.size ?? Math.round(r * (label.length > 2 ? 0.6 : 0.74))
  T(c, 'body', [para(label)], cx - r + 3, cy - r + 3, 2 * r - 6, 2 * r - 6, size, { color: o.filled ? onGold(c, fill) : gold(c), weight: 700, align: 'center', valign: 'middle', min: 20, lineHeight: 1, animate: false })
}
/** the small mark over every heading: a ring, a gold hairline, a gold dot (the path in miniature) */
function mark(c: Ctx, x: number, y: number) {
  ring(c, x + 9, y + 9, 9, gold(c), 3)
  shape(c, gold(c), x + 26, y + 8, 70, 2, { animate: 'accent' })
  disc(c, x + 104, y + 9, 5, gold(c))
}
/** The heading of a content slide: the mark, then the title in serif ivory. Returns the y under the title. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number; align?: 'left' | 'center' } = {}): number {
  const size = o.size ?? 60
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.25, need(c, 'title', ps, w, size) * 1.06 + 6)))
  mark(c, o.align === 'center' ? x + w / 2 - 54 : x, y)
  T(c, 'title', ps, x, y + 40, w, h, size, { color: ivory(c), weight: 400, uppercase: false, tracking: 0, lineHeight: 1.08, min: 36, align: o.align ?? 'left', valign: 'top' })
  return y + 40 + h
}
/** a small spaced gold capital label */
const kicker = (c: Ctx, t: string, x: number, y: number, w: number, h = 36, o: { align?: 'left' | 'center'; color?: string; size?: number } = {}) =>
  T(c, 'caption', [para(t)], x, y, w, h, o.size ?? 22, { color: o.color ?? gold(c), uppercase: t.length <= 34, tracking: t.length <= 34 ? 4 : 0, weight: 700, min: 20, animate: false, align: o.align ?? 'left', valign: 'top' })
/** a bold sans label (the names under the circles) */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; color?: string } = {}) =>
  T(c, 'body', [para(t)], x, y, w, h, o.size ?? 30, { color: o.color ?? ivory(c), weight: 700, min: 22, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: 'body' })
/** quiet supporting text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  T(c, 'body', ps, x, y, w, h, o.size ?? 26, { color: o.color ?? quiet(c), min: o.min ?? 22, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: o.byParagraph ? undefined : false, ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
/** a serif sub-heading in ivory */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; color?: string } = {}) =>
  T(c, 'heading', [para(t)], x, y, w, h, o.size ?? 36, { color: o.color ?? ivory(c), weight: 400, uppercase: false, tracking: 0, min: 22, lineHeight: 1.1, align: o.align ?? 'left', valign: o.valign ?? 'top', animate: 'body' })
/** a picture cut into a circle inside a gold ring (a thin band of navy between them) */
function ringedPhoto(c: Ctx, cx: number, cy: number, d: number, draw: (x: number, y: number, d: number) => void) {
  ring(c, cx, cy, d / 2 + 18, gold(c), 7)
  draw(cx - d / 2, cy - d / 2, d)
  // a gold bead on the ring, low on the left: the path arriving at the picture
  const a = (148 * Math.PI) / 180
  disc(c, cx + Math.cos(a) * (d / 2 + 18), cy + Math.sin(a) * (d / 2 + 18), 13, gold(c))
}
/** a step's label written "Day 30: Learn": the kicker part with its number, and the name */
function splitLabel(t: string): { kick?: string; name: string } {
  const m = /^(.{2,22}?)\s*[:·|–—]\s+(\S.*)$/.exec(t)
  return m ? { kick: m[1]!.trim(), name: m[2]!.trim() } : { name: t }
}
/** the figure a circle shows for a step: the last number in its label ("Day 30" → 30), else its position */
function stopNum(t: string, i: number): string {
  const m = t.match(/\d{1,3}(?!.*\d)/)
  return m ? m[0] : String(i + 1)
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** the cover's path: three circles on a gold line that fades out, the last filled gold */
function coverPath(c: Ctx, x: number, y: number, step: number, end: number) {
  path(c, x, y, end, true)
  for (let i = 0; i < 3; i++) {
    const cx = x + i * step
    if (i === 2) { disc(c, cx, y, 34, gold(c)); disc(c, cx, y, 9, c.bodyBg) } else { stop(c, cx, y, 34, ''); disc(c, cx, y, 7, gold(c)) }
  }
}

/** Title: the glow at the top right; a gold spaced kicker, the name very large in serif, a quiet line, the 30-60-90 path; the picture in a gold-ringed circle at the right. */
function coverTitle(c: Ctx, s: Cover) {
  glow(c, c.W * 0.9, c.H * 0.02, c.W * 0.52, c.H * 0.78)
  const ps = parts(s.subtitle)
  const [kick, line, ...foot] = ps.length >= 2 ? ps : [undefined, ps[0], ...[]]
  const D = Math.round(c.H * 0.56), pcx = Math.round(c.W * 0.77), pcy = Math.round(c.H * 0.42)
  if (c.photo) { const ph = c.photo; ringedPhoto(c, pcx, pcy, D, (x, y, d) => picture(c, ph, x, y, d, d, { clip: 'circle' })) }
  else {
    ring(c, pcx, pcy, D / 2 + 18, gold(c), 7)
    ring(c, pcx, pcy, D * 0.34, goldLine(c, c.bodyBg, 0.5), 3)
    disc(c, pcx, pcy, D * 0.1, gold(c))
  }
  const tx = c.M + 18, tw = pcx - D / 2 - 90 - tx
  if (kick) kicker(c, kick, tx, Math.round(c.H * 0.11), tw, 40, { size: 24 })
  T(c, 'title', [para(s.title)], tx, Math.round(c.H * 0.165), tw, Math.round(c.H * 0.29), 150, { color: ivory(c), weight: 400, uppercase: false, tracking: -1, lineHeight: 1.02, valign: 'bottom', min: 60 })
  if (line) body(c, [para(line)], tx, Math.round(c.H * 0.47), Math.min(tw, 900), 140, { size: 34, min: 24 })
  const py = Math.round(c.H * 0.715)
  coverPath(c, tx + 34, py, 396, pcx - D / 2 - 30)
  if (foot.length) {
    const [who, ...rest] = foot
    T(c, 'body', [{ runs: [{ text: who!, bold: true, color: ivory(c) }, ...(rest.length ? [{ text: `  ·  ${rest.join(' · ')}`, color: quiet(c) }] : [])] }], tx, c.bottom - 48, tw + 200, 48, 26, { color: ivory(c), min: 22, valign: 'bottom', animate: false })
  }
}

/** Section: the glow low on the left; the mark and the section name large in serif; a big gold ring (or the picture in it) at the right; the path along the foot. */
function coverSection(c: Ctx, s: Cover) {
  glow(c, c.W * 0.1, c.H * 0.9, c.W * 0.5, c.H * 0.7, 0.9)
  const D = Math.round(c.H * 0.5), pcx = Math.round(c.W * 0.78), pcy = Math.round(c.H * 0.44)
  if (c.photo) { const ph = c.photo; ringedPhoto(c, pcx, pcy, D, (x, y, d) => picture(c, ph, x, y, d, d, { clip: 'circle' })) }
  else { ring(c, pcx, pcy, D / 2 + 18, gold(c), 7); ring(c, pcx, pcy, D * 0.3, goldLine(c, c.bodyBg, 0.5), 3); disc(c, pcx, pcy, D * 0.09, gold(c)) }
  const tx = c.M + 18, tw = pcx - D / 2 - 110 - tx
  const size = 104
  const th = Math.round(Math.min(size * 3.2, Math.max(size * 1.2, need(c, 'title', [para(s.title)], tw, size) * 1.05 + 6)))
  const sh = s.subtitle ? Math.min(150, need(c, 'body', [para(s.subtitle)], tw * 0.9, 28) + 10) : 0
  const total = 40 + th + (sh ? 30 + sh : 0)
  const y = Math.max(c.M, Math.round(c.H * 0.44 - total / 2))
  mark(c, tx, y)
  T(c, 'title', [para(s.title)], tx, y + 40, tw, th, size, { color: ivory(c), weight: 400, uppercase: false, tracking: -1, lineHeight: 1.04, min: 48, valign: 'top' })
  if (s.subtitle) body(c, [para(s.subtitle)], tx, y + 40 + th + 30, tw * 0.9, sh, { size: 28, min: 20 })
  coverPath(c, tx + 34, Math.round(c.H * 0.86), 300, pcx - D / 2 - 40)
}

/** Closing: the closing words large in serif at the left over the path; the contact lines as a short list, each on a gold ring; the picture in its gold ring at the right. */
function coverClosing(c: Ctx, s: Cover) {
  glow(c, c.W * 0.9, c.H * 0.02, c.W * 0.5, c.H * 0.76)
  const D = Math.round(c.H * 0.52), pcx = Math.round(c.W * 0.77), pcy = Math.round(c.H * 0.46)
  if (c.photo) { const ph = c.photo; ringedPhoto(c, pcx, pcy, D, (x, y, d) => picture(c, ph, x, y, d, d, { clip: 'circle' })) }
  else { ring(c, pcx, pcy, D / 2 + 18, gold(c), 7); ring(c, pcx, pcy, D * 0.34, goldLine(c, c.bodyBg, 0.5), 3); disc(c, pcx, pcy, D * 0.1, gold(c)) }
  const tx = c.M + 18, tw = pcx - D / 2 - 100 - tx
  const ps = parts(s.subtitle).slice(0, 4)
  const rh = 62
  const listH = ps.length * rh
  const ly = c.bottom - listH
  const pathY = ps.length ? ly - 70 : Math.round(c.H * 0.78)
  const tBottom = pathY - 70, tMax = tBottom - Math.round(c.H * 0.12) - 44
  const th = Math.round(Math.min(tMax, need(c, 'title', [para(s.title)], tw, 136) + 4))
  T(c, 'title', [para(s.title)], tx, tBottom - th, tw, th, 136, { color: ivory(c), weight: 400, uppercase: false, tracking: -1, lineHeight: 1.03, valign: 'bottom', min: 56 })
  coverPath(c, tx + 34, pathY, 300, pcx - D / 2 - 40)
  ps.forEach((p, i) => {
    const y = ly + i * rh
    ring(c, tx + 9, y + rh / 2 - 4, 8, gold(c), 3)
    const m = p.match(/^([^:]{2,24}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]!}  `, bold: true, color: gold(c) }, { text: m[2]!, color: ivory(c) }] : [{ text: p, color: ivory(c) }]
    T(c, 'body', [{ runs }], tx + 36, y, tw + 120 - 36, rh - 8, 28, { color: ivory(c), min: 22, valign: 'middle', animate: 'body' })
  })
}

function coverRmp(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The route: the heading large at the left over a faint ring; the parts down one gold path at the right, each a numbered circle (the first filled: you start here). */
function agendaRmp(c: Ctx, s: C<'agenda'>) {
  glow(c, c.W * 0.2, c.H * 0.5, c.W * 0.3, c.H * 0.6, 0.85)
  // the heading inside a great gold ring at the left (a medallion); a short gold path runs from the ring to the route
  const lw = inner(c) * 0.36
  const d = Math.round(Math.min(lw, c.H * 0.6))
  const mcx = c.M + d / 2, mcy = Math.round(c.H / 2)
  ring(c, mcx, mcy, d / 2 + 26, goldLine(c, c.bodyBg, 0.8), 2)
  shape(c, 'none', mcx - d / 2, mcy - d / 2, d, d, { shape: 'ellipse', stroke: gold(c), strokeWidth: 5, animate: 'card' })
  const a = (-50 * Math.PI) / 180
  disc(c, mcx + Math.cos(a) * (d / 2), mcy + Math.sin(a) * (d / 2), 15, gold(c))
  const tw = Math.round(d * 0.74)
  const th = Math.round(Math.min(d * 0.5, need(c, 'title', [para(s.title)], tw, 60) * 1.06 + 6))
  mark(c, mcx - 54, mcy - th / 2 - 46)
  T(c, 'title', [para(s.title)], mcx - tw / 2, mcy - th / 2, tw, th, 60, { color: ivory(c), weight: 400, uppercase: false, tracking: 0, lineHeight: 1.08, min: 36, align: 'center', valign: 'middle' })
  const x = c.M + inner(c) * 0.46, w = c.W - c.M - x
  path(c, mcx + d / 2, mcy, x - 10)
  const n = s.items.length
  const top = c.M + 10
  const rh = Math.min(150, (c.bottom - top) / n)
  const r = Math.min(30, rh * 0.3)
  const y0 = top + Math.max(0, (c.bottom - top - rh * n) / 2)
  vpath(c, x + r, y0 + rh / 2, y0 + rh * (n - 1) + rh / 2)
  s.items.forEach((it, i) => {
    const y = y0 + i * rh, cy = y + rh / 2
    stop(c, x + r, cy, r, n2(i), { filled: i === 0, size: 22 })
    const tx = x + r * 2 + 34, tw = w - (tx - x)
    if (it.detail) {
      label(c, it.label, tx, cy - 50, tw, 48, { size: 32, valign: 'bottom' })
      body(c, [para(it.detail)], tx, cy + 4, tw, rh / 2 - 4, { size: 26 })
    } else label(c, it.label, tx, y + 6, tw, rh - 12, { size: 32, valign: 'middle' })
  })
}

/** Who we sell to: navy panels hung from one gold path, each with a numbered gold circle on its top edge, the name in serif, a gold rule, what they care about. */
function pillarsRmp(c: Ctx, s: C<'pillars'>) {
  glow(c, c.W * 0.92, c.H * 0.0, c.W * 0.4, c.H * 0.55, 0.8)
  const tw = inner(c) * (s.intro ? 0.52 : 0.72)
  const y0 = head(c, s.title, c.M, c.M + 10, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.58, c.M + 44, inner(c) * 0.42, 200, { size: 26 })
  const n = s.pillars.length, gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const r = 34
  const top = Math.max(y0 + 50 + r, c.M + 250)
  const face = panel(c)
  path(c, c.M + 60, top, c.W - c.M - 60)
  const hh = Math.min(130, Math.max(...s.pillars.map((p) => need(c, 'heading', [para(p.heading)], cw - 80, 42))) + 10)
  const dh = Math.max(...s.pillars.map((p) => need(c, 'body', [para(p.detail)], cw - 80, 27))) + 10
  const ph = Math.min(c.bottom - top, Math.max((c.bottom - top) * 0.72, r + 34 + hh + 40 + dh + 56))
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, face, x, top, cw, ph, { radius: 24, animate: 'card' })
    stop(c, x + 40 + r, top, r, n2(i), { filled: i === n - 1, face })
    const iy = top + r + 34
    sub(c, p.heading, x + 40, iy, cw - 80, hh, { size: 42, valign: 'top' })
    shape(c, gold(c), x + 40, iy + hh + 14, 56, 3, { animate: false })
    body(c, [para(p.detail)], x + 40, iy + hh + 40, cw - 80, top + ph - (iy + hh + 40) - 30, { size: 27, color: quiet({ ...c, bodyBg: face }) })
  })
}

/** The 30-60-90 plan: the cover's path at full width, one circle per step showing its day (the last filled gold); under each its day in gold capitals, its name in serif and what happens. */
function timelineRmp(c: Ctx, s: C<'timeline'>) {
  glow(c, c.W * 0.95, c.H * 0.05, c.W * 0.42, c.H * 0.6, 0.85)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.7)
  const n = s.steps.length, gap = n > 4 ? 34 : 56
  const cw = (inner(c) - gap * (n - 1)) / n
  const r = n > 4 ? 40 : 50
  const lab = s.steps.map((st) => splitLabel(st.label))
  const nh = Math.min(110, Math.max(...lab.map((l) => need(c, 'heading', [para(l.name)], cw - 10, 52))) + 8)
  const anyKick = lab.some((l) => l.kick)
  const dNeed = Math.max(...s.steps.map((st) => need(c, 'body', [para(st.detail)], cw - 10, 28))) + 10
  const block = 2 * r + 34 + (anyKick ? 44 : 0) + nh + 14 + dNeed
  const room = c.bottom - y0 - 40
  const ly = Math.round(y0 + 40 + Math.max(0, (room - block) * 0.5) + r)
  path(c, c.M + r, ly, c.W - c.M + 40, true)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    stop(c, x + r, ly, r, stopNum(lab[i]!.kick ?? st.label, i), { filled: i === n - 1 })
    let y = ly + r + 34
    if (anyKick) { if (lab[i]!.kick) kicker(c, lab[i]!.kick!, x, y, cw - 10, 36, { size: 22 }); y += 44 }
    sub(c, lab[i]!.name, x, y, cw - 10, nh, { size: 52 })
    body(c, [para(st.detail)], x, y + nh + 14, cw - 10, c.bottom - (y + nh + 14), { size: 28 })
  })
}

/** the table's size: this design's column shares, then the shared measure (layout/table-fit.ts) for the text size, the widths that hold every word and the real height */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number) {
  const shares = s.header.map((_, i) => (i === 0 ? 0.8 : 1.2))
  const t = fitTable(c, s.header, s.rows, width, room, { max: 34, min: 22, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** The week: the table on a navy panel with a gold ring on its corner; column names in gold, gold hairlines between rows, no fills. */
function tableRmp(c: Ctx, s: C<'table'>) {
  glow(c, c.W * 0.96, c.H * 0.02, c.W * 0.36, c.H * 0.5, 0.75)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72) + 40
  const face = panel(c)
  const px = 52, py = 40
  const fit = tableFit(c, s, c.bottom - y0 - 2 * py, inner(c) - 2 * px)
  const h = fit.h + 2 * py
  const y = y0 + Math.round(Math.max(0, c.bottom - y0 - h) * 0.3)
  shape(c, face, c.M, y, inner(c), h, { radius: 24, animate: 'card' })
  c.els.push({ type: 'table', id: c.id(), x: c.M + px, y: y + py, width: inner(c) - 2 * px, height: fit.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: fit.fontSize, columnWidths: fit.columnWidths, headerFill: 'none', headerColor: gold({ ...c, bodyBg: face }), rowFill: 'none', altRowFill: 'none', textColor: ivory(c), borderColor: goldLine(c, face, 0.62), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** readings taken from the chart's own figures: first, latest and the change when the labels run in time, else the largest shares or values */
type Reading = { label: string; value: string }
function readings(s: C<'chart'>): Reading[] {
  const v = s.series[0]?.values ?? []
  if (!v.length) return []
  const u = (x: number) => withUnit(fmt(x), s.unit)
  const L = (i: number) => s.labels[i] ?? ''
  if (isPie(s)) {
    const total = v.reduce((a, b) => a + Math.max(0, b), 0) || 1
    return v.map((x, i) => ({ i, x })).sort((a, b) => b.x - a.x).slice(0, 3).map(({ i, x }) => ({ label: L(i), value: `${Math.round((Math.max(0, x) / total) * 100)}%` }))
  }
  const last = Math.min(v.length, s.labels.length) - 1
  if (last < 1) return [{ label: L(0), value: u(v[0]!) }]
  const name = s.series.length > 1 ? `${s.series[0]!.name}, ` : ''
  const out: Reading[] = [{ label: `${name}${L(0)}`, value: u(v[0]!) }, { label: `${name}${L(last)}`, value: u(v[last]!) }]
  if (v[0]! > 0) { const ch = v[last]! / v[0]!; out.push({ label: `${L(0)} → ${L(last)}`, value: ch >= 2 ? `${fmt(Math.round(ch * 10) / 10)}×` : `${ch >= 1 ? '+' : '−'}${Math.abs(Math.round((ch - 1) * 100))}%` }) }
  return out
}
/** The ramp: the heading and the takeaway at the left, then the chart's own figures down a short gold path (the last circle filled); the chart on a navy panel at the right. */
function chartRmp(c: Ctx, s: C<'chart'>) {
  glow(c, c.W * 0.02, c.H * 0.02, c.W * 0.34, c.H * 0.5, 0.75)
  const lw = Math.round(inner(c) * 0.33)
  const y0 = head(c, s.title, c.M, c.M + 10, lw, { size: 52, maxH: 200 })
  const face = panel(c)
  const cx = c.M + lw + 72, cwid = c.W - c.M - cx
  shape(c, face, cx, c.M + 10, cwid, c.bottom - c.M - 10, { radius: 24, animate: 'card' })
  const n = isPie(s) ? s.labels.length : s.series.length
  const cols = [gold(c), mix(P(c), '#FFFFFF', 0.18), mix(ivory(c), face, 0.2), mix(gold(c), face, 0.5), mix(P(c), face, 0.45), mix(ivory(c), face, 0.55)]
  chartEl(c, s, cx + 44, c.M + 50, cwid - 88, c.bottom - c.M - 90, { colors: Array.from({ length: n }, (_, i) => cols[i % cols.length]!), legend: n > 1 ? 'bottom' : 'none' })
  const rs = readings(s)
  const rh = 104
  const listH = rs.length * rh
  const ty = y0 + 30
  const tkH = Math.max(60, c.bottom - listH - 30 - ty)
  body(c, [para(s.takeaway)], c.M, ty, lw, Math.min(tkH, 280), { size: 28, color: ivory(c), min: 22 })
  const ly = c.bottom - listH
  const r = 20
  if (rs.length > 1) vpath(c, c.M + r, ly + r + 6, ly + (rs.length - 1) * rh + r + 6)
  rs.forEach((rd, i) => {
    const y = ly + i * rh
    stop(c, c.M + r, y + r + 6, r, '', { filled: i === rs.length - 1 })
    T(c, 'metric', [para(rd.value)], c.M + 2 * r + 26, y - 6, lw - 2 * r - 26, 58, 48, { color: gold(c), weight: 400, min: 26, valign: 'top', animate: false })
    body(c, [para(rd.label)], c.M + 2 * r + 26, y + 54, lw - 2 * r - 26, rh - 56, { size: 22, min: 20 })
  })
}

/** Certification as a ramp: numbered circles climbing a gold path from the lower left to the upper right over a faint ramp of navy light; a hairline drops from each to its column of words along the foot. */
function processRmp(c: Ctx, s: C<'process'>) {
  glow(c, c.W * 0.95, c.H * 0.08, c.W * 0.36, c.H * 0.5, 0.8)
  const tw = inner(c) * 0.5
  const y0 = head(c, s.title, c.M, c.M + 10, tw, { maxH: 170 })
  const n = s.steps.length, gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const r = 34
  const lh = Math.min(96, Math.max(...s.steps.map((st) => need(c, 'heading', [para(st.label)], cw - 8, 36))) + 8)
  const dh = Math.max(...s.steps.map((st) => need(c, 'body', [para(st.detail)], cw - 8, 25))) + 8
  const textTop = Math.round(c.bottom - lh - 12 - dh)
  const base = textTop - 36
  const yLow = base - 70 - r, yHigh = Math.min(yLow - 120, Math.max(c.M + 60, y0 - 70))
  const X = (i: number) => c.M + i * (cw + gap) + r
  const Y = (i: number) => (n === 1 ? yLow : yLow - ((yLow - yHigh) * i) / (n - 1))
  // the ramp: a faint wedge of the navy's light under the climbing path
  const x0 = X(0), x1 = c.W - c.M
  const ramp = mix(c.bodyBg, P(c), 0.13)
  shape(c, ramp, x0, yHigh, x1 - x0, base - yHigh, { shape: 'polygon', points: [[0, (yLow - yHigh) / (base - yHigh)], [1, 0], [1, 1], [0, 1]], decorative: true, gradient: { from: mix(c.bodyBg, P(c), 0.04), to: ramp, angle: 90 } })
  shape(c, goldLine(c, c.bodyBg, 0.6), c.M, base, inner(c), 2, { decorative: true })
  for (let i = 0; i < n - 1; i++) seg(c, X(i), Y(i), X(i + 1), Y(i + 1), gold(c), 3)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, goldLine(c, c.bodyBg, 0.62), X(i) - 1, Y(i) + r, 2, base - Y(i) - r, { decorative: true })
    stop(c, X(i), Y(i), r, n2(i), { filled: i === n - 1, face: mix(c.bodyBg, P(c), 0.1) })
    sub(c, st.label, x, textTop, cw - 8, lh, { size: 36 })
    body(c, [para(st.detail)], x, textTop + lh + 12, cw - 8, c.bottom - (textTop + lh + 12), { size: 25 })
  })
}

/** The toolkit: two navy panels, each led by a numbered gold circle and its heading in serif over a gold hairline; every point on a small gold ring. */
function comparisonRmp(c: Ctx, s: C<'comparison'>) {
  glow(c, c.W * 0.5, c.H * 0.0, c.W * 0.45, c.H * 0.4, 0.7)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72) + 44
  const gap = 48, w = (inner(c) - gap) / 2
  const face = panel(c)
  const bw = w - 120
  const bNeed = (b: string) => need(c, 'body', [para(b)], bw, 27)
  const sideNeed = (bs: string[]) => bs.reduce((a, b) => a + bNeed(b) + 22, 0)
  const room = c.bottom - y0
  const h = Math.round(Math.min(room, Math.max(room * 0.8, 210 + Math.max(sideNeed(s.left.bullets), sideNeed(s.right.bullets)))))
  const top = y0 + Math.round((room - h) * 0.3)
  ;[s.left, s.right].forEach((sd, i) => {
    const x = c.M + i * (w + gap)
    shape(c, face, x, top, w, h, { radius: 24, animate: 'card', ...(i === 0 ? { stroke: goldLine(c, face, 0.35), strokeWidth: 2 } : {}) })
    stop(c, x + 48 + 30, top + 48 + 30, 30, n2(i), { filled: i === 0, face, size: 22 })
    sub(c, sd.heading, x + 132, top + 40, w - 172, 76, { size: 42, valign: 'middle' })
    shape(c, goldLine(c, face, 0.5), x + 48, top + 138, w - 96, 2, { animate: false })
    let y = top + 168
    const avail = top + h - 30
    const per = (avail - y) / Math.max(1, sd.bullets.length)
    sd.bullets.forEach((b) => {
      const bh = Math.min(per - 6, bNeed(b) + 8)
      ring(c, x + 58, y + 19, 8, gold(c), 2.5)
      T(c, 'body', [para(b)], x + 86, y, bw, bh, 27, { color: ivory(c), min: 22, valign: 'top', animate: 'body' })
      y += Math.max(bh + 18, Math.min(per, bh + 48))
    })
  })
}

/** The goals: each figure inside a large gold ring, the rings joined by the path (the last filled gold); the name under it in bold, the detail quieter. */
function metricsRmp(c: Ctx, s: C<'metrics'>) {
  glow(c, c.W * 0.5, c.H * 0.0, c.W * 0.5, c.H * 0.45, 0.8)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72)
  const n = s.metrics.length
  const gap = n > 3 ? 48 : 90
  const cw = (inner(c) - gap * (n - 1)) / n
  const d = Math.round(Math.min(n > 3 ? 280 : 300, cw - 30))
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => need(c, 'body', [para(m.label)], cw - 20, 30))) * 1.12 + 8)
  const anyDetail = s.metrics.some((m) => m.detail)
  const dh = anyDetail ? Math.max(...s.metrics.map((m) => (m.detail ? need(c, 'body', [para(m.detail)], cw - 30, 24) : 0))) + 10 : 0
  const block = d + 34 + lh + (dh ? 10 + dh : 0)
  const top = Math.round(y0 + 50 + Math.max(0, (c.bottom - y0 - 50 - block) * 0.45))
  const cy = top + d / 2
  path(c, c.M + cw / 2, cy, c.M + (n - 1) * (cw + gap) + cw / 2)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap), cx = x + cw / 2
    const last = i === n - 1
    if (last) shape(c, gold(c), cx - d / 2, top, d, d, { shape: 'ellipse', animate: 'card' })
    else { shape(c, c.bodyBg, cx - d / 2, top, d, d, { shape: 'ellipse', stroke: gold(c), strokeWidth: 4, animate: 'card' }); ring(c, cx, cy, d / 2 - 16, goldLine(c, c.bodyBg, 0.72), 2) }
    T(c, 'metric', [para(m.value)], cx - d * 0.4, top + d * 0.2, d * 0.8, d * 0.6, 76, { color: last ? onGold(c) : ivory(c), weight: 400, align: 'center', valign: 'middle', min: 30, animate: false })
    label(c, m.label, x + 10, top + d + 34, cw - 20, lh, { size: 30, align: 'center' })
    if (m.detail) body(c, [para(m.detail)], x + 15, top + d + 34 + lh + 10, cw - 30, dh, { size: 24, align: 'center' })
  })
}

/** One figure inside a great gold ring at the left, a gold bead travelling round it; the heading, what the figure means and its context as numbered stops at the right. */
function bigNumberRmp(c: Ctx, s: C<'big-number'>) {
  glow(c, c.W * 0.22, c.H * 0.5, c.W * 0.3, c.H * 0.55, 0.9)
  const d = Math.round(c.H * 0.7)
  const cx = c.M + d / 2 + 10, cy = Math.round(c.H * 0.5)
  ring(c, cx, cy, d / 2 + 34, goldLine(c, c.bodyBg, 0.82), 2)
  shape(c, 'none', cx - d / 2, cy - d / 2, d, d, { shape: 'ellipse', stroke: gold(c), strokeWidth: 6, animate: 'card' })
  const a = (-38 * Math.PI) / 180
  disc(c, cx + Math.cos(a) * (d / 2), cy + Math.sin(a) * (d / 2), 22, gold(c))
  T(c, 'metric', [para(s.value)], cx - d * 0.4, cy - d * 0.27, d * 0.8, d * 0.54, 250, { color: gold(c), weight: 400, align: 'center', valign: 'middle', min: 80 })
  const x = cx + d / 2 + 140, w = c.W - c.M - x
  let y = s.title ? head(c, s.title, x, c.M + 20, w, { size: 56, maxH: 200 }) + 30 : c.M + 20
  const lh = Math.min(160, need(c, 'body', [para(s.label)], w, 32) * 1.05 + 10)
  body(c, [para(s.label)], x, y, w, lh, { size: 32, color: ivory(c), min: 22 })
  y += lh + 40
  const n = s.context.length
  if (!n) return
  const rh = Math.min(130, (c.bottom - y) / n)
  const r = 20
  if (n > 1) vpath(c, x + r, y + r, y + (n - 1) * rh + r)
  s.context.forEach((t, i) => {
    const ry = y + i * rh
    stop(c, x + r, ry + r, r, String(i + 1), { size: 22 })
    body(c, [para(t)], x + 2 * r + 24, ry, w - 2 * r - 24, rh - 10, { size: 27 })
  })
}

/** a large opening quotation mark drawn as two gold commas (a disc with a rising tail each), so it is the same in every font */
function quoteMark(c: Ctx, x: number, y: number, h: number) {
  const r = h * 0.3, w = h * 0.62
  for (let i = 0; i < 2; i++) {
    const x0 = x + i * (w + h * 0.14)
    shape(c, gold(c), x0, y + h - 2 * r, 2 * r, 2 * r, { shape: 'ellipse', animate: false })
    shape(c, gold(c), x0, y, w, h - r, { shape: 'polygon', points: [[0, 1], [0.12, 0.45], [0.42, 0.08], [0.92, 0], [0.98, 0.12], [0.6, 0.3], [0.4, 0.6], [0.62, 1]], decorative: true })
  }
}
/** quote geometry: the words in serif beside the ringed picture (or centred on a great ring without one) */
function quoteGeo(c: Ctx, s: C<'quote'>) {
  const ph = !!c.photo
  const D = Math.round(c.H * 0.56)
  const x = ph ? c.M + D + 170 : c.M + inner(c) * 0.12
  const w = ph ? c.W - c.M - x : inner(c) * 0.76
  const ah = s.attribution ? 44 : 0
  const room = c.bottom - c.M - 140 - ah - 40
  let size = 56
  while (size > 36 && need(c, 'title', [para(s.quote)], w, size) > room) size -= 2
  const qh = Math.min(room, need(c, 'title', [para(s.quote)], w, size) * 1.06 + 8)
  return { ph, D, x, w, ah, size, qh, ok: need(c, 'title', [para(s.quote)], w, 36) <= room }
}
/** A top rep's words: the picture in its gold ring at the left, a large gold quotation mark, the words in serif ivory, the name in gold capitals after a gold hairline. */
function quoteRmp(c: Ctx, s: C<'quote'>) {
  const g = quoteGeo(c, s)
  const ground = pal(c).background
  shape(c, ground, 0, 0, c.W, c.H, { decorative: true })
  c.bodyBg = ground
  glow(c, c.W * 0.92, c.H * 0.05, c.W * 0.45, c.H * 0.65, 0.85)
  if (g.ph) { const ph = c.photo!; ringedPhoto(c, c.M + 30 + g.D / 2, c.H / 2, g.D, (x, y, d) => picture(c, ph, x, y, d, d, { clip: 'circle' })) }
  else ring(c, c.W / 2, c.H / 2, c.H * 0.44, goldLine(c, ground, 0.8), 2)
  const total = 120 + g.qh + (g.ah ? 36 + g.ah : 0)
  const y = Math.round((c.H - total) / 2)
  quoteMark(c, g.x, y + 10, 92)
  T(c, 'title', [para(s.quote)], g.x, y + 120, g.w, g.qh, g.size, { color: ivory(c), weight: 400, uppercase: false, tracking: 0, lineHeight: 1.16, min: 34, valign: 'top' })
  if (s.attribution) {
    const ay = y + 120 + g.qh + 36
    shape(c, gold(c), g.x, ay + 16, 56, 3, { animate: false })
    kicker(c, s.attribution, g.x + 76, ay, g.w - 76, g.ah, { size: 20 })
  }
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && quoteGeo(c, s).ok

/** Buddy and support: the picture in a large gold-ringed circle at the left; the heading at the right, the first point as a lead sentence, the others on small gold rings. */
function splitRmp(c: Ctx, s: C<'split-image-text'>) {
  glow(c, c.W * 0.06, c.H * 0.1, c.W * 0.36, c.H * 0.6, 0.85)
  const D = Math.round(Math.min(c.H * 0.64, inner(c) * 0.36))
  const pcx = c.M + 30 + D / 2, pcy = Math.round(c.H * 0.5)
  ringedPhoto(c, pcx, pcy, D, (x, y, d) => contentImage(c, s, x, y, d, d, 0, { clip: 'circle' }))
  const x = pcx + D / 2 + 150, w = c.W - c.M - x
  const y0 = head(c, s.title, x, c.M + 20, w, { size: 56, maxH: 200 }) + 40
  const [lead, ...rest] = s.bullets
  if (!lead) return
  const room = c.bottom - y0
  const leadH = Math.min(room * 0.36, need(c, 'body', [para(lead)], w, 30) * 1.08 + 8)
  body(c, [para(lead)], x, y0, w, leadH, { size: 30, color: ivory(c), weight: 600, min: 22 })
  if (!rest.length) return
  let y = y0 + leadH + 30
  shape(c, goldLine(c, c.bodyBg, 0.6), x, y - 14, w, 2, { decorative: true })
  y += 16
  const per = (c.bottom - y) / rest.length
  rest.forEach((b) => {
    const bh = Math.min(per - 8, need(c, 'body', [para(b)], w - 40, 27) * 1.08 + 8)
    ring(c, x + 8, y + 18, 7, gold(c), 2.5)
    body(c, [para(b)], x + 36, y, w - 36, bh, { size: 27 })
    y += Math.max(bh + 18, Math.min(per, bh + 24))
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'rmp-route': { draw: agendaRmp, ...W } },
    pillars: { 'rmp-buyers': { draw: pillarsRmp, ...W } },
    timeline: { 'rmp-plan': { draw: timelineRmp, ...W } },
    table: { 'rmp-week': { draw: tableRmp, ...W } },
    chart: { 'rmp-ramp': { draw: chartRmp, ...W } },
    process: { 'rmp-climb': { draw: processRmp, ...W } },
    comparison: { 'rmp-toolkit': { draw: comparisonRmp, ...W } },
    metrics: { 'rmp-goals': { draw: metricsRmp, ...W } },
    'big-number': { 'rmp-days': { draw: bigNumberRmp, own: true, ...W } },
    quote: { 'rmp-voice': { draw: quoteRmp, own: true, fits: quoteFits } },
    'split-image-text': { 'rmp-buddy': { draw: splitRmp, ...W } },
  } as never,
  covers: { 'rmp-cover': { draw: coverRmp, ...W } },
}
