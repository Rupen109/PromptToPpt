import { chartPalette, type SlideContent } from '@prompttoppt/validation'
import { animationFor, card, cardBgHex } from '../primitives'
import { cardText } from '../content'
import { textWidth } from '../../text-metrics'
import { fitTable, type TableFit } from '../table-fit'
import { accentOn, contrastRatio as contrast, fmt, hairline, header, inkOn, inner, k, kick, mix, n2, onBg, para, shape, solid, stepFill, strong, strong2, text, textNeed, tint, withUnit, type Ctx } from './kit'
import type { PoolSet } from './kit'

/**
 * Pool group "data" (docs/TEMPLATE_REDESIGN_PLAN.md "Round 8"): shared compositions for chart, table, data, big-number, funnel, matrix, swot.
 * Drawn by many templates, so every colour comes from the template, every box is a template card, and every text box on a fill takes its readable ink.
 */
type C<L extends SlideContent['layout']> = Extract<SlideContent, { layout: L }>

// ── shared helpers ───────────────────────────────────────────────────────────

const wide = (c: Ctx) => c.W >= c.H * 1.6
/** 16:9 and 4:3 (not the square or the tall slide) */
const land = (c: Ctx) => c.W >= c.H * 1.2
/** the lowest y header() can return (the tallest header style), for `fits` checks that must not draw */
const headTop = (c: Ctx) => c.M + 210
/** a body colour that reads on the slide */
const body = (c: Ctx) => inkOn(c, c.bodyBg)
const rule = (c: Ctx, x: number, y: number, w: number, h = 2, color = hairline(c)) => shape(c, color, x, y, w, h)
/** a narrow column title's height, measured in the template's face and in a wide fallback face, whichever needs more (a condensed display face that has not loaded falls back to a wide one and wraps to more lines) */
const titleNeed = (c: Ctx, t: string, w: number, size: number) =>
  Math.max(textNeed(c, 'title', [para(t)], w, size), textNeed({ ...c, theme: { ...c.theme, fonts: { ...c.theme.fonts, heading: 'Inter' } } }, 'title', [para(t)], w, size)) * 1.05 + 6

/** a chart element with the template's own entrance (and any of the chart's display options) */
type ChartBits = { chartType: C<'chart'>['chartType']; labels: string[]; series: { name: string; values: number[] }[]; unit?: string | undefined }
type ChartExtra = { legend?: 'none' | 'bottom' | 'right'; dataLabels?: boolean; highlight?: string[]; colors?: string[]; horizontal?: boolean; stack?: 'stacked' | 'percent'; threeD?: boolean; datasetId?: string | undefined }
function chartAt(c: Ctx, s: ChartBits, x: number, y: number, w: number, h: number, o: ChartExtra = {}) {
  const anim = animationFor(c, 'image')
  const { datasetId, ...rest } = o
  c.els.push({ type: 'chart', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), ...rest, ...(datasetId ? { datasetId } : {}), ...(anim ? { animation: anim } : {}) } as never)
}
/** the deck's chart colours on this slide (what the renderer gives series i) */
const seriesColor = (c: Ctx, i: number) => { const p = chartPalette(k(c), [c.bodyBg]); return p[i % p.length]! }

/** a table element with its own text size and column shares */
type TableLook = { headerFill?: string; headerColor?: string; rowFill?: string; altRowFill?: string; textColor?: string; borderColor?: string; highlights?: { row: number; column: number; fill: string }[]; datasetId?: string | undefined }
function tableAt(c: Ctx, head: string[], rows: string[][], x: number, y: number, w: number, fit: TableFit, o: TableLook = {}) {
  const anim = animationFor(c, 'card')
  const { datasetId, ...rest } = o
  c.els.push({ type: 'table', id: c.id(), x, y, width: w, height: fit.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: head, rows: rows.map((r) => head.map((_, i) => r[i] ?? '')), fontSize: fit.f, columnWidths: fit.shares, ...rest, ...(datasetId ? { datasetId } : {}), ...(anim ? { animation: anim } : {}) } as never)
}
const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
/** the shared table measure (layout/table-fit.ts), in this file's argument order */
const tableFit = (c: Ctx, head: string[], rows: string[][], width: number, room: number, max = 40, min = 18, own?: number[]): TableFit => fitTable(c, head, rows, width, room, { max, min, exact: own })

/** what a chart's own figures say (never invented): for a trend the first and the latest point and the change; otherwise the highest and the lowest item */
const isPie = (s: ChartBits) => s.chartType === 'pie' || s.chartType === 'doughnut'
const timeLike = (labels: string[]) => /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Day|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((labels[0] ?? '').trim())
const isTrend = (s: ChartBits) => !isPie(s) && (s.chartType === 'line' || s.chartType === 'area' || timeLike(s.labels))
type Point = { label: string; v: number }
function ends(s: ChartBits): { from: Point; to: Point; trend: boolean } | undefined {
  const v = s.series[0]?.values ?? []
  const pts = v.map((x, i) => ({ label: s.labels[i] ?? '', v: x })).filter((p) => Number.isFinite(p.v))
  if (pts.length < 2) return undefined
  if (isTrend(s)) return { from: pts[0]!, to: pts[pts.length - 1]!, trend: true }
  const lo = pts.reduce((a, b) => (b.v < a.v ? b : a)), hi = pts.reduce((a, b) => (b.v > a.v ? b : a))
  return lo.v === hi.v ? undefined : { from: lo, to: hi, trend: false }
}
const u = (s: ChartBits, v: number) => withUnit(fmt(v), s.unit)
/** the step between two points: a percentage for a trend, a multiple for a spread (both from the figures) */
function step(e: { from: Point; to: Point; trend: boolean }): string | undefined {
  if (e.trend) {
    if (e.from.v === 0) return undefined
    const p = ((e.to.v - e.from.v) / Math.abs(e.from.v)) * 100
    return `${p >= 0 ? '+' : '−'}${fmt(Math.abs(Math.round(p)))}%`
  }
  return e.from.v > 0 ? `×${fmt(Math.round((e.to.v / e.from.v) * 10) / 10)}` : undefined
}
/** the item(s) with the largest figure of a one-series bar chart (drawn in the chart's second colour) */
function peak(s: ChartBits): string[] | undefined {
  if (s.chartType !== 'bar' || s.series.length !== 1) return undefined
  const v = s.series[0]!.values
  const top = Math.max(...v)
  const names = s.labels.filter((_, i) => v[i] === top)
  return names.length && names.length < s.labels.length ? names : undefined
}

// ═════════════════════════════ CHART ═════════════════════════════

/** A figure in a report: the chart on top across the page, a heavy rule, then the caption: the title at the left, the takeaway beside it. */
function chartCaption(c: Ctx, s: C<'chart'>) {
  const lw = Math.round(inner(c) * 0.44), gap = 56, rw = inner(c) - lw - gap
  const tNeed = textNeed(c, 'title', [para(s.title)], lw, 48)
  const bNeed = textNeed(c, 'body', [para(s.takeaway)], rw, 24)
  const capH = Math.round(Math.max(120, Math.min(290, Math.max(tNeed, bNeed) + 8)))
  const ry = c.bottom - capH - 30
  chartAt(c, s, c.M, c.M, inner(c), ry - 28 - c.M)
  rule(c, c.M, ry, inner(c), 6, mix(k(c).textPrimary, c.bodyBg, 0.15))
  text(c, 'title', [para(s.title)], c.M, ry + 26, lw, capH, 48, { min: 30, valign: 'top' })
  text(c, 'body', [para(s.takeaway)], c.M + lw + gap, ry + 30, rw, capH - 4, 24, { min: 18, color: 'textSecondary', animate: 'body' })
}

/** Symmetric: the title centred, a short rule, the takeaway centred in italics under it, the chart centred below. */
function chartCentered(c: Ctx, s: C<'chart'>) {
  const tw = Math.round(inner(c) * 0.86), tx = c.M + (inner(c) - tw) / 2
  const th = Math.round(Math.min(170, textNeed(c, 'title', [para(s.title)], tw, 56) + 8))
  text(c, 'title', [para(s.title)], tx, c.M, tw, th, 56, { min: 34, align: 'center', valign: 'bottom' })
  let y = c.M + th + 20
  shape(c, strong(c), c.W / 2 - 50, y, 100, 6, { radius: 3, animate: 'accent' })
  y += 30
  const bw = Math.round(inner(c) * (land(c) ? 0.7 : 0.9)), bx = c.M + (inner(c) - bw) / 2
  const bh = Math.round(Math.min(c.H * 0.16, textNeed(c, 'body', [{ runs: [{ text: s.takeaway, italic: true }] }], bw, 22) + 6))
  text(c, 'body', [{ runs: [{ text: s.takeaway, italic: true }] }], bx, y, bw, bh, 22, { min: 18, align: 'center', color: 'textSecondary', animate: 'body' })
  y += bh + 28
  // a pie draws at the left of its box with the key beside it: the box is kept about as wide as they need, so the pair sits in the middle
  const cw = Math.round(Math.min(inner(c) * 0.9, isPie(s) ? (c.bottom - y) * 2 : Infinity))
  chartAt(c, s, c.M + (inner(c) - cw) / 2, y, cw, c.bottom - y)
}

/** The chart with its figures under it as a real table (one row per series), the takeaway in a card at the side (under the title on a narrower slide). */
function dtPlan(c: Ctx, s: C<'chart'>, y: number) {
  const side = wide(c)
  const cw = side ? Math.round(inner(c) * 0.68) : inner(c)
  const head = [s.unit ?? '', ...s.labels]
  const rows = s.series.map((se) => [se.name, ...s.labels.map((_, i) => (se.values[i] === undefined ? '' : fmt(se.values[i]!)))])
  const room = Math.round((c.bottom - y) * 0.42)
  return { side, cw, head, rows, fit: tableFit(c, head, rows, cw, room, 30, 16) }
}
const dtFits = (c: Ctx, s: C<'chart'>) => land(c) && s.labels.length <= 7 && dtPlan(c, s, headTop(c) + (wide(c) ? 0 : 130)).fit.fits
function chartDatatable(c: Ctx, s: C<'chart'>) {
  let y = header(c, s.title)
  if (!wide(c)) {
    const h = Math.min(110, textNeed(c, 'body', [para(s.takeaway)], inner(c), 22) + 6)
    shape(c, strong(c), c.M, y, 8, h, { radius: 4, animate: 'accent' })
    text(c, 'body', [para(s.takeaway)], c.M + 28, y, inner(c) - 28, h, 22, { min: 18, valign: 'middle' })
    y += h + 24
  }
  const p = dtPlan(c, s, y)
  const ty = c.bottom - p.fit.h
  chartAt(c, s, c.M, y, p.cw, ty - 24 - y, { legend: s.series.length > 1 ? 'right' : 'none' })
  tableAt(c, p.head, p.rows, c.M, ty, p.cw, p.fit, { headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: 'none', textColor: body(c), borderColor: hairline(c) })
  if (p.side) {
    const x = c.M + p.cw + 44, w = c.W - c.M - x, h = c.bottom - y
    const pad = card(c, x, y, w, h, { tone: 'accent' })
    shape(c, strong(c), x + pad, y + pad + 4, 56, 6, { radius: 3 })
    text(c, 'body', [para(s.takeaway)], x + pad, y + pad + 34, w - 2 * pad, h - 2 * pad - 50, 30, { min: 20, color: cardText(c, 'accent'), valign: 'middle', animate: 'body' })
  }
}

