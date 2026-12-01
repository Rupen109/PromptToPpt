import type { SlideContent } from '@prompttoppt/validation'
import { contrastRatio, mix } from '../color'
import { hairline, initialsOf, inner, stepFill, wideCtx } from './content'
import { COVERS, box, contentImage, kick, n2, panelTitle, text, type Cover } from './families'
import { header } from './header'
import { accentOn, inkOn, inkPanel, solid, strong, strong2 } from './ink'
import { picture } from './photoKit'
import { emphasised, hug, onBg, pal, para, shape, textNeed, type Ctx } from './primitives'

/**
 * SIGNATURE compositions (round 4 rework, 2026-11-30): each belongs to exactly ONE template (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4 — rework"), so no two templates
 * build a slide the same way. Covers, data slides (chart, table, figures) and diagrams. All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const k = pal
const wide = (c: Ctx) => wideCtx(c)
const tint = (c: Ctx, hex: string, t = 0.88) => mix(hex, c.bodyBg, t)
const fmt = (v: number) => (Math.abs(v) >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 0 }) : String(Math.round(v * 10) / 10))
const withUnit = (v: string, unit?: string) => (unit ? (unit.length <= 2 || unit === '%' ? `${v}${unit}` : `${v} ${unit}`) : v)
const lineRule = (c: Ctx, x: number, y: number, w: number) => shape(c, hairline(c), x, y, w, 2)

// ── element helpers ─────────────────────────────────────────────────────────

type ChartOpts = { colors?: string[]; legend?: 'none' | 'bottom' | 'right'; dataLabels?: boolean; trendline?: boolean }
function chartEl(c: Ctx, s: C<'chart'>, x: number, y: number, w: number, h: number, o: ChartOpts = {}) {
  c.els.push({ type: 'chart', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), ...(o.colors ? { colors: o.colors } : {}), ...(o.legend ? { legend: o.legend } : {}), ...(o.dataLabels !== undefined ? { dataLabels: o.dataLabels } : {}), ...(o.trendline ? { trendline: true } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } })
}
type TableOpts = { headerFill?: string | 'none'; headerColor?: string; rowFill?: string | 'none'; altRowFill?: string | 'none'; textColor?: string; borderColor?: string; highlights?: { row: number; column: number; fill: string }[] }
function tableEl(c: Ctx, s: C<'table'>, x: number, y: number, w: number, h: number, o: TableOpts = {}) {
  c.els.push({ type: 'table', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, ...o, animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}
/** a table's height: enough rows of comfortable height, never more than the room */
const tableH = (s: C<'table'>, room: number) => Math.min(room, (s.rows.length + 1) * 86)
const num = (v: string) => { const n = Number.parseFloat(v.replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? n : NaN }
/** the largest figure of each numeric column (the cell a reader looks for first) */
function maxCells(s: C<'table'>, fill: string) {
  const out: { row: number; column: number; fill: string }[] = []
  for (let col = 1; col < s.header.length; col++) {
    const vals = s.rows.map((r) => num(r[col] ?? ''))
    if (vals.filter(Number.isFinite).length < 2) continue
    if (s.rows.every((r) => /^(19|20)\d\d$/.test((r[col] ?? '').trim()))) continue // a column of years has no 'largest'
    const best = vals.reduce((bi, v, i) => (Number.isFinite(v) && (bi < 0 || v > vals[bi]!) ? i : bi), -1)
    if (best >= 0) out.push({ row: best, column: col, fill })
  }
  return out
}
/** first, last and change of the first series (derived from the slide's own figures, never invented) */
function seriesStats(s: C<'chart'>) {
  const v = s.series[0]?.values ?? []
  const first = v[0], last = v[v.length - 1]
  const change = first !== undefined && last !== undefined && first !== 0 ? ((last - first) / Math.abs(first)) * 100 : undefined
  return { first, last, change }
}

// ═════════════════════════════ COVERS ═════════════════════════════

/** A huge wordmark title; the subtitle in an ink callout at the foot; the picture as a square top right. */
function coverWordmark(c: Ctx, s: Cover) {
  lineRule(c, c.M, c.M, inner(c))
  const ph = c.photo
  const pw = inner(c) * 0.3
  if (ph) picture(c, ph, c.W - c.M - pw, c.M + 40, pw, c.H * 0.46, { radius: 10 })
  text(c, 'title', [para(s.title)], c.M, c.H * 0.2, inner(c) * (ph ? 0.64 : 0.92), c.H * 0.4, 124, { weight: 900, valign: 'bottom', min: 40 })
  const bw = inner(c) * 0.48
  lineRule(c, c.M, c.H - c.M - 182, inner(c) - bw - 32)
  if (s.subtitle) {
    const fill = inkPanel(c)
    shape(c, fill, c.W - c.M - bw, c.H - c.M - 140, bw, 140, { radius: 4, animate: 'card' })
    text(c, 'subtitle', [para(s.subtitle)], c.W - c.M - bw + 32, c.H - c.M - 140, bw - 64, 140, 28, { color: inkOn(c, fill), valign: 'middle', min: 14 })
  }
}

/** A sidebar of the brand colour carries the subtitle; the title large beside it, the picture under the title. */
function coverSidebar(c: Ctx, s: Cover) {
  const fill = solid(k(c).primary)
  const sw = c.W * 0.26
  shape(c, fill, 0, 0, sw, c.H, { animate: false })
  shape(c, accentOn(c, fill), c.M * 0.8, c.M, 60, 8)
  const x = sw + c.M
  const ph = c.photo
  const tH = ph ? c.H * 0.34 : c.H * 0.6
  text(c, 'title', [emphasised(s.title, strong(c))], x, c.M, c.W - c.M - x, tH, 84, { valign: 'bottom', min: 32 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, c.M + tH + 16, c.W - c.M - x, 70, 24, { color: 'textSecondary', min: 13 })
  if (ph) picture(c, ph, x, c.M + tH + 110, c.W - c.M - x, c.H - (c.M + tH + 110) - c.M, { radius: 6 })
}

/** The picture fills a frame round the slide; the title sits on a page-coloured panel over its lower left corner. */
function coverFrame(c: Ctx, s: Cover) {
  const ph = c.photo
  const m = c.M * 0.55
  if (ph) picture(c, ph, m, m, c.W - 2 * m, c.H - 2 * m)
  else shape(c, 'none', m, m, c.W - 2 * m, c.H - 2 * m, { stroke: strong(c), strokeWidth: 6 })
  const pw = c.W * 0.56, ph2 = c.H * 0.48
  shape(c, c.bodyBg, m, c.H - m - ph2, pw, ph2, { animate: 'card' })
  shape(c, strong(c), m + 56, c.H - m - ph2 + 56, 80, 6)
  text(c, 'title', [para(s.title)], m + 56, c.H - m - ph2 + 80, pw - 112, ph2 * 0.58, 70, { valign: 'top', min: 28 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], m + 56, c.H - m - ph2 * 0.32, pw - 112, ph2 * 0.26, 24, { color: 'textSecondary', min: 13 })
}

/** A large picture cut into a circle on the right with a ring round it; the title on the left. */
function coverCutout(c: Ctx, s: Cover) {
  const D = c.H - c.M * 1.4
  const x = c.W - D - c.M * 0.7, y = (c.H - D) / 2
  shape(c, 'none', x - 24, y - 24 + 4, D + 48, D + 40, { shape: 'ellipse', stroke: strong(c), strokeWidth: 5 })
  if (c.photo) picture(c, c.photo, x, y, D, D, { clip: 'circle' })
  else shape(c, solid(k(c).accent), x, y, D, D, { shape: 'ellipse', animate: 'card' })
  const tw = x - c.M - 80
  text(c, 'title', [emphasised(s.title, strong(c))], c.M, c.H * 0.2, tw, c.H * 0.44, 90, { valign: 'bottom', min: 32 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.68, tw, c.H * 0.16, 28, { color: 'textSecondary', min: 14, animate: 'body' })
}

/** Lined paper with a margin line; the title on the lines, the picture as a tilted print with a white border. */
function coverNotebook(c: Ctx, s: Cover) {
  for (let y = c.M + 60; y < c.H - 10; y += 58) shape(c, tint(c, k(c).primary, 0.8), 0, y, c.W, 2, { decorative: true })
  shape(c, strong2(c), c.M + 96, 0, 3, c.H, { decorative: true })
  const ph = c.photo
  const x = c.M + 150
  const tw = (ph ? c.W * 0.56 : c.W - c.M) - x
  text(c, 'title', [para(s.title)], x, c.H * 0.2, tw, c.H * 0.42, 84, { valign: 'bottom', min: 32 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, c.H * 0.66, tw, c.H * 0.14, 26, { color: 'textSecondary', min: 14 })
  if (ph) {
    const fw = c.W * 0.3, fh = c.H * 0.66, fx = c.W - c.M - fw, fy = c.M + 30
    shape(c, k(c).textPrimary, fx + 14, fy + 16, fw, fh, { rotation: 4, opacity: 0.14 })
    shape(c, '#FFFFFF', fx, fy, fw, fh, { rotation: 4, animate: 'card' })
    picture(c, ph, fx + 24, fy + 24, fw - 48, fh - 120, { rotation: 4 })
    shape(c, solid(k(c).accent), fx + fw / 2 - 70, fy - 18, 140, 40, { rotation: -6, opacity: 0.8 })
  }
}

/** Three stacked study cards; the title on the front one; the picture to the right. */
function coverFlashcards(c: Ctx, s: Cover) {
  const ph = c.photo
  const cw = ph ? c.W * 0.54 : inner(c) * 0.8, ch = c.H * 0.56
  const x = c.M + 20, y = c.H * 0.2
  shape(c, tint(c, k(c).accent, 0.55), x + 36, y - 40, cw, ch, { rotation: 5, radius: 20 })
  shape(c, tint(c, k(c).primary, 0.7), x + 18, y - 20, cw, ch, { rotation: -3, radius: 20 })
  const face = k(c).surface
  shape(c, face, x, y, cw, ch, { radius: 20, stroke: mix(k(c).textPrimary, face, 0.8), strokeWidth: 2, animate: 'card' })
  shape(c, strong(c), x + 56, y + 56, 70, 8)
  text(c, 'title', [para(s.title)], x + 56, y + 84, cw - 112, ch - 230, 96, { color: inkOn(c, face), valign: 'middle', min: 30 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x + 56, y + ch - 120, cw - 112, 90, 26, { color: inkOn(c, face), valign: 'bottom', min: 14 })
  if (ph) picture(c, ph, x + cw + 90, c.M, c.W - c.M - (x + cw + 90), c.H - 2 * c.M, { radius: 24 })
}

/** The picture in a tall arch at the centre; the title centred under it. */
function coverArch(c: Ctx, s: Cover) {
  const aw = c.W * 0.24, ah = c.H * 0.56
  const ax = (c.W - aw) / 2
  shape(c, hairline(c), c.M, c.M + ah * 0.5, ax - c.M - 40, 2)
  shape(c, hairline(c), ax + aw + 40, c.M + ah * 0.5, c.W - c.M - (ax + aw + 40), 2)
  if (c.photo) picture(c, c.photo, ax, c.M * 0.7, aw, ah, { clip: 'arch' })
  else shape(c, solid(k(c).accent), ax, c.M * 0.7, aw, ah, { radius: aw / 2, animate: 'card' })
  text(c, 'title', [para(s.title)], c.M, c.M * 0.7 + ah + 30, inner(c), c.H * 0.2, 72, { align: 'center', valign: 'top', min: 28 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H - c.M - 50, inner(c), 60, 24, { color: 'textSecondary', align: 'center', min: 13, uppercase: true, tracking: 3 })
}

/** The title on the left; on the right the picture over three blocks of colour. */
function coverTriband(c: Ctx, s: Cover) {
  const x0 = c.W * 0.56
  const ph = c.photo
  const bandY = ph ? c.H * 0.64 : 0
  if (ph) picture(c, ph, x0, 0, c.W - x0, bandY)
  const bw = (c.W - x0) / 3
  ;[solid(k(c).primary), solid(k(c).accent), inkPanel(c)].forEach((f, i) => shape(c, f, x0 + i * bw, bandY, bw, c.H - bandY, { animate: i === 0 ? 'card' : false }))
  text(c, 'title', [para(s.title)], c.M, c.H * 0.2, x0 - 2 * c.M, c.H * 0.44, 86, { valign: 'bottom', min: 30 })
  shape(c, strong(c), c.M, c.H * 0.67, 90, 8)
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.7, x0 - 2 * c.M, c.H * 0.16, 26, { color: 'textSecondary', min: 14, animate: 'body' })
}

/** A tinted panel holds the picture in a rounded window; the title on the left. */
function coverWindow(c: Ctx, s: Cover) {
  const px = c.W * 0.5
  const panel = tint(c, k(c).primary, 0.85)
  shape(c, panel, px, 0, c.W - px, c.H, { animate: false })
  if (c.photo) picture(c, c.photo, px + 70, c.M + 40, c.W - px - 70 - c.M, c.H - 2 * c.M - 80, { radius: 200 })
  else shape(c, solid(k(c).accent), px + 70, c.M + 40, c.W - px - 70 - c.M, c.H - 2 * c.M - 80, { radius: 200 })
  kick(c, s.subtitle ?? '', c.M, c.H * 0.2, px - 2 * c.M, strong(c))
  text(c, 'title', [para(s.title)], c.M, c.H * 0.26, px - 2 * c.M, c.H * 0.5, 80, { valign: 'top', min: 30 })
  lineRule(c, c.M, c.H - c.M - 20, px - 2 * c.M)
}

/** The picture across the top; the title on a band of the brand colour below it. */
function coverHorizon(c: Ctx, s: Cover) {
  const split = c.H * 0.56
  if (c.photo) picture(c, c.photo, 0, 0, c.W, split)
  else shape(c, solid(k(c).accent), 0, 0, c.W, split)
  const fill = solid(k(c).primary)
  const fg = inkOn(c, fill)
  shape(c, fill, 0, split, c.W, c.H - split, { animate: false })
  const room = c.H - split - 70
  text(c, 'title', [para(s.title)], c.M, split + 36, inner(c) * 0.8, s.subtitle ? room * 0.62 : room, 72, { color: fg, valign: s.subtitle ? 'bottom' : 'middle', min: 28 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, split + 36 + room * 0.66, inner(c) * 0.8, room * 0.34, 24, { color: fg, valign: 'top', min: 13 })
}

/** A two-by-two grid on the right: the picture and three blocks of colour; the title on the left. */
function coverGrid(c: Ctx, s: Cover) {
  const x0 = c.W * 0.5
  const g = 16
  const gw = (c.W - c.M - x0 - g) / 2, gh = (c.H - 2 * c.M - g) / 2
  const fills = [null, solid(k(c).primary), solid(k(c).accent), tint(c, k(c).primary, 0.8)]
  fills.forEach((f, i) => {
    const x = x0 + (i % 2) * (gw + g), y = c.M + Math.floor(i / 2) * (gh + g)
    if (f === null) { if (c.photo) picture(c, c.photo, x, y, gw, gh, { radius: 12 }); else shape(c, tint(c, k(c).accent, 0.6), x, y, gw, gh, { radius: 12 }) }
    else shape(c, f, x, y, gw, gh, { radius: i === 3 ? gw : 12, animate: i === 1 ? 'card' : false })
  })
  text(c, 'title', [emphasised(s.title, strong(c))], c.M, c.H * 0.2, x0 - 2 * c.M, c.H * 0.46, 84, { valign: 'bottom', min: 30 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.7, x0 - 2 * c.M, c.H * 0.16, 26, { color: 'textSecondary', min: 14 })
}

/** A poster: the title in huge capitals filling the page; the picture as a tall strip on the right. */
function coverPoster(c: Ctx, s: Cover) {
  const sw = c.photo ? c.W * 0.22 : 0
  if (c.photo) picture(c, c.photo, c.W - sw, 0, sw, c.H)
  const w = c.W - sw - 2 * c.M
  text(c, 'title', [para(s.title)], c.M, c.M, w, c.H * 0.7, 150, { uppercase: true, weight: 900, valign: 'top', min: 46, lineHeight: 0.98 })
  shape(c, strong(c), c.M, c.H - c.M - 110, 120, 12)
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H - c.M - 84, w, 84, 26, { color: 'textSecondary', valign: 'bottom', min: 14 })
}

/** The first letter of the title as a giant monogram; the title and a circular picture beside it. */
function coverMonogram(c: Ctx, s: Cover) {
  const letter = [...s.title.trim()][0]?.toUpperCase() ?? 'A'
  text(c, 'metric', [para(letter)], c.M - 20, 0, c.W * 0.4, c.H, 560, { color: strong(c), valign: 'middle', min: 200, weight: 900, animate: 'card' })
  const x = c.W * 0.44
  if (c.photo) { const D = c.H * 0.34; picture(c, c.photo, c.W - c.M - D, c.M, D, D, { clip: 'circle' }) }
  text(c, 'title', [para(s.title)], x, c.H * 0.46, c.W - c.M - x, c.H * 0.3, 66, { valign: 'top', min: 26 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, c.H * 0.8, c.W - c.M - x, c.H * 0.12, 24, { color: 'textSecondary', min: 13 })
}

// ═════════════════════════════ CHARTS ═════════════════════════════

/** Chart on the left; an ink panel on the right says what it shows. */
function chartPanel(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const cw = inner(c) * 0.62
  chartEl(c, s, c.M, y, cw, c.bottom - y)
  const fill = inkPanel(c)
  const px = c.M + cw + 40
  shape(c, fill, px, y, c.W - c.M - px, c.bottom - y, { radius: 4, animate: 'card' })
  kick(c, s.series[0]?.name ?? '', px + 36, y + 36, c.W - c.M - px - 72, accentOn(c, fill))
  text(c, 'heading', [para(s.takeaway)], px + 36, y + 90, c.W - c.M - px - 72, c.bottom - y - 126, 34, { color: inkOn(c, fill), min: 16 })
}

/** Chart across the page; the takeaway on a full-width band of the accent at the foot. */
function chartBand(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const bandH = 150
  chartEl(c, s, c.M, y, inner(c), c.H - bandH - y - 30, { dataLabels: true })
  const fill = solid(k(c).accent)
  shape(c, fill, 0, c.H - bandH, c.W, bandH, { animate: 'accent' })
  text(c, 'body', [para(s.takeaway)], c.M, c.H - bandH, inner(c), bandH, 30, { color: inkOn(c, fill), valign: 'middle', min: 16 })
}

/** The left part of the slide in ink with the title and the takeaway; the chart on the page beside it. */
function chartSplit(c: Ctx, s: C<'chart'>) {
  const fill = inkPanel(c)
  const fg = inkOn(c, fill)
  const pw = c.W * 0.36
  shape(c, fill, 0, 0, pw, c.H, { animate: false })
  panelTitle(c, s.title, c.M, c.M, pw - 2 * c.M, c.H * 0.4, fg, 56)
  shape(c, accentOn(c, fill), c.M, c.H * 0.52, 80, 6)
  text(c, 'body', [para(s.takeaway)], c.M, c.H * 0.55, pw - 2 * c.M, c.bottom - c.H * 0.55, 26, { color: fg, min: 14 })
  chartEl(c, s, pw + c.M, c.M, c.W - pw - 2 * c.M, c.bottom - c.M, { legend: 'bottom' })
}

/** Three figures worked out from the chart's own data (first, last, change), then the chart with its values on it. */
function chartKpis(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const st = seriesStats(s)
  const cells = [
    st.first !== undefined ? [s.labels[0] ?? '', withUnit(fmt(st.first), s.unit)] : null,
    st.last !== undefined ? [s.labels[(s.series[0]?.values.length ?? 1) - 1] ?? '', withUnit(fmt(st.last), s.unit)] : null,
    st.change !== undefined ? ['Δ', `${st.change >= 0 ? '+' : ''}${fmt(st.change)}%`] : null,
  ].filter((x): x is string[] => !!x)
  const cw = inner(c) / Math.max(1, cells.length)
  cells.forEach(([label, value], i) => {
    const x = c.M + i * cw
    kick(c, label!, x, y, cw - 24, strong(c))
    text(c, 'metric', [para(value!)], x, y + 36, cw - 24, 90, 64, { min: 26, animate: 'metric' })
    if (i > 0) shape(c, hairline(c), x - 12, y, 2, 124)
  })
  const cy = y + 150
  chartEl(c, s, c.M, cy, inner(c) * 0.7, c.bottom - cy, { dataLabels: true })
  text(c, 'body', [para(s.takeaway)], c.M + inner(c) * 0.73, cy, inner(c) * 0.27, c.bottom - cy, 24, { color: 'textSecondary', valign: 'middle', min: 13 })
}

/** The chart in a card with a tab naming its range; the takeaway under the card. */
function chartTab(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title) + 36
  const face = tint(c, k(c).primary, 0.94)
  const range = `${s.labels[0] ?? ''} – ${s.labels[s.labels.length - 1] ?? ''}`
  shape(c, face, c.M, y - 46, 360, 56, { radius: 10 })
  text(c, 'caption', [para(range)], c.M + 20, y - 46, 320, 46, 20, { color: inkOn(c, face), valign: 'middle', min: 12, weight: 700, animate: false })
  const ch = c.bottom - y - 90
  shape(c, face, c.M, y, inner(c), ch, { radius: 10, animate: 'card' })
  chartEl(c, s, c.M + 30, y + 24, inner(c) - 60, ch - 48)
  text(c, 'body', [para(s.takeaway)], c.M, y + ch + 16, inner(c), 74, 24, { color: 'textSecondary', valign: 'middle', min: 13 })
}

/** The chart on the left; on the right each series' latest figure, large, under its name. */
function chartLatest(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const cw = inner(c) * 0.64
  chartEl(c, s, c.M, y, cw, c.bottom - y, { legend: 'none' })
  const x = c.M + cw + 56
  const w = c.W - c.M - x
  const ser = s.series.slice(0, 3)
  const rh = Math.min(170, (c.bottom - y - 150) / ser.length)
  ser.forEach((se, i) => {
    const ry = y + i * rh
    kick(c, se.name, x, ry, w, i % 2 ? strong2(c) : strong(c))
    const last = se.values[se.values.length - 1]
    text(c, 'metric', [para(last === undefined ? '–' : withUnit(fmt(last), s.unit))], x, ry + 36, w, rh - 50, 72, { min: 24 })
  })
  text(c, 'body', [para(s.takeaway)], x, y + ser.length * rh + 10, w, c.bottom - (y + ser.length * rh + 10), 22, { color: 'textSecondary', min: 12 })
}

/** The chart on lined paper beside a margin line; the takeaway written under it. */
function chartNotebook(c: Ctx, s: C<'chart'>) {
  for (let yy = c.M + 120; yy < c.H - 10; yy += 58) shape(c, tint(c, k(c).primary, 0.85), 0, yy, c.W, 2, { decorative: true })
  shape(c, strong2(c), c.M + 60, 0, 3, c.H, { decorative: true })
  const x = c.M + 100
  const y = header(c, s.title, { x, width: c.W - c.M - x })
  const face = k(c).surface
  shape(c, face, x, y, c.W - c.M - x, c.bottom - y - 110, { radius: 6, stroke: mix(k(c).textPrimary, face, 0.85), strokeWidth: 2, animate: 'card' })
  chartEl(c, s, x + 24, y + 20, c.W - c.M - x - 48, c.bottom - y - 150)
  text(c, 'body', [para(s.takeaway)], x, c.bottom - 96, c.W - c.M - x, 96, 26, { color: 'textSecondary', valign: 'middle', min: 13 })
}

/** The chart in a tinted card with its values shown; the takeaway in a pill of the accent across the top of the card. */
function chartCard(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title) + 30
  const face = tint(c, k(c).accent, 0.9)
  shape(c, face, c.M, y, inner(c), c.bottom - y, { radius: 24, animate: 'card' })
  const pill = solid(k(c).accent)
  const pw = inner(c) * 0.6
  shape(c, pill, c.M + inner(c) - pw - 30, y - 30, pw, 80, { radius: 40 })
  text(c, 'caption', [para(s.takeaway)], c.M + inner(c) - pw - 6, y - 30, pw - 48, 80, 20, { color: inkOn(c, pill), valign: 'middle', min: 11 })
  chartEl(c, s, c.M + 36, y + 70, inner(c) - 72, c.bottom - y - 100, { dataLabels: true })
}

/** The title and takeaway in a column on the left under an accent rule; the chart with a trend line on the right. */
function chartSide(c: Ctx, s: C<'chart'>) {
  const lw = inner(c) * 0.32
  const y = header(c, s.title, { width: lw })
  shape(c, strong(c), c.M, y + 10, 90, 6)
  text(c, 'body', [para(s.takeaway)], c.M, y + 40, lw, c.bottom - y - 40, 28, { min: 14 })
  chartEl(c, s, c.M + lw + 60, c.M, inner(c) - lw - 60, c.bottom - c.M, { trendline: s.chartType === 'bar' || s.chartType === 'line' })
}

/** The takeaway as the headline, under the title in small capitals; the chart between two rules. */
function chartHeadline(c: Ctx, s: C<'chart'>) {
  kick(c, s.title, c.M, c.M, inner(c), strong(c))
  const hh = Math.min(200, textNeed(c, 'title', [para(s.takeaway)], inner(c), 50) + 10)
  text(c, 'title', [para(s.takeaway)], c.M, c.M + 44, inner(c), hh, 50, { min: 24 })
  const y = c.M + 44 + hh + 24
  lineRule(c, c.M, y, inner(c))
  chartEl(c, s, c.M, y + 20, inner(c), c.bottom - y - 40)
  lineRule(c, c.M, c.bottom - 2, inner(c))
}

/** The chart in a thin frame marked at the corners; the takeaway under it. */
function chartTicks(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const h = c.bottom - y - 100
  const t = 36
  for (const [x, yy, w, hh] of [[c.M, y, t, 3], [c.M, y, 3, t], [c.W - c.M - t, y, t, 3], [c.W - c.M - 3, y, 3, t], [c.M, y + h - 3, t, 3], [c.M, y + h - t, 3, t], [c.W - c.M - t, y + h - 3, t, 3], [c.W - c.M - 3, y + h - t, 3, t]] as const) shape(c, strong(c), x, yy, w, hh)
  chartEl(c, s, c.M + 30, y + 24, inner(c) - 60, h - 48)
  text(c, 'body', [para(s.takeaway)], c.M, y + h + 16, inner(c), 84, 24, { color: 'textSecondary', valign: 'middle', min: 13 })
}

/** A tinted strip across the top holds the title and the takeaway; the chart below it. */
function chartStrip(c: Ctx, s: C<'chart'>) {
  const sh = 250
  const face = tint(c, k(c).primary, 0.82)
  shape(c, face, 0, 0, c.W, sh, { animate: false })
  panelTitle(c, s.title, c.M, c.M * 0.7, inner(c) * 0.55, sh - c.M * 1.4, inkOn(c, face), 52)
  text(c, 'body', [para(s.takeaway)], c.M + inner(c) * 0.58, c.M * 0.7, inner(c) * 0.42, sh - c.M * 1.4, 24, { color: inkOn(c, face), valign: 'middle', min: 13 })
  chartEl(c, s, c.M, sh + 40, inner(c), c.bottom - sh - 40, { legend: 'right' })
}

/** The chart alone, large, values on the bars; the takeaway as one small line under the title. */
function chartMinimal(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  text(c, 'caption', [para(s.takeaway)], c.M, y - 6, inner(c), 56, 22, { color: strong(c), min: 13, weight: 700 })
  chartEl(c, s, c.M, y + 70, inner(c), c.bottom - y - 70, { legend: 'none', dataLabels: true })
}

/** The chart; a large disc of the accent overlaps its corner with the first series' latest figure. */
function chartCircle(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title, { width: inner(c) * 0.7 })
  chartEl(c, s, c.M, y, inner(c) * 0.76, c.bottom - y - 90)
  const D = 300
  const fill = solid(k(c).accent)
  const dx = c.W - c.M - D, dy = c.M + 20
  shape(c, fill, dx, dy, D, D, { shape: 'ellipse', animate: 'card' })
  const last = s.series[0]?.values[s.series[0].values.length - 1]
  text(c, 'metric', [para(last === undefined ? '–' : withUnit(fmt(last), s.unit))], dx + 30, dy + 70, D - 60, 110, 72, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 24 })
  text(c, 'caption', [para(s.series[0]?.name ?? '')], dx + 40, dy + 180, D - 80, 60, 20, { color: onBg(c, fill), align: 'center', min: 11, animate: false })
  text(c, 'body', [para(s.takeaway)], c.M, c.bottom - 76, inner(c), 76, 24, { color: 'textSecondary', valign: 'middle', min: 13 })
}

/** The chart on the left; on the right the five largest categories with their figures, as a ranked list. */
function chartShare(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const cw = inner(c) * 0.52
  chartEl(c, s, c.M, y, cw, c.bottom - y, { legend: 'none' })
  const vals = s.series[0]?.values ?? []
  const ranked = s.labels.map((l, i) => ({ l, v: vals[i] })).filter((x): x is { l: string; v: number } => x.v !== undefined).sort((a, b) => b.v - a.v).slice(0, 5)
  const x = c.M + cw + 64, w = c.W - c.M - x
  const rh = Math.min(96, (c.bottom - y - 130) / Math.max(1, ranked.length))
  ranked.forEach((r, i) => {
    const ry = y + i * rh
    shape(c, solid(stepFill(c, i, ranked.length)), x, ry + rh / 2 - 12, 24, 24, { radius: 6 })
    text(c, 'heading', [para(r.l)], x + 44, ry, w * 0.6, rh, 26, { valign: 'middle', min: 13, animate: false })
    text(c, 'metric', [para(withUnit(fmt(r.v), s.unit))], x + w * 0.62, ry, w * 0.38, rh, 36, { color: strong(c), align: 'right', valign: 'middle', min: 16, animate: false })
    lineRule(c, x, ry + rh - 2, w)
  })
  text(c, 'body', [para(s.takeaway)], x, y + ranked.length * rh + 16, w, c.bottom - (y + ranked.length * rh + 16), 22, { color: 'textSecondary', min: 12 })
}

// ═════════════════════════════ TABLES ═════════════════════════════

const T = (c: Ctx) => ({ hair: hairline(c), ink: inkPanel(c), tintP: tint(c, k(c).primary, 0.92), tintA: tint(c, k(c).accent, 0.85) })

/** Hairline rows, the header in the accent with no fill: an editorial table. */
function tableHairline(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  tableEl(c, s, c.M, y, inner(c), tableH(s, c.bottom - y), { headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: 'none', textColor: k(c).textPrimary, borderColor: T(c).hair })
}
/** A header in ink, light alternate rows. */
function tableInk(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const t = T(c)
  tableEl(c, s, c.M, y, inner(c), tableH(s, c.bottom - y), { headerFill: t.ink, headerColor: inkOn(c, t.ink), rowFill: c.bodyBg, altRowFill: t.tintP, textColor: inkOn(c, t.tintP), borderColor: t.hair })
}
/** A header in the accent; the first column tinted like row labels. */
function tableAccent(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const fill = solid(k(c).accent)
  const lab = tint(c, k(c).accent, 0.85)
  tableEl(c, s, c.M, y, inner(c), tableH(s, c.bottom - y), { headerFill: fill, headerColor: inkOn(c, fill), rowFill: c.bodyBg, altRowFill: c.bodyBg, textColor: inkOn(c, c.bodyBg), borderColor: hairline(c), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: lab })) })
}
/** No lines and no fills: the figures stand alone, the header in small capitals of the accent. */
function tableMinimal(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  tableEl(c, s, c.M, y + 20, inner(c), tableH(s, c.bottom - y - 20), { headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: 'none', textColor: k(c).textPrimary, borderColor: c.bodyBg })
}
/** Zebra rows; the largest figure of every numeric column picked out in the accent. */
function tableMax(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const t = T(c)
  const head = solid(k(c).primary)
  tableEl(c, s, c.M, y, inner(c), tableH(s, c.bottom - y), { headerFill: head, headerColor: inkOn(c, head), rowFill: c.bodyBg, altRowFill: t.tintP, textColor: inkOn(c, t.tintP), borderColor: t.hair, highlights: maxCells(s, t.tintA) })
}
/** A table under a header band of the brand colour that runs off both edges of the slide. */
function tableBanded(c: Ctx, s: C<'table'>) {
  const fill = solid(k(c).primary)
  shape(c, fill, 0, 0, c.W, 200, { animate: false })
  panelTitle(c, s.title, c.M, c.M * 0.6, inner(c), 200 - c.M * 1.2, inkOn(c, fill), 52)
  tableEl(c, s, c.M, 250, inner(c), tableH(s, c.bottom - 250), { headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: tint(c, k(c).primary, 0.94), textColor: k(c).textPrimary, borderColor: hairline(c) })
}
/** A table inside a double frame. */
function tableFramed(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const h = tableH(s, c.bottom - y - 60)
  shape(c, 'none', c.M, y, inner(c), h + 60, { stroke: mix(k(c).textPrimary, c.bodyBg, 0.3), strokeWidth: 3 })
  shape(c, 'none', c.M + 12, y + 12, inner(c) - 24, h + 36, { stroke: hairline(c), strokeWidth: 2 })
  tableEl(c, s, c.M + 30, y + 30, inner(c) - 60, h, { headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: 'none', textColor: k(c).textPrimary, borderColor: hairline(c) })
}
/** Strong zebra stripes and a header of the brand colour. */
function tableZebra(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const head = solid(k(c).primary)
  const alt = tint(c, k(c).accent, 0.82)
  tableEl(c, s, c.M, y, inner(c), tableH(s, c.bottom - y), { headerFill: head, headerColor: inkOn(c, head), rowFill: c.bodyBg, altRowFill: alt, textColor: inkOn(c, alt), borderColor: c.bodyBg })
}
/** For dark designs: lifted rows on the dark page, a header of the brand colour. */
function tableDark(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const head = solid(k(c).primary)
  const row = mix(c.bodyBg, '#FFFFFF', 0.06), alt = mix(c.bodyBg, '#FFFFFF', 0.12)
  tableEl(c, s, c.M, y, inner(c), tableH(s, c.bottom - y), { headerFill: head, headerColor: inkOn(c, head), rowFill: row, altRowFill: alt, textColor: inkOn(c, alt), borderColor: c.bodyBg })
}
/** The last row (the total, the answer) highlighted in the accent. */
function tableLastRow(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const last = tint(c, k(c).accent, 0.75)
  tableEl(c, s, c.M, y, inner(c), tableH(s, c.bottom - y), { headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: 'none', textColor: inkOn(c, last), borderColor: hairline(c), highlights: s.header.map((_, col) => ({ row: s.rows.length - 1, column: col, fill: last })) })
}
/** A tinted panel on the left names the table and its columns; the table on the right. */
function tableSidePanel(c: Ctx, s: C<'table'>) {
  const pw = inner(c) * 0.3
  const face = tint(c, k(c).primary, 0.88)
  shape(c, face, c.M, c.M, pw, c.bottom - c.M, { radius: 8, animate: 'card' })
  panelTitle(c, s.title, c.M + 32, c.M + 32, pw - 64, 220, inkOn(c, face), 44)
  s.header.forEach((h, i) => kick(c, `${n2(i)}  ${h}`, c.M + 32, c.M + 280 + i * 48, pw - 64, inkOn(c, face)))
  const x = c.M + pw + 48
  tableEl(c, s, x, c.M, c.W - c.M - x, tableH(s, c.bottom - c.M), { headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: T(c).tintP, textColor: k(c).textPrimary, borderColor: hairline(c) })
}
/** Soft tinted rows with no lines. */
function tableTinted(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const a = tint(c, k(c).primary, 0.9), b = tint(c, k(c).primary, 0.8)
  tableEl(c, s, c.M, y, inner(c), tableH(s, c.bottom - y), { headerFill: solid(k(c).primary), headerColor: inkOn(c, solid(k(c).primary)), rowFill: a, altRowFill: b, textColor: inkOn(c, b), borderColor: c.bodyBg })
}
/** The first column (the row names) on a block of the accent; the figures plain. */
function tableFirstCol(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const lab = solid(k(c).accent)
  tableEl(c, s, c.M, y, inner(c), tableH(s, c.bottom - y), { headerFill: 'none', headerColor: strong(c), rowFill: 'none', altRowFill: 'none', textColor: inkOn(c, c.bodyBg), borderColor: hairline(c), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: tint(c, lab, 0.7) })) })
}
/** The table narrower and centred, a thick accent bar down its left side. */
function tableStamp(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const w = inner(c) * 0.82
  const x = c.M + (inner(c) - w) / 2
  const h = tableH(s, c.bottom - y)
  shape(c, strong(c), x - 28, y, 12, h, { animate: 'accent' })
  const head = inkPanel(c)
  tableEl(c, s, x, y, w, h, { headerFill: head, headerColor: inkOn(c, head), rowFill: c.bodyBg, altRowFill: c.bodyBg, textColor: k(c).textPrimary, borderColor: hairline(c) })
}
/** The table on a raised card. */
function tableCard(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const h = tableH(s, c.bottom - y - 60)
  const face = k(c).surface
  shape(c, k(c).textPrimary, c.M + 14, y + 16, inner(c), h + 60, { radius: 20, opacity: 0.1 })
  shape(c, face, c.M, y, inner(c), h + 60, { radius: 20, animate: 'card' })
  tableEl(c, s, c.M + 30, y + 30, inner(c) - 60, h, { headerFill: 'none', headerColor: accentOn(c, face), rowFill: face, altRowFill: face, textColor: inkOn(c, face), borderColor: mix(k(c).textPrimary, face, 0.85) })
}

