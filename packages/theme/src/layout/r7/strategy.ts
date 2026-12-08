import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { chartEl, contentImage, contrastRatio, fmt, inkOn, inkPanel, inner, mix, n2, onBg, pal, para, picture, seriesStats, shape, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Business & Strategy (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · ASH CASE (light)  ashc-*  a startup business case in one ink on warm ash: two-weight capital headings (a light first line, a heavy second one), solid charcoal blocks
 *    with white figures, black-header tables with thin dark rules, a dark-banded matrix, plain black bars, a vertical phase line with dots and an arrow, and black-and-white pictures.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const W = { fits: wide }
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** the solid charcoal of the blocks (the ink itself on a light slide; the design's primary on a dark one) */
const block = (c: Ctx) => inkPanel(c)
/** the off-white of the light cells: a step lighter than the ash ground */
const paper = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.06) : mix(c.bodyBg, '#FFFFFF', 0.5))
/** the thin dark rules of tables and grids */
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.12)
/** shades of the one ink, for charts with several series or slices */
const inks = (c: Ctx, n: number) => Array.from({ length: n }, (_, i) => mix(isDarkBg(c) ? '#FFFFFF' : ink(c), c.bodyBg, [0, 0.42, 0.62, 0.25, 0.75, 0.52][i % 6]!))
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** a chart's labels read as time (years, quarters, months): only then is "change since the first" meaningful */
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())

/** the picture just placed, in black and white with a little more contrast (the reference's ink drawings, done with photographs) */
function mono(c: Ctx) {
  const el = c.els[c.els.length - 1] as { type: string; filter?: unknown } | undefined
  if (el?.type === 'image') el.filter = { grayscale: 1, contrast: 1.18, brightness: 1.03 }
}

/** words of a title, keeping a bracketed part ("(€ millions)") in one piece */
function tokens(t: string): string[] {
  const out: string[] = []
  let depth = 0
  for (const w of t.trim().split(/\s+/)) {
    if (depth > 0) out[out.length - 1] += ` ${w}`
    else out.push(w)
    depth += (w.match(/\(/g)?.length ?? 0) - (w.match(/\)/g)?.length ?? 0)
    if (depth < 0) depth = 0
  }
  return out
}
/**
 * The signature heading: a light first line and a heavy second one ("COMPETITOR / ANALYSIS"). The break follows the title's own joint when it has one
 * ("Risk assessment & / timeline", "The ask: / a seed round"), else the words are shared so the two lines are about as wide (a heavy letter is wider).
 */