/** The chart across the page above a dock of cards: the takeaway first (twice as wide), then each series' latest (or largest) figure in its own colour, or, for one series, what its figures say. */
type DockItem = { name: string; value: string; sub: string; color?: string }
function dockItems(c: Ctx, s: C<'chart'>): DockItem[] {
  const trend = isTrend(s)
  if (s.series.length >= 2 && !isPie(s)) {
    return s.series.slice(0, 4).map((se, i) => {
      const pts = se.values.map((v, j) => ({ v, label: s.labels[j] ?? '' }))
      const pick = trend ? pts[pts.length - 1] : pts.reduce((a, b) => (b.v > a.v ? b : a), pts[0]!)
      return { name: se.name, value: pick ? u(s, pick.v) : '–', sub: pick?.label ?? '', color: seriesColor(c, i) }
    })
  }
  const e = ends(s)
  if (!e) return []
  if (!e.trend) return [e.to, e.from].map((p) => ({ name: p.label, value: u(s, p.v), sub: s.series[0]?.name ?? '' }))
  const d = step(e)
  return [
    { name: e.from.label, value: u(s, e.from.v), sub: s.series[0]?.name ?? '' },
    { name: e.to.label, value: u(s, e.to.v), sub: s.series[0]?.name ?? '' },
    ...(d ? [{ name: `${e.from.label} → ${e.to.label}`, value: d, sub: '' }] : []),
  ]
}
const dockFits = (c: Ctx, s: C<'chart'>) => land(c) && dockItems(c, s).length + 2 <= (wide(c) ? 6 : 5)
function chartDock(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const items = dockItems(c, s)
  const gap = 24, cols = items.length + 2
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const dh = Math.min(236, Math.round((c.bottom - y) * 0.38))
  const dy = c.bottom - dh
  chartAt(c, s, c.M, y, inner(c), dy - 28 - y, { legend: items.some((i) => i.color) ? 'none' : undefined } as ChartExtra)
  // the takeaway, on the accent
  const tw = cw * 2 + gap
  const fill = solid(k(c).accent)
  shape(c, fill, c.M, dy, tw, dh, { radius: c.theme.radius, animate: 'card' })
  text(c, 'body', [para(s.takeaway)], c.M + 32, dy + 24, tw - 64, dh - 48, 22, { min: 18, color: inkOn(c, fill), valign: 'middle' })
  items.forEach((it, i) => {
    const x = c.M + tw + gap + i * (cw + gap)
    const pad = Math.min(28, card(c, x, dy, cw, dh))
    const fg = cardText(c)
    const iw = cw - 2 * pad
    // the series' colour as a short bar (the chart's own key), the name under it, the figure, then where it was read
    shape(c, it.color ?? strong(c), x + pad, dy + pad - 2, 48, 8, { radius: 4 })
    const nh = Math.min(84, textNeed(c, 'caption', [para(it.name)], iw, 16) + 4)
    text(c, 'caption', [para(it.name)], x + pad, dy + pad + 16, iw, nh, 16, { color: fg, min: 14, weight: 700, animate: false })
    const sh = it.sub ? Math.min(56, textNeed(c, 'caption', [para(it.sub)], iw, 14) + 2) : 0
    const my = dy + pad + 16 + nh, mh = dh - (my - dy) - sh - 14
    text(c, 'metric', [para(it.value)], x + pad, my, iw, mh, 52, { color: accentOn(c, cardBgHex(c)), min: 22, valign: 'middle' })
    if (it.sub) text(c, 'caption', [para(it.sub)], x + pad, dy + dh - sh - 12, iw, sh, 14, { color: fg, min: 14, animate: false })
  })
}

/** A bookmark ribbon of the brand colour hangs from the top edge at the right with the takeaway; the title beside it; the chart across the page, its highest bar picked out. */
/** the ribbon's width: as wide as it can be while the title still fits beside it at the header's smallest size (0 = it cannot) */
const ribbonW = (c: Ctx, s: C<'chart'>) => [wide(c) ? 0.38 : 0.36, 0.32, 0.28].map((f) => Math.round(inner(c) * f)).find((rw) => textNeed(c, 'title', [para(s.title)], inner(c) - rw - 48 - 60, 34) <= 136) ?? 0
function chartRibbon(c: Ctx, s: C<'chart'>) {
  const rw = ribbonW(c, s)
  const rx = c.W - c.M - rw
  const y0 = header(c, s.title, { width: inner(c) - rw - 48 })
  const tw = rw - 72
  const need = textNeed(c, 'body', [para(s.takeaway)], tw, 26)
  const tTop = Math.round(c.M * 0.7)
  const notch = 46
  const rh = Math.round(Math.max(y0 - 10, Math.min(c.H * 0.5, tTop + need + 28 + notch)))
  const fill = solid(k(c).primary)
  shape(c, fill, rx, 0, rw, rh, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0.5, 1 - notch / rh], [0, 1]], animate: 'card' })
  text(c, 'body', [para(s.takeaway)], rx + 36, tTop, tw, rh - tTop - notch - 18, 26, { min: 18, color: onBg(c, fill), valign: 'bottom', animate: 'body' })
  const y = Math.max(y0, rh + 24)
  const hi = peak(s)
  chartAt(c, s, c.M, y, inner(c), c.bottom - y, hi ? { highlight: hi } : {})
}

/** From → to: the first and the latest figure (or the lowest and the highest item) at either end of a solid arrow carrying the change; the chart under it; the takeaway at the foot. */
function chartFromTo(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const e = ends(s)!
  const d = step(e)
  const sh = Math.min(170, Math.round((c.bottom - y) * 0.27))
  const bw = Math.round(inner(c) * 0.27)
  const end = (p: Point, x: number, align: 'left' | 'right') => {
    const lh = Math.min(64, textNeed(c, 'caption', [para(p.label)], bw, 18) + 2)
    text(c, 'caption', [para(p.label)], x, y, bw, lh, 18, { color: strong(c), min: 15, weight: 700, align, animate: false })
    text(c, 'metric', [para(u(s, p.v))], x, y + lh + 4, bw, sh - lh - 4, 80, { min: 28, align, valign: 'middle', color: body(c) })
  }
  end(e.from, c.M, 'left')
  end(e.to, c.W - c.M - bw, 'right')
  const ax = c.M + bw + 32, aw = inner(c) - 2 * bw - 64
  const fill = solid(k(c).primary)
  shape(c, fill, ax, y + 14, aw, sh - 20, { shape: 'polygon', points: [[0, 0.22], [0.86, 0.22], [0.86, 0], [1, 0.5], [0.86, 1], [0.86, 0.78], [0, 0.78]], animate: 'accent' })
  if (d) text(c, 'metric', [para(d)], ax + 24, y + 14 + (sh - 20) * 0.22, aw * 0.86 - 48, (sh - 20) * 0.56, 44, { min: 20, align: 'center', valign: 'middle', color: onBg(c, fill), animate: false })
  const bh = Math.min(110, textNeed(c, 'body', [para(s.takeaway)], inner(c) - 28, 22) + 6)
  const cy = y + sh + 28
  chartAt(c, s, c.M, cy, inner(c), c.bottom - bh - 24 - cy)
  shape(c, strong(c), c.M, c.bottom - bh, 8, bh, { radius: 4 })
  text(c, 'body', [para(s.takeaway)], c.M + 28, c.bottom - bh, inner(c) - 28, bh, 22, { min: 18, valign: 'middle', color: 'textSecondary', animate: 'body' })
}
const fromToFits = (c: Ctx, s: C<'chart'>) => land(c) && !!ends(s)

// ═════════════════════════════ TABLE ═════════════════════════════