// ═════════════════════════════ DATA ═════════════════════════════

/** Each figure as a row with a bar that fills to its share (percentages), the figure at the end of the bar. */
function metricsProgress(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const rh = Math.min(170, (c.bottom - y) / n)
  const lw = inner(c) * 0.3, tx = c.M + lw + 30, tw = inner(c) - lw - 30 - 200
  s.metrics.forEach((m, i) => {
    const ry = y + i * rh
    text(c, 'heading', [para(m.label)], c.M, ry, lw, m.detail ? rh * 0.5 : rh, 28, { valign: m.detail ? 'bottom' : 'middle', min: 14 })
    if (m.detail) text(c, 'caption', [para(m.detail)], c.M, ry + rh * 0.52, lw, rh * 0.46, 18, { color: 'textSecondary', min: 11, animate: false })
    const pct = /%$/.test(m.value.trim()) ? num(m.value) : NaN
    const frac = Number.isFinite(pct) && pct >= 0 && pct <= 100 ? Math.max(0.04, pct / 100) : 1 - i * (0.6 / Math.max(1, n - 1))
    shape(c, tint(c, k(c).primary, 0.88), tx, ry + rh / 2 - 16, tw, 32, { radius: 16 })
    shape(c, solid(i % 2 ? k(c).accent : k(c).primary), tx, ry + rh / 2 - 16, tw * frac, 32, { radius: 16, animate: 'accent' })
    text(c, 'metric', [para(m.value)], tx + tw + 24, ry, 176, rh, 52, { color: i % 2 ? strong2(c) : strong(c), valign: 'middle', min: 20, animate: false })
  })
}

