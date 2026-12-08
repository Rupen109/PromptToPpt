import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, fmt, inner, mix, n2, pal, para, shape, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Business & Strategy (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · BLUE HOUR (dark)  dbp-*  a professional strategy deck on near-black: one soft ribbon of blue light with a warm sand fringe crossing every slide, light capital headings over a
 *    short sand rule, light two-digit numbers, thin hairlines instead of cards, outlined figure boxes, and pictures that fade into the dark.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** the sand of the short rules and the light numbers (an accent that really shows on the ground) */
const sand = (c: Ctx) => [pal(c).accent, pal(c).primary, pal(c).secondary].find((x) => contrastRatio(x, c.bodyBg) >= 3) ?? ink(c)
/** the thin lines between rows and columns */
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.74)
/** the quiet grey of supporting text: light enough to read on the ribbon as well as on the ground, so a paragraph never changes colour where the light passes */
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, isDarkBg(c) ? 0.22 : 0.3)
/** the two lights of the ribbon, already dimmed into the ground */
/** a light of the ribbon: the colour mixed into the ground, held back until the slide's ink still reads clearly on its brightest point (a pale brand colour would otherwise make a grey fog) */
function glow(c: Ctx, hex: string, share: number): string {
  let t = share
  while (t > 0.06 && contrastRatio(mix(c.bodyBg, hex, t), ink(c)) < 6.3) t -= 0.04
  return mix(c.bodyBg, hex, t)
}
const glowBlue = (c: Ctx) => glow(c, pal(c).primary, isDarkBg(c) ? 0.5 : 0.2)
const glowWarm = (c: Ctx) => glow(c, pal(c).accent, isDarkBg(c) ? 0.44 : 0.2)

/**
 * The signature: a soft ribbon of light crossing the slide (the reference's blurred glow, drawn with what a slide can hold and PowerPoint can open). It is a stack of thin
 * bands, each a two-colour gradient that starts where its neighbour ended, so the light rises from the ground to blue and falls back with no edge; `warm` puts the sand
 * fringe on the upper (1) or lower (-1) side. The ribbon is longer than the slide's diagonal, so its ends are never seen. Decoration: locked, behind everything.
 */
function ribbon(c: Ctx, cx: number, cy: number, thick: number, angle: number, warm: -1 | 0 | 1 = 1, power = 1) {
  const bg = c.bodyBg
  const b = mix(bg, glowBlue(c), power), a = mix(bg, glowWarm(c), power)
  let stops: [number, string][] = warm
    ? [[0, bg], [0.14, mix(bg, a, 0.22)], [0.27, mix(bg, a, 0.8)], [0.37, mix(a, b, 0.6)], [0.5, b], [0.63, mix(bg, b, 0.74)], [0.8, mix(bg, b, 0.24)], [1, bg]]
    : [[0, bg], [0.2, mix(bg, b, 0.24)], [0.37, mix(bg, b, 0.74)], [0.5, b], [0.63, mix(bg, b, 0.74)], [0.8, mix(bg, b, 0.24)], [1, bg]]
  if (warm < 0) stops = stops.map(([p, col]) => [1 - p, col] as [number, string]).reverse()
  const len = Math.hypot(c.W, c.H) * 2.2
  const rad = (angle * Math.PI) / 180
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, from] = stops[i]!, [p1, to] = stops[i + 1]!
    const h = (p1 - p0) * thick + 2
    const d = ((p0 + p1) / 2 - 0.5) * thick
    const x = cx - d * Math.sin(rad), y = cy + d * Math.cos(rad)
    shape(c, from, x - len / 2, y - h / 2, len, h, { rotation: angle, gradient: { from, to, angle: 180 }, decorative: true, z: -60 + c.els.filter((e) => e.decorative).length })
  }
}

