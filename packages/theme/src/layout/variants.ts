import { effectSchema, type SlideContent } from '@prompttoppt/validation'
import { contrastRatio, mix, readableOn } from '../color'
import { estimateTextHeight, metricOptsFor } from '../text-metrics'
import * as L from './content'
import { cardMuted, cardText, hairline, initialsOf, inner, portrait, stepFill, tones, visible, wideCtx } from './content'
import { header } from './header'
import { solid, strong, strong2 } from './ink'
import { FAMILY_VARIANTS } from './families'
import { SIGNATURE_VARIANTS } from './signatures'
import { ROUND_VARIANTS } from './rounds'
import { POOL_VARIANTS } from './pool'
import { card, cardBgHex, grid, hug, onBg, pal, para, shape, text, textNeed, type Ctx } from './primitives'

/**
 * LAYOUT VARIANTS: the several compositions each slide type can be drawn in. A design names the one it wants per slide type (`style.layouts`), so two templates differ in how
 * their slides are BUILT, not only in colours and fonts. The model writes the same content whatever the design; the design decides how it looks. Every variant here is tested
 * with every design × aspect ratio for overflow, contrast and staying on the slide (variants.test.ts).
 *
 *  · `fits` says when a variant can draw this slide (most need a wide 16:9 canvas, some a number of items); otherwise the slide type's DEFAULT composition is used.
 *  · `style.diagram: 'editorial'` (the older switch) still works: it picks the editorial set below for designs that name nothing.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
interface Variant<Lt extends SlideContent['layout']> {
  draw: (c: Ctx, s: C<Lt>) => void
  fits?: (c: Ctx, s: C<Lt>) => boolean
  /** a quote / big-number composition that replaces the photo composition (it is the template's own look for that slide); others give way to the photo slide */
  own?: boolean
}
type Set<Lt extends SlideContent['layout']> = { default: Variant<Lt> } & Record<string, Variant<Lt>>
const wide = (c: Ctx) => wideCtx(c)
const k = pal

// ── metrics ──────────────────────────────────────────────────────────────────

/** Each figure inside a ring: the label and detail under it. */
function metricsRings(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const avail = c.bottom - y
  const D = Math.round(Math.min(cw * 0.62, avail * 0.46, 290))
  const detail = s.metrics.some((m) => m.detail)
  const top = y + Math.max(0, Math.round((avail - (D + 24 + 100 + (detail ? 130 : 0))) * 0.4))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    const cx = x + cw / 2
    const ring = i % 2 ? k(c).accent : k(c).primary
    const t = Math.max(14, Math.round(D * 0.08))
    shape(c, ring, cx - D / 2, top, D, D, { shape: 'ellipse', animate: 'card' })
    shape(c, c.bodyBg, cx - D / 2 + t, top + t, D - 2 * t, D - 2 * t, { shape: 'ellipse' })
    // the figure sits well inside the ring's inner circle, never touching it
    const ins = (D - 2 * t) * 0.74
    text(c, 'metric', [para(m.value)], cx - ins / 2, top + D / 2 - ins * 0.34, ins, ins * 0.68, Math.round(Math.min(D * 0.24, ins / Math.max(2.4, m.value.length * 0.62))), { color: strong(c), align: 'center', valign: 'middle', min: 22 })
    text(c, 'heading', [para(m.label)], x, top + D + 24, cw, 100, 30, { align: 'center', min: 18, animate: 'body' })
    if (m.detail) text(c, 'caption', [para(m.detail)], x, top + D + 130, cw, Math.max(60, c.bottom - (top + D + 130)), 22, { color: 'textSecondary', align: 'center', min: 14, animate: false })
  })
}

/** A scoreboard: one band in the brand colour with the figures side by side, details under it. */
function metricsStrip(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const avail = c.bottom - y
  const detail = s.metrics.some((m) => m.detail)
  const bandH = Math.round(Math.min(detail ? 360 : 420, avail * (detail ? 0.5 : 0.62)))
  const top = y + Math.max(0, Math.round((avail - bandH - (detail ? 170 : 0)) * 0.45))
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, c.M, top, inner(c), bandH, { radius: c.theme.radius, animate: 'card' })
  const cw = inner(c) / n
  s.metrics.forEach((m, i) => {
    const x = c.M + i * cw
    if (i > 0) shape(c, mix(fill, fg, 0.35), x, top + 36, 2, bandH - 72)
    text(c, 'metric', [para(m.value)], x + 24, top + 24, cw - 48, bandH * 0.56, 104, { color: fg, align: 'center', valign: 'bottom', min: 34 })
    text(c, 'caption', [para(m.label)], x + 24, top + bandH * 0.6, cw - 48, bandH * 0.34, 28, { color: fg, align: 'center', min: 14, animate: false, weight: 600 })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 20, top + bandH + 28, cw - 40, Math.max(60, c.bottom - (top + bandH + 28)), 26, { color: 'textSecondary', align: 'center', min: 14, animate: false })
  })
}

/** The first figure as the hero on a coloured panel; the others listed beside it. */
function metricsHero(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const [first, ...rest] = s.metrics
  const h = c.bottom - y
  const leftW = Math.round(inner(c) * 0.42)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, c.M, y, leftW, h, { radius: c.theme.radius, animate: 'card' })
  const size = first!.value.length <= 5 ? 170 : first!.value.length <= 8 ? 130 : 100
  text(c, 'metric', [para(first!.value)], c.M + 48, y + 36, leftW - 96, h * 0.42, size, { color: fg, valign: 'bottom', min: 40, weight: 900 })
  text(c, 'heading', [para(first!.label)], c.M + 48, y + 36 + h * 0.44, leftW - 96, h * 0.2, 32, { color: fg, min: 18, animate: 'body' })
  if (first!.detail) text(c, 'caption', [para(first!.detail)], c.M + 48, y + 36 + h * 0.66, leftW - 96, h * 0.3 - 60, 22, { color: fg, min: 14, animate: false })
  const x2 = c.M + leftW + 56
  const w2 = c.W - c.M - x2
  const rowH = h / rest.length
  rest.forEach((m, i) => {
    const ry = y + i * rowH
    text(c, 'metric', [para(m.value)], x2, ry, w2 * 0.38, rowH, 76, { color: i % 2 ? strong2(c) : strong(c), valign: 'middle', min: 28 })
    text(c, 'heading', [para(m.label)], x2 + w2 * 0.4, ry + 12, w2 * 0.6, m.detail ? rowH * 0.42 : rowH - 24, 30, { valign: m.detail ? 'bottom' : 'middle', min: 18, animate: 'body' })
    if (m.detail) text(c, 'caption', [para(m.detail)], x2 + w2 * 0.4, ry + rowH * 0.46 + 12, w2 * 0.6, rowH * 0.5 - 24, 22, { color: 'textSecondary', min: 14, animate: false })
    if (i < rest.length - 1) shape(c, hairline(c), x2, ry + rowH, w2, 2)
  })
}