/** The figures side by side, divided by slanted strokes; label and note under each. */
function metricsSlash(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const cw = inner(c) / n
  const top = y + (c.bottom - y) * 0.18
  s.metrics.forEach((m, i) => {
    const x = c.M + i * cw
    if (i > 0) shape(c, strong(c), x - 6, top, 6, 220, { rotation: 16 })
    text(c, 'metric', [para(m.value)], x + 30, top, cw - 60, 140, 104, { color: i % 2 ? strong2(c) : strong(c), min: 30 })
    text(c, 'heading', [para(m.label)], x + 30, top + 160, cw - 60, 90, 28, { min: 14, animate: 'body' })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 30, top + 256, cw - 60, c.bottom - top - 256, 20, { color: 'textSecondary', min: 12, animate: false })
  })
}

/** The title in a column on the left; the figures in a two-by-two grid divided by a cross of hairlines. */
function metricsQuad(c: Ctx, s: C<'metrics'>) {
  const lw = inner(c) * 0.3
  header(c, s.title, { width: lw })
  const x0 = c.M + lw + 60, w = c.W - c.M - x0
  const cols = 2, rows = Math.ceil(s.metrics.length / 2)
  const cw = w / cols, ch = (c.bottom - c.M) / rows
  shape(c, hairline(c), x0 + cw - 1, c.M, 2, c.bottom - c.M)
  if (rows > 1) shape(c, hairline(c), x0, c.M + ch - 1, w, 2)
  s.metrics.forEach((m, i) => {
    const x = x0 + (i % cols) * cw + 40, y = c.M + Math.floor(i / cols) * ch + 30
    text(c, 'metric', [para(m.value)], x, y, cw - 80, 120, 88, { color: i % 2 ? strong2(c) : strong(c), min: 28 })
    text(c, 'heading', [para(m.label)], x, y + 128, cw - 80, 80, 26, { min: 13, animate: 'body' })
    if (m.detail) text(c, 'caption', [para(m.detail)], x, y + 212, cw - 80, ch - 262, 18, { color: 'textSecondary', min: 11, animate: false })
  })
}