/** The heading of every slide: light capitals over a short sand rule. Returns the y under the rule. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; align?: 'left' | 'center'; maxH?: number } = {}): number {
  const size = o.size ?? 64
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 3.5, Math.max(size * 1.3, textNeed(c, 'title', ps, w, size) * 1.04 + 4)))
  text(c, 'title', ps, x, y, w, h, size, { weight: 400, uppercase: true, tracking: 0, lineHeight: 1.12, min: 40, align: o.align ?? 'left', valign: 'top' })
  shape(c, sand(c), o.align === 'center' ? x + w / 2 - 28 : x, y + h + 16, 56, 4, { animate: 'accent' })
  return y + h + 20
}
/** a light two-digit number ("01") */
const numeral = (c: Ctx, i: number, x: number, y: number, w: number, h: number, size = 40, valign: 'top' | 'middle' | 'bottom' = 'middle', color?: string) =>
  text(c, 'heading', [para(n2(i))], x, y, w, h, size, { weight: 400, uppercase: false, tracking: 0, min: 26, valign, animate: false, ...(color ? { color } : {}) })
/** a sentence-case sub-heading in medium weight */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 28, { weight: 600, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.color ? { color: o.color } : {}) })
/** a small spaced capital label ("BASIC PLAN"); a long one stays in sentence case so it does not run to many lines */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; color?: string } = {}) => {
  const caps = t.length <= 28
  return text(c, 'heading', [para(t)], x, y, w, h, caps ? 22 : 24, { weight: 600, uppercase: caps, tracking: caps ? 2 : 0, min: 18, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.color ? { color: o.color } : {}) })
}
/** small quiet body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 18, animate: o.byParagraph ? undefined : false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
const line = (c: Ctx, x: number, y: number, w: number) => shape(c, rule(c), x, y, w, 2, { animate: false })
/** the parts of a subtitle written with separators ("Board review · March 2027") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: the name very large in light capitals at the left, the ribbon rising behind it; a sand rule top left; the subtitle's parts small along the foot, left and right. */
function coverTitle(c: Ctx, s: Cover) {
  ribbon(c, c.W * 0.56, c.H * 0.5, c.H * 0.6, -24, 1)
  shape(c, sand(c), c.M, c.M + 8, 56, 4, { animate: 'accent' })
  const ps = parts(s.subtitle)
  const fh = ps.length ? 116 : 0
  text(c, 'title', [para(s.title)], c.M, c.M + 60, c.W * 0.66, c.bottom - c.M - 60 - fh - 30, 148, { weight: 400, uppercase: true, tracking: -1, lineHeight: 1.04, valign: 'middle', min: 56 })
  if (!ps.length) return
  const y = c.bottom - fh
  if (ps.length === 1) { body(c, [para(ps[0]!)], c.M, y, inner(c) * 0.7, fh, { size: 20, color: 'textPrimary', valign: 'bottom', weight: 500 }); return }
  const w = inner(c) * 0.46
  text(c, 'caption', [para(ps[0]!)], c.M, y, w, fh, 22, { uppercase: ps[0]!.length <= 40, tracking: ps[0]!.length <= 40 ? 1 : 0, weight: 500, valign: 'bottom', min: 18, animate: false })
  text(c, 'caption', [para(ps.slice(1).join(' · '))], c.W - c.M - w, y, w, fh, 22, { weight: 500, valign: 'bottom', align: 'right', min: 18, animate: false })
}

/** Section: the ribbon low across the slide; the section name in the middle in light capitals over a centred sand rule, its line under it. */
function coverSection(c: Ctx, s: Cover) {
  ribbon(c, c.W * 0.52, c.H * 0.66, c.H * 0.56, -16, 1)
  const w = c.W * 0.7, x = (c.W - w) / 2
  const size = 84
  const th = Math.round(Math.min(size * 3.4, Math.max(size * 1.3, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 4)))
  const sh = s.subtitle ? Math.min(140, textNeed(c, 'body', [para(s.subtitle)], w * 0.8, 22) + 12) : 0
  const total = th + 22 + (sh ? 34 + sh : 0)
  const y = Math.max(c.M, (c.H - total) / 2 - 10)
  text(c, 'title', [para(s.title)], x, y, w, th, size, { weight: 400, uppercase: true, tracking: 0, lineHeight: 1.12, align: 'center', valign: 'bottom', min: 44 })
  shape(c, sand(c), c.W / 2 - 28, y + th + 18, 56, 4, { animate: 'accent' })
  if (s.subtitle) body(c, [para(s.subtitle)], x + w * 0.1, y + th + 22 + 34, w * 0.8, sh, { size: 22, align: 'center' })
}