export function twoWeights(title: string): Para {
  const all = title.trim().replace(/\s+/g, ' ')
  // a unit or note in brackets at the end ("(€ millions)") stays light, after the heavy words
  const br = all.match(/^(.+?)\s+(\([^()]*\))$/)
  const t = br ? br[1]! : all
  const tail = br ? [{ text: ` ${br[2]}`, bold: false }] : []
  const joint = t.match(/^(.{3,}?(?:\s&|:|\s[–—]|\s\+))\s+(\S.*)$/)
  let light = '', heavy = t
  if (joint) { light = joint[1]!; heavy = joint[2]! }
  else {
    const w = tokens(t)
    if (w.length >= 2) {
      let best = 1, score = Infinity
      for (let k = 1; k < w.length; k++) {
        const a = w.slice(0, k).join(' ').length, b = w.slice(k).join(' ').length * 1.2
        const sc = Math.abs(a - b) + (a < b ? 2 : 0)
        if (sc < score) { score = sc; best = k }
      }
      light = w.slice(0, best).join(' ')
      heavy = w.slice(best).join(' ')
    }
  }
  return light ? [{ runs: [{ text: light, bold: false }] }, { runs: [{ text: heavy }, ...tail] }] : [{ runs: [{ text: heavy }, ...tail] }]
}
/** a sentence with a heavy run in its middle (the closing line: "LET'S BUILD **THE NETWORK** THAT…") */
function midHeavy(t: string): Para {
  const w = t.trim().split(/\s+/)
  if (w.length < 4) return [{ runs: [{ text: t.trim() }] }]
  const a = Math.max(1, Math.round(w.length * 0.28)), b = Math.min(w.length - 1, a + Math.max(2, Math.round(w.length * 0.3)))
  const runs = [{ text: w.slice(0, a).join(' ') + ' ', bold: false }, { text: w.slice(a, b).join(' ') }]
  if (b < w.length) runs.push({ text: ' ' + w.slice(b).join(' '), bold: false })
  return [{ runs }]
}
/** the heading of a content slide, top left in two weights: returns where the body may start */
function head(c: Ctx, title: string, w = inner(c) * 0.6, size = 72): number {
  const el = text(c, 'title', twoWeights(title), c.M, c.M - 6, w, 182, size, { weight: 900, uppercase: true, lineHeight: 0.98, min: 40, tracking: 0 })
  el.paraGap = 0
  return c.M + 182
}
/** a bold sentence-case sub-heading ("Direct competitors") */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 30, { weight: 800, uppercase: false, tracking: 0, min: 18, animate: false, ...(o.color ? { color: o.color } : {}), valign: o.valign ?? 'top', align: o.align ?? 'left' })
/** small body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { color?: string; size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right' | 'justify'; byParagraph?: boolean } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: 14, animate: false, ...(o.color ? { color: o.color } : {}), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}) })
/** a solid charcoal block (a stat box, a bar, a header cell) */
const slab = (c: Ctx, x: number, y: number, w: number, h: number, animate: false | 'card' = 'card') => { const f = block(c); shape(c, f, x, y, w, h, { animate }); return f }

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: the name huge at the bottom left in two weights; at the right a black-and-white picture above a charcoal block that holds the subtitle (a full charcoal column when there is no picture). */
function coverTitle(c: Ctx, s: Cover) {
  const x0 = Math.round(c.W * 0.58)
  const py = c.photo ? Math.round(c.H * 0.64) : 0
  if (c.photo) { picture(c, c.photo, x0, 0, c.W - x0, py, { kb: false, radius: 0 }); mono(c) }
  const f = slab(c, x0, py, c.W - x0, c.H - py, false)
  if (s.subtitle) body(c, [para(s.subtitle)], x0 + 64, py + 52, c.W - x0 - 128 - (c.photo ? 0 : 0), c.H - py - 52 - (c.photo ? 52 : c.M), { color: onBg(c, f), size: 22, valign: c.photo ? 'middle' : 'bottom' })
  shape(c, onBg(c, f), x0 + 64, c.photo ? py + 30 : c.M, 60, 6, { decorative: true })
  const el = text(c, 'title', twoWeights(s.title), c.M, c.M, x0 - c.M - 80, c.bottom - c.M, 128, { weight: 900, uppercase: true, lineHeight: 0.96, valign: 'bottom', min: 48, tracking: 0 })
  el.paraGap = 0
}

/** Section: a black-and-white picture cut into the bottom-left corner (a charcoal block when there is none); the section name at the bottom right in two weights, its line above it. */
function coverSection(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.4), py = Math.round(c.H * 0.3)
  if (c.photo) { picture(c, c.photo, 0, py, pw, c.H - py, { kb: false, radius: 0 }); mono(c) } else slab(c, 0, py, pw, c.H - py, false)
  const x = pw + 110, w = c.W - c.M - x
  const sh = s.subtitle ? Math.min(200, textNeed(c, 'body', [para(s.subtitle)], w, 22) + 10) : 0
  const room = c.bottom - c.M - 60 - sh - (sh ? 30 : 0)
  const need = Math.min(room, textNeed(c, 'title', twoWeights(s.title), w, 112) * 0.92)
  shape(c, ink(c), x, c.M + 60 + room - need - 44, 90, 8, { animate: 'accent' })
  const el = text(c, 'title', twoWeights(s.title), x, c.M + 60, w, room, 112, { weight: 900, uppercase: true, lineHeight: 0.96, valign: 'bottom', min: 44, tracking: 0 })
  el.paraGap = 0
  if (s.subtitle) body(c, [para(s.subtitle)], x, c.bottom - sh, w, sh, { color: 'textSecondary', size: 22 })
}