/** Figures on tiles of colour of different sizes (the first one large). */
function metricsMosaic(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const g = 16
  const h = c.bottom - y, w = inner(c)
  const fills = [solid(k(c).primary), solid(k(c).accent), inkPanel(c), tint(c, k(c).primary, 0.8)]
  const boxes = n === 2 ? [[0, 0, 0.6, 1], [0.6, 0, 0.4, 1]] : n === 3 ? [[0, 0, 0.55, 1], [0.55, 0, 0.45, 0.5], [0.55, 0.5, 0.45, 0.5]] : [[0, 0, 0.55, 0.55], [0.55, 0, 0.45, 0.55], [0, 0.55, 0.35, 0.45], [0.35, 0.55, 0.65, 0.45]]
  s.metrics.forEach((m, i) => {
    const [bx, by, bw, bh] = boxes[i]!
    const x = c.M + bx! * w + (bx! ? g / 2 : 0), yy = y + by! * h + (by! ? g / 2 : 0)
    const ww = bw! * w - g / 2, hh = bh! * h - g / 2
    const fill = fills[i]!
    const fg = inkOn(c, fill)
    shape(c, fill, x, yy, ww, hh, { radius: 16, animate: 'card' })
    text(c, 'metric', [para(m.value)], x + 32, yy + 24, ww - 64, Math.min(150, hh * 0.45), i === 0 ? 110 : 72, { color: fg, min: 26 })
    text(c, 'heading', [para(m.label)], x + 32, yy + 24 + Math.min(150, hh * 0.45), ww - 64, hh * 0.25, 26, { color: fg, min: 13, animate: 'body' })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 32, yy + 30 + Math.min(150, hh * 0.45) + hh * 0.25, ww - 64, hh - (54 + Math.min(150, hh * 0.45) + hh * 0.25), 18, { color: fg, min: 11, animate: false })
  })
}