/** an open look: no fills, the header in a strong colour, hairlines between the rows */
const openLook = (c: Ctx): TableLook => ({ headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: 'none', textColor: body(c), borderColor: hairline(c) })
const numCell = (v: string) => { const n = Number.parseFloat(v.replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? n : NaN }
/** the columns made of figures (two or more numbers, not a column of years) and the row holding the largest figure of each */
function standouts(s: C<'table'>): { column: number; row: number }[] {
  const out: { column: number; row: number }[] = []
  for (let col = 1; col < s.header.length; col++) {
    const vals = s.rows.map((r) => numCell(r[col] ?? ''))
    if (vals.filter(Number.isFinite).length < 2 || s.rows.every((r) => /^(19|20)\d\d$/.test((r[col] ?? '').trim()))) continue
    const best = vals.reduce((bi, v, i) => (Number.isFinite(v) && (bi < 0 || v > vals[bi]!) ? i : bi), -1)
    if (best >= 0) out.push({ column: col, row: best })
  }
  return out
}

/** A field of the brand colour across the top carries the title; the table on a sheet that straddles the field's lower edge. */
function tableOverlap(c: Ctx, s: C<'table'>) {
  const fill = solid(k(c).primary), fg = onBg(c, fill)
  const th = Math.round(Math.min(160, textNeed(c, 'title', [para(s.title)], inner(c), 56) + 6))
  const ty = Math.round(c.M * 0.75)
  const top = ty + th + 40, pad = 32
  const f = tableFit(c, s.header, s.rows, inner(c) - 2 * pad, c.bottom - top - 2 * pad, 40, 14)
  const sh = f.h + 2 * pad
  shape(c, fill, 0, 0, c.W, top + Math.min(150, sh * 0.5), { animate: false })
  text(c, 'title', [para(s.title)], c.M, ty, inner(c), th, 56, { color: fg, min: 34, valign: 'bottom' })
  const sheet = k(c).surface
  shape(c, k(c).textPrimary, c.M + 12, top + 14, inner(c), sh, { radius: c.theme.radius, opacity: 0.12 })
  shape(c, sheet, c.M, top, inner(c), sh, { radius: c.theme.radius, stroke: mix(k(c).textPrimary, sheet, 0.85), strokeWidth: 2, animate: 'card' })
  const alt = mix(k(c).primary, sheet, 0.93)
  tableAt(c, s.header, s.rows, c.M + pad, top + pad, inner(c) - 2 * pad, f, { headerFill: 'none', headerColor: accentOn(c, sheet), rowFill: sheet, altRowFill: alt, textColor: inkOn(c, alt), borderColor: mix(k(c).textPrimary, sheet, 0.88) })
}

/** A band of the brand colour down the left edge carries the title, turned to read upwards; the table fills the page beside it. */
/** the band's length (it stops above a footer that shows the deck's name at the left, which would sit on it) and the title's run along it */
const spineLen = (c: Ctx) => { const bh = c.style.footer === 'brand' ? c.bottom : c.H; return { bh, len: bh - Math.round(c.M * 1.6) } }
function spineW(c: Ctx, s: C<'table'>) {
  return Math.round(Math.max(200, Math.min(320, textNeed(c, 'title', [para(s.title)], spineLen(c).len, 56) + 96)))
}
function tableSpine(c: Ctx, s: C<'table'>) {
  const sw = spineW(c, s)
  const fill = solid(k(c).primary)
  const { bh, len } = spineLen(c)
  shape(c, fill, 0, 0, sw, bh, { animate: 'card' })
  const th = sw - 84
  text(c, 'title', [para(s.title)], sw / 2 - len / 2, bh / 2 - th / 2, len, th, 56, { color: onBg(c, fill), min: 32, valign: 'middle', rotation: -90 })
  const x = sw + 64, w = c.W - c.M - x
  const f = tableFit(c, s.header, s.rows, w, c.bottom - c.M, 40, 14)
  const y = c.M + Math.round((c.bottom - c.M - f.h) * 0.35)
  tableAt(c, s.header, s.rows, x, y, w, f, { ...openLook(c), headerColor: strong(c) })
  rule(c, x, y - 18, w, 6, strong(c))
}

/** The table's columns stand on pillars: every other column on a tinted pillar running from above the header to below the last row; no row lines. */
function tablePillars(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const f = tableFit(c, s.header, s.rows, inner(c), c.bottom - y - 56, 40, 14)
  const top = y + 28
  const sum = f.shares.reduce((a, b) => a + b, 0)
  const pill = mix(k(c).primary, c.bodyBg, 0.86)
  let x = c.M
  f.shares.forEach((sh, i) => {
    const w = (inner(c) * sh) / sum
    if (i % 2 === 0) shape(c, pill, x + 4, top - 24, w - 8, f.h + 48, { radius: Math.min(24, c.theme.radius + 8), animate: i === 0 ? 'card' : false })
    else shape(c, hairline(c), x + w / 2 - 1, top - 24, 2, 14)
    x += w
  })
  const fg = readable(c, [pill, c.bodyBg])
  tableAt(c, s.header, s.rows, c.M, top, inner(c), f, { headerFill: 'none', headerColor: readable(c, [pill, c.bodyBg], true), rowFill: 'none', altRowFill: 'none', textColor: fg })
}
/** a text colour that reads on every one of the given backgrounds (a strong brand colour first when `brand`) */
function readable(c: Ctx, bgs: string[], brand = false): string {
  const cands = [...(brand ? [k(c).primary, k(c).accent] : []), k(c).textPrimary, '#FFFFFF', '#0B0F1A']
  const worst = (fg: string) => Math.min(...bgs.map((b) => contrast(fg, b)))
  return cands.find((x) => worst(x) >= 4.5) ?? cands.reduce((a, b) => (worst(b) > worst(a) ? b : a))
}

/** The table at the left with the largest figure of each column of figures picked out; at the right those figures as cards (the column, the figure, the row it belongs to). */
function standoutPlan(c: Ctx, s: C<'table'>, y: number) {
  const so = standouts(s).slice(0, 3)
  const side = wide(c)
  const tw = side ? Math.round(inner(c) * 0.68) : inner(c)
  const ch = side ? 0 : 190
  return { so, side, tw, ch, f: tableFit(c, s.header, s.rows, tw, c.bottom - y - (side ? 0 : ch + 32), 36, 14) }
}
const standoutFits = (c: Ctx, s: C<'table'>) => land(c) && standouts(s).length > 0 && standoutPlan(c, s, headTop(c)).f.fits
function tableStandouts(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const p = standoutPlan(c, s, y)
  const lit = tint(c, k(c).accent, 0.72)
  tableAt(c, s.header, s.rows, c.M, y, p.tw, p.f, { ...openLook(c), highlights: p.so.map((o) => ({ ...o, fill: lit })) })
  const n = p.so.length, gap = 24
  const box = (i: number) => (p.side
    ? { x: c.M + p.tw + 48, y: y + i * (Math.min(210, (c.bottom - y - gap * (n - 1)) / n) + gap), w: inner(c) - p.tw - 48, h: Math.min(210, (c.bottom - y - gap * (n - 1)) / n) }
    : { x: c.M + i * ((inner(c) - gap * (n - 1)) / n + gap), y: c.bottom - p.ch, w: (inner(c) - gap * (n - 1)) / n, h: p.ch })
  p.so.forEach((o, i) => {
    const b = box(i)
    const pad = Math.min(30, card(c, b.x, b.y, b.w, b.h, { tone: 'accent' }))
    const fg = cardText(c, 'accent')
    const iw = b.w - 2 * pad
    text(c, 'caption', [para(s.header[o.column] ?? '')], b.x + pad, b.y + pad - 6, iw, 34, 18, { color: accentOn(c, cardBgHex(c, 'accent')), min: 14, weight: 700, uppercase: true, tracking: 2, animate: false })
    text(c, 'metric', [para(s.rows[o.row]?.[o.column] ?? '')], b.x + pad, b.y + pad + 30, iw, b.h - 2 * pad - 30 - 34, 56, { color: fg, min: 24, valign: 'middle' })
    text(c, 'caption', [para(s.rows[o.row]?.[0] ?? '')], b.x + pad, b.y + b.h - pad - 30, iw, 34, 18, { color: fg, min: 14, animate: false })
  })
}

/** Symmetric: the title centred over a short rule, the table centred under it at the width its columns need, every cell centred, the header on the brand colour. */
function tableCentered(c: Ctx, s: C<'table'>) {
  const tw = Math.round(inner(c) * 0.86), tx = c.M + (inner(c) - tw) / 2
  const th = Math.round(Math.min(170, textNeed(c, 'title', [para(s.title)], tw, 56) + 8))
  text(c, 'title', [para(s.title)], tx, c.M, tw, th, 56, { min: 34, align: 'center', valign: 'bottom' })
  const ry = c.M + th + 20
  shape(c, strong(c), c.W / 2 - 50, ry, 100, 6, { radius: 3, animate: 'accent' })
  const w = Math.round(inner(c) * (s.header.length <= 2 ? 0.62 : s.header.length === 3 ? 0.78 : 0.94))
  const top = ry + 44
  const f = tableFit(c, s.header, s.rows, w, c.bottom - top, 40, 14)
  const head = solid(k(c).primary), alt = mix(k(c).primary, c.bodyBg, 0.92)
  const aligns = [-1, ...s.rows.map((_, r) => r)].flatMap((row) => s.header.map((_, column) => ({ row, column, h: 'center' as const })))
  tableAt(c, s.header, s.rows, c.M + (inner(c) - w) / 2, top, w, f, { headerFill: head, headerColor: onBg(c, head), rowFill: 'none', altRowFill: alt, textColor: readable(c, [alt, c.bodyBg]), ...({ aligns } as object) })
}

/** A table in a report: a heavy rule, the table, a hairline, and the title under it as the table's caption; the block sits in the middle of the page. */
function tableCaption(c: Ctx, s: C<'table'>) {
  const capH = Math.round(Math.max(70, Math.min(170, textNeed(c, 'title', [para(s.title)], inner(c), 46) + 6)))
  const room = c.bottom - c.M - capH - 70
  const f = tableFit(c, s.header, s.rows, inner(c), room, 40, 14)
  const block = 6 + 22 + f.h + 26 + capH
  const y0 = c.M + Math.round((c.bottom - c.M - block) * 0.4)
  rule(c, c.M, y0, inner(c), 6, mix(k(c).textPrimary, c.bodyBg, 0.15))
  tableAt(c, s.header, s.rows, c.M, y0 + 28, inner(c), f, openLook(c))
  const cy = y0 + 28 + f.h + 14
  rule(c, c.M, cy, inner(c))
  shape(c, strong(c), c.M, cy + 26, 10, capH - 20, { radius: 5 })
  text(c, 'title', [para(s.title)], c.M + 34, cy + 22, inner(c) - 34, capH, 46, { min: 30, valign: 'top' })
}

/** The title in an open column at the left under a short rule, a hairline down the page, the table at the right with hairlines between the rows. */
const sideLw = (c: Ctx) => Math.round(inner(c) * (wide(c) ? 0.3 : 0.34))
const titleSideFits = (c: Ctx, s: C<'table'>) => land(c) && tableFit(c, s.header, s.rows, inner(c) - sideLw(c) - 80, c.bottom - c.M, 40, 14).fits
function tableTitleSide(c: Ctx, s: C<'table'>) {
  const lw = sideLw(c)
  const th = Math.round(Math.min(c.bottom - c.M - 60, textNeed(c, 'title', [para(s.title)], lw, 54) + 8))
  text(c, 'title', [para(s.title)], c.M, c.M, lw, th, 54, { min: 32, valign: 'top' })
  shape(c, strong(c), c.M, c.M + th + 22, 90, 8, { radius: 4, animate: 'accent' })
  const x = c.M + lw + 80, w = c.W - c.M - x
  const f = tableFit(c, s.header, s.rows, w, c.bottom - c.M, 40, 14)
  rule(c, c.M + lw + 40, c.M, 2, Math.max(f.h, th + 30))
  tableAt(c, s.header, s.rows, x, c.M, w, f, openLook(c))
}

// ═════════════════════════════ DATA (a person's own dataset) ═════════════════════════════

type DataS = C<'data'>
/** the chart of a data slide with every one of the person's choices, tied to its dataset */
function dataChart(c: Ctx, s: DataS, x: number, y: number, w: number, h: number) {
  const ch = s.chart!
  chartAt(c, ch, x, y, w, h, { ...(ch.horizontal ? { horizontal: true } : {}), ...(ch.stack ? { stack: ch.stack } : {}), ...(ch.colors?.length ? { colors: ch.colors } : {}), ...(ch.highlight?.length ? { highlight: ch.highlight } : {}), ...(ch.threeD ? { threeD: true } : {}), datasetId: s.datasetId })
}
const dataRows = (s: DataS) => s.table!.rows.map((r) => s.table!.header.map((_, i) => r[i] ?? ''))
const dataFit = (c: Ctx, s: DataS, w: number, room: number, max = 32) => tableFit(c, s.table!.header, dataRows(s), w, room, max, 14, s.table!.columnWidths)
/** a data slide's table: the header on the brand colour, quiet rows */
function dataTable(c: Ctx, s: DataS, x: number, y: number, w: number, f: TableFit, look?: TableLook) {
  const head = solid(k(c).primary)
  tableAt(c, s.table!.header, dataRows(s), x, y, w, f, look ?? { headerFill: head, headerColor: onBg(c, head), rowFill: 'none', altRowFill: mix(k(c).primary, c.bodyBg, 0.93), textColor: readable(c, [mix(k(c).primary, c.bodyBg, 0.93), c.bodyBg]), borderColor: hairline(c) })
}
/** the chart and the table of a data slide in a region: side by side when the table is narrow and the region wide, else the chart over the table (the table at the height its rows need) */
function dataBody(c: Ctx, s: DataS, x: number, y: number, w: number, h: number, look?: TableLook) {
  if (h < 120) return
  if (s.chart && s.table) {
    if (w >= 1100 && s.table.header.length <= 4) {
      const cw = Math.round(w * 0.56)
      dataChart(c, s, x, y, cw, h)
      dataTable(c, s, x + cw + 40, y, w - cw - 40, dataFit(c, s, w - cw - 40, h), look)
    } else {
      const f = dataFit(c, s, w, Math.round(h * 0.5))
      dataChart(c, s, x, y, w, h - f.h - 24)
      dataTable(c, s, x, y + h - f.h, w, f, look)
    }
  } else if (s.chart) dataChart(c, s, x, y, w, h)
  else if (s.table) dataTable(c, s, x, y, w, dataFit(c, s, w, h, 30), look)
}
/** the intro line under the title (returns the height it took) and the source line at the foot (returns the new foot) */
function dataIntro(c: Ctx, s: DataS, x: number, y: number, w: number, color = 'textSecondary'): number {
  if (!s.intro) return 0
  const h = Math.min(96, textNeed(c, 'body', [para(s.intro)], w, 20) + 4)
  text(c, 'body', [para(s.intro)], x, y, w, h, 20, { min: 18, color, animate: false })
  return h + 20
}
function dataNote(c: Ctx, s: DataS, x: number, w: number, color = 'textSecondary'): number {
  if (!s.note) return c.bottom
  const h = Math.min(90, textNeed(c, 'caption', [para(s.note)], w, 16) + 2)
  text(c, 'caption', [para(s.note)], x, c.bottom - h, w, h, 16, { min: 14, color, animate: false })
  return c.bottom - h - 20
}

/** The figures down a rail at the left (one tall card, hairlines between them); the chart and the table beside it; the intro under the title, the source at the foot. */
function dataRail(c: Ctx, s: DataS) {
  let y = header(c, s.title)
  y += dataIntro(c, s, c.M, y - 6, inner(c))
  const foot = dataNote(c, s, c.M, inner(c))
  const kpis = s.kpis ?? []
  let x = c.M
  if (kpis.length) {
    const rw = Math.round(inner(c) * (wide(c) ? 0.24 : 0.3)), h = foot - y
    const pad = Math.min(30, card(c, c.M, y, rw, h, { tone: 'accent' }))
    const fg = cardText(c, 'accent'), fig = accentOn(c, cardBgHex(c, 'accent'))
    const rh = (h - 2 * pad + 20) / kpis.length
    kpis.forEach((m, i) => {
      const ry = y + pad + i * rh, iw = rw - 2 * pad
      if (i) rule(c, c.M + pad, ry - 12, iw, 2, mix(fg, cardBgHex(c, 'accent'), 0.75))
      const lh = Math.min(rh * 0.4, textNeed(c, 'caption', [para(m.label)], iw, 16) + 2)
      text(c, 'metric', [para(m.value)], c.M + pad, ry, iw, rh - lh - 30, 56, { color: fig, min: 22, valign: 'bottom' })
      text(c, 'caption', [para(m.label)], c.M + pad, ry + rh - lh - 26, iw, lh, 16, { color: fg, min: 14, animate: false })
    })
    x = c.M + rw + 40
  }
  dataBody(c, s, x, y, c.W - c.M - x, foot - y)
}

/** A dashboard: the chart large at the left; at the right the figures as solid tiles two by two, the table under them. */
function dataDashboard(c: Ctx, s: DataS) {
  let y = header(c, s.title)
  y += dataIntro(c, s, c.M, y - 6, inner(c))
  const foot = dataNote(c, s, c.M, inner(c))
  const kpis = s.kpis ?? [], h = foot - y
  const side = !!s.chart && (kpis.length > 0 || !!s.table)
  const cw = side ? Math.round(inner(c) * (s.table ? 0.54 : 0.6)) : 0
  if (s.chart && side) dataChart(c, s, c.M, y, cw, h)
  const x = side ? c.M + cw + 40 : c.M, w = c.W - c.M - x
  let ty = y
  if (kpis.length) {
    const cols = kpis.length === 1 ? 1 : 2, rows = Math.ceil(kpis.length / cols), gap = 18
    const th = Math.min(side && s.table ? 150 : 210, (h * (s.table ? 0.5 : 1) - gap * (rows - 1)) / rows)
    const tw = (w - gap * (cols - 1)) / cols
    kpis.forEach((m, i) => {
      const tx = x + (i % cols) * (tw + gap), yy = y + Math.floor(i / cols) * (th + gap)
      const fill = solid(i % 3 === 0 ? k(c).primary : i % 3 === 1 ? k(c).accent : mix(k(c).primary, k(c).textPrimary, 0.35))
      const fg = onBg(c, fill)
      shape(c, fill, tx, yy, tw, th, { radius: c.theme.radius, animate: 'card' })
      const lh = Math.min(th * 0.42, textNeed(c, 'caption', [para(m.label)], tw - 48, 16) + 2)
      text(c, 'metric', [para(m.value)], tx + 24, yy + 14, tw - 48, th - lh - 34, 52, { color: fg, min: 22, valign: 'middle', animate: false })
      text(c, 'caption', [para(m.label)], tx + 24, yy + th - lh - 16, tw - 48, lh, 16, { color: fg, min: 14, animate: false })
    })
    ty = y + rows * th + (rows - 1) * gap + 28
  }
  if (side) { if (s.table) dataTable(c, s, x, ty, w, dataFit(c, s, w, foot - ty)) }
  else dataBody(c, s, c.M, ty, inner(c), foot - ty)
}

/** A report page: the intro as a lead in italics, the chart and the table, and the figures as a ruled strip across the foot (figure over label, hairlines between), the source under it. */
function dataReport(c: Ctx, s: DataS) {
  let y = header(c, s.title)
  if (s.intro) {
    const h = Math.min(110, textNeed(c, 'body', [{ runs: [{ text: s.intro, italic: true }] }], inner(c) * 0.8, 22) + 4)
    text(c, 'body', [{ runs: [{ text: s.intro, italic: true }] }], c.M, y - 6, inner(c) * 0.8, h, 22, { min: 18, color: 'textSecondary', animate: false })
    y += h + 18
  }
  let foot = dataNote(c, s, c.M, inner(c))
  const kpis = s.kpis ?? []
  if (kpis.length) {
    const sh = 150, n = kpis.length, cw = inner(c) / n
    const top = foot - sh
    rule(c, c.M, top, inner(c), 4, mix(k(c).textPrimary, c.bodyBg, 0.2))
    kpis.forEach((m, i) => {
      const x = c.M + i * cw
      if (i) rule(c, x, top + 22, 2, sh - 34)
      text(c, 'metric', [para(m.value)], x + (i ? 28 : 0), top + 16, cw - 40, 76, 52, { color: strong(c), min: 22, valign: 'middle' })
      text(c, 'caption', [para(m.label)], x + (i ? 28 : 0), top + 94, cw - 40, sh - 100, 16, { color: 'textSecondary', min: 14, animate: false })
    })
    foot = top - 28
  }
  dataBody(c, s, c.M, y, inner(c), foot - y, { ...openLook(c) })
}

/** A panel of the brand colour down the left holds the title, the intro and the figures; the chart and the table on the page at the right. */
function dataSplit(c: Ctx, s: DataS) {
  const pw = Math.round(c.W * (wide(c) ? 0.33 : 0.38))
  const fill = solid(k(c).primary), fg = onBg(c, fill)
  const ph = c.style.footer === 'brand' ? c.bottom : c.H
  shape(c, fill, 0, 0, pw, ph, { animate: false })
  const tx = c.M, tw = pw - c.M - 48
  const th = Math.min(260, titleNeed(c, s.title, tw, 52))
  text(c, 'title', [para(s.title)], tx, c.M, tw, th, 52, { color: fg, min: 30 })
  let y = c.M + th + 24
  shape(c, accentOn(c, fill), tx, y, 72, 6, { radius: 3 })
  y += 30
  if (s.intro) {
    const h = Math.min(150, textNeed(c, 'body', [para(s.intro)], tw, 20) + 4)
    text(c, 'body', [para(s.intro)], tx, y, tw, h, 20, { min: 18, color: fg, animate: false })
    y += h + 24
  }
  const kpis = s.kpis ?? []
  const pBottom = Math.min(ph - 40, c.bottom)
  if (kpis.length) {
    const rh = Math.min(150, (pBottom - y) / kpis.length)
    kpis.forEach((m, i) => {
      const ry = y + i * rh
      if (i) rule(c, tx, ry - 2, tw, 2, mix(fg, fill, 0.6))
      text(c, 'metric', [para(m.value)], tx, ry + 8, tw, rh * 0.58, 52, { color: fg, min: 22, valign: 'middle' })
      text(c, 'caption', [para(m.label)], tx, ry + 8 + rh * 0.58, tw, rh * 0.42 - 14, 16, { color: fg, min: 14, animate: false })
    })
  }
  const x = pw + 56, w = c.W - c.M - x
  const foot = dataNote(c, s, x, w)
  dataBody(c, s, x, c.M, w, foot - c.M)
}
/** the panel holds the title, the intro and up to four figures at a readable size */
const splitFits = (c: Ctx, s: DataS) => {
  if (!land(c)) return false
  const tw = Math.round(c.W * (wide(c) ? 0.33 : 0.38)) - c.M - 48
  const need = Math.min(260, titleNeed(c, s.title, tw, 52)) + 54 + (s.intro ? Math.min(150, textNeed(c, 'body', [para(s.intro)], tw, 20) + 4) + 24 : 0) + (s.kpis?.length ?? 0) * 100
  return c.M + need <= c.bottom - 20
}

// ═════════════════════════════ BIG NUMBER ═════════════════════════════

type BigS = C<'big-number'>
/** the largest size (≤ max) a figure fits its box at on one line, in the heading face at the weight it is drawn at (with room to spare: a heavy face set at 900 runs wider than its table, and a condensed face that has not loaded falls back to a wide one) */
const figSize = (c: Ctx, v: string, w: number, h: number, max: number) =>
  Math.max(24, Math.floor(Math.min(max, h / 1.12, (w * 0.82) / Math.max(0.3, textWidth(v, 1, { font: c.theme.fonts.heading, weight: 900 }), 0.85 * textWidth(v, 1, { font: 'Inter', weight: 900 })))))
function figure(c: Ctx, v: string, x: number, y: number, w: number, h: number, max: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom' } = {}) {
  const f = figSize(c, v, w, h, max)
  text(c, 'metric', [para(v)], x, y, w, h, f, { color: o.color ?? strong(c), align: o.align ?? 'left', valign: o.valign ?? 'middle', min: Math.min(f, Math.max(28, Math.round(f * 0.7))), weight: 900 })
  return f
}
/** the optional title as a spaced-capital kicker (the figure is the headline of these slides) */
const kickNeed = (c: Ctx, t: string, w: number) => Math.min(130, textNeed(c, 'caption', [para(t.toUpperCase())], w, 20) * 1.15 + 6)
const kicker = (c: Ctx, t: string, x: number, y: number, w: number, h: number, color: string, align: 'left' | 'center' = 'left') =>
  text(c, 'caption', [para(t)], x, y, w, h, 20, { color, uppercase: true, tracking: 2, weight: 700, min: 18, animate: false, align })
const labelNeed = (c: Ctx, t: string, w: number, size = 40) => textNeed(c, 'heading', [para(t)], w, size) * 1.1 + 6
const ctxNeed = (c: Ctx, t: string, w: number, size = 20) => textNeed(c, 'body', [para(t)], w, size) + 6

/** All centred: the title, the figure huge, a short accent rule, the meaning, the context as columns between hairlines (stacked on a tall slide). */
function centeredPlan(c: Ctx, s: BigS) {
  const w = inner(c), n = s.context.length, row = land(c)
  const th = s.title ? Math.min(150, textNeed(c, 'title', [para(s.title)], w * 0.84, 44) * 1.12 + 6) : 0
  const lh = Math.min(200, labelNeed(c, s.label, w * 0.8))
  const colW = row ? (w - 72 * (n - 1)) / Math.max(1, n) : w * 0.84
  const needs = s.context.map((t) => ctxNeed(c, t, colW - 8))
  const ch = !n ? 0 : row ? Math.max(...needs) : sumOf(needs) + 28 * (n - 1)
  const top = c.M + (th ? th + 28 : 0)
  const room = c.bottom - top - (lh + 60) - (n ? ch + 56 : 0)
  const nh = Math.min(c.H * 0.4, room)
  const f = figSize(c, s.value, w, nh, 280)
  return { w, n, row, th, lh, colW, needs, ch, top, nh: Math.min(nh, f * 1.2), ok: nh >= 110 && f >= 64 }
}
function bigCentered(c: Ctx, s: BigS) {
  const p = centeredPlan(c, s)
  if (s.title) text(c, 'title', [para(s.title)], c.M + p.w * 0.08, c.M, p.w * 0.84, p.th, 44, { align: 'center', valign: 'bottom', min: 28 })
  const block = p.nh + 60 + p.lh + (p.n ? p.ch + 56 : 0)
  let y = p.top + Math.max(0, (c.bottom - p.top - block) * 0.45)
  figure(c, s.value, c.M, y, p.w, p.nh, 280, { align: 'center' })
  y += p.nh + 18
  shape(c, strong2(c), c.W / 2 - 48, y, 96, 8, { radius: 4, animate: 'accent' })
  y += 34
  text(c, 'heading', [para(s.label)], c.M + p.w * 0.1, y, p.w * 0.8, p.lh, 40, { align: 'center', min: 22, animate: 'body' })
  y += p.lh + 48
  if (!p.n) return
  if (p.row) {
    s.context.forEach((t, i) => {
      const x = c.M + i * (p.colW + 72)
      if (i) rule(c, x - 37, y, 2, p.ch)
      text(c, 'body', [para(t)], x, y, p.colW, p.ch, 20, { align: 'center', min: 18, color: 'textSecondary', animate: false })
    })
  } else {
    const x = c.M + p.w * 0.08
    s.context.forEach((t, i) => {
      if (i) rule(c, c.W / 2 - 40, y - 16, 80, 2)
      text(c, 'body', [para(t)], x, y, p.w * 0.84, p.needs[i]!, 20, { align: 'center', min: 18, color: 'textSecondary', animate: false })
      y += p.needs[i]! + 28
    })
  }
}

/** a template card, outlined in a hairline when the template's card has no visible fill on this background (a bento needs its tiles to read as tiles) */
function tile(c: Ctx, x: number, y: number, w: number, h: number, tone: 'primary' | 'accent') {
  const pad = card(c, x, y, w, h, { tone })
  if (c.style.card !== 'outline' && contrast(cardBgHex(c, tone), c.bodyBg) < 1.15) shape(c, 'none', x, y, w, h, { radius: c.theme.radius, stroke: hairline(c), strokeWidth: 2 })
  return pad
}
/** A bento of tiles: the figure on a large tile of the brand colour, the meaning on a card beside it, the context on a row of cards across the foot. */
function bentoPlan(c: Ctx, s: BigS) {
  const y = s.title ? headTop(c) : c.M
  const gap = 20, lw = Math.round(inner(c) * (wide(c) ? 0.58 : 0.52)), rw = inner(c) - lw - gap
  const h = c.bottom - y, n = s.context.length
  const pad = 36
  const lh = labelNeed(c, s.label, rw - 2 * pad, 36) + 2 * pad
  const colW = (inner(c) - gap * (n - 1)) / Math.max(1, n)
  const ch = n ? Math.max(...s.context.map((t) => ctxNeed(c, t, colW - 2 * pad - 8, 18))) + 2 * pad : 0
  const r1 = h - (n ? ch + gap : 0)
  const ok = land(c) && r1 >= Math.max(lh, 300) && figSize(c, s.value, lw - 96, r1 - 128, 240) >= 60
  return { gap, lw, rw, lh, colW, ch, n, ok }
}
function bigBento(c: Ctx, s: BigS) {
  const p = bentoPlan(c, s)
  const y = s.title ? header(c, s.title) : c.M
  const h = c.bottom - y
  const r1 = Math.round(h - (p.n ? p.ch + p.gap : 0))
  const fill = solid(k(c).primary), fg = onBg(c, fill)
  shape(c, fill, c.M, y, p.lw, r1, { radius: c.theme.radius, animate: 'card' })
  shape(c, accentOn(c, fill), c.M + 48, y + 48, 72, 8, { radius: 4 })
  figure(c, s.value, c.M + 48, y + 80, p.lw - 96, r1 - 128, 240, { color: fg, valign: 'bottom' })
  const rx = c.M + p.lw + p.gap
  const lp = tile(c, rx, y, p.rw, r1, 'accent')
  text(c, 'heading', [para(s.label)], rx + lp, y + lp, p.rw - 2 * lp, r1 - 2 * lp, 36, { color: cardText(c, 'accent'), valign: 'bottom', min: 22, animate: 'body' })
  const ty = y + r1 + p.gap
  s.context.forEach((t, i) => {
    const x = c.M + i * (p.colW + p.gap)
    const cp = tile(c, x, ty, p.colW, p.ch, 'primary')
    text(c, 'body', [para(t)], x + cp, ty + cp, p.colW - 2 * cp, p.ch - 2 * cp, 18, { color: cardText(c, 'primary'), valign: 'middle', min: 18, animate: false })
  })
}

/** A pennant of the brand colour hangs from the top edge with the figure on it; the title as a kicker, the meaning large and the context in ruled lines beside it. */
function pennantPlan(c: Ctx, s: BigS) {
  const pw = Math.round(inner(c) * (wide(c) ? 0.38 : 0.44))
  const rx = c.M + pw + 72, rw = c.W - c.M - rx
  const kh = s.title ? kickNeed(c, s.title, rw) : 0
  const lh = Math.min(300, textNeed(c, 'title', [para(s.label)], rw, 52) * 1.12 + 6)
  const needs = s.context.map((t) => ctxNeed(c, t, rw - 8))
  const need = (kh ? kh + 24 : 0) + lh + (needs.length ? 40 + sumOf(needs) + 36 * (needs.length - 1) : 0)
  const ph = Math.round(Math.min(c.bottom, c.H * 0.8))
  return { pw, rx, rw, kh, lh, needs, need, ph, ok: land(c) && need <= c.bottom - c.M && figSize(c, s.value, pw - 80, ph * 0.4, 240) >= 56 }
}
function bigPennant(c: Ctx, s: BigS) {
  const p = pennantPlan(c, s)
  const fill = solid(k(c).primary), fg = onBg(c, fill)
  const notch = 80
  shape(c, fill, c.M, 0, p.pw, p.ph, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0.5, 1 - notch / p.ph], [0, 1]], animate: 'card' })
  const mid = (p.ph - notch) * 0.52
  shape(c, accentOn(c, fill), c.M + p.pw / 2 - 36, mid - c.H * 0.2 - 24, 72, 8, { radius: 4 })
  figure(c, s.value, c.M + 40, mid - c.H * 0.2, p.pw - 80, c.H * 0.4, 240, { color: fg, align: 'center' })
  let y = c.M + Math.max(0, (c.bottom - c.M - p.need) * 0.42)
  if (s.title) { kicker(c, s.title, p.rx, y, p.rw, p.kh, strong(c)); y += p.kh + 24 }
  text(c, 'title', [para(s.label)], p.rx, y, p.rw, p.lh, 52, { min: 28, animate: 'body' })
  y += p.lh + 40
  s.context.forEach((t, i) => {
    rule(c, p.rx, y - 20, i ? p.rw : 120, i ? 2 : 6, i ? hairline(c) : strong2(c))
    text(c, 'body', [para(t)], p.rx, y, p.rw, p.needs[i]!, 20, { min: 18, color: 'textSecondary', animate: false })
    y += p.needs[i]! + 36
  })
}