// ── process / timeline ───────────────────────────────────────────────────────

/** Heading on the left; the steps as a numbered ladder on the right, joined by a line. */
function stepsLadder(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const leftW = Math.round(inner(c) * 0.32)
  header(c, s.title, { width: leftW })
  const x2 = c.M + leftW + 80
  const w2 = c.W - c.M - x2
  const n = s.steps.length
  // a few steps keep a comfortable rung height and sit in the middle, instead of spreading to the edges
  const rowH = Math.min(220, (c.bottom - c.M) / n)
  const top = c.M + Math.round((c.bottom - c.M - rowH * n) / 2)
  const D = Math.min(72, rowH * 0.5)
  shape(c, hairline(c), x2 + D / 2 - 1, top + rowH / 2, 3, rowH * (n - 1))
  s.steps.forEach((st, i) => {
    const ry = top + i * rowH
    const fill = solid(stepFill(c, i, n))
    shape(c, fill, x2, ry + (rowH - D) / 2, D, D, { shape: 'ellipse', animate: 'card' })
    text(c, 'metric', [para(String(i + 1))], x2, ry + (rowH - D) / 2, D, D, Math.round(D * 0.45), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 16, animate: false })
    text(c, 'heading', [para(st.label)], x2 + D + 32, ry + 8, w2 - D - 32, rowH * 0.4, 30, { valign: 'bottom', min: 18 })
    text(c, 'caption', [para(st.detail)], x2 + D + 32, ry + rowH * 0.42 + 12, w2 - D - 32, rowH * 0.58 - 20, 22, { color: 'textSecondary', min: 14, animate: false })
  })
}

/** A line across the middle; the steps alternate above and below it. */
function stepsZigzag(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const slot = inner(c) / n
  const line = Math.round(y + (c.bottom - y) / 2)
  shape(c, visible(c), c.M, line - 3, inner(c), 6, { radius: 3, animate: 'accent' })
  const bw = Math.min(2 * slot - 48, 560)
  s.steps.forEach((st, i) => {
    const cx = c.M + slot * (i + 0.5)
    const fill = solid(stepFill(c, i, n))
    shape(c, fill, cx - 30, line - 30, 60, 60, { shape: 'ellipse', animate: 'card' })
    text(c, 'metric', [para(String(i + 1))], cx - 30, line - 30, 60, 60, 26, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 14, animate: false })
    const x = Math.max(c.M, Math.min(c.W - c.M - bw, cx - bw / 2))
    const above = i % 2 === 0
    const top = above ? y + 8 : line + 52
    const room = above ? line - 52 - top : c.bottom - top
    text(c, 'heading', [para(st.label)], x, top, bw, 68, 32, { align: 'center', min: 16 })
    text(c, 'caption', [para(st.detail)], x, top + 74, bw, room - 74, 26, { color: 'textSecondary', align: 'center', min: 14, animate: false })
  })
}

// ── comparison ───────────────────────────────────────────────────────────────

/** Two coloured halves facing each other, a "vs" disc between them. */
function comparisonVersus(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const gap = 24
  const half = (inner(c) - gap) / 2
  const h = c.bottom - y
  const D = 120
  ;([[solid(k(c).primary), s.left, 0], [solid(k(c).accent), s.right, 1]] as const).forEach(([fill, col, i]) => {
    const x = c.M + i * (half + gap)
    shape(c, fill, x, y, half, h, { radius: c.theme.radius, animate: 'card' })
    const fg = onBg(c, fill)
    const tx = i === 0 ? x + 48 : x + D / 2 + 36
    const tw = half - 48 - D / 2 - 36
    text(c, 'heading', [para(col.heading)], tx, y + 40, tw, 96, 40, { color: fg, min: 22, animate: false })
    text(c, 'body', col.bullets.map((b) => para(b, 'bullet')), tx, y + 148, tw, h - 188, 28, { color: fg, min: 16, byParagraph: true })
  })
  const cx = c.M + inner(c) / 2
  shape(c, c.bodyBg, cx - D / 2, y + h / 2 - D / 2, D, D, { shape: 'ellipse', animate: 'card' })
  text(c, 'metric', [para('vs')], cx - D / 2, y + h / 2 - D / 2, D, D, 44, { color: 'textPrimary', align: 'center', valign: 'middle', min: 24, animate: false })
}

// ── agenda ───────────────────────────────────────────────────────────────────

/** Numbered tiles in a grid. */
function agendaTiles(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const g = grid(c, s.items.length, y, 380, 32)
  // one row of tiles is as tall as its words need (never a slide-high column of empty card), and sits a little down in the room
  const iw = g.cw - 64
  const need = 112 + Math.max(...s.items.map((it) => textNeed(c, 'heading', [para(it.label)], iw, 30) + (it.detail ? textNeed(c, 'caption', [para(it.detail)], iw, 22) + 24 : 0))) + 40
  const ch = g.rows === 1 ? Math.min(g.ch, Math.max(300, need)) : g.ch
  const lift = g.rows === 1 ? Math.round((g.ch - ch) * 0.45) : 0
  s.items.forEach((it, i) => {
    const { x, y: ty0 } = g.pos(i)
    const ty = ty0 + lift
    const tone = tones[i % 2]!
    const pad = card(c, x, ty, g.cw, ch, { tone })
    const num = readableOn(cardBgHex(c, tone), [k(c).primary, k(c).accent, k(c).textPrimary, '#FFFFFF', '#111111'], 3)
    text(c, 'metric', [para(String(i + 1).padStart(2, '0'))], x + pad, ty + 20, g.cw - 2 * pad, 84, 64, { color: num, min: 28, animate: false })
    const hh = it.detail ? Math.min(ch - 152, textNeed(c, 'heading', [para(it.label)], g.cw - 2 * pad, 30) + 8) : ch - 132
    text(c, 'heading', [para(it.label)], x + pad, ty + 112, g.cw - 2 * pad, hh, 30, { color: cardText(c, tone), min: 18 })
    if (it.detail) text(c, 'caption', [para(it.detail)], x + pad, ty + 112 + hh + 12, g.cw - 2 * pad, ch - (112 + hh + 12) - 20, 22, { color: cardMuted(c, tone), min: 14, animate: false })
  })
}