/** Stages as chevrons in a row, each lower than the one before; the figure inside, the note under it. */
function funnelChevrons(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const cw = inner(c) / n
  const H0 = Math.min(260, (c.bottom - y) * 0.46)
  const mid = y + H0 / 2 + 20
  s.stages.forEach((st, i) => {
    const h = H0 * (1 - 0.12 * i)
    const x = c.M + i * cw
    const fill = solid(stepFill(c, i, n))
    shape(c, fill, x, mid - h / 2, cw + (i < n - 1 ? 20 : 0), h, { shape: 'chevron', animate: 'card' })
    const fg = onBg(c, fill)
    text(c, 'heading', [para(st.label)], x + 44, mid - h / 2 + 10, cw - 80, h * 0.5 - 10, 22, { color: fg, valign: 'bottom', min: 11, animate: false })
    if (st.value) text(c, 'metric', [para(st.value)], x + 44, mid, cw - 80, h * 0.4, 36, { color: fg, valign: 'top', min: 14, animate: false })
    if (st.detail) text(c, 'caption', [para(st.detail)], x + 10, mid + H0 / 2 + 30, cw - 30, c.bottom - (mid + H0 / 2 + 30), 20, { color: 'textSecondary', min: 11, animate: false })
  })
}

/** The figure on a round stamp of the accent, tilted; the meaning and context on the left. */
function bigNumberStamp(c: Ctx, s: C<'big-number'>) {
  const D = Math.min(c.H * 0.6, inner(c) * 0.36)
  const dx = c.W - c.M - D - 20, dy = (c.H - D) / 2
  const fill = solid(k(c).accent)
  shape(c, fill, dx, dy, D, D, { shape: 'ellipse', animate: 'card' })
  shape(c, 'none', dx + 18, dy + 18, D - 36, D - 36, { shape: 'ellipse', stroke: onBg(c, fill), strokeWidth: 3 })
  text(c, 'metric', [para(s.value)], dx + D * 0.14, dy + D * 0.3, D * 0.72, D * 0.4, s.value.length <= 4 ? 150 : 100, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 34, weight: 900, rotation: -8 })
  const lw = dx - c.M - 80
  if (s.title) kick(c, s.title, c.M, c.M + 20, lw, strong(c))
  text(c, 'title', [para(s.label)], c.M, c.M + 70, lw, c.H * 0.4, 56, { valign: 'top', min: 24 })
  if (s.context.length) text(c, 'body', s.context.map((b) => para(b, 'bullet')), c.M, c.M + 90 + c.H * 0.4, lw, c.bottom - (c.M + 90 + c.H * 0.4), 24, { color: 'textSecondary', min: 13, byParagraph: true })
}

/** The figure huge with a thick accent line under it; the meaning beside it; the context as numbered notes below. */
function bigNumberUnderline(c: Ctx, s: C<'big-number'>) {
  if (s.title) kick(c, s.title, c.M, c.M, inner(c), strong(c))
  const top = c.M + 60
  const size = s.value.length <= 4 ? 260 : s.value.length <= 7 ? 200 : 150
  text(c, 'metric', [para(s.value)], c.M, top, inner(c) * 0.56, c.H * 0.4, size, { valign: 'bottom', min: 60, weight: 900 })
  shape(c, strong(c), c.M, top + c.H * 0.4 + 14, inner(c) * 0.42, 18, { animate: 'accent' })
  text(c, 'heading', [para(s.label)], c.M + inner(c) * 0.6, top, inner(c) * 0.4, c.H * 0.4, 42, { valign: 'bottom', min: 18, animate: 'body' })
  const n = Math.max(1, s.context.length)
  const cw = (inner(c) - 40 * (n - 1)) / n
  const cy = top + c.H * 0.4 + 70
  s.context.forEach((t, i) => {
    const x = c.M + i * (cw + 40)
    kick(c, n2(i), x, cy, cw, strong(c))
    text(c, 'body', [para(t)], x, cy + 40, cw, c.bottom - cy - 40, 22, { color: 'textSecondary', min: 12, animate: false })
  })
}