/** Editorial: the title as a kicker over a heavy rule; under it three columns between hairlines: the figure, its meaning, the context as numbered notes. */
function ruledColsPlan(c: Ctx, s: BigS) {
  const n = s.context.length
  const gap = 48
  const fw = Math.round(inner(c) * (n ? 0.4 : 0.55)), lw = Math.round(inner(c) * (n ? 0.26 : 0.45)) - gap, xw = inner(c) - fw - lw - 2 * gap
  const kh = s.title ? kickNeed(c, s.title, inner(c)) : 0
  const lh = labelNeed(c, s.label, lw - 8, 36)
  const needs = s.context.map((t) => 34 + ctxNeed(c, t, xw - 8))
  const xh = sumOf(needs) + 28 * Math.max(0, n - 1)
  const room = c.bottom - c.M - (kh ? kh + 16 : 0) - 6 - 40 - 2
  const f = figSize(c, s.value, fw - gap, Math.min(room, c.H * 0.4), 260)
  const bh = Math.max(f * 1.15, lh, xh) + 16
  return { n, gap, fw, lw, xw, kh, lh, needs, f, bh, ok: land(c) && bh <= room && f >= 56 }
}
function bigRuledCols(c: Ctx, s: BigS) {
  const p = ruledColsPlan(c, s)
  const total = (p.kh ? p.kh + 16 : 0) + 6 + 36 + p.bh + 2
  let y = c.M + Math.max(0, (c.bottom - c.M - total) * 0.4)
  if (s.title) { kicker(c, s.title, c.M, y, inner(c), p.kh, strong(c)); y += p.kh + 16 }
  rule(c, c.M, y, inner(c), 6, mix(k(c).textPrimary, c.bodyBg, 0.15))
  y += 6 + 36
  text(c, 'metric', [para(s.value)], c.M, y, p.fw - p.gap, p.f * 1.15, p.f, { color: strong(c), valign: 'top', min: Math.min(p.f, 40), weight: 900 })
  const lx = c.M + p.fw
  rule(c, lx - p.gap / 2, y, 2, p.bh - 16)
  text(c, 'heading', [para(s.label)], lx, y, p.lw, p.lh, 36, { min: 22, animate: 'body' })
  if (p.n) {
    const xx = lx + p.lw + p.gap
    rule(c, xx - p.gap / 2, y, 2, p.bh - 16)
    let ty = y
    s.context.forEach((t, i) => {
      text(c, 'caption', [para(n2(i))], xx, ty, p.xw, 30, 18, { color: strong2(c), weight: 700, tracking: 2, min: 18, animate: false })
      text(c, 'body', [para(t)], xx, ty + 34, p.xw, p.needs[i]! - 34, 20, { min: 18, color: 'textSecondary', animate: false })
      ty += p.needs[i]! + 28
    })
  }
  rule(c, c.M, y + p.bh, inner(c), 2)
}