/** Closing: the closing words top left over the sand rule, the ribbon through the middle; the contact lines as columns along the foot, a bold label over each when it has one ("Email: …"). */
function coverClosing(c: Ctx, s: Cover) {
  ribbon(c, c.W * 0.58, c.H * 0.52, c.H * 0.46, -20, 1)
  head(c, s.title, c.M, c.M + 70, c.W * 0.62, { size: 96, maxH: 330 })
  const ps = parts(s.subtitle).slice(0, 4)
  if (!ps.length) return
  const n = ps.length
  const gap = 56
  const w = n === 1 ? inner(c) * 0.7 : (inner(c) - gap * (n - 1)) / n
  const h = 150, y = c.bottom - h
  ps.forEach((p, i) => {
    const x = c.M + i * (w + gap)
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    if (m) {
      sub(c, m[1]!, x, y, w, 48, { size: 26, valign: 'bottom' })
      body(c, [para(m[2]!)], x, y + 56, w, h - 56, { size: 20 })
    } else body(c, [para(p)], x, y, w, h, { size: 20, valign: n === 1 ? 'bottom' : 'top', color: 'textPrimary' })
  })
}

function coverDbp(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents: light numbers, each item on its own hairline; two columns from five items on. The ribbon rises from the lower right. */
function agendaDbp(c: Ctx, s: C<'agenda'>) {
  ribbon(c, c.W * 0.74, c.H * 0.8, c.H * 0.56, -26, 1, 0.9)
  const y0 = head(c, s.title, c.M, c.M + 24, inner(c) * 0.7) + 50
  const n = s.items.length
  const two = n > 4
  const per = two ? Math.ceil(n / 2) : n
  const gap = 110
  const cw = two ? (inner(c) - gap) / 2 : inner(c) * 0.62
  const rh = Math.min(170, (c.bottom - y0) / per)
  const numW = 116
  s.items.forEach((it, i) => {
    const x = c.M + (two ? Math.floor(i / per) : 0) * (cw + gap)
    const y = y0 + (i % per) * rh
    numeral(c, i, x, y, numW - 16, rh - 14, 46)
    const tx = x + numW, tw = cw - numW
    if (it.detail) {
      const lh = Math.round((rh - 14) * 0.5)
      sub(c, it.label, tx, y, tw, lh, { size: 26, valign: 'bottom' })
      body(c, [para(it.detail)], tx, y + lh + 6, tw, rh - 14 - lh - 12, { size: 20 })
    } else sub(c, it.label, tx, y, tw, rh - 14, { size: 28, valign: 'middle' })
    line(c, x, y + rh - 8, cw)
  })
}

/** The picture fills the left of the slide and fades into the dark; at the right the heading, the first point as a lead sentence and the others quieter below. */
function splitDbp(c: Ctx, s: C<'split-image-text'>) {
  ribbon(c, c.W * 0.92, c.H * 0.86, c.H * 0.5, -40, 1)
  const pw = Math.round(c.W * 0.47)
  contentImage(c, s, 0, 0, pw, c.H, 0)
  const el = c.els[c.els.length - 1] as { type: string; overlay?: unknown; filter?: unknown }
  if (el.type === 'image') {
    const g = c.bodyBg.slice(0, 7)
    el.overlay = { from: `${g}${isDarkBg(c) ? '2E' : '00'}`, to: `${g}FF`, angle: 90, opacity: 1 }
    if (isDarkBg(c)) el.filter = { brightness: 0.92, contrast: 1.06, grayscale: 0.2 }
  }
  shape(c, c.bodyBg, pw - 6, 0, 12, c.H, { decorative: true }) // the picture's faded edge meets the ground with no seam
  const x = pw + 96, w = c.W - c.M - x
  const y0 = head(c, s.title, x, c.M + 24, w) + 56
  const [lead, ...rest] = s.bullets
  if (!lead) return
  const room = c.bottom - y0
  const leadNeed = textNeed(c, 'body', [para(lead)], w, 24) + 8
  const lh = rest.length ? Math.min(room * 0.42, leadNeed) : room
  body(c, [para(lead)], x, y0, w, lh, { size: 24, color: 'textPrimary', weight: 600, min: 20 })
  if (rest.length) body(c, rest.map((t) => para(t, rest.length > 1 ? 'bullet' : undefined)), x, y0 + lh + 26, w, room - lh - 26, { size: 20, byParagraph: true })
}

/** The pillars as columns that hang from one hairline: a light number in sand, the idea, its line. The heading top left, the intro beside it; the ribbon along the top. */
function pillarsDbp(c: Ctx, s: C<'pillars'>) {
  ribbon(c, c.W * 0.62, c.H * 0.08, c.H * 0.56, 9, 1)
  const tw = inner(c) * (s.intro ? 0.5 : 0.72)
  const y0 = head(c, s.title, c.M, c.M + 24, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.58, c.M + 30, inner(c) * 0.42, 210, { size: 20 })
  const n = s.pillars.length
  const gap = 60
  const cw = (inner(c) - gap * (n - 1)) / n
  const top = Math.max(y0 + 60, Math.round(c.H * 0.44))
  const hh = Math.min(100, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw, 28))) + 8)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    line(c, x, top, cw)
    numeral(c, i, x, top + 26, cw, 64, 44, 'top', sand(c))
    sub(c, p.heading, x, top + 26 + 76, cw, hh, { size: 28 })
    body(c, [para(p.detail)], x, top + 26 + 76 + hh + 14, cw, c.bottom - (top + 26 + 76 + hh + 14), { size: 20 })
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** The reading at the left: the heading, the takeaway as a lead sentence, and one figure taken from the chart itself over a hairline; the chart at the right in blue, sand and white. */
function chartDbp(c: Ctx, s: C<'chart'>) {
  ribbon(c, c.W * 0.7, c.H * 0.98, c.H * 0.5, -10, -1, 0.85)
  const lw = inner(c) * 0.36
  const y0 = head(c, s.title, c.M, c.M + 24, lw)
  const n = isPie(s) ? s.labels.length : s.series.length
  const dark = isDarkBg(c)
  const cols = [dark ? mix(pal(c).primary, '#FFFFFF', 0.12) : pal(c).primary, sand(c), dark ? mix(ink(c), c.bodyBg, 0.08) : mix(ink(c), c.bodyBg, 0.3), mix(pal(c).primary, c.bodyBg, 0.45), mix(sand(c), c.bodyBg, 0.5), mix(ink(c), c.bodyBg, 0.55)]
  const cx = c.M + lw + 100
  chartEl(c, s, cx, c.M + 30, c.W - c.M - cx, c.bottom - c.M - 30, { colors: Array.from({ length: n }, (_, i) => cols[i % cols.length]!), legend: n > 1 ? 'bottom' : 'none' })
  // the one figure: the largest slice of a pie; else the first series' latest value
  const v = s.series[0]?.values ?? []
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const has = at >= 0 && v[at] !== undefined
  const sh = has ? 196 : 0
  const sy = c.bottom - sh
  body(c, [para(s.takeaway)], c.M, y0 + 50, lw, sy - (y0 + 50) - (has ? 30 : 0), { size: 24, color: 'textPrimary', weight: 500, min: 20 })
  if (!has) return
  line(c, c.M, sy, lw)
  text(c, 'metric', [para(withUnit(fmt(v[at]!), s.unit))], c.M, sy + 18, lw, 106, 76, { weight: 400, min: 36, valign: 'middle' })
  const cap = isPie(s) ? (s.labels[at] ?? '') : [s.series.length > 1 ? s.series[0]!.name : '', s.labels[at] ?? ''].filter(Boolean).join(' · ')
  body(c, [para(cap)], c.M, sy + 130, lw, sh - 130, { size: 20, min: 18 })
}