// ── big number ───────────────────────────────────────────────────────────────

/** The figure and its label on a band across the slide; the context in columns under it. */
function bigNumberBanner(c: Ctx, s: C<'big-number'>) {
  const y = s.title ? header(c, s.title, { size: 52 }) : c.M
  const avail = c.bottom - y
  const bandH = Math.round(Math.min(380, avail * (s.context.length ? 0.56 : 0.8)))
  const top = y + (s.context.length ? 0 : Math.round((avail - bandH) * 0.4))
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, c.M, top, inner(c), bandH, { radius: c.theme.radius, animate: 'card' })
  const half = inner(c) * 0.52
  const size = s.value.length <= 4 ? 230 : s.value.length <= 7 ? 180 : 130
  text(c, 'metric', [para(s.value)], c.M + 56, top + 24, half - 56, bandH - 48, size, { color: fg, valign: 'middle', min: 60, weight: 900 })
  text(c, 'heading', [para(s.label)], c.M + half + 24, top + 32, inner(c) - half - 80, bandH - 64, 40, { color: fg, valign: 'middle', min: 22, animate: 'body' })
  if (s.context.length) {
    const n = s.context.length
    const gap = 40
    const cw = (inner(c) - gap * (n - 1)) / n
    const ty = top + bandH + 40
    s.context.forEach((t, i) => {
      const x = c.M + i * (cw + gap)
      shape(c, i % 2 ? strong2(c) : visible(c), x, ty, 64, 8, { radius: 4 })
      text(c, 'body', [para(t)], x, ty + 28, cw, c.bottom - ty - 28, 24, { color: 'textSecondary', min: 15, animate: false })
    })
  }
}

// ── quote ────────────────────────────────────────────────────────────────────

/** A giant opening quotation mark, the words centred under it. */
function quoteMarks(c: Ctx, s: C<'quote'>) {
  const { H, M } = c
  const mark = Math.round(Math.min(340, H * 0.3))
  text(c, 'metric', [para('“')], M, Math.max(8, M - mark * 0.18), mark, mark, mark, { color: strong(c), min: 120, animate: 'accent' })
  const top = M + mark * 0.62
  const bottom = s.attribution ? c.bottom - 120 : c.bottom
  text(c, 'quote', [para(s.quote)], M + inner(c) * 0.06, top, inner(c) * 0.88, bottom - top, 60, { align: 'center', valign: 'middle', min: 28 })
  if (s.attribution) {
    shape(c, hairline(c), c.W / 2 - 60, c.bottom - 104, 120, 3)
    text(c, 'caption', [para(s.attribution)], M, c.bottom - 84, inner(c), 72, 26, { color: 'textSecondary', align: 'center', min: 16, animate: false, uppercase: true, tracking: 2 })
  }
}

// ── roadmap ──────────────────────────────────────────────────────────────────

/** A track across the middle with a milestone pill per phase; the phases alternate above and below. */
function roadmapTrack(c: Ctx, s: C<'roadmap'>) {
  const y = header(c, s.title)
  const n = s.phases.length
  const slot = inner(c) / n
  const line = Math.round(y + (c.bottom - y) / 2)
  shape(c, hairline(c), c.M, line - 2, inner(c), 4, { radius: 2 })
  const bw = Math.min(2 * slot - 48, 540)
  s.phases.forEach((p, i) => {
    const cx = c.M + slot * (i + 0.5)
    const fill = solid(stepFill(c, i, n))
    const pw = Math.min(slot - 24, 230)
    shape(c, fill, cx - pw / 2, line - 30, pw, 60, { radius: 30, animate: 'card' })
    text(c, 'metric', [para(p.label)], cx - pw / 2 + 12, line - 30, pw - 24, 60, 24, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 12, animate: false, weight: 800 })
    const x = Math.max(c.M, Math.min(c.W - c.M - bw, cx - bw / 2))
    const above = i % 2 === 0
    const top = above ? y + 8 : line + 54
    const room = above ? line - 54 - top : c.bottom - top
    text(c, 'heading', [para(p.heading)], x, top, bw, 72, 34, { align: 'center', min: 16 })
    text(c, 'caption', p.bullets.map((b) => para(b)), x, top + 78, bw, room - 78, 26, { color: 'textSecondary', align: 'center', min: 13, animate: false })
  })
}

// ── team ─────────────────────────────────────────────────────────────────────

/** Large portrait circles with names under them, no cards. */
function teamCircles(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const rows = n > 4 ? 2 : 1
  const cols = Math.ceil(n / rows)
  const gap = 40
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const rowH = (c.bottom - y - gap * (rows - 1)) / rows
  const D = Math.round(Math.min(210, cw * 0.6, rowH * 0.46))
  // one row of people sits in the middle of the room (avatar, name, role and the longest bio), not at the top of it
  const bioNeed = Math.max(0, ...s.people.map((p) => (p.bio ? textNeed(c, 'caption', [para(p.bio)], cw, 20) + 8 : 0)))
  const lift = rows === 1 ? Math.max(0, Math.round((rowH - (D + 128 + bioNeed)) * 0.4)) : 0
  s.people.forEach((p, i) => {
    const r = Math.floor(i / cols)
    const inRow = Math.min(cols, n - r * cols)
    const x = c.M + (inner(c) - (inRow * cw + (inRow - 1) * gap)) / 2 + (i % cols) * (cw + gap)
    const top = y + lift + r * (rowH + gap)
    let bg = mix(i % 2 ? k(c).accent : k(c).primary, c.bodyBg, 0.1)
    for (let t = 0; t < 8 && contrastRatio('#FFFFFF', bg) < 4.5 && contrastRatio('#0B0F1A', bg) < 4.5; t++) bg = mix(bg, '#000000', 0.12)
    shape(c, bg, x + (cw - D) / 2, top, D, D, { shape: 'ellipse', animate: 'image' })
    const initials = initialsOf(p.name)
    text(c, 'metric', [para(initials)], x + (cw - D) / 2, top, D, D, Math.round(D * 0.36), { color: onBg(c, bg), align: 'center', valign: 'middle', min: 18, animate: false })
    text(c, 'heading', [para(p.name)], x, top + D + 18, cw, 56, 30, { align: 'center', min: 16, animate: 'body' })
    text(c, 'caption', [para(p.role)], x, top + D + 76, cw, 44, 22, { align: 'center', color: 'textPrimary', min: 13, animate: false, weight: 600 })
    const bioH = y + r * (rowH + gap) + rowH - (top + D + 128)
    if (p.bio && bioH >= 50) text(c, 'caption', [para(p.bio)], x, top + D + 128, cw, bioH, 20, { align: 'center', color: 'textSecondary', min: 13, animate: false })
  })
}