/** The figure overlaps the top-left edge of an offset panel (half on the page, half on the panel, in a colour that reads on both); the meaning and context inside the panel. */
function overlapPlan(c: Ctx, s: BigS) {
  const y = s.title ? headTop(c) : c.M
  const avail = c.bottom - y
  const px = c.M + Math.round(inner(c) * 0.1), pw = c.W - c.M - px
  const ix = px + 56, iw = pw - 112
  const f = figSize(c, s.value, inner(c) * 0.86, Math.min(300, avail * 0.36), 260)
  const nh = f * 1.12
  const n = s.context.length, row = land(c)
  const lh = Math.min(200, labelNeed(c, s.label, iw * 0.8, 40))
  const colW = row ? (iw - 56 * (n - 1)) / Math.max(1, n) : iw
  const needs = s.context.map((t) => ctxNeed(c, t, colW - 8))
  const ch = !n ? 0 : row ? Math.max(...needs) : sumOf(needs) + 24 * (n - 1)
  const need = nh + 28 + lh + (n ? 40 + ch : 0) + 48
  return { px, pw, ix, iw, f, nh, n, row, lh, colW, needs, ch, need, ok: need <= avail && f >= 64 }
}
function bigOverlap(c: Ctx, s: BigS) {
  const p = overlapPlan(c, s)
  const y0 = s.title ? header(c, s.title) : c.M
  const ny = y0 + Math.max(0, (c.bottom - y0 - p.need) * 0.25)
  const py = Math.round(ny + p.nh * 0.56)
  const panel = mix(k(c).primary, c.bodyBg, contrast(k(c).primary, c.bodyBg) > 3 ? 0.84 : 0.7)
  shape(c, panel, p.px, py, p.pw, c.bottom - py, { radius: c.theme.radius, animate: 'card' })
  const cands = [strong(c), k(c).primary, k(c).accent, k(c).textPrimary, inkOn(c, panel)]
  const worst = (x: string) => Math.min(contrast(x, panel), contrast(x, c.bodyBg))
  const ink = cands.find((x) => worst(x) >= 4.5) ?? cands.reduce((a, b) => (worst(b) > worst(a) ? b : a))
  text(c, 'metric', [para(s.value)], c.M, ny, inner(c) * 0.86, p.nh, p.f, { color: ink, valign: 'middle', min: Math.min(p.f, 40), weight: 900 })
  const fg = inkOn(c, panel)
  let y = ny + p.nh + 28
  text(c, 'heading', [para(s.label)], p.ix, y, p.iw * 0.8, p.lh, 40, { color: fg, min: 22, animate: 'body' })
  y += p.lh + 40
  if (!p.n) return
  const line = mix(fg, panel, 0.7)
  if (p.row) {
    rule(c, p.ix, y - 20, p.iw, 2, line)
    s.context.forEach((t, i) => text(c, 'body', [para(t)], p.ix + i * (p.colW + 56), y, p.colW, p.ch, 20, { color: fg, min: 18, animate: false }))
  } else {
    s.context.forEach((t, i) => {
      rule(c, p.ix, y - 14, p.iw, 2, line)
      text(c, 'body', [para(t)], p.ix, y, p.iw, p.needs[i]!, 20, { color: fg, min: 18, animate: false })
      y += p.needs[i]! + 24
    })
  }
}