// ═════════════════════════════ DIAGRAMS ═════════════════════════════

/** The picture in a large circle with a ring of the accent offset behind it; the words on the right. */
function splitCircle(c: Ctx, s: C<'split-image-text'>) {
  const D = Math.min(c.H - 2 * c.M, c.W * 0.38)
  const x = c.M, y = (c.H - D) / 2
  shape(c, 'none', x + 36, y - 10, D, D, { shape: 'ellipse', stroke: strong(c), strokeWidth: 6 })
  contentImage(c, s, x, y, D, D, 0, { clip: 'circle' })
  const tx = x + D + 110
  const ty = header(c, s.title, { x: tx, width: c.W - c.M - tx })
  text(c, 'body', s.bullets.map((b) => para(b, 'bullet')), tx, ty, c.W - c.M - tx, c.bottom - ty, 30, { min: 16, byParagraph: true })
}

/** The picture as a print with a white border, tilted and taped; the words on the left. */
function splitPolaroid(c: Ctx, s: C<'split-image-text'>) {
  const fw = c.W * 0.36, fh = c.H * 0.74
  const fx = c.W - c.M - fw, fy = (c.H - fh) / 2
  shape(c, k(c).textPrimary, fx + 16, fy + 18, fw, fh, { rotation: 3, opacity: 0.14 })
  shape(c, '#FFFFFF', fx, fy, fw, fh, { rotation: 3, animate: 'card' })
  contentImage(c, s, fx + 26, fy + 26, fw - 52, fh - 130, 0, { rotation: 3 })
  shape(c, solid(k(c).accent), fx + fw / 2 - 80, fy - 20, 160, 44, { rotation: -5, opacity: 0.85 })
  const tw = fx - c.M - 90
  const y = header(c, s.title, { width: tw })
  text(c, 'body', s.bullets.map((b) => para(b, 'bullet')), c.M, y, tw, c.bottom - y, 30, { min: 16, byParagraph: true })
}

/** The picture on a large tile beside two small tiles of colour; the words on the left. */
function splitTile(c: Ctx, s: C<'split-image-text'>) {
  const g = 16
  const big = c.W * 0.3, small = c.W * 0.11
  const bx = c.W - c.M - big
  contentImage(c, s, bx, c.M, big, c.bottom - c.M, 16)
  const sx = bx - g - small
  const sh = (c.bottom - c.M - g) / 2
  shape(c, solid(k(c).accent), sx, c.M, small, sh, { radius: 16, animate: 'card' })
  shape(c, tint(c, k(c).primary, 0.8), sx, c.M + sh + g, small, sh, { radius: small / 2 })
  const tw = sx - c.M - 70
  const y = header(c, s.title, { width: tw })
  text(c, 'body', s.bullets.map((b) => para(b, 'bullet')), c.M, y, tw, c.bottom - y, 28, { min: 15, byParagraph: true })
}

/** Hexagons in a row, numbered and named inside; the explanation under each. */
function pillarsHexes(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) { const h = Math.min(96, textNeed(c, 'body', [para(s.intro)], inner(c), 22) + 8); text(c, 'body', [para(s.intro)], c.M, y, inner(c), h, 22, { color: 'textSecondary', min: 13 }); y += h + 20 }
  const n = s.pillars.length
  const cw = inner(c) / n
  const hw = Math.min(cw - 30, 330), hh = hw * 0.86
  const HEX: [number, number][] = [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]]
  s.pillars.forEach((p, i) => {
    const cx = c.M + cw * (i + 0.5)
    const fill = solid(stepFill(c, i, n))
    const fg = onBg(c, fill)
    shape(c, fill, cx - hw / 2, y, hw, hh, { shape: 'polygon', points: HEX, animate: 'card' })
    text(c, 'metric', [para(n2(i))], cx - hw * 0.3, y + hh * 0.14, hw * 0.6, hh * 0.26, 40, { color: fg, align: 'center', valign: 'middle', min: 16, animate: false })
    text(c, 'heading', [para(p.heading)], cx - hw * 0.34, y + hh * 0.42, hw * 0.68, hh * 0.44, 24, { color: fg, align: 'center', valign: 'top', min: 12, animate: false })
    text(c, 'body', [para(p.detail)], cx - cw / 2 + 16, y + hh + 24, cw - 32, c.bottom - (y + hh + 24), 22, { color: 'textSecondary', align: 'center', min: 12, animate: false })
  })
}

/** Cards that step up and down alternately, each with a band of colour across its top. */
function pillarsStaggered(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) { const h = Math.min(96, textNeed(c, 'body', [para(s.intro)], inner(c), 22) + 8); text(c, 'body', [para(s.intro)], c.M, y, inner(c), h, 22, { color: 'textSecondary', min: 13 }); y += h + 20 }
  const n = s.pillars.length
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const off = 70
  const ch = Math.min(c.bottom - y - off, 230 + Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 56, 22))) + 30)
  const face = tint(c, k(c).primary, 0.93)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap), py = y + (i % 2 ? off : 0)
    shape(c, face, x, py, cw, ch, { radius: 18, animate: 'card' })
    shape(c, solid(stepFill(c, i, n)), x, py, cw, 18, { radius: 9 })
    text(c, 'metric', [para(n2(i))], x + 28, py + 40, cw - 56, 64, 44, { color: accentOn(c, face), min: 18, animate: false })
    text(c, 'heading', [para(p.heading)], x + 28, py + 112, cw - 56, 90, 28, { color: inkOn(c, face), min: 14 })
    text(c, 'body', [para(p.detail)], x + 28, py + 210, cw - 56, ch - 230, 22, { color: inkOn(c, face), min: 12, animate: false })
  })
}

/** Blocks stacked like a wall, each a little narrower than the one under it; the name on the block, the explanation beside it. */
function pillarsBlocks(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) { const h = Math.min(90, textNeed(c, 'body', [para(s.intro)], inner(c), 22) + 8); text(c, 'body', [para(s.intro)], c.M, y, inner(c), h, 22, { color: 'textSecondary', min: 13 }); y += h + 16 }
  const n = s.pillars.length
  const gap = 12
  const bh = (c.bottom - y - gap * (n - 1)) / n
  s.pillars.forEach((p, i) => {
    const step = (n - 1 - i) * 50
    const x = c.M + step, w = inner(c) - 2 * step
    const ry = y + i * (bh + gap)
    const fill = solid(stepFill(c, n - 1 - i, n))
    const fg = onBg(c, fill)
    shape(c, fill, x, ry, w, bh, { radius: 8, animate: 'card' })
    text(c, 'heading', [para(p.heading)], x + 36, ry, w * 0.32, bh, 28, { color: fg, valign: 'middle', min: 13, animate: false })
    text(c, 'body', [para(p.detail)], x + 36 + w * 0.34, ry + 8, w * 0.66 - 72, bh - 16, 22, { color: fg, valign: 'middle', min: 11, animate: false })
  })
}

/** Steps as blocks rising from left to right like a staircase; number, name and explanation on each. */
function stepsStairs(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const gap = 12
  const bw = (inner(c) - gap * (n - 1)) / n
  const room = c.bottom - y
  const base = Math.min(room, Math.max(280, room * 0.5))
  const rise = n > 1 ? (room - base) / (n - 1) : 0
  s.steps.forEach((st, i) => {
    const h = base + rise * i
    const x = c.M + i * (bw + gap), by = c.bottom - h
    const fill = solid(stepFill(c, i, n))
    const fg = onBg(c, fill)
    shape(c, fill, x, by, bw, h, { radius: 8, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x + 24, by + 20, bw - 48, 56, 40, { color: fg, min: 16, animate: false })
    text(c, 'heading', [para(st.label)], x + 24, by + 80, bw - 48, 70, 24, { color: fg, min: 12, animate: false })
    text(c, 'caption', [para(st.detail)], x + 24, by + 154, bw - 48, Math.max(60, h - 174), 18, { color: fg, min: 11, animate: false })
  })
}

/** Large arrows in a row, each with its number and name inside; the explanation under each. */
function stepsArrows(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const aw = inner(c) / n
  const ah = Math.min(220, (c.bottom - y) * 0.42)
  const ARROW: [number, number][] = [[0, 0], [0.84, 0], [1, 0.5], [0.84, 1], [0, 1], [0.12, 0.5]]
  s.steps.forEach((st, i) => {
    const x = c.M + i * aw
    const fill = solid(stepFill(c, i, n))
    const fg = onBg(c, fill)
    shape(c, fill, x, y, aw + 24, ah, { shape: 'polygon', points: ARROW, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x + aw * 0.18, y + 16, aw * 0.6, ah * 0.36, 36, { color: fg, min: 14, animate: false })
    text(c, 'heading', [para(st.label)], x + aw * 0.18, y + ah * 0.42, aw * 0.62, ah * 0.5, 24, { color: fg, min: 11, animate: false })
    text(c, 'body', [para(st.detail)], x + 16, y + ah + 30, aw - 40, c.bottom - (y + ah + 30), 22, { color: 'textSecondary', min: 12, animate: false })
  })
}

/** A line across the slide with a pin for each step; a card hangs under each pin. */
function stepsCheckpoints(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const cw = inner(c) / n
  const ly = y + 30
  shape(c, strong(c), c.M, ly - 3, inner(c), 6, { radius: 3, animate: 'accent' })
  const face = tint(c, k(c).primary, 0.92)
  // the cards hang only as low as their words need
  const cardH = Math.min(c.bottom - ly - 60, 130 + Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 68, 20))) + 40)
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * (i + 0.5)
    shape(c, strong2(c), cx - 2, ly, 4, 60)
    const pin = solid(stepFill(c, i, n))
    shape(c, pin, cx - 26, ly - 26, 52, 52, { shape: 'ellipse', animate: 'card' })
    text(c, 'caption', [para(String(i + 1))], cx - 26, ly - 26, 52, 52, 20, { color: onBg(c, pin), align: 'center', valign: 'middle', min: 11, animate: false, weight: 800 })
    const x = cx - cw / 2 + 12, top = ly + 60
    shape(c, face, x, top, cw - 24, cardH, { radius: 12 })
    text(c, 'heading', [para(st.label)], x + 22, top + 22, cw - 68, 80, 26, { color: inkOn(c, face), min: 13 })
    text(c, 'body', [para(st.detail)], x + 22, top + 108, cw - 68, cardH - 128, 20, { color: inkOn(c, face), min: 11, animate: false })
  })
}