/** Closing: one big capital sentence at the bottom left with its middle words heavy; the contact lines small at the top right. */
function coverClosing(c: Ctx, s: Cover) {
  if (s.subtitle) {
    const lines = s.subtitle.split(/\s+[·|•]\s+|\n/).map((t) => t.trim()).filter(Boolean)
    const w = c.W * 0.4
    body(c, lines.map((t) => para(t)), c.W - c.M - w, c.M, w, c.H * 0.3, { size: 20, align: 'right' })
    shape(c, ink(c), c.W - c.M - 70, c.M - 26, 70, 6, { decorative: true })
  }
  const el = text(c, 'title', midHeavy(s.title), c.M, c.H * 0.38, c.W * 0.7, c.bottom - c.H * 0.38, 104, { weight: 900, uppercase: true, lineHeight: 1.0, valign: 'bottom', min: 48, tracking: 0 })
  el.paraGap = 0
}

function coverAshc(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/**
 * One figure in a charcoal block: the value huge in white, what it is under it. The heading top left; the context as ruled lines.
 * With the slide's picture: the picture in black and white under the heading, the block and the context at the right.
 */
function bigNumberAshc(c: Ctx, s: C<'big-number'>) {
  const lw = inner(c) * 0.44
  const y0 = s.title ? head(c, s.title, lw) : c.M
  const rx = c.M + lw + 90, rw = c.W - c.M - rx
  const n = s.context.length
  const ctxRows = (x: number, w: number, top: number, room: number) => {
    if (!n) return
    const rh = Math.min(140, room / n)
    const start = top + room - rh * n
    s.context.forEach((t, i) => {
      const ry = start + i * rh
      shape(c, rule(c), x, ry, w, 2, { animate: false })
      body(c, [para(t)], x, ry + 14, w, rh - 18, { size: 20, valign: 'top' })
    })
  }
  if (c.photo) {
    picture(c, c.photo, c.M, y0 + 40, lw, c.bottom - y0 - 40, { kb: false, radius: 0 }); mono(c)
    const bh = n ? Math.min(470, (c.bottom - c.M) * 0.55) : c.bottom - c.M
    const f = slab(c, rx, c.M, rw, bh)
    text(c, 'metric', [para(s.value)], rx + 50, c.M + 40, rw - 100, bh * 0.58 - 40, 170, { color: onBg(c, f), align: 'center', valign: 'bottom', min: 56, weight: 800 })
    body(c, [para(s.label)], rx + 60, c.M + bh * 0.6 + 6, rw - 120, bh * 0.4 - 40, { color: onBg(c, f), size: 24, align: 'center' })
    ctxRows(rx, rw, c.M + bh + 40, c.bottom - c.M - bh - 40)
    return
  }
  const bh = Math.min(600, c.bottom - c.M)
  const by = c.M + (c.bottom - c.M - bh) / 2
  const f = slab(c, rx, by, rw, bh)
  text(c, 'metric', [para(s.value)], rx + 60, by + 60, rw - 120, bh * 0.56 - 60, 200, { color: onBg(c, f), align: 'center', valign: 'bottom', min: 56, weight: 800 })
  body(c, [para(s.label)], rx + 80, by + bh * 0.6, rw - 160, bh * 0.4 - 50, { color: onBg(c, f), size: 26, align: 'center' })
  ctxRows(c.M, lw, y0 + 60, c.bottom - y0 - 60)
}

/** "Label: what it means" points become a bold label and its text side by side; other points stay plain lines. */
const labelled = (b: string) => { const m = b.match(/^([^:]{2,40}):\s+(.+)$/); return m ? { label: m[1]!, text: m[2]! } : { label: '', text: b } }

/** The definition: the heading top left, a black-and-white picture cut into the bottom-left corner, the points at the bottom right as bold labels beside their text. */
function splitAshc(c: Ctx, s: C<'split-image-text'>) {
  const y0 = head(c, s.title, inner(c) * 0.56)
  const pw = Math.round(c.W * 0.42)
  const py = Math.max(y0 + 50, Math.round(c.H * 0.34))
  contentImage(c, s, 0, py, pw, c.H - py, 0); mono(c)
  const x = pw + 100, w = c.W - c.M - x
  const items = s.bullets.map(labelled)
  const withLabels = items.some((it) => it.label)
  const lw = withLabels ? Math.min(300, w * 0.34) : 0
  const tw = w - (withLabels ? lw + 36 : 0)
  const gap = 36
  const top = Math.max(y0 + 40, c.H * 0.3)
  const room = c.bottom - top
  const needs = items.map((it) => Math.max(it.label ? textNeed(c, 'heading', [para(it.label)], lw, 30) : 0, textNeed(c, 'body', [it.label ? para(it.text) : para(it.text, 'bullet')], tw, 22)) + 6)
  const total = needs.reduce((a, b) => a + b, 0) + gap * (items.length - 1)
  const k = total > room ? (room - gap * (items.length - 1)) / (total - gap * (items.length - 1)) : 1
  let y = c.bottom - Math.min(room, total)
  items.forEach((it, i) => {
    const h = needs[i]! * k
    if (it.label) sub(c, it.label, x, y, lw, h, { size: 30 })
    body(c, [it.label ? para(it.text) : para(it.text, 'bullet')], x + (withLabels ? lw + 36 : 0), y, tw, h, { size: 22 })
    y += h + gap
  })
}

/** Plain black bars at the left under the heading; at the right two charcoal stat blocks read from the chart's own figures, then the takeaway under a rule. */
function chartAshc(c: Ctx, s: C<'chart'>) {
  const lw = inner(c) * 0.5
  const y0 = head(c, s.title, lw)
  const n = isPie(s) ? s.labels.length : s.series.length
  chartEl(c, s, c.M, y0 + 30, lw, c.bottom - y0 - 30, { colors: inks(c, n), legend: n > 1 ? 'bottom' : 'none' })
  const rx = c.M + lw + 100, rw = c.W - c.M - rx
  // the two figures: the latest and the change for a time series; the first and last item otherwise; the two largest slices of a pie
  const v = s.series[0]?.values ?? []
  const st = seriesStats(s)
  const lastI = Math.min(v.length, s.labels.length) - 1
  let stats: [string, string][] = []
  if (isPie(s)) stats = v.map((x, i) => [withUnit(fmt(x), s.unit), s.labels[i] ?? ''] as [string, string]).map((p, i) => ({ p, x: v[i]! })).sort((a, b) => b.x - a.x).slice(0, 2).map((o) => o.p)
  else if (lastI >= 1 && timeLike(s) && st.last !== undefined && st.change !== undefined) stats = [[withUnit(fmt(v[lastI]!), s.unit), s.labels[lastI]!], [`${st.change >= 0 ? '+' : '−'}${fmt(Math.abs(st.change))}%`, `${s.labels[0]} → ${s.labels[lastI]}`]]
  else if (lastI >= 1) stats = [[withUnit(fmt(v[0]!), s.unit), s.labels[0]!], [withUnit(fmt(v[lastI]!), s.unit), s.labels[lastI]!]]
  const gap = 30
  const bw = (rw - gap) / 2, bh = 250
  stats.forEach(([val, lab], i) => {
    const bx = rx + i * (bw + gap)
    const f = slab(c, bx, c.M, bw, bh)
    text(c, 'metric', [para(val)], bx + 24, c.M + 26, bw - 48, 120, 76, { color: onBg(c, f), align: 'center', valign: 'middle', min: 30, weight: 800 })
    body(c, [para(lab)], bx + 24, c.M + 150, bw - 48, bh - 170, { color: onBg(c, f), size: 20, align: 'center' })
  })
  const ty = stats.length ? c.M + bh + 70 : y0 + 30
  shape(c, ink(c), rx, ty, 90, 8, { animate: 'accent' })
  text(c, 'heading', [para(s.takeaway)], rx, ty + 40, rw, c.bottom - ty - 40, 34, { weight: 700, uppercase: false, tracking: 0, min: 18, valign: 'top' })
}

/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit in `room`; the renderer grows a row with its text, so `h` is the real height */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 34) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 2 ? 1.4 : 1.2) : 1))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 22, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** A plain grid: a solid charcoal header row with white text, thin dark rules, cells centred (ticks and crosses sit in the middle; columns of long words read from the left). */
function tableAshc(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title)
  const room = c.bottom - y0 - 40
  const f = tableFit(c, s, room, inner(c))
  const y = y0 + 40 + Math.round((room - f.h) * 0.55)
  const hf = block(c)
  const longCol = s.header.map((_, col) => s.rows.some((r) => (r[col] ?? '').length > 26))
  const aligns: { row: number; column: number; h: 'left' | 'center' }[] = []
  for (let row = -1; row < s.rows.length; row++) for (let col = 0; col < s.header.length; col++) aligns.push({ row, column: col, h: longCol[col] ? 'left' : 'center' })
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: hf, headerColor: onBg(c, hf), rowFill: 'none', altRowFill: 'none', textColor: inkOn(c, c.bodyBg, 7), borderColor: rule(c), aligns, animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** a cell of the grids: solid charcoal with white words, or the off-white with dark words and a thin dark edge; its name lower-case and larger, its points below */
function cell(c: Ctx, x: number, y: number, w: number, h: number, dark: boolean, name: string, points: string[]) {
  const f = dark ? block(c) : paper(c)
  shape(c, f, x, y, w, h, dark ? { animate: 'card' } : { stroke: rule(c), strokeWidth: 2, animate: 'card' })
  const fg = dark ? onBg(c, f) : inkOn(c, f, 7)
  const pad = 34
  text(c, 'heading', [para(name.toLowerCase())], x + pad, y + 22, w - 2 * pad, 62, 34, { color: fg, weight: 600, uppercase: false, tracking: -1, min: 20, animate: false, valign: 'middle' })
  if (points.length) body(c, points.map((p) => para(p, points.length > 1 ? 'bullet' : undefined)), x + pad, y + 92, w - 2 * pad, h - 92 - 20, { color: fg, size: 20, byParagraph: true })
}