// ═════════════════════════════ FUNNEL ═════════════════════════════

type FunS = C<'funnel'>
/** a stage's figure as a number ("12,400", "1.2k", "$4M", "₹3 cr"); NaN when it has none */
function stageNum(v?: string): number {
  if (!v) return NaN
  const m = /(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|mn|m|million|bn|b|billion|cr|crore|lakh|lac|l)?\b/i.exec(v)
  if (!m) return NaN
  const mult: Record<string, number> = { k: 1e3, thousand: 1e3, m: 1e6, mn: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9, cr: 1e7, crore: 1e7, l: 1e5, lakh: 1e5, lac: 1e5 }
  return Number(m[1]!.replace(/,/g, '')) * (mult[(m[2] ?? '').toLowerCase()] ?? 1)
}
/** the share of one stage that reaches the next, from the two figures (only when both are counts of the same kind and the next is not larger) */
function carry(a?: string, b?: string): string | undefined {
  const x = stageNum(a), y = stageNum(b)
  if (!(x > 0) || !Number.isFinite(y) || y > x || /%/.test(a ?? '') !== /%/.test(b ?? '')) return undefined
  const p = (100 * y) / x
  return p < 0.1 ? '<0.1%' : p < 10 ? `${p.toFixed(1)}%` : `${Math.round(p)}%`
}
/** each stage's share of the first (by the figures when every stage has one and they fall), else even steps down to `floor` */
function stageFracs(s: FunS, floor: number): number[] {
  const v = s.stages.map((st) => stageNum(st.value))
  const n = s.stages.length
  // by value only when the last stage is still visible at that scale: a 4.8M → 9.4K funnel drawn to scale would show three stages as the same sliver, so it steps evenly (the chips carry the real shares)
  const byValue = v.every((x) => x > 0) && v.every((x, i) => !i || x <= v[i - 1]!) && v[n - 1]! / v[0]! >= floor
  return s.stages.map((_, i) => (byValue ? Math.max(floor, v[i]! / v[0]!) : 1 - ((1 - floor) * i) / Math.max(1, n - 1)))
}

/** Columns rising from one baseline, as tall as each stage's figure; the share carried to the next stage in a chip between them; the names and notes under the baseline. */
function columnsPlan(c: Ctx, s: FunS) {
  const n = s.stages.length
  const gap = wide(c) ? 104 : 80
  const colW = Math.min(320, (inner(c) - gap * (n - 1)) / n)
  const total = colW * n + gap * (n - 1)
  const x0 = c.M + (inner(c) - total) / 2
  const labs = s.stages.map((st) => Math.min(130, textNeed(c, 'heading', [para(st.label)], colW, 24) * 1.08 + 4))
  const dets = s.stages.map((st) => (st.detail ? ctxNeed(c, st.detail, colW - 8, 16) : 0))
  const below = Math.max(...labs) + (dets.some(Boolean) ? 10 + Math.max(...dets) : 0)
  const words = Math.max(...s.stages.map((st) => Math.max(...st.label.split(/\s+/).map((w) => textWidth(w, 30, { font: c.theme.fonts.heading, weight: 700 })))))
  const room = c.bottom - headTop(c) - 64 - 24 - below
  return { n, gap, colW, x0, labs, dets, below, ok: land(c) && room >= 220 && words <= colW }
}
function funnelColumns(c: Ctx, s: FunS) {
  const p = columnsPlan(c, s)
  const y = header(c, s.title)
  const base = c.bottom - p.below - 24
  const top = y + 64
  const fr = stageFracs(s, 0.1)
  rule(c, p.x0 - 16, base, p.n * p.colW + (p.n - 1) * p.gap + 32, 3, mix(k(c).textPrimary, c.bodyBg, 0.3))
  s.stages.forEach((st, i) => {
    const x = p.x0 + i * (p.colW + p.gap)
    const h = Math.max(24, (base - top) * fr[i]!)
    const fill = solid(stepFill(c, i, p.n))
    shape(c, fill, x, base - h, p.colW, h, { radius: Math.min(c.theme.radius, 10), animate: 'card' })
    if (st.value) text(c, 'metric', [para(st.value)], x - p.gap / 2 + 6, base - h - 60, p.colW + p.gap - 12, 56, figSize(c, st.value, p.colW + p.gap - 12, 56, 44), { color: strong(c), align: 'center', valign: 'bottom', min: 20, animate: false })
    text(c, 'heading', [para(st.label)], x, base + 18, p.colW, p.labs[i]!, 24, { align: 'center', min: 20, animate: false })
    if (st.detail) text(c, 'body', [para(st.detail)], x, base + 18 + Math.max(...p.labs) + 10, p.colW, p.dets[i]!, 16, { align: 'center', min: 18, color: 'textSecondary', animate: false })
    const cv = i ? carry(s.stages[i - 1]!.value, st.value) : undefined
    if (cv) {
      const cw = p.gap - 12, ch = 44
      const chip = solid(k(c).accent)
      const cy = base - Math.max(24, (base - top) * fr[i]!) / 2 - ch / 2
      shape(c, chip, x - p.gap + 6, cy, cw, ch, { radius: ch / 2, animate: 'accent' })
      text(c, 'caption', [para(cv)], x - p.gap + 6, cy, cw, ch, 18, { color: onBg(c, chip), align: 'center', valign: 'middle', weight: 700, min: 14, animate: false })
    }
  })
}

/** Editorial: a spine down the left with a dot per stage, shrinking as the stages narrow; each stage a ruled row (name and note, figure at the right); the share carried on between rows beside the spine. */
function dropPlan(c: Ctx, s: FunS) {
  const n = s.stages.length
  const sx = c.M + 32, cx = c.M + 200
  const fw = Math.round(inner(c) * 0.24), tw = c.W - c.M - cx - fw - 32
  const rows = s.stages.map((st) => Math.min(120, textNeed(c, 'heading', [para(st.label)], tw, 26) * 1.08 + 4) + (st.detail ? 6 + ctxNeed(c, st.detail, tw - 8, 16) : 0))
  const avail = c.bottom - headTop(c)
  return { n, sx, cx, fw, tw, rows, ok: land(c) && sumOf(rows) + n * 16 <= avail }
}
function funnelDrop(c: Ctx, s: FunS) {
  const p = dropPlan(c, s)
  const y = header(c, s.title)
  const avail = c.bottom - y
  const rh = Math.max(...p.rows) + 16 <= avail / p.n ? avail / p.n : 0
  const hs = p.rows.map((r) => (rh ? rh : r + 16 + (avail - sumOf(p.rows) - 16 * p.n) / p.n))
  const fr = stageFracs(s, 0.35)
  const mids = hs.map((h, i) => y + sumOf(hs.slice(0, i)) + h / 2)
  shape(c, mix(k(c).textPrimary, c.bodyBg, 0.55), p.sx - 1, mids[0]!, 2, mids[p.n - 1]! - mids[0]!)
  let ry = y
  s.stages.forEach((st, i) => {
    const h = hs[i]!
    if (i) rule(c, p.cx, ry, c.W - c.M - p.cx, 2)
    const d = Math.round(20 + 40 * fr[i]!)
    const fill = solid(stepFill(c, i, p.n))
    shape(c, fill, p.sx - d / 2, mids[i]! - d / 2, d, d, { shape: 'ellipse', animate: 'accent' })
    const lh = Math.min(120, textNeed(c, 'heading', [para(st.label)], p.tw, 26) * 1.08 + 4)
    const dh = st.detail ? ctxNeed(c, st.detail, p.tw - 8, 16) : 0
    const by = ry + (h - lh - (dh ? dh + 6 : 0)) / 2
    text(c, 'heading', [para(st.label)], p.cx, by, p.tw, lh, 26, { min: 22, animate: false })
    if (st.detail) text(c, 'body', [para(st.detail)], p.cx, by + lh + 6, p.tw, dh, 16, { min: 18, color: 'textSecondary', animate: false })
    if (st.value) text(c, 'metric', [para(st.value)], c.W - c.M - p.fw, ry, p.fw, h, figSize(c, st.value, p.fw, Math.min(h, 90), 64), { color: strong(c), align: 'right', valign: 'middle', min: 22, animate: 'body' })
    const cv = i ? carry(s.stages[i - 1]!.value, st.value) : undefined
    if (cv) text(c, 'caption', [para(`${cv} on`)], p.sx + 44, ry - 18, p.cx - p.sx - 64, 36, 18, { color: strong2(c), weight: 700, valign: 'middle', min: 16, animate: false })
    ry += h
  })
}

/** Bold: the funnel lying on its side, a band narrowing from left to right in segments of the brand colours with each figure inside; names above the band, notes under it. */
function sidewaysPlan(c: Ctx, s: FunS) {
  const n = s.stages.length, gap = 10
  const sw = (inner(c) - gap * (n - 1)) / n
  const labs = s.stages.map((st) => Math.min(150, textNeed(c, 'heading', [para(st.label)], sw - 16, 26) * 1.08 + 4))
  const dets = s.stages.map((st) => (st.detail ? ctxNeed(c, st.detail, sw - 24, 16) : 0))
  const lab = Math.max(...labs), det = Math.max(0, ...dets)
  const words = Math.max(...s.stages.map((st) => Math.max(...st.label.split(/\s+/).map((w) => textWidth(w, 32, { font: c.theme.fonts.heading, weight: 700 })))))
  const band = c.bottom - headTop(c) - lab - 24 - (det ? det + 28 : 0)
  return { n, gap, sw, lab, det, ok: land(c) && band >= 200 && words <= sw - 16 }
}
function funnelSideways(c: Ctx, s: FunS) {
  const p = sidewaysPlan(c, s)
  const y = header(c, s.title)
  const avail = c.bottom - y
  const H0 = Math.min(420, avail - p.lab - 24 - (p.det ? p.det + 28 : 0))
  const block = p.lab + 24 + H0 + (p.det ? 28 + p.det : 0)
  const top = y + (avail - block) * 0.4
  const bandTop = top + p.lab + 24, mid = bandTop + H0 / 2
  const hAt = (t: number) => H0 * (1 - 0.6 * t)
  s.stages.forEach((st, i) => {
    const x = c.M + i * (p.sw + p.gap)
    const hl = hAt(i / p.n), hr = hAt((i + 1) / p.n)
    const fill = solid(stepFill(c, i, p.n))
    const d = (hl - hr) / 2 / hl
    shape(c, fill, x, mid - hl / 2, p.sw, hl, { shape: 'polygon', points: [[0, 0], [1, d], [1, 1 - d], [0, 1]], animate: 'card' })
    const fig = st.value ?? n2(i)
    text(c, 'metric', [para(fig)], x + 12, mid - hr * 0.36, p.sw - 24, hr * 0.72, figSize(c, fig, p.sw - 24, hr * 0.6, 72), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 20, animate: false })
    text(c, 'heading', [para(st.label)], x + 8, top, p.sw - 16, p.lab, 26, { align: 'center', valign: 'bottom', min: 20, animate: false })
    if (st.detail) text(c, 'body', [para(st.detail)], x + 12, bandTop + H0 + 28, p.sw - 24, p.det, 16, { align: 'center', min: 18, color: 'textSecondary', animate: false })
  })
}