/** Each step as a calendar page: a coloured top with the date and two binding rings, the note on the page. */
function stepsCalendar(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title) + 20
  const n = s.steps.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const need = 130 + Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 48, 22))) + 40
  const { h, lift } = hug(c.bottom - y, need)
  const face = k(c).surface
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap), top = y + lift
    const head = solid(stepFill(c, i, n))
    shape(c, face, x, top, cw, h, { radius: 10, stroke: mix(k(c).textPrimary, face, 0.85), strokeWidth: 2, animate: 'card' })
    shape(c, head, x, top, cw, 100, { radius: 10 })
    for (const rx of [x + cw * 0.28, x + cw * 0.72]) shape(c, c.bodyBg, rx - 9, top - 14, 18, 30, { radius: 9 })
    text(c, 'heading', [para(st.label)], x + 20, top + 16, cw - 40, 74, 28, { color: onBg(c, head), align: 'center', valign: 'middle', min: 12, animate: false })
    text(c, 'body', [para(st.detail)], x + 24, top + 120, cw - 48, h - 140, 22, { color: inkOn(c, face), align: 'center', min: 11, animate: false })
  })
}

/** Cards in a row joined by a line through their date pills; the note under each pill. */
function stepsWeeks(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const py = y + 20
  shape(c, hairline(c), c.M, py + 28, inner(c), 3)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const pill = solid(i % 2 ? k(c).accent : k(c).primary)
    shape(c, pill, x, py, cw, 58, { radius: 29, animate: 'card' })
    text(c, 'caption', [para(st.label)], x + 20, py, cw - 40, 58, 20, { color: onBg(c, pill), align: 'center', valign: 'middle', min: 11, animate: false, weight: 800 })
    const face = tint(c, pill, 0.9)
    const fh = Math.min(c.bottom - py - 90, Math.max(...s.steps.map((x2) => textNeed(c, 'body', [para(x2.detail)], cw - 48, 22))) + 60)
    shape(c, face, x, py + 90, cw, fh, { radius: 18 })
    text(c, 'body', [para(st.detail)], x + 24, py + 114, cw - 48, fh - 48, 22, { color: inkOn(c, face), min: 12, animate: false })
  })
}

/** Two panels: the old way on grey with dashes, the new way on the accent tint with ticks. */
function comparisonChecks(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const gap = 32
  const cw = (inner(c) - gap) / 2
  const fit = hug(c.bottom - y, 110 + Math.max(...[s.left, s.right].map((col) => textNeed(c, 'body', col.bullets.map((b) => para(b, 'bullet')), cw - 80, 28))) + 50)
  const top = y + fit.lift
  ;[[s.left, mix(k(c).textPrimary, c.bodyBg, 0.93), '–'], [s.right, tint(c, k(c).accent, 0.82), '✓']].forEach(([col, face, glyph], i) => {
    const cc = col as typeof s.left, f = face as string
    const x = c.M + i * (cw + gap)
    shape(c, f, x, top, cw, fit.h, { radius: 18, animate: 'card' })
    text(c, 'heading', [para(cc.heading)], x + 40, top + 32, cw - 80, 64, 34, { color: i ? accentOn(c, f) : inkOn(c, f), min: 16, animate: false })
    text(c, 'body', cc.bullets.map((b) => para(b, 'bullet')), x + 40, top + 110, cw - 80, fit.h - 140, 28, { color: inkOn(c, f), min: 14, byParagraph: true, bullet: glyph as '–' | '✓' })
  })
}

/** Two horizontal bands one above the other: each side's name on the left, its points across the band. */
function comparisonBands(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const gap = 20
  const bh = (c.bottom - y - gap) / 2
  ;[[s.left, tint(c, k(c).primary, 0.9)], [s.right, tint(c, k(c).accent, 0.85)]].forEach(([col, face], i) => {
    const cc = col as typeof s.left, f = face as string
    const by = y + i * (bh + gap)
    shape(c, f, c.M, by, inner(c), bh, { radius: 12, animate: 'card' })
    shape(c, solid(i ? k(c).accent : k(c).primary), c.M, by, 12, bh, { radius: 6 })
    text(c, 'heading', [para(cc.heading)], c.M + 44, by, inner(c) * 0.24, bh, 32, { color: inkOn(c, f), valign: 'middle', min: 15, animate: false })
    const half = Math.ceil(cc.bullets.length / 2)
    const cols = [cc.bullets.slice(0, half), cc.bullets.slice(half)].filter((x) => x.length)
    const x0 = c.M + inner(c) * 0.28
    const cw = (inner(c) * 0.72 - 40 - 32 * (cols.length - 1)) / cols.length
    cols.forEach((list, j) => text(c, 'body', list.map((b) => para(b, 'bullet')), x0 + j * (cw + 32), by + 16, cw, bh - 32, 24, { color: inkOn(c, f), valign: 'middle', min: 12, byParagraph: true }))
  })
}

/** The slide cut on a diagonal: the first side on a slanted panel of the brand colour with the title, the second side on the page. */
function comparisonDiagonal(c: Ctx, s: C<'comparison'>) {
  const fill = solid(k(c).primary)
  const fg = inkOn(c, fill)
  const pw = c.W * 0.58
  shape(c, fill, 0, 0, pw, c.H, { shape: 'polygon', points: [[0, 0], [1, 0], [0.8, 1], [0, 1]], animate: false })
  panelTitle(c, s.title, c.M, c.M, pw * 0.7, 180, fg, 52)
  const lw = pw * 0.74 - c.M
  text(c, 'heading', [para(s.left.heading)], c.M, c.M + 220, lw, 64, 32, { color: accentOn(c, fill), min: 15, animate: false })
  text(c, 'body', s.left.bullets.map((b) => para(b, 'bullet')), c.M, c.M + 296, lw, c.bottom - c.M - 296, 28, { color: fg, min: 14, byParagraph: true })
  const rx = pw + 40
  text(c, 'heading', [para(s.right.heading)], rx, c.M + 220, c.W - c.M - rx, 64, 32, { color: strong(c), min: 15, animate: false })
  text(c, 'body', s.right.bullets.map((b) => para(b, 'bullet')), rx, c.M + 296, c.W - c.M - rx, c.bottom - c.M - 296, 28, { min: 14, byParagraph: true })
}

/** A baseline with a pole and flag for each phase, the poles stepping up; the phase's heading and points under its flag. */
function roadmapFlags(c: Ctx, s: C<'roadmap'>) {
  const y = header(c, s.title)
  const n = s.phases.length
  const cw = inner(c) / n
  const base = c.bottom - 6
  shape(c, mix(k(c).textPrimary, c.bodyBg, 0.3), c.M, base, inner(c), 6, { radius: 3 })
  s.phases.forEach((p, i) => {
    const x = c.M + i * cw + 10
    const top = y + (n - 1 - i) * 40
    shape(c, strong(c), x, top, 4, base - top)
    const fill = solid(stepFill(c, i, n))
    shape(c, fill, x + 4, top, Math.min(cw - 30, 220), 54, { shape: 'polygon', points: [[0, 0], [1, 0], [0.9, 0.5], [1, 1], [0, 1]], animate: 'card' })
    text(c, 'caption', [para(p.label)], x + 18, top, Math.min(cw - 30, 220) - 40, 54, 20, { color: onBg(c, fill), valign: 'middle', min: 11, animate: false, weight: 800 })
    text(c, 'heading', [para(p.heading)], x + 20, top + 70, cw - 40, 70, 26, { min: 12 })
    text(c, 'caption', p.bullets.map((b) => para(b, 'bullet')), x + 20, top + 146, cw - 40, base - top - 160, 20, { color: 'textSecondary', min: 11, animate: false, byParagraph: true })
  })
}