/** The four lists in one ruled grid: the inside of the business (strengths, weaknesses) in solid charcoal across the top, the outside (opportunities, threats) in off-white below. */
function swotAshc(c: Ctx, s: C<'swot'>) {
  const y0 = head(c, s.title)
  const names = { strengths: s.labels?.strengths ?? 'Strengths', weaknesses: s.labels?.weaknesses ?? 'Weaknesses', opportunities: s.labels?.opportunities ?? 'Opportunities', threats: s.labels?.threats ?? 'Threats' }
  const y = y0 + 30
  const w = inner(c) / 2, h = (c.bottom - y) / 2
  cell(c, c.M, y, w, h, true, names.strengths, s.strengths)
  cell(c, c.M + w, y, w, h, true, names.weaknesses, s.weaknesses)
  cell(c, c.M, y + h, w, h, false, names.opportunities, s.opportunities)
  cell(c, c.M + w, y + h, w, h, false, names.threats, s.threats)
  shape(c, onBg(c, block(c)), c.M + w - 1, y + 24, 2, h - 48, { decorative: true, opacity: 0.35 })
}

/** A strategy grid: a charcoal band across the top naming the x axis (an arrow to the right), a charcoal band down the left naming the y axis (an arrow up), the corner left empty; the four cells off-white. */
function matrixAshc(c: Ctx, s: C<'matrix'>) {
  const y0 = head(c, s.title)
  const top = y0 + 30
  const band = 96
  const bx = s.yLabel ? band : 0, by = s.xLabel ? band : 0
  const gx = c.M + bx, gy = top + by
  const w = (c.W - c.M - gx) / 2, h = (c.bottom - gy) / 2
  if (s.xLabel) {
    const f = slab(c, gx, top, w * 2, band)
    text(c, 'heading', [para(s.xLabel.toLowerCase())], gx + 34, top, w * 2 - 140, band, 34, { color: onBg(c, f), weight: 600, uppercase: false, tracking: -1, min: 18, valign: 'middle', animate: false })
    shape(c, onBg(c, f), gx + w * 2 - 90, top + band / 2 - 2, 50, 4, { decorative: true })
    shape(c, onBg(c, f), gx + w * 2 - 52, top + band / 2 - 12, 20, 24, { shape: 'triangle', rotation: 90, decorative: true })
  }
  if (s.yLabel) {
    const f = slab(c, c.M, gy, band, h * 2)
    text(c, 'heading', [para(s.yLabel.toLowerCase())], c.M + band / 2 - (h * 2 - 140) / 2, gy + h + 50 - band / 2, h * 2 - 140, band, 34, { color: onBg(c, f), weight: 600, uppercase: false, tracking: -1, min: 18, valign: 'middle', align: 'left', rotation: -90, animate: false })
    shape(c, onBg(c, f), c.M + band / 2 - 2, gy + 40, 4, 50, { decorative: true })
    shape(c, onBg(c, f), c.M + band / 2 - 12, gy + 32, 24, 20, { shape: 'triangle', decorative: true })
  }
  s.quadrants.forEach((q, i) => {
    const col = i % 2, row = Math.floor(i / 2)
    cell(c, gx + col * w, gy + row * h, w, h, !s.xLabel && !s.yLabel && row === 0, q.heading, q.bullets)
  })
}