// ═════════════════════════════ MATRIX ═════════════════════════════

type MxS = C<'matrix'>
const bullets = (items: string[], bullet = true) => items.map((b) => para(b, bullet ? 'bullet' : undefined))
const listNeed = (c: Ctx, items: string[], w: number, bullet = true) => textNeed(c, 'body', bullets(items, bullet), w, 16) + 8
const headNeed = (c: Ctx, t: string, w: number, size = 28) => Math.min(130, textNeed(c, 'heading', [para(t)], w, size) * 1.1 + 4)
/** the axis names as "x →" and "↑ y" (the deck's own words; arrows only, nothing added) */
const xAxis = (s: MxS) => (s.xLabel ? `${s.xLabel} →` : '')
const yAxis = (s: MxS) => (s.yLabel ? `↑ ${s.yLabel}` : '')
const axisCap = (c: Ctx, t: string, x: number, y: number, w: number, h: number, align: 'left' | 'center' | 'right', valign: 'top' | 'bottom' = 'top') =>
  text(c, 'caption', [para(t)], x, y, w, h, 18, { color: strong(c), uppercase: true, tracking: 2, weight: 700, min: 16, align, valign, animate: false })

/** Four ruled rows, each led by a small 2×2 glyph with its own cell filled (where the quadrant sits); the heading, then the points; the axis names over the rows. */
function mxRowsPlan(c: Ctx, s: MxS) {
  const glyph = 72
  const hx = c.M + glyph + 40, hw = Math.round(inner(c) * 0.26)
  const bx = hx + hw + 40, bw = c.W - c.M - bx
  const legend = s.xLabel || s.yLabel ? 48 : 0
  const needs = s.quadrants.map((q) => Math.max(headNeed(c, q.heading, hw), listNeed(c, q.bullets, bw - 8), glyph))
  return { glyph, hx, hw, bx, bw, legend, needs, ok: land(c) && sumOf(needs) + 4 * 28 <= c.bottom - headTop(c) - legend }
}
function matrixRows(c: Ctx, s: MxS) {
  const p = mxRowsPlan(c, s)
  let y = header(c, s.title)
  if (p.legend) {
    axisCap(c, [xAxis(s), yAxis(s)].filter(Boolean).join('   ·   '), c.M, y - 6, inner(c), 40, 'left')
    y += p.legend
  }
  const avail = c.bottom - y
  const spare = Math.max(0, (avail - sumOf(p.needs) - 4 * 28) / 4)
  const on = solid(k(c).primary), off = mix(k(c).textSecondary, c.bodyBg, 0.8)
  const cell = (p.glyph - 6) / 2
  s.quadrants.forEach((q, i) => {
    const h = p.needs[i]! + 28 + spare
    if (i) rule(c, c.M, y, inner(c), 2)
    const my = y + h / 2
    for (let j = 0; j < 4; j++) shape(c, j === i ? on : off, c.M + (j % 2) * (cell + 6), my - p.glyph / 2 + Math.floor(j / 2) * (cell + 6), cell, cell, { radius: 4, ...(j === i ? { animate: 'accent' as const } : {}) })
    text(c, 'heading', [para(q.heading)], p.hx, y + 14, p.hw, h - 28, 28, { color: strong(c), valign: 'middle', min: 22, animate: false })
    text(c, 'body', bullets(q.bullets), p.bx, y + 14, p.bw, h - 28, 16, { valign: 'middle', min: 18, byParagraph: true })
    y += h
  })
}

/** Editorial: an L of axes with arrow heads along the left and the foot, the axis names at their ends, a hairline cross; each quarter numbered large with its heading and points as open text. */
function mxAxesPlan(c: Ctx, s: MxS) {
  const top = headTop(c) + (s.yLabel ? 36 : 0)
  const bot = c.bottom - (s.xLabel ? 44 : 0) - 8
  const x0 = c.M + 24
  const cw = (c.W - c.M - x0 - 24) / 2, ch = (bot - top) / 2
  const nw = 84, tw = cw - nw - 56
  const ok = land(c) && s.quadrants.every((q) => headNeed(c, q.heading, tw, 26) + 8 + listNeed(c, q.bullets, tw - 8) <= ch - 24)
  return { nw, ok }
}
function matrixAxes(c: Ctx, s: MxS) {
  const p = mxAxesPlan(c, s)
  const y = header(c, s.title)
  const top = y + (s.yLabel ? 36 : 0)
  const bot = c.bottom - (s.xLabel ? 44 : 0) - 8
  const x0 = c.M + 24, x1 = c.W - c.M
  const ink = mix(k(c).textPrimary, c.bodyBg, 0.15)
  if (s.yLabel) axisCap(c, yAxis(s), c.M, y - 6, inner(c) * 0.6, 36, 'left')
  if (s.xLabel) axisCap(c, xAxis(s), x1 - inner(c) * 0.6, bot + 10, inner(c) * 0.6, 36, 'right')
  shape(c, ink, x0 - 2, top + 14, 4, bot - top - 14, { animate: 'accent' })
  shape(c, ink, x0 - 12, top, 24, 20, { shape: 'polygon', points: [[0.5, 0], [1, 1], [0, 1]] })
  shape(c, ink, x0, bot - 2, x1 - x0 - 14, 4, { animate: 'accent' })
  shape(c, ink, x1 - 20, bot - 12, 20, 24, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]] })
  const cw = (x1 - x0 - 24) / 2, ch = (bot - top) / 2
  const mx = x0 + 24 + cw, my = top + ch
  rule(c, mx, top + 20, 2, bot - top - 36)
  rule(c, x0 + 24, my, x1 - x0 - 48, 2)
  s.quadrants.forEach((q, i) => {
    const qx = x0 + 24 + (i % 2) * cw + (i % 2 ? 32 : 0), qy = top + Math.floor(i / 2) * ch + 14
    const tw = cw - p.nw - 56
    text(c, 'metric', [para(n2(i))], qx, qy - 6, p.nw, 64, 52, { color: strong2(c), min: 28, weight: 800, animate: false })
    const hh = headNeed(c, q.heading, tw, 26)
    text(c, 'heading', [para(q.heading)], qx + p.nw, qy, tw, hh, 26, { min: 22, animate: false })
    text(c, 'body', bullets(q.bullets), qx + p.nw, qy + hh + 8, tw, ch - 24 - hh - 8, 16, { color: 'textSecondary', min: 18, byParagraph: true, animate: 'body' })
  })
}

/** Bold: a compact 2×2 of solid numbered squares at the centre; each quarter's words out at its own corner, hugging the block; the axis names above and under it. */
/** the core's square: as large as the room under the title allows (between 118 and 180) */
const coreSq = (c: Ctx, top: number) => Math.round(Math.max(118, Math.min(180, (c.bottom - top - 190) / 2)))
function mxCorePlan(c: Ctx, s: MxS) {
  const core = 2 * coreSq(c, headTop(c)) + 10
  const tw = (inner(c) - core - 112) / 2
  const half = (c.bottom - headTop(c)) / 2 - 14
  const ok = land(c) && tw >= 300 && s.quadrants.every((q) => headNeed(c, q.heading, tw) + 10 + listNeed(c, q.bullets, tw, false) <= half)
  return { tw, ok }
}
function matrixCore(c: Ctx, s: MxS) {
  const p = mxCorePlan(c, s)
  const y = header(c, s.title)
  const sq = coreSq(c, y), g = 10, core = 2 * sq + g
  // (the words keep the width the check measured; a larger core only takes room from the margins round it)
  const cx = c.W / 2, cy = y + (c.bottom - y) / 2
  const x0 = cx - core / 2, y0 = cy - core / 2
  if (s.yLabel) axisCap(c, yAxis(s), cx - 210, y0 - 76, 420, 64, 'center', 'bottom')
  if (s.xLabel) axisCap(c, xAxis(s), cx - 210, y0 + core + 14, 420, 64, 'center')
  s.quadrants.forEach((q, i) => {
    const col = i % 2, row = Math.floor(i / 2)
    const fill = solid(stepFill(c, i, 4))
    const sx = x0 + col * (sq + g), sy = y0 + row * (sq + g)
    shape(c, fill, sx, sy, sq, sq, { radius: Math.min(c.theme.radius, 16), animate: 'card' })
    text(c, 'metric', [para(n2(i))], sx, sy, sq, sq, Math.round(sq * 0.4), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 28, animate: false })
    const tw = Math.min(p.tw, (inner(c) - core - 112) / 2)
    const tx = col ? cx + core / 2 + 56 : cx - core / 2 - 56 - tw
    const align = col ? 'left' : 'right'
    const hh = headNeed(c, q.heading, tw), bh = listNeed(c, q.bullets, tw, false)
    const by = row ? cy + 14 : cy - 14 - hh - 10 - bh
    const hc = contrast(fill, c.bodyBg) >= 4.5 ? fill : strong(c)
    text(c, 'heading', [para(q.heading)], tx, by, tw, hh, 28, { color: hc, align, min: 22, animate: false })
    text(c, 'body', bullets(q.bullets, false), tx, by + hh + 10, tw, bh, 16, { color: 'textSecondary', align, min: 18, byParagraph: true, animate: 'body' })
  })
}

// ═════════════════════════════ SWOT ═════════════════════════════

type SwS = C<'swot'>
const SW_KEYS = ['strengths', 'weaknesses', 'opportunities', 'threats'] as const
const SW_NAMES = { strengths: 'Strengths', weaknesses: 'Weaknesses', opportunities: 'Opportunities', threats: 'Threats' } as const
/** the four parts in grid order (S W / O T), headed in the deck's own words when it gave them */
const swParts = (s: SwS) => SW_KEYS.map((key) => {
  const heading = s.labels?.[key] ?? SW_NAMES[key]
  return { key, heading, letter: (heading.trim()[0] ?? key[0]!).toUpperCase(), bullets: s[key] }
})