/** An org chart: the first person at the top, the others in a row below, joined by lines. */
function teamOrg(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const [lead, ...rest] = s.people
  const D = 130
  const cx = c.W / 2
  const disc = (p: typeof lead, x: number, yy: number, d: number, fill: string) => {
    shape(c, fill, x - d / 2, yy, d, d, { shape: 'ellipse', animate: 'card' })
    text(c, 'metric', [para(initialsOf(p!.name))], x - d / 2, yy, d, d, Math.round(d * 0.36), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 14, animate: false })
  }
  disc(lead, cx, y, D, solid(k(c).primary))
  text(c, 'heading', [para(lead!.name)], cx - 300, y + D + 10, 600, 48, 28, { align: 'center', min: 14, animate: 'body' })
  text(c, 'caption', [para(lead!.role)], cx - 300, y + D + 58, 600, 40, 20, { color: strong(c), align: 'center', min: 11, animate: false, weight: 700 })
  if (!rest.length) return
  const ry = y + D + 160
  const cw = inner(c) / rest.length
  const d = 104
  shape(c, hairline(c), cx - 1, y + D + 104, 3, 40)
  shape(c, hairline(c), c.M + cw / 2, ry - 16, inner(c) - cw, 3)
  rest.forEach((p, i) => {
    const px = c.M + cw * (i + 0.5)
    shape(c, hairline(c), px - 1, ry - 16, 3, 24)
    disc(p, px, ry + 8, d, solid(i % 2 ? k(c).accent : stepFill(c, i, rest.length)))
    text(c, 'heading', [para(p.name)], px - cw / 2 + 10, ry + d + 18, cw - 20, 48, 24, { align: 'center', min: 12, animate: false })
    text(c, 'caption', [para(p.role)], px - cw / 2 + 10, ry + d + 64, cw - 20, 36, 18, { color: strong(c), align: 'center', min: 11, animate: false, weight: 700 })
    if (p.bio) text(c, 'caption', [para(p.bio)], px - cw / 2 + 10, ry + d + 102, cw - 20, Math.max(40, c.bottom - (ry + d + 102)), 18, { color: 'textSecondary', align: 'center', min: 11, animate: false })
  })
}

/** Persona cards: a coloured header with large initials and the name, the role and a line about them below. */
function teamPersona(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const cols = n > 4 ? 3 : n
  const rows = Math.ceil(n / cols)
  const gap = 24
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const room = (c.bottom - y - gap * (rows - 1)) / rows
  const hh = Math.min(150, room * 0.42)
  const bioNeed = Math.max(0, ...s.people.map((p) => (p.bio ? textNeed(c, 'caption', [para(p.bio)], cw - 48, 18) : 0)))
  const fit = rows === 1 ? hug(room, hh + 106 + bioNeed + 30) : { h: room, lift: 0 }
  const ch = fit.h
  const face = tint(c, k(c).primary, 0.93)
  s.people.forEach((p, i) => {
    const x = c.M + (i % cols) * (cw + gap), py = y + fit.lift + Math.floor(i / cols) * (ch + gap)
    const head = solid(stepFill(c, i, n))
    shape(c, face, x, py, cw, ch, { radius: 18, animate: 'card' })
    shape(c, head, x, py, cw, hh, { radius: 18 })
    text(c, 'metric', [para(initialsOf(p.name))], x + 24, py, 120, hh, Math.min(64, hh * 0.5), { color: onBg(c, head), valign: 'middle', min: 18, animate: false, weight: 900 })
    text(c, 'heading', [para(p.name)], x + 150, py, cw - 174, hh, 26, { color: onBg(c, head), valign: 'middle', min: 12, animate: false })
    text(c, 'heading', [para(p.role)], x + 24, py + hh + 16, cw - 48, 70, 22, { color: inkOn(c, face), min: 12, animate: false })
    if (p.bio) text(c, 'caption', [para(p.bio)], x + 24, py + hh + 90, cw - 48, ch - hh - 106, 18, { color: inkOn(c, face), min: 11, animate: false })
  })
}

/** Rings one inside another at the left (the outer ring is the first stage); the stages listed on the right with matching colours and figures. */
function funnelNested(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const R = Math.min((c.bottom - y) / 2, inner(c) * 0.22)
  const cx = c.M + R, cy = y + (c.bottom - y) / 2
  s.stages.forEach((_, i) => {
    const r = R * (1 - (0.75 * i) / Math.max(1, n))
    shape(c, solid(stepFill(c, i, n)), cx - r, cy + R - 2 * r, 2 * r, 2 * r, { shape: 'ellipse', animate: i === 0 ? 'card' : false })
  })
  const x = c.M + 2 * R + 70, w = c.W - c.M - x
  const rh = (c.bottom - y) / n
  s.stages.forEach((st, i) => {
    const ry = y + i * rh
    shape(c, solid(stepFill(c, i, n)), x, ry + 20, 28, 28, { shape: 'ellipse' })
    text(c, 'heading', [para(st.label)], x + 50, ry + 8, w * 0.6 - 50, 52, 26, { min: 13, animate: false })
    if (st.value) text(c, 'metric', [para(st.value)], x + w * 0.62, ry + 4, w * 0.38, 60, 40, { color: strong(c), align: 'right', min: 16, animate: false })
    if (st.detail) text(c, 'caption', [para(st.detail)], x + 50, ry + 62, w - 50, rh - 70, 18, { color: 'textSecondary', min: 11, animate: false })
  })
}

/** The words of the quote centred under a round picture (or a disc of the accent with the mark). */
function quoteCentered(c: Ctx, s: C<'quote'>) {
  const D = c.H * 0.3
  const x = c.W / 2 - D / 2
  if (c.photo) picture(c, c.photo, x, c.M * 0.6, D, D, { clip: 'circle' })
  else {
    const fill = solid(k(c).accent)
    shape(c, fill, x, c.M * 0.6, D, D, { shape: 'ellipse', animate: 'card' })
    text(c, 'metric', [para('“')], x, c.M * 0.6, D, D, 200, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 80, animate: false })
  }
  text(c, 'quote', [para(s.quote)], c.M + inner(c) * 0.1, c.M * 0.6 + D + 40, inner(c) * 0.8, c.H - (c.M * 0.6 + D + 40) - 140, 52, { align: 'center', valign: 'middle', min: 22 })
  if (s.attribution) kick(c, s.attribution, c.M, c.H - c.M - 70, inner(c), strong(c), 'center')
}

// ── registry ─────────────────────────────────────────────────────────────────

const W = { fits: (c: Ctx) => wide(c) }
export const SIGNATURE_VARIANTS = {
  chart: { panel: { draw: chartPanel, ...W }, band: { draw: chartBand, ...W }, split: { draw: chartSplit, ...W }, kpis: { draw: chartKpis, ...W }, tab: { draw: chartTab, ...W }, latest: { draw: chartLatest, ...W }, notebook: { draw: chartNotebook, ...W }, card: { draw: chartCard, ...W }, side: { draw: chartSide, ...W }, headline: { draw: chartHeadline, ...W }, ticks: { draw: chartTicks, ...W }, strip: { draw: chartStrip, ...W }, minimal: { draw: chartMinimal, ...W }, circle: { draw: chartCircle, ...W }, share: { draw: chartShare, ...W } },
  table: { hairline: { draw: tableHairline, ...W }, ink: { draw: tableInk, ...W }, accent: { draw: tableAccent, ...W }, minimal: { draw: tableMinimal, ...W }, max: { draw: tableMax, ...W }, banded: { draw: tableBanded, ...W }, framed: { draw: tableFramed, ...W }, zebra: { draw: tableZebra, ...W }, dark: { draw: tableDark, ...W }, lastrow: { draw: tableLastRow, ...W }, sidepanel: { draw: tableSidePanel, ...W }, tinted: { draw: tableTinted, ...W }, firstcol: { draw: tableFirstCol, ...W }, stamp: { draw: tableStamp, ...W }, card: { draw: tableCard, ...W } },
  metrics: { progress: { draw: metricsProgress, ...W }, slash: { draw: metricsSlash, ...W }, quad: { draw: metricsQuad, ...W }, mosaic: { draw: metricsMosaic, ...W } },
  funnel: { chevrons: { draw: funnelChevrons, ...W }, nested: { draw: funnelNested, ...W } },
  'big-number': { stamp: { draw: bigNumberStamp, own: true, ...W }, underline: { draw: bigNumberUnderline, own: true, ...W } },
  'split-image-text': { circle: { draw: splitCircle, ...W }, polaroid: { draw: splitPolaroid, ...W }, tile: { draw: splitTile, ...W } },
  pillars: { hexes: { draw: pillarsHexes, ...W }, staggered: { draw: pillarsStaggered, ...W }, blocks: { draw: pillarsBlocks, ...W } },
  process: { stairs: { draw: stepsStairs, ...W }, arrows: { draw: stepsArrows, ...W }, checkpoints: { draw: stepsCheckpoints, ...W } },
  timeline: { calendar: { draw: stepsCalendar, ...W }, weeks: { draw: stepsWeeks, ...W } },
  comparison: { checks: { draw: comparisonChecks, ...W }, bands: { draw: comparisonBands, ...W }, diagonal: { draw: comparisonDiagonal, ...W } },
  roadmap: { flags: { draw: roadmapFlags, ...W } },
  team: { org: { draw: teamOrg, ...W }, persona: { draw: teamPersona, ...W } },
  quote: { centered: { draw: quoteCentered, own: true, ...W } },
}
export const SIGNATURE_COVERS: Record<string, { draw: (c: Ctx, s: Cover) => void; fits: (c: Ctx) => boolean }> = {
  wordmark: { draw: coverWordmark, ...W }, sidebar: { draw: coverSidebar, ...W }, frame: { draw: coverFrame, ...W }, cutout: { draw: coverCutout, ...W },
  notebook: { draw: coverNotebook, ...W }, flashcards: { draw: coverFlashcards, ...W }, arch: { draw: coverArch, ...W }, triband: { draw: coverTriband, ...W },
  window: { draw: coverWindow, ...W }, horizon: { draw: coverHorizon, ...W }, grid: { draw: coverGrid, ...W }, poster: { draw: coverPoster, ...W }, monogram: { draw: coverMonogram, ...W },
}
/** every cover a design can name with `layouts.title` */
export const ALL_COVERS = { ...COVERS, ...SIGNATURE_COVERS }
void contrastRatio
void box

/** the building blocks of the signature compositions, for the round-5 sets (layout/r5) */
export { chartEl, tableEl, tableH, num, maxCells, seriesStats, T, tint, fmt, withUnit, lineRule, wide, k, W }