/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit in `room`; the renderer grows a row with its text, so `h` is the real height */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 34) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 2 ? 1.4 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 22, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** An open table: no fills, the column names in sand, a hairline under every row. The heading top left; the ribbon in the lower left corner. */
function tableDbp(c: Ctx, s: C<'table'>) {
  ribbon(c, c.W * 0.16, c.H * 1.02, c.H * 0.5, 16, -1, 0.75)
  const y0 = head(c, s.title, c.M, c.M + 24, inner(c) * 0.72) + 40
  const room = c.bottom - y0
  const f = tableFit(c, s, room, inner(c))
  const y = y0 + Math.round((room - f.h) * 0.35)
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: 'none', headerColor: sand(c), rowFill: 'none', altRowFill: 'none', textColor: ink(c), borderColor: rule(c), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** Figures in outlined boxes joined by a hairline (the reference's price boxes): the value light and large in its box, its name in spaced capitals under it, the note below. Heading centred. */
function metricsDbp(c: Ctx, s: C<'metrics'>) {
  ribbon(c, c.W * 0.5, c.H * 0.1, c.H * 0.6, 11, 1)
  const y0 = head(c, s.title, c.M + inner(c) * 0.12, c.M + 24, inner(c) * 0.76, { align: 'center', maxH: 170 })
  const n = s.metrics.length
  const gap = n > 3 ? 64 : 110
  const cw = Math.min(460, (inner(c) - gap * (n - 1)) / n)
  const x0 = (c.W - (cw * n + gap * (n - 1))) / 2
  const bh = 156
  const anyDetail = s.metrics.some((m) => m.detail)
  const lh = Math.min(124, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw, m.label.length <= 28 ? 22 : 22) * (m.label.length <= 28 ? 1.15 : 1))) + 10)
  const dh = anyDetail ? Math.min(c.bottom - (y0 + 60 + bh + 40 + lh + 16), Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw, 20) : 0))) + 10) : 0
  const blockH = bh + 40 + lh + (dh ? 16 + dh : 0)
  const top = Math.round(y0 + 60 + Math.max(0, (c.bottom - y0 - 60 - blockH) * 0.4))
  s.metrics.forEach((m, i) => {
    const x = x0 + i * (cw + gap)
    if (i < n - 1) shape(c, rule(c), x + cw + 14, top + bh / 2 - 1, gap - 28, 2, { animate: false })
    shape(c, 'none', x, top, cw, bh, { stroke: mix(ink(c), c.bodyBg, 0.5), strokeWidth: 2, radius: 18, animate: 'card' })
    text(c, 'metric', [para(m.value)], x + 24, top + 14, cw - 48, bh - 28, 80, { weight: 400, align: 'center', valign: 'middle', min: 34 })
    label(c, m.label, x, top + bh + 40, cw, lh, { align: 'center' })
    if (m.detail) body(c, [para(m.detail)], x, top + bh + 40 + lh + 16, cw, dh, { size: 20, align: 'center' })
  })
}