/**
 * Figures as charcoal blocks. Up to three: a row of stat blocks low on the slide, what each measures written under its block (the success criteria).
 * Four: full-width bars stacked down the right, the figure large at the left of each bar and its name beside it (the revenue streams).
 */
function metricsAshc(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length
  if (n >= 4) {
    const lw = inner(c) * 0.36
    head(c, s.title, lw)
    const rx = c.M + lw + 80, rw = c.W - c.M - rx
    const gap = 24
    const bh = Math.min(190, (c.bottom - c.M - gap * (n - 1)) / n)
    const top = c.M + Math.max(0, (c.bottom - c.M - (bh * n + gap * (n - 1))) * 0.5)
    s.metrics.forEach((m, i) => {
      const y = top + i * (bh + gap)
      const f = slab(c, rx, y, rw, bh)
      const fg = onBg(c, f)
      const vw = rw * 0.34
      text(c, 'metric', [para(m.value)], rx + 30, y + 10, vw - 40, bh - 20, 84, { color: fg, align: 'center', valign: 'middle', min: 30, weight: 800 })
      shape(c, fg, rx + vw, y + bh * 0.24, 2, bh * 0.52, { decorative: true, opacity: 0.4 })
      const lx = rx + vw + 40, lw2 = rw - vw - 70
      if (m.detail) {
        body(c, [para(m.label)], lx, y + 14, lw2, bh * 0.5 - 14, { color: fg, size: 26, valign: 'bottom' })
        body(c, [para(m.detail)], lx, y + bh * 0.5 + 6, lw2, bh * 0.5 - 18, { color: fg, size: 18 })
      } else body(c, [para(m.label)], lx, y + 10, lw2, bh - 20, { color: fg, size: 26, valign: 'middle' })
    })
    return
  }
  const y0 = head(c, s.title)
  const gap = 64
  const bw = (inner(c) - gap * (n - 1)) / n
  const bh = 190
  const tw = bw
  const needs = s.metrics.map((m) => textNeed(c, 'body', [para(m.label)], tw, 22) + (m.detail ? textNeed(c, 'body', [para(m.detail)], tw, 18) + 16 : 0))
  const capH = Math.min(c.bottom - y0 - 80 - bh - 30, Math.max(...needs) + 10)
  const by = Math.max(y0 + 80, c.bottom - capH - 30 - bh - Math.round((c.bottom - y0 - 80 - bh - 30 - capH) * 0.4))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (bw + gap)
    const f = slab(c, x, by, bw, bh)
    text(c, 'metric', [para(m.value)], x + 30, by + 20, bw - 60, bh - 40, 104, { color: onBg(c, f), align: 'center', valign: 'middle', min: 36, weight: 800 })
    const ly = by + bh + 30, room = c.bottom - ly
    const lh = m.detail ? Math.min(room * 0.55, textNeed(c, 'body', [para(m.label)], tw, 22) + 6) : room
    body(c, [para(m.label)], x, ly, tw, lh, { size: 22 })
    if (m.detail) body(c, [para(m.detail)], x, ly + lh + 10, tw, room - lh - 10, { size: 18, color: 'textSecondary' })
  })
}