// ── chart ────────────────────────────────────────────────────────────────────

/** The chart across the whole width; the takeaway as a line under it. */
function chartWide(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const stripH = 120
  c.els.push({ type: 'chart', id: c.id(), x: c.M, y, width: inner(c), height: c.bottom - y - stripH - 24, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}) })
  shape(c, visible(c), c.M, c.bottom - stripH, 8, stripH, { radius: 4, animate: 'accent' })
  text(c, 'body', [para(s.takeaway)], c.M + 36, c.bottom - stripH, inner(c) - 36, stripH, 30, { valign: 'middle', min: 18 })
}

// ── funnel (new) ─────────────────────────────────────────────────────────────

/** Stages as trapezoids narrowing downwards; on a wide slide each stage's detail sits beside it. */
function funnelStack(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const gap = 12
  const bh = (c.bottom - y - gap * (n - 1)) / n
  const side = c.W >= c.H * 1.3 // details beside the funnel
  const areaW = side ? inner(c) * 0.58 : inner(c)
  const narrowest = side ? 0.42 : 0.62
  const widthAt = (t: number) => areaW * (1 - (1 - narrowest) * t)
  s.stages.forEach((st, i) => {
    const wTop = widthAt(i / n), wBot = widthAt((i + 1) / n)
    const x = c.M + (areaW - wTop) / 2
    const ry = y + i * (bh + gap)
    const fill = solid(stepFill(c, i, n))
    const inset = (wTop - wBot) / 2 / wTop
    shape(c, fill, x, ry, wTop, bh, { shape: 'polygon', points: [[0, 0], [1, 0], [1 - inset, 1], [inset, 1]], animate: 'card' })
    const fg = onBg(c, fill)
    const tx = c.M + (areaW - wBot) / 2 + 24
    const tw = wBot - 48
    const inside = !side && st.detail
    const lh = inside ? bh * 0.5 : bh
    if (st.value) {
      text(c, 'heading', [para(st.label)], tx, ry, tw * 0.6, lh, 28, { color: fg, valign: 'middle', min: 15, animate: false })
      text(c, 'metric', [para(st.value)], tx + tw * 0.6, ry, tw * 0.4, lh, 44, { color: fg, align: 'right', valign: 'middle', min: 18, animate: false })
    } else text(c, 'heading', [para(st.label)], tx, ry, tw, lh, 28, { color: fg, align: 'center', valign: 'middle', min: 15, animate: false })
    if (inside) text(c, 'caption', [para(st.detail!)], tx, ry + bh * 0.48, tw, bh * 0.5, 20, { color: fg, align: st.value ? 'left' : 'center', min: 12, animate: false })
    if (side && st.detail) {
      const dx = c.M + areaW + 56
      shape(c, hairline(c), c.M + (areaW + wTop) / 2 + 12, ry + bh / 2 - 1, dx - (c.M + (areaW + wTop) / 2) - 24, 2)
      text(c, 'body', [para(st.detail)], dx, ry, c.W - c.M - dx, bh, 24, { color: 'textSecondary', valign: 'middle', min: 14, animate: 'body' })
    }
  })
}

/** Horizontal bars, longest first (as long as the figures when every stage has one). */
function funnelBars(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const gap = 18
  const rowH = (c.bottom - y - gap * (n - 1)) / n
  const labelW = Math.round(inner(c) * 0.3)
  const barX = c.M + labelW + 40
  const barMax = c.W - c.M - barX - 180
  const nums = s.stages.map((st) => (st.value ? Number.parseFloat(st.value.replace(/[^0-9.]/g, '')) : NaN))
  const top = Math.max(...nums)
  const byValue = nums.every((v) => Number.isFinite(v) && v > 0) && top > 0
  s.stages.forEach((st, i) => {
    const ry = y + i * (rowH + gap)
    const frac = byValue ? Math.max(0.08, nums[i]! / top) : 1 - (0.7 * i) / Math.max(1, n - 1)
    const bh = Math.min(rowH * 0.62, 96)
    const fill = solid(stepFill(c, i, n))
    text(c, 'heading', [para(st.label)], c.M, ry, labelW, st.detail ? rowH * 0.48 : rowH, 28, { valign: st.detail ? 'bottom' : 'middle', min: 16 })
    if (st.detail) text(c, 'caption', [para(st.detail)], c.M, ry + rowH * 0.5, labelW, rowH * 0.5, 20, { color: 'textSecondary', min: 12, animate: false })
    shape(c, fill, barX, ry + (rowH - bh) / 2, barMax * frac, bh, { radius: Math.min(12, bh / 2), animate: 'card' })
    if (st.value) text(c, 'metric', [para(st.value)], barX + barMax * frac + 20, ry, 160, rowH, 40, { color: strong(c), valign: 'middle', min: 18, animate: false })
  })
}

// ── SWOT (new) ───────────────────────────────────────────────────────────────

const SWOT_KEYS = ['strengths', 'weaknesses', 'opportunities', 'threats'] as const
const SWOT_NAMES = { strengths: 'Strengths', weaknesses: 'Weaknesses', opportunities: 'Opportunities', threats: 'Threats' } as const
/** the four quadrants in order, with their headings (the deck's own words when it gave them, for decks in other languages) */
const swotParts = (s: C<'swot'>) => SWOT_KEYS.map((key) => ({ key, heading: s.labels?.[key] ?? SWOT_NAMES[key], bullets: s[key] }))