/** The steps down one hairline at the left, a small ring at each: the step's name in spaced capitals, its note under it. The heading at the right with the span from first to last. */
function timelineDbp(c: Ctx, s: C<'timeline'>) {
  ribbon(c, c.W * 0.8, c.H * 0.6, c.H * 0.56, -32, 1)
  const lw = inner(c) * 0.54
  const rx = c.M + inner(c) * 0.64, rw = c.W - c.M - rx
  const y1 = head(c, s.title, rx, c.M + 24, rw)
  const first = s.steps[0]!.label, last = s.steps[s.steps.length - 1]!.label
  sub(c, `${first} → ${last}`, rx, y1 + 44, rw, 150, { size: 28 })
  const n = s.steps.length
  const top = c.M + 24
  const rh = (c.bottom - top) / n
  const lx = c.M + 12
  shape(c, rule(c), lx - 1, top + 14, 2, c.bottom - top - 14, { animate: 'accent' })
  const tx = lx + 62, tw = c.M + lw - tx
  s.steps.forEach((st, i) => {
    const y = top + i * rh
    shape(c, c.bodyBg, lx - 12, y + 4, 24, 24, { shape: 'ellipse', stroke: sand(c), strokeWidth: 3, animate: 'card' })
    label(c, st.label, tx, y - 2, tw, 40, { valign: 'middle' })
    body(c, [para(st.detail)], tx, y + 48, tw, rh - 48 - 12, { size: 20 })
  })
}