/** Phases down one vertical line at the right half: a filled dot for each, an arrow at the foot; the phase name in heavy capitals, its note below; the heading at the left with a ruler of phase numbers. */
function timelineAshc(c: Ctx, s: C<'timeline'>) {
  const lw = inner(c) * 0.4
  head(c, s.title, lw)
  const lx = Math.round(c.M + lw + 120)
  const n = s.steps.length
  const top = c.M + 10, end = c.bottom - 30
  const rh = (end - top - 20) / n
  const lineEnd = c.bottom
  shape(c, ink(c), lx - 2, top + 18, 4, lineEnd - top - 18 - 14, { animate: 'accent' })
  shape(c, ink(c), lx - 13, lineEnd - 22, 26, 22, { shape: 'triangle', rotation: 180, decorative: true })
  const tx = lx + 50, tw = c.W - c.M - tx
  s.steps.forEach((st, i) => {
    const y = top + i * rh
    shape(c, ink(c), lx - 14, y + 4, 28, 28, { shape: 'ellipse', animate: 'card' })
    text(c, 'caption', [para(n2(i))], lx - 130, y - 2, 90, 40, 18, { color: 'textSecondary', align: 'right', valign: 'middle', min: 14, animate: false })
    const lh = Math.min(64, rh * 0.42)
    text(c, 'heading', [para(st.label)], tx, y - 8, tw, lh, 34, { weight: 900, uppercase: true, tracking: 0, min: 18, valign: 'top', animate: false })
    body(c, [para(st.detail)], tx, y - 8 + lh + 4, tw, rh - lh - 20, { size: 20 })
  })
}

export const STRATEGY: R5Set = {
  variants: {
    'big-number': { 'ashc-block': { draw: bigNumberAshc, own: true, fits: W.fits } },
    'split-image-text': { 'ashc-define': { draw: splitAshc, fits: W.fits } },
    chart: { 'ashc-bars': { draw: chartAshc, fits: W.fits } },
    table: { 'ashc-ledger': { draw: tableAshc, fits: W.fits } },
    swot: { 'ashc-swot': { draw: swotAshc, fits: W.fits } },
    matrix: { 'ashc-tows': { draw: matrixAshc, fits: W.fits } },
    metrics: { 'ashc-criteria': { draw: metricsAshc, fits: W.fits } },
    timeline: { 'ashc-phases': { draw: timelineAshc, fits: W.fits } },
  },
  covers: { 'ashc-cover': { draw: coverAshc, fits: W.fits } },
}