/** A 2×2 grid (stacked on a tall slide): a letter disc, the heading and the points in each. */
function swotGrid(c: Ctx, s: C<'swot'>) {
  const y = header(c, s.title)
  const tall = portrait(c)
  const gap = 24
  const cols = tall ? 1 : 2
  const rows = tall ? 4 : 2
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const ch = (c.bottom - y - gap * (rows - 1)) / rows
  swotParts(s).forEach((q, i) => {
    const x = c.M + (i % cols) * (cw + gap)
    const qy = y + Math.floor(i / cols) * (ch + gap)
    const tone = i === 0 || i === 3 ? 'primary' : 'accent'
    const pad = card(c, x, qy, cw, ch, { tone })
    const fill = solid(k(c)[tone])
    const D = Math.min(72, ch * 0.3)
    shape(c, fill, x + pad, qy + 20, D, D, { shape: 'ellipse', animate: false })
    text(c, 'metric', [para(q.heading.slice(0, 1).toUpperCase())], x + pad, qy + 20, D, D, Math.round(D * 0.5), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 16, animate: false })
    text(c, 'heading', [para(q.heading)], x + pad + D + 20, qy + 20, cw - 2 * pad - D - 20, D, 30, { color: cardText(c, tone), valign: 'middle', min: 16, animate: false })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x + pad, qy + 20 + D + 14, cw - 2 * pad, ch - (20 + D + 14) - 18, 24, { color: cardText(c, tone), min: 13, byParagraph: true })
  })
}

/** Four columns, each under a giant letter, with hairlines between them. */
function swotLetters(c: Ctx, s: C<'swot'>) {
  const y = header(c, s.title)
  const gap = 48
  const cw = (inner(c) - gap * 3) / 4
  const letterH = Math.min(200, (c.bottom - y) * 0.3)
  swotParts(s).forEach((q, i) => {
    const x = c.M + i * (cw + gap)
    if (i > 0) shape(c, hairline(c), x - gap / 2 - 1, y, 2, c.bottom - y)
    text(c, 'metric', [para(q.heading.slice(0, 1).toUpperCase())], x, y, cw, letterH, Math.round(letterH * 0.9), { color: i % 2 ? strong2(c) : strong(c), valign: 'bottom', min: 60, weight: 900 })
    text(c, 'heading', [para(q.heading)], x, y + letterH + 12, cw, 60, 30, { min: 16, animate: 'body' })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x, y + letterH + 84, cw, c.bottom - (y + letterH + 84), 22, { color: 'textSecondary', min: 13, animate: false })
  })
}

// ── pricing (new) ────────────────────────────────────────────────────────────

/** what one tier says, drawn into a column at (x, top) of width w and height h in colour fg */
function tierBody(c: Ctx, t: C<'pricing'>['tiers'][number], x: number, top: number, w: number, h: number, fg: string, muted: string, rule: string) {
  text(c, 'caption', [para(t.name)], x, top, w, 44, 24, { color: fg, min: 14, animate: false, uppercase: true, tracking: 2, weight: 700 })
  text(c, 'metric', [para(t.price)], x, top + 50, w, 96, t.price.length <= 6 ? 76 : 56, { color: fg, valign: 'middle', min: 28 })
  if (t.period) text(c, 'caption', [para(t.period)], x, top + 148, w, 40, 20, { color: muted, min: 12, animate: false })
  shape(c, rule, x, top + 200, w, 2)
  text(c, 'body', t.features.map((f) => para(f, 'bullet')), x, top + 222, w, Math.max(60, h - 222), 26, { color: fg, min: 13, byParagraph: true, bullet: '✓' })
}

/** one plan per row (square and tall slides): name, price and period on the left, the features on the right */
function pricingRows(c: Ctx, s: C<'pricing'>, y: number, noteH: number) {
  const n = s.tiers.length
  const gap = 20
  const rh = (c.bottom - noteH - y - gap * (n - 1)) / n
  s.tiers.forEach((t, i) => {
    const ry = y + i * (rh + gap)
    let fg: string, muted: string, pad: number
    if (t.featured) {
      const fill = solid(k(c).primary)
      shape(c, fill, c.M, ry, inner(c), rh, { radius: c.theme.radius, animate: 'card' })
      fg = onBg(c, fill); muted = fg; pad = 28
    } else {
      pad = card(c, c.M, ry, inner(c), rh, { tone: 'primary' })
      fg = cardText(c); muted = cardMuted(c)
    }
    const lw = Math.round(inner(c) * 0.34)
    const x = c.M + pad
    text(c, 'caption', [para(t.name)], x, ry + 14, lw - pad, rh * 0.26, 22, { color: fg, min: 12, animate: false, uppercase: true, tracking: 2, weight: 700 })
    text(c, 'metric', [para(t.price)], x, ry + rh * 0.28, lw - pad, rh * 0.42, t.price.length <= 6 ? 60 : 44, { color: fg, valign: 'middle', min: 22 })
    if (t.period) text(c, 'caption', [para(t.period)], x, ry + rh * 0.7, lw - pad, rh * 0.28 - 8, 18, { color: muted, min: 12, animate: false })
    text(c, 'body', t.features.map((f) => para(f, 'bullet')), c.M + lw + 24, ry + 12, inner(c) - lw - 24 - pad, rh - 24, 22, { color: fg, min: 12, byParagraph: true, bullet: '✓', valign: 'middle' })
  })
}

/** Plans as cards side by side; the recommended one filled with the brand colour and raised a little. */
function pricingCards(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const noteH = s.note ? 70 : 0
  // square and tall slides, or so many plans that a column would be too narrow for its features: one plan per row
  if (c.W < c.H * 1.3 || (inner(c) - 28 * (s.tiers.length - 1)) / s.tiers.length < 330) {
    pricingRows(c, s, y, noteH)
    if (s.note) text(c, 'caption', [para(s.note)], c.M, c.bottom - noteH + 18, inner(c), noteH - 18, 22, { color: 'textSecondary', align: 'center', min: 13, animate: false })
    return
  }
  const bottom = c.bottom
  c.bottom = bottom - noteH
  const g = grid(c, s.tiers.length, y + 20, portrait(c) ? inner(c) : 300, 28)
  c.bottom = bottom
  s.tiers.forEach((t, i) => {
    const { x, y: ty } = g.pos(i)
    const top = t.featured && g.rows === 1 ? ty - 20 : ty
    const h = t.featured && g.rows === 1 ? g.ch + 20 : g.ch
    let fg: string, muted: string, rule: string, pad: number
    if (t.featured) {
      const fill = solid(k(c).primary)
      shape(c, fill, x, top, g.cw, h, { radius: c.theme.radius, animate: 'card' })
      shape(c, k(c).accent, x, top, g.cw, 12, { radius: 6 })
      fg = onBg(c, fill); muted = fg; rule = mix(fill, fg, 0.35); pad = 32
    } else {
      pad = card(c, x, top, g.cw, h, { tone: 'primary' })
      fg = cardText(c); muted = cardMuted(c); rule = mix(cardBgHex(c), cardText(c), 0.25)
    }
    tierBody(c, t, x + pad, top + 30, g.cw - 2 * pad, h - 60, fg, muted, rule)
  })
  if (s.note) text(c, 'caption', [para(s.note)], c.M, c.bottom - noteH + 18, inner(c), noteH - 18, 22, { color: 'textSecondary', align: 'center', min: 13, animate: false })
}