/** One figure very large and light at the lower left, what it is under it; the context at the right as numbered lines on hairlines. The ribbon passes behind the figure. */
function bigNumberDbp(c: Ctx, s: C<'big-number'>) {
  ribbon(c, c.W * 0.3, c.H * 0.66, c.H * 0.6, -18, 1)
  const n = s.context.length
  const lw = n ? inner(c) * 0.54 : inner(c) * 0.8
  const y0 = s.title ? head(c, s.title, c.M, c.M + 24, lw) : c.M
  const labelH = Math.min(130, textNeed(c, 'body', [para(s.label)], lw, 24) + 10)
  const vy = y0 + 30, vh = c.bottom - labelH - 24 - vy
  text(c, 'metric', [para(s.value)], c.M, vy, lw, vh, 230, { weight: 400, valign: 'bottom', min: 72 })
  body(c, [para(s.label)], c.M, c.bottom - labelH, lw, labelH, { size: 24, color: 'textPrimary', min: 20 })
  if (!n) return
  const rx = c.M + inner(c) * 0.62, rw = c.W - c.M - rx
  const rh = Math.min(200, (c.bottom - c.M - 24) / n)
  const top = c.bottom - rh * n
  s.context.forEach((t, i) => {
    const y = top + i * rh
    line(c, rx, y, rw)
    numeral(c, i, rx, y + 22, 80, 50, 32, 'top', sand(c))
    body(c, [para(t)], rx + 90, y + 24, rw - 90, rh - 36, { size: 22, color: 'textPrimary' })
  })
}

/** The four lists in an open cross of two hairlines: a light number and the list's name in spaced capitals, its points under it. No boxes, no fills. */
function swotDbp(c: Ctx, s: C<'swot'>) {
  ribbon(c, c.W * 0.86, c.H * 0.16, c.H * 0.56, 36, 1, 0.9)
  const y0 = head(c, s.title, c.M, c.M + 24, inner(c) * 0.72) + 44
  const names = [s.labels?.strengths ?? 'Strengths', s.labels?.weaknesses ?? 'Weaknesses', s.labels?.opportunities ?? 'Opportunities', s.labels?.threats ?? 'Threats']
  const lists = [s.strengths, s.weaknesses, s.opportunities, s.threats]
  const gap = 96
  const w = (inner(c) - gap) / 2, h = (c.bottom - y0) / 2
  shape(c, rule(c), c.M + w + gap / 2 - 1, y0, 2, c.bottom - y0, { animate: false })
  line(c, c.M, y0 + h - 1, inner(c))
  lists.forEach((items, i) => {
    const x = c.M + (i % 2) * (w + gap), y = y0 + Math.floor(i / 2) * h + (i > 1 ? 30 : 0)
    numeral(c, i, x, y, 64, 44, 30, 'middle', sand(c))
    label(c, names[i]!, x + 72, y, w - 72, 44, { valign: 'middle' })
    body(c, items.map((t) => para(t, items.length > 1 ? 'bullet' : undefined)), x, y + 64, w, h - 64 - 30, { size: 22, byParagraph: true })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'dbp-contents': { draw: agendaDbp, fits: W.fits } },
    'split-image-text': { 'dbp-intro': { draw: splitDbp, fits: W.fits } },
    pillars: { 'dbp-objectives': { draw: pillarsDbp, fits: W.fits } },
    chart: { 'dbp-analysis': { draw: chartDbp, fits: W.fits } },
    table: { 'dbp-open': { draw: tableDbp, fits: W.fits } },
    metrics: { 'dbp-boxes': { draw: metricsDbp, fits: W.fits } },
    timeline: { 'dbp-line': { draw: timelineDbp, fits: W.fits } },
    'big-number': { 'dbp-figure': { draw: bigNumberDbp, own: true, fits: W.fits } },
    swot: { 'dbp-cross': { draw: swotDbp, fits: W.fits } },
  },
  covers: { 'dbp-cover': { draw: coverDbp, fits: W.fits } },
}