/** Editorial ledger: a + column (strengths over opportunities) and a − column (weaknesses over threats) either side of a centre rule, the inside and outside rows lined up. */
function ledgerPlan(c: Ctx, s: SwS) {
  const colW = (inner(c) - 112) / 2
  const parts = swParts(s)
  const need = (i: number) => headNeed(c, parts[i]!.heading, colW, 30) + 8 + listNeed(c, parts[i]!.bullets, colW - 8)
  const r0 = Math.max(need(0), need(1)), r1 = Math.max(need(2), need(3))
  return { colW, parts, r0, r1, ok: land(c) && 84 + r0 + 56 + r1 <= c.bottom - headTop(c) }
}
function swotLedger(c: Ctx, s: SwS) {
  const p = ledgerPlan(c, s)
  const y = header(c, s.title)
  const spare = Math.max(0, (c.bottom - y - (84 + p.r0 + 56 + p.r1)) / 3)
  rule(c, c.W / 2 - 1, y, 2, c.bottom - y)
  const sides = [{ x: c.M, mark: '+', col: strong(c), parts: [0, 2] }, { x: c.W / 2 + 56, mark: '−', col: strong2(c), parts: [1, 3] }]
  sides.forEach((sd) => {
    text(c, 'metric', [para(sd.mark)], sd.x, y - 10, 80, 80, 72, { color: sd.col, weight: 800, min: 40, valign: 'middle', animate: false })
    rule(c, sd.x, y + 76, p.colW, 4, mix(k(c).textPrimary, c.bodyBg, 0.2))
    let ty = y + 84 + 20 + spare / 2
    sd.parts.forEach((pi, j) => {
      const part = p.parts[pi]!
      if (j) { rule(c, sd.x, ty - 28, p.colW, 2); }
      const hh = headNeed(c, part.heading, p.colW, 30)
      text(c, 'heading', [para(part.heading)], sd.x, ty, p.colW, hh, 30, { color: sd.col, min: 22, animate: false })
      text(c, 'body', bullets(part.bullets), sd.x, ty + hh + 8, p.colW, (j ? p.r1 : p.r0) - hh - 8 + spare / 2, 16, { min: 18, byParagraph: true, animate: 'body' })
      ty += (j ? p.r1 : p.r0) + 56 + spare
    })
  })
}

/** The title on its own at the left under an accent rule; the four parts as compact cards in a 2×2 at the right, each led by its letter on a small solid square. */
function swSplitPlan(c: Ctx, s: SwS) {
  const lw = Math.round(inner(c) * (wide(c) ? 0.27 : 0.3))
  const ax = c.M + lw + 56, aw = c.W - c.M - ax
  const gap = 20, cw = (aw - gap) / 2, ch = (c.bottom - c.M - gap) / 2
  const pad = 32, chip = 44
  const parts = swParts(s)
  const th = Math.min(c.H * 0.6, titleNeed(c, s.title, lw, 56))
  const ok = land(c) && th <= c.bottom - c.M - 60 && parts.every((pt) => Math.max(chip, headNeed(c, pt.heading, cw - 2 * pad - chip - 16, 24)) + 12 + listNeed(c, pt.bullets, cw - 2 * pad - 8) <= ch - 2 * pad)
  return { lw, ax, gap, cw, ch, chip, parts, th, ok }
}
function swotSplitTitle(c: Ctx, s: SwS) {
  const p = swSplitPlan(c, s)
  const ty = c.M + Math.max(0, (c.bottom - c.M - p.th - 40) * 0.35)
  text(c, 'title', [para(s.title)], c.M, ty, p.lw, p.th, 56, { min: 30 })
  shape(c, strong2(c), c.M, ty + p.th + 16, 96, 8, { radius: 4, animate: 'accent' })
  p.parts.forEach((pt, i) => {
    const x = p.ax + (i % 2) * (p.cw + p.gap), y = c.M + Math.floor(i / 2) * (p.ch + p.gap)
    const tone = i % 2 ? 'accent' : 'primary'
    const pad = tile(c, x, y, p.cw, p.ch, tone)
    const fill = solid(stepFill(c, i, 4))
    shape(c, fill, x + pad, y + pad, p.chip, p.chip, { radius: 8 })
    text(c, 'heading', [para(pt.letter)], x + pad, y + pad, p.chip, p.chip, 26, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 22, animate: false })
    const hw = p.cw - 2 * pad - p.chip - 16
    const hh = Math.max(p.chip, headNeed(c, pt.heading, hw, 24))
    text(c, 'heading', [para(pt.heading)], x + pad + p.chip + 16, y + pad, hw, hh, 24, { color: cardText(c, tone), valign: 'middle', min: 22, animate: false })
    text(c, 'body', bullets(pt.bullets), x + pad, y + pad + hh + 12, p.cw - 2 * pad, p.ch - 2 * pad - hh - 12, 16, { color: cardText(c, tone), min: 18, byParagraph: true })
  })
}

/** Bold: a wheel of four quarter wedges in the brand colours at the left, each with its letter; the four lists in a 2×2 at the right, each under a bar of its wedge's colour. */
function wheelPlan(c: Ctx, s: SwS) {
  const y = headTop(c), avail = c.bottom - y
  const D = Math.min(avail - 20, inner(c) * (wide(c) ? 0.24 : 0.3))
  const lx = c.M + D + 64, lw = c.W - c.M - lx
  const gx = 40, gy = 36, cw = (lw - gx) / 2, ch = (avail - gy) / 2
  const parts = swParts(s)
  const ok = land(c) && parts.every((pt) => 24 + headNeed(c, pt.heading, cw, 26) + 8 + listNeed(c, pt.bullets, cw - 8) <= ch)
  return { D, lx, gx, gy, cw, parts, ok }
}
function swotWheel(c: Ctx, s: SwS) {
  const p = wheelPlan(c, s)
  const y = header(c, s.title)
  const avail = c.bottom - y
  const D = Math.min(p.D, avail - 20)
  const cx = c.M + D / 2, cy = y + avail / 2
  const g = 7, R = D / 2 - g
  const arc = (f: (t: number) => [number, number]) => Array.from({ length: 13 }, (_, j) => f((j * Math.PI) / 24))
  const shapes: [number, number, [number, number][]][] = [
    [cx - g - R, cy - g - R, [[1, 1], ...arc((t) => [1 - Math.cos(t), 1 - Math.sin(t)])]],
    [cx + g, cy - g - R, [[0, 1], ...arc((t) => [Math.cos(t), 1 - Math.sin(t)])]],
    [cx - g - R, cy + g, [[1, 0], ...arc((t) => [1 - Math.cos(t), Math.sin(t)])]],
    [cx + g, cy + g, [[0, 0], ...arc((t) => [Math.cos(t), Math.sin(t)])]],
  ]
  const ch = (avail - p.gy) / 2
  p.parts.forEach((pt, i) => {
    const fill = solid(stepFill(c, i, 4))
    const [wx, wy, pts] = shapes[i]!
    shape(c, fill, wx, wy, R, R, { shape: 'polygon', points: pts, animate: 'card' })
    const lx = i % 2 ? wx + R * 0.12 : wx + R * 0.38, ly = i < 2 ? wy + R * 0.38 : wy + R * 0.12
    text(c, 'metric', [para(pt.letter)], lx, ly, R * 0.5, R * 0.5, Math.min(110, Math.round(R * 0.36)), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 32, weight: 900, animate: false })
    const x = p.lx + (i % 2) * (p.cw + p.gx), ty = y + Math.floor(i / 2) * (ch + p.gy)
    shape(c, fill, x, ty, 56, 8, { radius: 4 })
    const hh = headNeed(c, pt.heading, p.cw, 26)
    text(c, 'heading', [para(pt.heading)], x, ty + 24, p.cw, hh, 26, { color: strong(c), min: 22, animate: false })
    text(c, 'body', bullets(pt.bullets), x, ty + 24 + hh + 8, p.cw, ch - 24 - hh - 8, 28, { min: 18, byParagraph: true, animate: 'body' })
  })
}

// ═════════════════════════════ REGISTRY ═════════════════════════════

export const DATA: PoolSet = {
  chart: {
    'sd-chart-caption': { draw: chartCaption, fits: land, mood: ['editorial'] },
    'sd-chart-centered': { draw: chartCentered, mood: ['editorial', 'clean'] },
    'sd-chart-datatable': { draw: chartDatatable, fits: dtFits, mood: ['clean'] },
    'sd-chart-dock': { draw: chartDock, fits: dockFits, mood: ['clean', 'bold'] },
    'sd-chart-ribbon': { draw: chartRibbon, fits: (c, s: C<'chart'>) => land(c) && ribbonW(c, s) > 0, mood: ['bold'] },
    'sd-chart-fromto': { draw: chartFromTo, fits: fromToFits, mood: ['bold'] },
  },
  table: {
    'sd-table-overlap': { draw: tableOverlap, fits: land, mood: ['bold'] },
    'sd-table-spine': { draw: tableSpine, fits: land, mood: ['bold', 'editorial'] },
    'sd-table-pillars': { draw: tablePillars, fits: land, mood: ['clean', 'bold'] },
    'sd-table-standouts': { draw: tableStandouts, fits: standoutFits, mood: ['clean'] },
    'sd-table-centered': { draw: tableCentered, fits: (c, s: C<'table'>) => land(c) || tableFit(c, s.header, s.rows, inner(c) * 0.94, c.bottom - c.M - 234, 40, 14).fits, mood: ['clean'] },
    'sd-table-caption': { draw: tableCaption, mood: ['editorial'] },
    'sd-table-title-side': { draw: tableTitleSide, fits: titleSideFits, mood: ['editorial'] },
  },
  data: {
    'sd-data-rail': { draw: dataRail, fits: land, mood: ['clean'] },
    'sd-data-dashboard': { draw: dataDashboard, fits: wide, mood: ['bold', 'clean'] },
    'sd-data-report': { draw: dataReport, fits: land, mood: ['editorial'] },
    'sd-data-split': { draw: dataSplit, fits: splitFits, mood: ['bold'] },
  },
  'big-number': {
    'sd-big-centered': { draw: bigCentered, fits: (c, s: BigS) => centeredPlan(c, s).ok, mood: ['clean'] },
    'sd-big-bento': { draw: bigBento, fits: (c, s: BigS) => bentoPlan(c, s).ok, mood: ['clean', 'bold'] },
    'sd-big-pennant': { draw: bigPennant, fits: (c, s: BigS) => pennantPlan(c, s).ok, mood: ['bold'] },
    'sd-big-ruled-cols': { draw: bigRuledCols, fits: (c, s: BigS) => ruledColsPlan(c, s).ok, mood: ['editorial'] },
    'sd-big-overlap': { draw: bigOverlap, fits: (c, s: BigS) => overlapPlan(c, s).ok, mood: ['bold', 'editorial'] },
  },
  funnel: {
    'sd-funnel-columns': { draw: funnelColumns, fits: (c, s: FunS) => columnsPlan(c, s).ok, mood: ['clean'] },
    'sd-funnel-drop': { draw: funnelDrop, fits: (c, s: FunS) => dropPlan(c, s).ok, mood: ['editorial'] },
    'sd-funnel-sideways': { draw: funnelSideways, fits: (c, s: FunS) => sidewaysPlan(c, s).ok, mood: ['bold'] },
  },
  matrix: {
    'sd-matrix-rows': { draw: matrixRows, fits: (c, s: MxS) => mxRowsPlan(c, s).ok, mood: ['clean'] },
    'sd-matrix-axes': { draw: matrixAxes, fits: (c, s: MxS) => mxAxesPlan(c, s).ok, mood: ['editorial'] },
    'sd-matrix-core': { draw: matrixCore, fits: (c, s: MxS) => mxCorePlan(c, s).ok, mood: ['bold'] },
  },
  swot: {
    'sd-swot-ledger': { draw: swotLedger, fits: (c, s: SwS) => ledgerPlan(c, s).ok, mood: ['editorial'] },
    'sd-swot-split-title': { draw: swotSplitTitle, fits: (c, s: SwS) => swSplitPlan(c, s).ok, mood: ['clean'] },
    'sd-swot-wheel': { draw: swotWheel, fits: (c, s: SwS) => wheelPlan(c, s).ok, mood: ['bold'] },
  },
}
void n2; void strong2; void tint