/** Plans as open columns divided by hairlines; the recommended column on a coloured panel. */
function pricingColumns(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const noteH = s.note ? 70 : 0
  const n = s.tiers.length
  const cw = inner(c) / n
  const h = c.bottom - noteH - y
  s.tiers.forEach((t, i) => {
    const x = c.M + i * cw
    let fg: string = k(c).textPrimary, muted: string = k(c).textSecondary
    if (t.featured) {
      const fill = solid(k(c).primary)
      shape(c, fill, x, y, cw, h, { radius: c.theme.radius, animate: 'card' })
      fg = onBg(c, fill); muted = fg
    } else if (i > 0 && !s.tiers[i - 1]!.featured) shape(c, hairline(c), x, y + 20, 2, h - 40)
    tierBody(c, t, x + 40, y + 36, cw - 80, h - 72, fg, muted, t.featured ? mix(k(c).primary, fg, 0.35) : hairline(c))
  })
  if (s.note) text(c, 'caption', [para(s.note)], c.M, c.bottom - noteH + 18, inner(c), noteH - 18, 22, { color: 'textSecondary', align: 'center', min: 13, animate: false })
}

// ── pillars (new) ────────────────────────────────────────────────────────────

/** Tall cards side by side, each topped by its number. */
function pillarsColumns(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) {
    const h = Math.min(110, textNeed(c, 'body', [para(s.intro)], inner(c), 26) + 8)
    text(c, 'body', [para(s.intro)], c.M, y, inner(c), h, 26, { color: 'textSecondary', min: 16 })
    y += h + 20
  }
  const g = grid(c, s.pillars.length, y, portrait(c) ? inner(c) : 320, 28)
  // one row of tall cards: the number on top; cards in several rows (or one short row) put it beside the heading to leave the room to the words
  const compact = g.rows > 1 || g.ch < 420
  // one row of cards is as tall as its words need (number, heading, detail), and sits a little down in the room instead of leaving empty card below the words
  const iw = g.cw - 64
  const tallNeed = 32 + 84 + 18 + Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], iw, 30))) + 20 + Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], iw, 22))) + 48
  const fit = g.rows === 1 && !compact ? hug(g.ch, tallNeed) : { h: g.ch, lift: 0 }
  s.pillars.forEach((p, i) => {
    const { x, y: py0 } = g.pos(i)
    const py = py0 + fit.lift
    const g2ch = fit.h
    const tone = tones[i % 2]!
    const pad = card(c, x, py, g.cw, g2ch, { tone })
    const fill = solid(stepFill(c, i, s.pillars.length))
    const D = compact ? Math.min(60, g.ch * 0.22) : Math.min(84, g.ch * 0.26)
    shape(c, fill, x + pad, py + pad, D, D, { shape: 'ellipse', animate: false })
    text(c, 'metric', [para(String(i + 1))], x + pad, py + pad, D, D, Math.round(D * 0.48), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 16, animate: false })
    const hx = compact ? x + pad + D + 18 : x + pad
    const hw = compact ? g.cw - 2 * pad - D - 18 : g.cw - 2 * pad
    const hh = compact ? Math.max(D, Math.min(90, textNeed(c, 'heading', [para(p.heading)], hw, 28) + 6)) : Math.min(120, textNeed(c, 'heading', [para(p.heading)], hw, 30) + 8)
    const hy = compact ? py + pad : py + pad + D + 18
    text(c, 'heading', [para(p.heading)], hx, hy, hw, hh, compact ? 28 : 30, { color: cardText(c, tone), min: 16, valign: compact ? 'middle' : 'top' })
    const by = hy + hh + 12
    text(c, 'body', [para(p.detail)], x + pad, by, g.cw - 2 * pad, py + g2ch - pad - by, 22, { color: cardMuted(c, tone), min: 13, animate: false })
  })
}

/** A temple: a pediment and a roof (holding the intro), the pillars, and a base. */
function pillarsTemple(c: Ctx, s: C<'pillars'>) {
  const y = header(c, s.title)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  const pedH = 80, roofH = s.intro ? 100 : 36, baseH = 40
  shape(c, fill, c.M, y, inner(c), pedH, { shape: 'triangle', animate: 'card' })
  shape(c, fill, c.M, y + pedH, inner(c), roofH, { radius: 6 })
  if (s.intro) text(c, 'body', [para(s.intro)], c.M + 48, y + pedH, inner(c) - 96, roofH, 24, { color: fg, align: 'center', valign: 'middle', min: 14 })
  const n = s.pillars.length
  const top = y + pedH + roofH + 20
  const bottom = c.bottom - baseH - 20
  const gap = 36
  const cw = (inner(c) - 2 * 40 - gap * (n - 1)) / n
  const col = mix(fill, c.bodyBg, 0.86)
  const tc = readableOn(col, [k(c).textPrimary, '#FFFFFF', '#111111'], 4.5)
  const tm = readableOn(col, [k(c).textSecondary, k(c).textPrimary, '#FFFFFF', '#111111'], 4.5)
  s.pillars.forEach((p, i) => {
    const x = c.M + 40 + i * (cw + gap)
    shape(c, col, x, top, cw, bottom - top, { radius: 4, animate: 'card' })
    shape(c, fill, x - 10, top, cw + 20, 14, { radius: 4 })
    text(c, 'heading', [para(p.heading)], x + 24, top + 44, cw - 48, 100, 36, { color: tc, align: 'center', min: 16, animate: false })
    text(c, 'body', [para(p.detail)], x + 28, top + 156, cw - 56, bottom - top - 176, 28, { color: tm, align: 'center', min: 13, animate: false })
  })
  shape(c, k(c).accent, c.M, c.bottom - baseH, inner(c), baseH, { radius: 6 })
}

// ── quiz (new) ───────────────────────────────────────────────────────────────

const LETTERS = ['A', 'B', 'C', 'D']
/** the right answer appears on the presenter's click: a ring round the option (and the explanation, if any) */
function reveal(c: Ctx, elementIds: string[]) {
  c.effects ??= []
  elementIds.forEach((id, i) => c.effects!.push(effectSchema.parse({ id: c.id(), elementId: id, category: 'entrance', type: 'fade-in', start: i === 0 ? 'click' : 'with', duration: 500 })))
}

/** draws the options into boxes; returns the box of the right one */
function quizOptions(c: Ctx, s: C<'quiz'>, boxes: { x: number; y: number; w: number; h: number }[]) {
  s.options.forEach((o, i) => {
    const b = boxes[i]!
    const tone = tones[i % 2]!
    const pad = card(c, b.x, b.y, b.w, b.h, { tone })
    const fill = solid(i % 2 ? k(c).accent : k(c).primary)
    const D = Math.min(64, b.h - 24)
    shape(c, fill, b.x + pad, b.y + (b.h - D) / 2, D, D, { shape: 'ellipse', animate: false })
    text(c, 'metric', [para(LETTERS[i]!)], b.x + pad, b.y + (b.h - D) / 2, D, D, Math.round(D * 0.5), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 14, animate: false })
    text(c, 'body', [para(o)], b.x + pad + D + 20, b.y + 8, b.w - 2 * pad - D - 20, b.h - 16, 26, { color: cardText(c, tone), valign: 'middle', min: 14, animate: i === 0 ? 'body' : false })
  })
  return boxes[s.answer]
}

function answerReveal(c: Ctx, s: C<'quiz'>, right: { x: number; y: number; w: number; h: number } | undefined, exp?: { x: number; y: number; w: number; h: number }) {
  const ids: string[] = []
  if (right) ids.push(shape(c, 'none', right.x - 6, right.y - 6, right.w + 12, right.h + 12, { radius: c.theme.radius + 4, stroke: visible(c), strokeWidth: 8 }).id)
  if (s.explanation && exp) {
    ids.push(shape(c, visible(c), exp.x, exp.y, 8, exp.h, { radius: 4 }).id)
    ids.push(text(c, 'body', [para(s.explanation)], exp.x + 32, exp.y, exp.w - 32, exp.h, 24, { valign: 'middle', min: 14, animate: false }).id)
  }
  reveal(c, ids)
}

/** The question across the top, the options under it (2 × 2 on a wide slide), the answer revealed on a click. */
function quizGrid(c: Ctx, s: C<'quiz'>) {
  const y0 = header(c, s.title, { size: 52 })
  const qh = Math.min(180, textNeed(c, 'heading', [para(s.question)], inner(c), 38) + 12)
  text(c, 'heading', [para(s.question)], c.M, y0, inner(c), qh, 38, { min: 20 })
  const expH = s.explanation ? 100 : 0
  const y = y0 + qh + 28
  const n = s.options.length
  const cols = c.W >= c.H * 1.3 && n > 2 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const gap = 24
  const bw = (inner(c) - gap * (cols - 1)) / cols
  const bh = Math.min(170, (c.bottom - expH - y - gap * (rows - 1) - (expH ? 24 : 0)) / rows)
  const boxes = s.options.map((_, i) => ({ x: c.M + (i % cols) * (bw + gap), y: y + Math.floor(i / cols) * (bh + gap), w: bw, h: bh }))
  const right = quizOptions(c, s, boxes)
  answerReveal(c, s, right, { x: c.M, y: c.bottom - expH, w: inner(c), h: expH })
}

/** The question large on a coloured panel at the left, the options listed on the right. */
function quizPanel(c: Ctx, s: C<'quiz'>) {
  const leftW = Math.round(inner(c) * 0.4)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, 0, 0, c.M + leftW, c.H, { animate: false })
  text(c, 'caption', [para(s.title)], c.M, c.M, leftW - 48, 60, 24, { color: fg, min: 14, animate: false, uppercase: true, tracking: 2, weight: 700 })
  text(c, 'title', [para(s.question)], c.M, c.M + 80, leftW - 48, c.bottom - c.M - 80, 52, { color: fg, valign: 'middle', min: 26 })
  const x2 = c.M + leftW + 64
  const w2 = c.W - c.M - x2
  const expH = s.explanation ? 110 : 0
  const n = s.options.length
  const gap = 22
  const bh = Math.min(170, (c.bottom - c.M - expH - (expH ? 24 : 0) - gap * (n - 1)) / n)
  const top = c.M + Math.max(0, (c.bottom - c.M - expH - (bh * n + gap * (n - 1))) / 2)
  const boxes = s.options.map((_, i) => ({ x: x2, y: top + i * (bh + gap), w: w2, h: bh }))
  const right = quizOptions(c, s, boxes)
  answerReveal(c, s, right, { x: x2, y: c.bottom - expH, w: w2, h: expH })
}

// ── the registry ─────────────────────────────────────────────────────────────

const fewSteps = (n: number) => (c: Ctx, s: { steps: unknown[] }) => wide(c) && s.steps.length <= n
const BASE = {
  'title-body': { default: { draw: L.titleBody } } satisfies Set<'title-body'>,
  data: { default: { draw: L.dataSlide } } satisfies Set<'data'>,
  'case-study': { default: { draw: L.caseStudy } } satisfies Set<'case-study'>,
  architecture: { default: { draw: L.architecture } } satisfies Set<'architecture'>,
  'split-image-text': { default: { draw: L.splitImageText } } satisfies Set<'split-image-text'>,
  table: { default: { draw: L.table } } satisfies Set<'table'>,
  metrics: { default: { draw: L.metrics }, wash: { draw: L.metricsWash, fits: wide }, rings: { draw: metricsRings, fits: wide }, strip: { draw: metricsStrip, fits: wide }, hero: { draw: metricsHero, fits: (c, s) => wide(c) && s.metrics.length >= 2 } } satisfies Set<'metrics'>,
  process: { default: { draw: L.steps }, chevrons: { draw: L.stepsChevrons, fits: fewSteps(5) }, ladder: { draw: stepsLadder, fits: fewSteps(5) }, zigzag: { draw: stepsZigzag, fits: fewSteps(6) } } satisfies Set<'process'>,
  timeline: { default: { draw: L.steps }, chevrons: { draw: L.stepsChevrons, fits: fewSteps(5) }, ladder: { draw: stepsLadder, fits: fewSteps(5) }, zigzag: { draw: stepsZigzag, fits: fewSteps(6) } } satisfies Set<'timeline'>,
  comparison: { default: { draw: L.comparison }, versus: { draw: comparisonVersus, fits: wide } } satisfies Set<'comparison'>,
  agenda: { default: { draw: L.agenda }, split: { draw: L.agendaSplit, fits: wide }, tiles: { draw: agendaTiles, fits: (c, s) => wide(c) && s.items.length <= 6 } } satisfies Set<'agenda'>,
  matrix: { default: { draw: L.matrix }, hub: { draw: L.matrixHub, fits: wide } } satisfies Set<'matrix'>,
  'big-number': { default: { draw: L.bigNumber }, corner: { draw: L.bigNumberCorner, fits: wide }, banner: { draw: bigNumberBanner, fits: wide } } satisfies Set<'big-number'>,
  quote: { default: { draw: L.quote }, marks: { draw: quoteMarks } } satisfies Set<'quote'>,
  roadmap: { default: { draw: L.roadmap }, track: { draw: roadmapTrack, fits: (c, s) => wide(c) && s.phases.length <= 5 } } satisfies Set<'roadmap'>,
  team: { default: { draw: L.team }, circles: { draw: teamCircles, fits: wide } } satisfies Set<'team'>,
  chart: { default: { draw: L.chart }, wide: { draw: chartWide, fits: wide } } satisfies Set<'chart'>,
  funnel: { default: { draw: funnelStack }, bars: { draw: funnelBars, fits: wide } } satisfies Set<'funnel'>,
  swot: { default: { draw: swotGrid }, letters: { draw: swotLetters, fits: wide } } satisfies Set<'swot'>,
  pricing: { default: { draw: pricingCards }, columns: { draw: pricingColumns, fits: (c, s) => wide(c) && s.tiers.length <= 4 } } satisfies Set<'pricing'>,
  pillars: { default: { draw: pillarsColumns }, temple: { draw: pillarsTemple, fits: wide } } satisfies Set<'pillars'>,
  quiz: { default: { draw: quizGrid }, panel: { draw: quizPanel, fits: wide } } satisfies Set<'quiz'>,
} as const
const merged: Record<string, Record<string, Variant<never>>> = Object.fromEntries(Object.entries(BASE).map(([l, set]) => [l, { ...set, ...((FAMILY_VARIANTS as Record<string, Record<string, Variant<never>>>)[l] ?? {}), ...((SIGNATURE_VARIANTS as Record<string, Record<string, Variant<never>>>)[l] ?? {}), ...((ROUND_VARIANTS as Record<string, Record<string, Variant<never>>>)[l] ?? {}), ...((POOL_VARIANTS as Record<string, Record<string, Variant<never>>>)[l] ?? {}) }]))
/** every slide type's compositions: the round-3 set above, the families (families.ts), the signatures, every round's own, and the shared pool (pool/, round 8) */
export const VARIANTS = merged as unknown as typeof BASE
export type VariantLayout = keyof typeof VARIANTS
/** the composition names a design may ask for, by slide type (for the design catalogue's own check) */
export const VARIANT_NAMES: Record<string, string[]> = Object.fromEntries(Object.entries(VARIANTS).map(([l, v]) => [l, Object.keys(v)]))
/** what `style.diagram: 'editorial'` meant before designs could name a composition per slide type */
export const EDITORIAL: Partial<Record<VariantLayout, string>> = { metrics: 'wash', process: 'chevrons', timeline: 'chevrons', agenda: 'split', matrix: 'hub', 'big-number': 'corner' }

/** Does the design name its OWN composition for this photo slide (quote, big number) that exists and fits? Then it is drawn instead of the photo composition. */
export function variantFits(c: Ctx, s: SlideContent): boolean {
  const want = c.style.layouts?.[s.layout]
  const v = want ? (VARIANTS as Record<string, Record<string, Variant<never>>>)[s.layout]?.[want] : undefined
  return !!v && !!v.own && (!v.fits || v.fits(c, s as never))
}

/** Draws a slide type with a variant set: the design's choice when it fits this slide, otherwise the default composition. Returns false for a slide type without variants. */
export function drawVariant(c: Ctx, s: SlideContent): boolean {
  const set = (VARIANTS as Record<string, Record<string, Variant<never>>>)[s.layout]
  if (!set) return false
  const want = c.style.layouts?.[s.layout] ?? (c.style.diagram === 'editorial' ? EDITORIAL[s.layout as VariantLayout] : undefined)
  const v = want ? set[want] : undefined
  let pick = v && (!v.fits || v.fits(c, s as never)) ? v : set['default']!
  // ONE RULE FOR EVERY COMPOSITION: drawn first on a scratch copy; if any of its text boxes cannot hold these words even at its smallest size (the validator's own
  // overflow measure), or its table runs off the slide, or the composition cannot be drawn with this few items, the slide type's default draws them instead. A template's look gives way on that one slide; words are never cut or spilled
  if (pick !== set['default'] && overflows(c, s, pick)) pick = set['default']!
  pick.draw(c, s as never)
  return true
}

function overflows(c: Ctx, s: SlideContent, v: Variant<never>): boolean {
  const probe: Ctx = { ...c, els: [], id: () => 'probe', ...(c.effects ? { effects: [...c.effects] } : {}) }
  // a composition made for more items than this slide has (a podium for one figure, a spine between one person) draws nothing usable: it does not fit either
  try { v.draw(probe, s as never) } catch { return true }
  if (probe.els.some((e) => ![e.x, e.y, e.width, e.height].every(Number.isFinite) || e.width <= 0 || e.height <= 0)) return true
  // a table's box is its REAL height (layout/table-fit.ts): one that runs past the slide's bottom edge at its smallest size does not fit this composition either
  return probe.els.some((e) => (e.type === 'text' && estimateTextHeight(e.paragraphs, e.fontSize, e.width, metricOptsFor(e, c.theme)) > e.height * 1.02) || (e.type === 'table' && e.y + e.height > c.H + 1))
}
