import type { SlideContent } from '@prompttoppt/validation'
import { mix } from '../color'
import { hairline, initialsOf, inner, stepFill, wideCtx } from './content'
import { header } from './header'
import { accentOn, inkOn, inkPanel, legible, solid, strong, strong2 } from './ink'
import { picture } from './photoKit'
import { duo, emphasised, hug, onBg, pal, para, shape, text as drawText, textNeed, type Ctx } from './primitives'

/**
 * THREE FAMILIES of compositions (round 4 templates, 2026-11-30), each a complete look across the cover and fourteen slide types, so templates built from
 * them do not share a single composition with the earlier ones or with each other:
 *  · DOSSIER — an editorial document: hairline tables and rules, ruled columns, serif-friendly, the coloured closing phrase. (Board pre-read, research brief.)
 *  · MEMO — a founder memo: outlined boxes with small labels, one box filled in ink, arrows between steps, heavy type. (Demo-day deck.)
 *  · BRAND — bold blocks of colour: full-colour panels and bands, big figures on colour, offset photo frames. (Enterprise brand deck.)
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used. Covers (title / section / thank-you) use the slide's photo when it has one.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
export type Cover = { title: string; subtitle?: string | undefined }
const k = pal
/** every text box of these compositions is checked against the colour really behind it (open layouts sit on the design's ornaments) */
export const text = (...a: Parameters<typeof drawText>) => legible(a[0], drawText(...a))
const wide = (c: Ctx) => wideCtx(c)
export const n2 = (i: number) => String(i + 1).padStart(2, '0')
/** a small spaced capital label (the "kicker" over a figure or a column) */
export const kick = (c: Ctx, t: string, x: number, y: number, w: number, color: string, align: 'left' | 'center' | 'right' = 'left') =>
  text(c, 'caption', [para(t)], x, y, w, 40, 18, { color, uppercase: true, tracking: 3, weight: 700, min: 12, animate: false, align })
/** an outlined box (no fill) in the body's ink */
export const box = (c: Ctx, x: number, y: number, w: number, h: number) => shape(c, 'none', x, y, w, h, { stroke: mix(k(c).textPrimary, c.bodyBg, 0.25), strokeWidth: 3, radius: 4, animate: 'card' })
/** the slide's title drawn on a coloured panel (header() draws for the body) */
export const panelTitle = (c: Ctx, t: string, x: number, y: number, w: number, h: number, fg: string, size = 64) => text(c, 'title', [para(t)], x, y, w, h, size, { color: fg, valign: 'top', min: 28 })
/** a picture from the slide content (split slides), cropped to the box */
export function contentImage(c: Ctx, s: C<'split-image-text'>, x: number, y: number, w: number, h: number, radius = 0, o: { clip?: 'none' | 'circle' | 'arch'; rotation?: number } = {}) {
  c.els.push({ type: 'image', id: c.id(), x, y, width: w, height: h, rotation: o.rotation ?? 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: o.clip ?? 'none', prompt: s.imagePrompt, ...(radius ? { radius } : {}), ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } })
}
/** the right answer of a knowledge check appears on the presenter's click (same rule as variants.ts) */
export function reveal(c: Ctx, ids: string[]) {
  c.effects ??= []
  ids.forEach((elementId, i) => c.effects!.push({ id: c.id(), elementId, category: 'entrance', type: 'fade-in', start: i === 0 ? 'click' : 'with', duration: 500, delay: 0, easing: 'ease-out', repeat: 1, reverse: false } as never))
}
export const LETTERS = ['A', 'B', 'C', 'D']
const SWOT = ['strengths', 'weaknesses', 'opportunities', 'threats'] as const
const SWOT_NAMES = { strengths: 'Strengths', weaknesses: 'Weaknesses', opportunities: 'Opportunities', threats: 'Threats' } as const
export const swotParts = (s: C<'swot'>) => SWOT.map((key) => ({ heading: s.labels?.[key] ?? SWOT_NAMES[key], bullets: s[key] }))

// ═════════════════════════════ DOSSIER ═════════════════════════════

/** Photo down the left edge; the title with its closing phrase in colour, between hairlines, beside an accent bar. */
function coverDossier(c: Ctx, s: Cover) {
  const ph = c.photo
  const pw = ph ? Math.round(c.W * 0.38) : 0
  if (ph) picture(c, ph, 0, 0, pw, c.H)
  const x = pw + c.M
  const w = c.W - c.M - x
  shape(c, hairline(c), x, c.M + 20, w, 2)
  shape(c, hairline(c), x, c.H - c.M - 20, w, 2)
  shape(c, strong(c), x, c.H * 0.3, 10, c.H * 0.34, { animate: 'accent' })
  text(c, 'title', [duo(s.title, strong(c))], x + 48, c.H * 0.24, w - 48, c.H * 0.42, 80, { valign: 'middle', min: 34 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x + 48, c.H * 0.68, w - 48, c.H * 0.14, 30, { color: 'textSecondary', min: 18, animate: 'body' })
}

/** A scorecard: one row per figure between hairlines — label, the figure, what it means. */
function metricsLedger(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const rh = Math.min(170, (c.bottom - y) / n)
  const top = y + Math.round((c.bottom - y - rh * n) * 0.3)
  s.metrics.forEach((m, i) => {
    const ry = top + i * rh
    shape(c, hairline(c), c.M, ry, inner(c), 2)
    text(c, 'heading', [para(m.label)], c.M, ry, inner(c) * 0.36, rh, 30, { valign: 'middle', min: 16, animate: 'body' })
    text(c, 'metric', [para(m.value)], c.M + inner(c) * 0.38, ry, inner(c) * 0.24, rh, 72, { color: i % 2 ? strong2(c) : strong(c), align: 'right', valign: 'middle', min: 28 })
    if (m.detail) text(c, 'caption', [para(m.detail)], c.M + inner(c) * 0.66, ry, inner(c) * 0.34, rh, 22, { color: 'textSecondary', valign: 'middle', min: 13, animate: false })
  })
  shape(c, hairline(c), c.M, top + rh * n, inner(c), 2)
}

/** Open columns, each under a coloured rule: its number, its name, its explanation. */
function stepsRuled(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const need = 96 + Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw, 30))) + 20 + Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw, 22)))
  const top = y + Math.max(0, Math.round((c.bottom - y - need - 40) * 0.3))
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, i % 2 ? strong2(c) : strong(c), x, top, cw, 6, { animate: 'accent' })
    text(c, 'metric', [para(n2(i))], x, top + 22, cw, 70, 56, { color: i % 2 ? strong2(c) : strong(c), min: 24, animate: false })
    const hh = textNeed(c, 'heading', [para(st.label)], cw, 30) + 8
    text(c, 'heading', [para(st.label)], x, top + 100, cw, hh, 30, { min: 16 })
    text(c, 'body', [para(st.detail)], x, top + 112 + hh, cw, c.bottom - (top + 112 + hh), 22, { color: 'textSecondary', min: 13, animate: false })
  })
}

/** Two essays side by side, divided by a hairline; each side under its own label. */
function comparisonEssay(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const gap = 96
  const cw = (inner(c) - gap) / 2
  shape(c, hairline(c), c.M + cw + gap / 2 - 1, y, 2, c.bottom - y)
  ;[s.left, s.right].forEach((col, i) => {
    const x = c.M + i * (cw + gap)
    kick(c, n2(i), x, y, cw, i ? strong2(c) : strong(c))
    text(c, 'heading', [para(col.heading)], x, y + 44, cw, 110, 40, { min: 20 })
    text(c, 'body', col.bullets.map((b) => para(b)), x, y + 170, cw, c.bottom - y - 170, 26, { color: 'textSecondary', min: 14, byParagraph: true })
  })
}

/** An index: number, item and its note in three columns, a hairline under each row. */
function agendaIndex(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const n = s.items.length
  const rh = Math.min(120, (c.bottom - y) / n)
  s.items.forEach((it, i) => {
    const ry = y + i * rh
    text(c, 'metric', [para(n2(i))], c.M, ry, 110, rh, 34, { color: strong(c), valign: 'middle', min: 18, animate: false })
    text(c, 'heading', [para(it.label)], c.M + 130, ry, inner(c) * 0.5 - 130, rh, 30, { valign: 'middle', min: 16 })
    if (it.detail) text(c, 'caption', [para(it.detail)], c.M + inner(c) * 0.52, ry, inner(c) * 0.48, rh, 22, { color: 'textSecondary', valign: 'middle', min: 13, animate: false })
    shape(c, hairline(c), c.M, ry + rh - 2, inner(c), 2)
  })
}

/** The figure large between two rules, its meaning as a sentence, the context in small columns under the bottom rule. */
function bigNumberRuled(c: Ctx, s: C<'big-number'>) {
  const top = s.title ? c.M + 40 : c.M
  if (s.title) kick(c, s.title, c.M, c.M, inner(c), strong(c))
  shape(c, hairline(c), c.M, top + 20, inner(c), 2)
  const size = s.value.length <= 4 ? 280 : s.value.length <= 7 ? 220 : 160
  text(c, 'metric', [para(s.value)], c.M, top + 30, inner(c) * 0.56, c.H * 0.42, size, { color: strong(c), valign: 'middle', min: 60, weight: 900 })
  text(c, 'heading', [para(s.label)], c.M + inner(c) * 0.58, top + 30, inner(c) * 0.42, c.H * 0.42, 44, { valign: 'middle', min: 20, animate: 'body' })
  const ry = top + 40 + c.H * 0.42
  shape(c, hairline(c), c.M, ry, inner(c), 2)
  const n = Math.max(1, s.context.length)
  const cw = (inner(c) - 40 * (n - 1)) / n
  s.context.forEach((t, i) => text(c, 'body', [para(t)], c.M + i * (cw + 40), ry + 28, cw, c.bottom - ry - 28, 22, { color: 'textSecondary', min: 13, animate: false }))
}

/** The words between two full-width rules, a small opening mark above, the speaker in spaced capitals below. */
function quoteRuled(c: Ctx, s: C<'quote'>) {
  const t = c.H * 0.2, b = c.H * 0.78
  shape(c, hairline(c), c.M, t, inner(c), 2)
  shape(c, hairline(c), c.M, b, inner(c), 2)
  text(c, 'metric', [para('“')], c.W / 2 - 60, t - 70, 120, 120, 120, { color: strong(c), align: 'center', min: 60, animate: 'accent' })
  text(c, 'quote', [para(s.quote)], c.M + inner(c) * 0.08, t + 50, inner(c) * 0.84, b - t - 100, 60, { align: 'center', valign: 'middle', min: 26 })
  if (s.attribution) kick(c, s.attribution, c.M, b + 28, inner(c), 'textSecondary', 'center')
}

/** The picture bleeds off the left edge; the words beside it. */
function splitBleed(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.42)
  contentImage(c, s, 0, 0, pw, c.H)
  const x = pw + c.M
  const y = header(c, s.title, { x, width: c.W - c.M - x })
  text(c, 'body', s.bullets.map((b) => para(b, 'bullet')), x, y, c.W - c.M - x, c.bottom - y, 30, { min: 18, byParagraph: true })
}

/** Tinted columns under a coloured rule, each with its number, name and explanation. */
function pillarsRuled(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) { const h = Math.min(100, textNeed(c, 'body', [para(s.intro)], inner(c), 24) + 8); text(c, 'body', [para(s.intro)], c.M, y, inner(c), h, 24, { color: 'textSecondary', min: 14 }); y += h + 24 }
  const n = s.pillars.length
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const tint = mix(k(c).primary, c.bodyBg, 0.92)
  const hh = Math.min(120, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 56, 30))) + 8)
  const { h, lift } = hug(c.bottom - y, 104 + hh + 14 + Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 56, 22))) + 36)
  const top = y + lift
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, tint, x, top, cw, h, { animate: 'card' })
    shape(c, i % 2 ? strong2(c) : strong(c), x, top, cw, 8)
    text(c, 'metric', [para(n2(i))], x + 28, top + 30, cw - 56, 64, 48, { color: accentOn(c, tint), min: 22, animate: false })
    text(c, 'heading', [para(p.heading)], x + 28, top + 104, cw - 56, hh, 30, { color: inkOn(c, tint), min: 16 })
    text(c, 'body', [para(p.detail)], x + 28, top + 118 + hh, cw - 56, h - (118 + hh) - 20, 22, { color: inkOn(c, tint), min: 13, animate: false })
  })
}

/** Four rows: the letter and heading on the left, the points to the right, hairlines between. */
function swotRows(c: Ctx, s: C<'swot'>) {
  const y = header(c, s.title)
  const rh = (c.bottom - y) / 4
  swotParts(s).forEach((q, i) => {
    const ry = y + i * rh
    text(c, 'metric', [para(q.heading.slice(0, 1).toUpperCase())], c.M, ry, 110, rh, 80, { color: i % 2 ? strong2(c) : strong(c), valign: 'middle', min: 34, weight: 900 })
    text(c, 'heading', [para(q.heading)], c.M + 120, ry, inner(c) * 0.24 - 120, rh, 28, { valign: 'middle', min: 15 })
    text(c, 'body', [para(q.bullets.join(' · '))], c.M + inner(c) * 0.27, ry + 8, inner(c) * 0.73, rh - 16, 24, { color: 'textSecondary', valign: 'middle', min: 13, animate: false })
    if (i < 3) shape(c, hairline(c), c.M, ry + rh - 1, inner(c), 2)
  })
}

/** One plan per row: name, price, what is in it on one line; the recommended row on a tinted band with a coloured edge. */
function pricingLedger(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const noteH = s.note ? 64 : 0
  const n = s.tiers.length
  const rh = Math.min(190, (c.bottom - noteH - y) / n)
  const tint = mix(k(c).primary, c.bodyBg, 0.9)
  s.tiers.forEach((t, i) => {
    const ry = y + i * rh
    const bg = t.featured ? tint : c.bodyBg
    if (t.featured) { shape(c, tint, c.M, ry, inner(c), rh, { animate: 'card' }); shape(c, strong(c), c.M, ry, 10, rh) } else shape(c, hairline(c), c.M, ry + rh - 2, inner(c), 2)
    text(c, 'heading', [para(t.name)], c.M + 36, ry, inner(c) * 0.2, rh, 30, { valign: 'middle', min: 15, color: inkOn(c, bg) })
    text(c, 'metric', [para(t.price)], c.M + inner(c) * 0.22, ry + 12, inner(c) * 0.2, rh * 0.6, 56, { color: accentOn(c, bg), valign: 'bottom', min: 22 })
    if (t.period) text(c, 'caption', [para(t.period)], c.M + inner(c) * 0.22, ry + rh * 0.62, inner(c) * 0.2, rh * 0.34, 18, { color: inkOn(c, bg), min: 12, animate: false })
    text(c, 'body', [para(t.features.join(' · '))], c.M + inner(c) * 0.45, ry + 10, inner(c) * 0.55 - 24, rh - 20, 22, { color: inkOn(c, bg), valign: 'middle', min: 12, animate: false })
  })
  if (s.note) text(c, 'caption', [para(s.note)], c.M, c.bottom - noteH + 16, inner(c), noteH - 16, 20, { color: 'textSecondary', min: 12, animate: false })
}

/** A staircase: each stage a step lower and further in, its figure at the end, its note under it. */
function funnelStairs(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const gap = 12
  const rh = (c.bottom - y - gap * (n - 1)) / n
  const step = inner(c) * 0.1
  s.stages.forEach((st, i) => {
    const x = c.M + i * step
    const w = inner(c) - i * step
    const ry = y + i * (rh + gap)
    const tint = mix(stepFill(c, i, n), c.bodyBg, 0.86)
    shape(c, tint, x, ry, w, rh, { animate: 'card' })
    shape(c, solid(stepFill(c, i, n)), x, ry, 10, rh)
    text(c, 'heading', [para(st.label)], x + 36, ry, w * 0.34, rh, 28, { color: inkOn(c, tint), valign: 'middle', min: 14, animate: false })
    if (st.detail) text(c, 'caption', [para(st.detail)], x + 36 + w * 0.36, ry, w * 0.42, rh, 20, { color: inkOn(c, tint), valign: 'middle', min: 12, animate: false })
    if (st.value) text(c, 'metric', [para(st.value)], x + w * 0.8, ry, w * 0.2 - 28, rh, 44, { color: accentOn(c, tint), align: 'right', valign: 'middle', min: 18, animate: false })
  })
}

/** The question in large type, the options as rows (letter, words) between hairlines; the right row is ringed on the click. */
function quizRows(c: Ctx, s: C<'quiz'>) {
  const y0 = header(c, s.title, { size: 48 })
  const qh = Math.min(170, textNeed(c, 'title', [para(s.question)], inner(c), 46) + 10)
  text(c, 'title', [para(s.question)], c.M, y0, inner(c), qh, 46, { min: 22 })
  const expH = s.explanation ? 90 : 0
  const y = y0 + qh + 24
  const rh = Math.min(120, (c.bottom - expH - y) / s.options.length)
  const rows = s.options.map((o, i) => {
    const ry = y + i * rh
    text(c, 'heading', [para(LETTERS[i]!)], c.M, ry, 80, rh, 40, { color: strong(c), valign: 'middle', min: 18, animate: false })
    text(c, 'body', [para(o)], c.M + 96, ry, inner(c) - 120, rh, 26, { valign: 'middle', min: 14, animate: i === 0 ? 'body' : false })
    shape(c, hairline(c), c.M, ry + rh - 2, inner(c), 2)
    return { x: c.M - 16, y: ry + 4, w: inner(c) + 32, h: rh - 8 }
  })
  const ids: string[] = []
  const r = rows[s.answer]
  if (r) ids.push(shape(c, 'none', r.x, r.y, r.w, r.h, { stroke: strong(c), strokeWidth: 6, radius: 8 }).id)
  if (s.explanation) ids.push(text(c, 'body', [para(s.explanation)], c.M, c.bottom - expH + 12, inner(c), expH - 12, 22, { color: 'textSecondary', valign: 'middle', min: 13, animate: false }).id)
  reveal(c, ids)
}

/** A roster: a small monogram, the name, the role, a line about them — one row each. */
function teamRoster(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const rh = Math.min(130, (c.bottom - y) / n)
  s.people.forEach((p, i) => {
    const ry = y + i * rh
    const d = Math.min(76, rh - 20)
    const fill = solid(i % 2 ? k(c).accent : k(c).primary)
    shape(c, fill, c.M, ry + (rh - d) / 2, d, d, { shape: 'ellipse', animate: false })
    text(c, 'metric', [para(initialsOf(p.name))], c.M, ry + (rh - d) / 2, d, d, Math.round(d * 0.38), { color: onBg(c, fill), align: 'center', valign: 'middle', min: 14, animate: false })
    text(c, 'heading', [para(p.name)], c.M + d + 32, ry, inner(c) * 0.3, rh, 30, { valign: 'middle', min: 16, animate: 'body' })
    text(c, 'caption', [para(p.role)], c.M + d + 32 + inner(c) * 0.31, ry, inner(c) * 0.2, rh, 22, { color: strong(c), valign: 'middle', min: 13, animate: false, weight: 700 })
    if (p.bio) text(c, 'caption', [para(p.bio)], c.M + inner(c) * 0.6, ry, inner(c) * 0.4, rh, 22, { color: 'textSecondary', valign: 'middle', min: 13, animate: false })
    shape(c, hairline(c), c.M, ry + rh - 2, inner(c), 2)
  })
}

/** A plan over time: the phases listed on the left (label, heading, points); on the right each phase's bar starts where the one before ends. */
function roadmapGantt(c: Ctx, s: C<'roadmap'>) {
  const y = header(c, s.title)
  const n = s.phases.length
  const lw = inner(c) * 0.42
  const ax = c.M + lw + 40
  const area = c.W - c.M - ax
  const slot = area / n
  const rh = (c.bottom - y) / n
  s.phases.forEach((p, i) => {
    const ry = y + i * rh
    kick(c, p.label, c.M, ry + 6, lw, strong(c))
    text(c, 'heading', [para(p.heading)], c.M, ry + 40, lw, Math.min(60, rh * 0.36), 26, { min: 13 })
    text(c, 'caption', [para(p.bullets.join(' · '))], c.M, ry + 40 + Math.min(60, rh * 0.36), lw, rh - 48 - Math.min(60, rh * 0.36), 18, { color: 'textSecondary', min: 11, animate: false })
    shape(c, hairline(c), ax + i * slot, y, 2, c.bottom - y)
    const fill = solid(stepFill(c, i, n))
    shape(c, fill, ax + i * slot + 6, ry + rh / 2 - 26, slot * 1.15 > area - i * slot ? area - i * slot - 6 : slot * 1.15, 52, { radius: 26, animate: 'card' })
    text(c, 'caption', [para(p.label)], ax + i * slot + 22, ry + rh / 2 - 26, Math.min(slot * 1.15, area - i * slot) - 40, 52, 18, { color: onBg(c, fill), valign: 'middle', min: 11, animate: false, weight: 800 })
    if (i < n - 1) shape(c, hairline(c), c.M, ry + rh - 2, lw, 2)
  })
}

// ═════════════════════════════ MEMO ═════════════════════════════

/** A heavy title beside a thick accent bar; the picture as a band across the foot of the slide. */
function coverMemo(c: Ctx, s: Cover) {
  const ph = c.photo
  const band = ph ? Math.round(c.H * 0.36) : 0
  const textH = c.H - band - c.M * 2
  shape(c, strong(c), c.M, c.M + textH * 0.12, 16, textH * 0.64, { animate: 'accent' })
  text(c, 'title', [para(s.title)], c.M + 48, c.M + textH * 0.06, inner(c) * 0.86, textH * 0.62, 104, { valign: 'bottom', min: 40, weight: 900 })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M + 48, c.M + textH * 0.7, inner(c) * 0.8, textH * 0.28, 32, { color: 'textSecondary', min: 18, animate: 'body' })
  if (ph) picture(c, ph, 0, c.H - band, c.W, band)
  else shape(c, hairline(c), c.M, c.H - c.M - 10, inner(c), 2)
}

/** Outlined boxes with a small label, the figure and a note; the last box filled in ink. */
function metricsBoxes(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const bh = Math.min(c.bottom - y, 330)
  const top = y + Math.round((c.bottom - y - bh) * 0.42)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    const filled = i === n - 1
    const fill = inkPanel(c)
    if (filled) shape(c, fill, x, top, cw, bh, { radius: 4, animate: 'card' }); else box(c, x, top, cw, bh)
    const bg = filled ? fill : c.bodyBg
    kick(c, m.label, x + 28, top + 26, cw - 56, accentOn(c, bg))
    text(c, 'metric', [para(m.value)], x + 28, top + 76, cw - 56, 120, 84, { color: inkOn(c, bg), valign: 'middle', min: 30 })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + 28, top + 206, cw - 56, bh - 226, 20, { color: inkOn(c, bg), min: 12, animate: false })
  })
}

/** Boxes joined by arrows, left to right; the last step filled in the brand colour. */
function stepsFlow(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const gap = 64
  const cw = (inner(c) - gap * (n - 1)) / n
  const need = 80 + Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 56, 28))) + 16 + Math.max(...s.steps.map((st) => textNeed(c, 'caption', [para(st.detail)], cw - 56, 20))) + 48
  const bh = Math.min(c.bottom - y, Math.max(260, need))
  const top = y + Math.round((c.bottom - y - bh) * 0.35)
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const last = i === n - 1
    const fill = solid(k(c).primary)
    if (last) shape(c, fill, x, top, cw, bh, { radius: 4, animate: 'card' }); else box(c, x, top, cw, bh)
    const bg = last ? fill : c.bodyBg
    kick(c, n2(i), x + 28, top + 24, cw - 56, accentOn(c, bg))
    const hh = textNeed(c, 'heading', [para(st.label)], cw - 56, 28) + 8
    text(c, 'heading', [para(st.label)], x + 28, top + 72, cw - 56, hh, 28, { color: inkOn(c, bg), min: 14 })
    text(c, 'caption', [para(st.detail)], x + 28, top + 84 + hh, cw - 56, bh - (84 + hh) - 20, 20, { color: inkOn(c, bg), min: 12, animate: false })
    if (!last) text(c, 'metric', [para('→')], x + cw, top + bh / 2 - 40, gap, 80, 44, { color: strong(c), align: 'center', valign: 'middle', min: 20, animate: false })
  })
}

/** Before and after: an outlined box, an arrow, a box filled in ink. */
function comparisonBeforeAfter(c: Ctx, s: C<'comparison'>) {
  let y = header(c, s.title)
  const gap = 110
  const cw = (inner(c) - gap) / 2
  const fit = hug(c.bottom - y, 90 + Math.max(...[s.left, s.right].map((col) => textNeed(c, 'body', col.bullets.map((b) => para(b, 'bullet')), cw - 72, 28))) + 48)
  const h = fit.h
  const y0 = y
  y = y + fit.lift
  const fill = inkPanel(c)
  ;[s.left, s.right].forEach((col, i) => {
    const x = c.M + i * (cw + gap)
    if (i) shape(c, fill, x, y, cw, h, { radius: 4, animate: 'card' }); else box(c, x, y, cw, h)
    const bg = i ? fill : c.bodyBg
    kick(c, col.heading, x + 36, y + 32, cw - 72, accentOn(c, bg))
    text(c, 'body', col.bullets.map((b) => para(b, 'bullet')), x + 36, y + 90, cw - 72, h - 120, 28, { color: inkOn(c, bg), min: 14, byParagraph: true })
  })
  void y0
  const D = 84
  const cx = c.M + cw + gap / 2
  const disc = solid(k(c).accent)
  shape(c, disc, cx - D / 2, y + h / 2 - D / 2, D, D, { shape: 'ellipse', animate: 'card' })
  text(c, 'metric', [para('→')], cx - D / 2, y + h / 2 - D / 2, D, D, 40, { color: onBg(c, disc), align: 'center', valign: 'middle', min: 20, animate: false })
}

/** Big heavy numbers in a row of columns, a rule under each, the item and its note below. */
function agendaNumbers(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const n = s.items.length
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const top = y + Math.round((c.bottom - y) * 0.12)
  s.items.forEach((it, i) => {
    const x = c.M + i * (cw + gap)
    text(c, 'metric', [para(n2(i))], x, top, cw, 150, 120, { color: i % 2 ? strong2(c) : strong(c), min: 40, weight: 900, animate: 'card' })
    shape(c, mix(k(c).textPrimary, c.bodyBg, 0.2), x, top + 166, cw, 4)
    const hh = Math.min(140, textNeed(c, 'heading', [para(it.label)], cw, 28) + 8)
    text(c, 'heading', [para(it.label)], x, top + 190, cw, hh, 28, { min: 14 })
    if (it.detail) text(c, 'caption', [para(it.detail)], x, top + 200 + hh, cw, c.bottom - (top + 200 + hh), 20, { color: 'textSecondary', min: 12, animate: false })
  })
}

/** The ask: an ink slide with the label, the huge figure, the sentence and the context as boxes (the last one in the accent). */
function bigNumberStatement(c: Ctx, s: C<'big-number'>) {
  const fill = inkPanel(c)
  const fg = inkOn(c, fill)
  shape(c, fill, 0, 0, c.W, c.H, { animate: false })
  if (s.title) kick(c, `${s.title} →`, c.M, c.M + 20, inner(c), accentOn(c, fill))
  const size = s.value.length <= 4 ? 240 : s.value.length <= 7 ? 190 : 140
  text(c, 'metric', [para(s.value)], c.M, c.M + 70, inner(c), c.H * 0.3, size, { color: fg, valign: 'middle', min: 60, weight: 900 })
  text(c, 'heading', [para(s.label)], c.M, c.M + 80 + c.H * 0.3, inner(c) * 0.8, c.H * 0.16, 40, { color: fg, min: 20, animate: 'body' })
  if (s.context.length) {
    const n = s.context.length
    const gap = 24
    const cw = (inner(c) - gap * (n - 1)) / n
    const by = c.H - c.M - 150
    s.context.forEach((t, i) => {
      const x = c.M + i * (cw + gap)
      const last = i === n - 1 && n > 1
      const acc = solid(k(c).accent)
      if (last) shape(c, acc, x, by, cw, 150, { radius: 4, animate: 'card' }); else shape(c, 'none', x, by, cw, 150, { stroke: mix(fg, fill, 0.4), strokeWidth: 3, radius: 4, animate: 'card' })
      text(c, 'body', [para(t)], x + 24, by + 12, cw - 48, 126, 22, { color: last ? onBg(c, acc) : fg, valign: 'middle', min: 12, animate: false })
    })
  }
}

/** The words in an outlined box under a large accent mark; the speaker under a short rule. */
function quoteBoxed(c: Ctx, s: C<'quote'>) {
  const x = c.M + inner(c) * 0.12, w = inner(c) * 0.76
  const t = c.H * 0.16, h = c.H * 0.68
  box(c, x, t, w, h)
  text(c, 'metric', [para('“')], x + 40, t + 20, 140, 140, 150, { color: strong(c), min: 60, animate: 'accent' })
  text(c, 'quote', [para(s.quote)], x + 60, t + 150, w - 120, h - (s.attribution ? 280 : 200), 50, { valign: 'middle', min: 24 })
  if (s.attribution) {
    shape(c, strong(c), x + 60, t + h - 110, 80, 5)
    text(c, 'caption', [para(s.attribution)], x + 60, t + h - 90, w - 120, 60, 22, { color: 'textSecondary', min: 13, animate: false })
  }
}


/** Boxes side by side, every other one filled in ink: number label, name, explanation. */
function pillarsAlternate(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) { const h = Math.min(100, textNeed(c, 'body', [para(s.intro)], inner(c), 24) + 8); text(c, 'body', [para(s.intro)], c.M, y, inner(c), h, 24, { color: 'textSecondary', min: 14 }); y += h + 24 }
  const n = s.pillars.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const fill = inkPanel(c)
  const hh = Math.min(130, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 56, 32))) + 8)
  const { h, lift } = hug(c.bottom - y, 80 + hh + 16 + Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 56, 22))) + 40)
  const top = y + lift
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const filled = i % 2 === 1
    if (filled) shape(c, fill, x, top, cw, h, { radius: 4, animate: 'card' }); else box(c, x, top, cw, h)
    const bg = filled ? fill : c.bodyBg
    kick(c, n2(i), x + 28, top + 28, cw - 56, accentOn(c, bg))
    text(c, 'heading', [para(p.heading)], x + 28, top + 80, cw - 56, hh, 32, { color: inkOn(c, bg), min: 16 })
    text(c, 'body', [para(p.detail)], x + 28, top + 96 + hh, cw - 56, h - (96 + hh) - 24, 22, { color: inkOn(c, bg), min: 13, animate: false })
  })
}

/** Four boxes: strengths and opportunities outlined, weaknesses and threats filled in ink; a large letter labels each. */
function swotBoxes(c: Ctx, s: C<'swot'>) {
  const y = header(c, s.title)
  const gap = 20
  const cw = (inner(c) - gap) / 2, ch = (c.bottom - y - gap) / 2
  const fill = inkPanel(c)
  swotParts(s).forEach((q, i) => {
    const x = c.M + (i % 2) * (cw + gap), qy = y + Math.floor(i / 2) * (ch + gap)
    const filled = i === 1 || i === 3
    if (filled) shape(c, fill, x, qy, cw, ch, { radius: 4, animate: 'card' }); else box(c, x, qy, cw, ch)
    const bg = filled ? fill : c.bodyBg
    text(c, 'metric', [para(q.heading.slice(0, 1).toUpperCase())], x + 28, qy + 14, 90, 90, 72, { color: accentOn(c, bg), min: 30, weight: 900, animate: false })
    text(c, 'heading', [para(q.heading)], x + 120, qy + 14, cw - 150, 90, 28, { color: inkOn(c, bg), valign: 'middle', min: 14, animate: false })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x + 28, qy + 112, cw - 56, ch - 130, 22, { color: inkOn(c, bg), min: 12, byParagraph: true })
  })
}

/** Plans as outlined boxes; the recommended one filled in ink with its price in the accent. */
function pricingBoxes(c: Ctx, s: C<'pricing'>) {
  let y = header(c, s.title)
  const noteH = s.note ? 64 : 0
  const n = s.tiers.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const fit = hug(c.bottom - noteH - y, 232 + Math.max(...s.tiers.map((t) => textNeed(c, 'body', t.features.map((f) => para(f, 'bullet')), cw - 56, 22))) + 40)
  const h = fit.h
  y += fit.lift
  const fill = inkPanel(c)
  s.tiers.forEach((t, i) => {
    const x = c.M + i * (cw + gap)
    if (t.featured) shape(c, fill, x, y, cw, h, { radius: 4, animate: 'card' }); else box(c, x, y, cw, h)
    const bg = t.featured ? fill : c.bodyBg
    kick(c, t.name, x + 28, y + 28, cw - 56, accentOn(c, bg))
    text(c, 'metric', [para(t.price)], x + 28, y + 76, cw - 56, 100, t.price.length <= 6 ? 72 : 52, { color: t.featured ? accentOn(c, bg) : inkOn(c, bg), valign: 'middle', min: 24 })
    if (t.period) text(c, 'caption', [para(t.period)], x + 28, y + 180, cw - 56, 36, 18, { color: inkOn(c, bg), min: 12, animate: false })
    text(c, 'body', t.features.map((f) => para(f, 'bullet')), x + 28, y + 232, cw - 56, h - 256, 22, { color: inkOn(c, bg), min: 12, byParagraph: true, bullet: '→' })
  })
  if (s.note) text(c, 'caption', [para(s.note)], c.M, c.bottom - noteH + 16, inner(c), noteH - 16, 20, { color: 'textSecondary', min: 12, animate: false })
}

/** One bar split into the stages (as wide as their figures, when every stage has one); the stage names above, the figures and notes below. */
function funnelSegments(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const nums = s.stages.map((st) => (st.value ? Number.parseFloat(st.value.replace(/[^0-9.]/g, '')) : NaN))
  const byValue = nums.every((v) => Number.isFinite(v) && v > 0)
  const total = byValue ? nums.reduce((a, b) => a + b, 0) : n
  const minW = inner(c) * 0.12
  const raw = s.stages.map((_, i) => (byValue ? (nums[i]! / total) * inner(c) : inner(c) / n))
  const extra = raw.reduce((a, w) => a + Math.max(0, minW - w), 0)
  const big = raw.filter((w) => w > minW).reduce((a, b) => a + b, 0)
  const widths = raw.map((w) => (w < minW ? minW : w - (extra * w) / Math.max(1, big)))
  const barY = y + (c.bottom - y) * 0.32
  let x = c.M
  s.stages.forEach((st, i) => {
    const w = widths[i]!
    const fill = solid(stepFill(c, i, n))
    shape(c, fill, x, barY, w - 4, 72, { animate: 'card' })
    text(c, 'metric', [para(n2(i))], x + 16, barY, w - 36, 72, 24, { color: onBg(c, fill), valign: 'middle', min: 12, animate: false })
    text(c, 'heading', [para(st.label)], x, barY - 110, Math.max(w - 12, minW), 100, 22, { valign: 'bottom', min: 12, animate: false })
    if (st.value) text(c, 'metric', [para(st.value)], x, barY + 92, Math.max(w - 12, minW), 64, 40, { color: strong(c), min: 16, animate: false })
    if (st.detail) text(c, 'caption', [para(st.detail)], x, barY + 162, Math.max(w - 12, minW), c.bottom - barY - 162, 18, { color: 'textSecondary', min: 12, animate: false })
    x += w
  })
}

/** The question across the top, the options as tall boxes in a row with large letters; the right box is ringed on the click. */
function quizBoxes(c: Ctx, s: C<'quiz'>) {
  const y0 = header(c, s.title, { size: 48 })
  const qh = Math.min(160, textNeed(c, 'heading', [para(s.question)], inner(c), 38) + 10)
  text(c, 'heading', [para(s.question)], c.M, y0, inner(c), qh, 38, { min: 20 })
  const expH = s.explanation ? 90 : 0
  const y = y0 + qh + 28
  const n = s.options.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const h = Math.min(330, c.bottom - expH - y - (expH ? 20 : 0))
  const boxes = s.options.map((o, i) => {
    const x = c.M + i * (cw + gap)
    box(c, x, y, cw, h)
    text(c, 'metric', [para(LETTERS[i]!)], x + 24, y + 16, cw - 48, 100, 80, { color: i % 2 ? strong2(c) : strong(c), min: 30, animate: false, weight: 900 })
    text(c, 'body', [para(o)], x + 24, y + 124, cw - 48, h - 144, 24, { min: 13, animate: i === 0 ? 'body' : false })
    return { x, y, w: cw, h }
  })
  const ids: string[] = []
  const r = boxes[s.answer]
  if (r) ids.push(shape(c, 'none', r.x - 8, r.y - 8, r.w + 16, r.h + 16, { stroke: strong(c), strokeWidth: 8, radius: 10 }).id)
  if (s.explanation) ids.push(text(c, 'body', [para(s.explanation)], c.M, c.bottom - expH, inner(c), expH, 22, { valign: 'middle', min: 13, animate: false }).id)
  reveal(c, ids)
}

/** People as outlined boxes, each with a square ink monogram. */
function teamBoxes(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const cols = n > 4 ? 3 : n
  const rows = Math.ceil(n / cols)
  const gap = 24
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const room = (c.bottom - y - gap * (rows - 1)) / rows
  // one row of people: boxes as tall as monogram, name, role and the longest bio need, sitting a little down in the room
  const bioNeed = Math.max(0, ...s.people.map((p) => (p.bio ? textNeed(c, 'caption', [para(p.bio)], cw - 56, 20) + 16 : 0)))
  const fit = rows === 1 ? hug(room, 28 + Math.min(110, room * 0.36) + 116 + bioNeed + 28) : { h: room, lift: 0 }
  const ch = fit.h
  const fill = inkPanel(c)
  s.people.forEach((p, i) => {
    const x = c.M + (i % cols) * (cw + gap), py = y + fit.lift + Math.floor(i / cols) * (ch + gap)
    box(c, x, py, cw, ch)
    const d = Math.min(110, room * 0.36)
    shape(c, fill, x + 28, py + 28, d, d, { radius: 4, animate: false })
    text(c, 'metric', [para(initialsOf(p.name))], x + 28, py + 28, d, d, Math.round(d * 0.4), { color: inkOn(c, fill), align: 'center', valign: 'middle', min: 14, animate: false })
    text(c, 'heading', [para(p.name)], x + 28, py + 44 + d, cw - 56, 52, 28, { min: 14, animate: 'body' })
    kick(c, p.role, x + 28, py + 98 + d, cw - 56, strong(c))
    const bh = py + ch - (py + 144 + d) - 16
    if (p.bio && bh >= 40) text(c, 'caption', [para(p.bio)], x + 28, py + 144 + d, cw - 56, bh, 20, { color: 'textSecondary', min: 12, animate: false })
  })
}

/** Phases as boxes joined by arrows; the last phase filled in the accent. */
function roadmapBoxes(c: Ctx, s: C<'roadmap'>) {
  const y = header(c, s.title)
  const n = s.phases.length
  const gap = 56
  const cw = (inner(c) - gap * (n - 1)) / n
  const h = c.bottom - y
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const last = i === n - 1
    const fill = solid(k(c).accent)
    if (last) shape(c, fill, x, y, cw, h, { radius: 4, animate: 'card' }); else box(c, x, y, cw, h)
    const bg = last ? fill : c.bodyBg
    kick(c, p.label, x + 24, y + 24, cw - 48, accentOn(c, bg))
    const hh = Math.min(140, textNeed(c, 'heading', [para(p.heading)], cw - 48, 28) + 8)
    text(c, 'heading', [para(p.heading)], x + 24, y + 72, cw - 48, hh, 28, { color: inkOn(c, bg), min: 14 })
    text(c, 'caption', p.bullets.map((b) => para(b, 'bullet')), x + 24, y + 88 + hh, cw - 48, h - (88 + hh) - 20, 20, { color: inkOn(c, bg), min: 12, animate: false, byParagraph: true })
    if (!last) text(c, 'metric', [para('→')], x + cw, y + h / 2 - 40, gap, 80, 40, { color: strong(c), align: 'center', valign: 'middle', min: 18, animate: false })
  })
}

// ═════════════════════════════ BRAND ═════════════════════════════



/** Columns with a numbered label, the step large and its note; a bar split into the steps along the foot. */
function stepsSegmented(c: Ctx, s: C<'process'> | C<'timeline'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const barY = c.bottom - 64
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    kick(c, n2(i), x, y + 10, cw, i % 2 ? strong2(c) : strong(c))
    const hh = Math.min(170, textNeed(c, 'heading', [para(st.label)], cw, 40) + 8)
    text(c, 'heading', [para(st.label)], x, y + 56, cw, hh, 40, { min: 18 })
    text(c, 'body', [para(st.detail)], x, y + 70 + hh, cw, barY - (y + 70 + hh) - 24, 22, { color: 'textSecondary', min: 13, animate: false })
  })
  const sw = inner(c) / n
  s.steps.forEach((st, i) => {
    const fill = solid(stepFill(c, i, n))
    shape(c, fill, c.M + i * sw, barY, sw - 4, 56, { animate: i === 0 ? 'accent' : false })
    text(c, 'caption', [para(st.label)], c.M + i * sw + 16, barY, sw - 36, 56, 18, { color: onBg(c, fill), valign: 'middle', min: 11, animate: false, weight: 700 })
  })
}


/** Two columns of rows: number in the accent, the item, its note to the right; hairlines between. */
function agendaTwoColumn(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const n = s.items.length
  const cols = n >= 4 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gap = 64
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const rh = Math.min(120, (c.bottom - y) / per)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / per), row = i % per
    const x = c.M + col * (cw + gap), ry = y + row * rh
    text(c, 'heading', [para(n2(i))], x, ry, 70, rh, 26, { color: strong(c), valign: 'middle', min: 14, animate: false })
    text(c, 'heading', [para(it.label)], x + 80, ry, cw * (it.detail ? 0.56 : 1) - 80, rh, 26, { valign: 'middle', min: 14 })
    if (it.detail) text(c, 'caption', [para(it.detail)], x + cw * 0.58, ry, cw * 0.42, rh, 20, { color: 'textSecondary', valign: 'middle', align: 'right', min: 12, animate: false })
    shape(c, hairline(c), x, ry + rh - 2, cw, 2)
  })
}

/** The words on the left; a panel in the brand colour on the right holds the figure, huge. */
function bigNumberPanel(c: Ctx, s: C<'big-number'>) {
  const pw = inner(c) * 0.44
  const px = c.W - c.M - pw
  const lw = px - c.M - 56
  const y = s.title ? header(c, s.title, { width: lw }) : c.M
  text(c, 'heading', [para(s.label)], c.M, y, lw, Math.min(220, c.bottom - y), 40, { min: 20, animate: 'body' })
  if (s.context.length) text(c, 'body', s.context.map((b) => para(b, 'bullet')), c.M, y + 240, lw, c.bottom - y - 240, 24, { color: 'textSecondary', min: 13, byParagraph: true })
  const fill = solid(k(c).primary)
  const fg = inkOn(c, fill)
  shape(c, fill, px, c.M, pw, c.bottom - c.M, { radius: 6, animate: 'card' })
  const size = s.value.length <= 4 ? 230 : s.value.length <= 7 ? 160 : 110
  text(c, 'metric', [para(s.value)], px + 40, c.M + 40, pw - 80, (c.bottom - c.M) * 0.6, size, { color: fg, valign: 'middle', min: 50, weight: 900 })
  shape(c, accentOn(c, fill), px + 40, c.M + (c.bottom - c.M) * 0.72, 80, 6)
}

/** The words large on the left with the speaker under a short rule; the picture tall on the right (or a block of the accent with the mark). */
function quotePortrait(c: Ctx, s: C<'quote'>) {
  const pw = c.W * 0.34
  const px = c.W - c.M - pw
  text(c, 'quote', [para(`“${s.quote}”`)], c.M, c.M + 40, px - c.M - 64, c.H * 0.56, 56, { valign: 'top', min: 24 })
  if (s.attribution) {
    shape(c, strong(c), c.M, c.bottom - 120, 80, 6)
    text(c, 'caption', [para(s.attribution)], c.M, c.bottom - 100, px - c.M - 64, 90, 24, { color: 'textSecondary', min: 13, animate: false })
  }
  if (c.photo) picture(c, c.photo, px, c.M, pw, c.bottom - c.M)
  else {
    const fill = solid(k(c).accent)
    shape(c, fill, px, c.M, pw, c.bottom - c.M, { animate: 'card' })
    text(c, 'metric', [para('“')], px, c.M, pw, c.bottom - c.M, 300, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 120, animate: false })
  }
}


/** A row of numbered rings joined by a line; the name and explanation centred under each. */
function pillarsRings(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) { const h = Math.min(100, textNeed(c, 'body', [para(s.intro)], inner(c), 24) + 8); text(c, 'body', [para(s.intro)], c.M, y, inner(c), h, 24, { color: 'textSecondary', min: 14 }); y += h + 24 }
  const n = s.pillars.length
  const cw = inner(c) / n
  const D = Math.min(150, cw * 0.5)
  shape(c, hairline(c), c.M + cw / 2, y + D / 2 - 1, inner(c) - cw, 3)
  s.pillars.forEach((p, i) => {
    const cx = c.M + cw * (i + 0.5)
    const ring = i % 2 ? strong2(c) : strong(c)
    shape(c, c.bodyBg, cx - D / 2, y, D, D, { shape: 'ellipse', stroke: ring, strokeWidth: 8, animate: 'card' })
    text(c, 'metric', [para(n2(i))], cx - D / 2, y, D, D, Math.round(D * 0.34), { color: ring, align: 'center', valign: 'middle', min: 18, animate: false })
    const hh = Math.min(120, textNeed(c, 'heading', [para(p.heading)], cw - 40, 30) + 8)
    text(c, 'heading', [para(p.heading)], cx - cw / 2 + 20, y + D + 28, cw - 40, hh, 30, { align: 'center', min: 15 })
    text(c, 'body', [para(p.detail)], cx - cw / 2 + 20, y + D + 40 + hh, cw - 40, c.bottom - (y + D + 40 + hh), 22, { color: 'textSecondary', align: 'center', min: 13, animate: false })
  })
}

/** A big cross divides the page into four; a large letter in the corner of each quarter, its heading and points. */
function swotCross(c: Ctx, s: C<'swot'>) {
  const y = header(c, s.title)
  const cw = inner(c) / 2, ch = (c.bottom - y) / 2
  shape(c, strong(c), c.M + cw - 3, y, 6, c.bottom - y, { animate: 'accent' })
  shape(c, strong(c), c.M, y + ch - 3, inner(c), 6)
  swotParts(s).forEach((q, i) => {
    const x = c.M + (i % 2) * cw + (i % 2 ? 40 : 0), qy = y + Math.floor(i / 2) * ch + (i >= 2 ? 24 : 0)
    const w = cw - 40
    text(c, 'metric', [para(q.heading.slice(0, 1).toUpperCase())], x, qy, 100, 110, 96, { color: i % 2 ? strong2(c) : strong(c), min: 40, weight: 900, animate: false })
    text(c, 'heading', [para(q.heading)], x + 110, qy + 10, w - 110, 90, 30, { valign: 'middle', min: 15, animate: false })
    text(c, 'body', q.bullets.map((b) => para(b, 'bullet')), x, qy + 120, w, ch - 150, 22, { color: 'textSecondary', min: 12, byParagraph: true })
  })
}

/** The recommended plan as a big panel in the brand colour on the left; the others listed on the right. */
function pricingSpotlight(c: Ctx, s: C<'pricing'>) {
  const y = header(c, s.title)
  const noteH = s.note ? 64 : 0
  const hero = s.tiers.find((t) => t.featured) ?? s.tiers[0]!
  const rest = s.tiers.filter((t) => t !== hero)
  const pw = inner(c) * 0.44
  const h = c.bottom - noteH - y
  const fill = solid(k(c).primary)
  const fg = inkOn(c, fill)
  shape(c, fill, c.M, y, pw, h, { radius: 6, animate: 'card' })
  kick(c, hero.name, c.M + 40, y + 36, pw - 80, accentOn(c, fill))
  text(c, 'metric', [para(hero.price)], c.M + 40, y + 84, pw - 80, 130, hero.price.length <= 6 ? 110 : 76, { color: fg, valign: 'middle', min: 30, weight: 900 })
  if (hero.period) text(c, 'caption', [para(hero.period)], c.M + 40, y + 216, pw - 80, 40, 20, { color: fg, min: 12, animate: false })
  text(c, 'body', hero.features.map((f) => para(f, 'bullet')), c.M + 40, y + 276, pw - 80, h - 300, 24, { color: fg, min: 12, byParagraph: true, bullet: '✓' })
  const x2 = c.M + pw + 48
  const w2 = c.W - c.M - x2
  const rh = h / Math.max(1, rest.length)
  rest.forEach((t, i) => {
    const ry = y + i * rh
    text(c, 'heading', [para(t.name)], x2, ry + 8, w2 * 0.5, 52, 28, { min: 14 })
    text(c, 'metric', [para(t.price)], x2 + w2 * 0.5, ry + 4, w2 * 0.5, 60, 44, { color: strong(c), align: 'right', min: 18, animate: false })
    text(c, 'caption', [para([t.period, t.features.join(' · ')].filter(Boolean).join(' — '))], x2, ry + 70, w2, rh - 90, 20, { color: 'textSecondary', min: 12, animate: false })
    if (i < rest.length - 1) shape(c, hairline(c), x2, ry + rh - 2, w2, 2)
  })
  if (s.note) text(c, 'caption', [para(s.note)], c.M, c.bottom - noteH + 16, inner(c), noteH - 16, 20, { color: 'textSecondary', min: 12, animate: false })
}

/** Rounded pills centred on the slide, narrowing stage by stage; name, figure and note inside each. */
function funnelPills(c: Ctx, s: C<'funnel'>) {
  const y = header(c, s.title)
  const n = s.stages.length
  const gap = 14
  const ph = (c.bottom - y - gap * (n - 1)) / n
  s.stages.forEach((st, i) => {
    const w = inner(c) * (1 - (0.5 * i) / Math.max(1, n - 1))
    const x = c.M + (inner(c) - w) / 2
    const ry = y + i * (ph + gap)
    const fill = solid(stepFill(c, i, n))
    const fg = onBg(c, fill)
    shape(c, fill, x, ry, w, ph, { radius: ph / 2, animate: 'card' })
    const pad = ph / 2 + 12
    text(c, 'heading', [para(st.label)], x + pad, ry, w * 0.3, ph, 26, { color: fg, valign: 'middle', min: 13, animate: false })
    if (st.detail) text(c, 'caption', [para(st.detail)], x + pad + w * 0.31, ry, w * 0.44 - pad, ph, 18, { color: fg, valign: 'middle', min: 11, animate: false })
    if (st.value) text(c, 'metric', [para(st.value)], x + w * 0.76, ry, w * 0.24 - pad, ph, 36, { color: fg, align: 'right', valign: 'middle', min: 14, animate: false })
  })
}


/** Tall blocks of colour with large initials, the name and role under each. */
function teamPortraits(c: Ctx, s: C<'team'>) {
  const y = header(c, s.title)
  const n = s.people.length
  const cols = n > 4 ? 3 : n
  const rows = Math.ceil(n / cols)
  const gap = 28
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const ch = (c.bottom - y - gap * (rows - 1)) / rows
  const bh = ch - 120
  s.people.forEach((p, i) => {
    const x = c.M + (i % cols) * (cw + gap), py = y + Math.floor(i / cols) * (ch + gap)
    const fill = solid(i % 2 ? k(c).accent : k(c).primary)
    shape(c, fill, x, py, cw, bh, { radius: 8, animate: 'image' })
    text(c, 'metric', [para(initialsOf(p.name))], x + 24, py + bh - 130, cw - 48, 120, Math.min(110, bh * 0.5), { color: onBg(c, fill), valign: 'bottom', min: 30, animate: false, weight: 900 })
    text(c, 'heading', [para(p.name)], x, py + bh + 12, cw, 52, 28, { min: 14, animate: 'body' })
    text(c, 'caption', [para(p.bio ? `${p.role} · ${p.bio}` : p.role)], x, py + bh + 64, cw, 56, 18, { color: 'textSecondary', min: 11, animate: false })
  })
}

/** A vertical timeline: a line down the left, a pill for each phase on it, the phase's heading and points beside it. */
function roadmapVertical(c: Ctx, s: C<'roadmap'>) {
  const y = header(c, s.title)
  const n = s.phases.length
  const rh = (c.bottom - y) / n
  const lx = c.M + 150
  shape(c, hairline(c), lx - 1, y + 24, 3, rh * (n - 1))
  s.phases.forEach((p, i) => {
    const ry = y + i * rh
    const fill = solid(stepFill(c, i, n))
    shape(c, fill, c.M, ry, 300, 52, { radius: 26, animate: 'card' })
    text(c, 'caption', [para(p.label)], c.M + 16, ry, 268, 52, 20, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 11, animate: false, weight: 800 })
    text(c, 'heading', [para(p.heading)], c.M + 340, ry, inner(c) * 0.32, 52, 28, { valign: 'middle', min: 14 })
    text(c, 'caption', [para(p.bullets.join(' · '))], c.M + 340 + inner(c) * 0.34, ry, inner(c) - 340 - inner(c) * 0.34, Math.max(52, rh - 16), 20, { color: 'textSecondary', min: 12, animate: false })
  })
}

// ── registry ─────────────────────────────────────────────────────────────────

const W = { fits: (c: Ctx) => wide(c) }
/** the compositions of the three families, by slide type (merged into VARIANTS) */
export const FAMILY_VARIANTS = {
  metrics: { ledger: { draw: metricsLedger, ...W }, boxes: { draw: metricsBoxes, ...W } },
  process: { ruled: { draw: stepsRuled, ...W }, flow: { draw: stepsFlow, ...W }, segmented: { draw: stepsSegmented, ...W } },
  timeline: { ruled: { draw: stepsRuled, ...W }, flow: { draw: stepsFlow, ...W }, segmented: { draw: stepsSegmented, ...W } },
  comparison: { essay: { draw: comparisonEssay, ...W }, 'before-after': { draw: comparisonBeforeAfter, ...W } },
  agenda: { index: { draw: agendaIndex, ...W }, numbers: { draw: agendaNumbers, fits: (c: Ctx, s: C<'agenda'>) => wide(c) && s.items.length <= 5 }, 'two-column': { draw: agendaTwoColumn, ...W } },
  'big-number': { ruled: { draw: bigNumberRuled, own: true, ...W }, statement: { draw: bigNumberStatement, own: true, ...W }, panel: { draw: bigNumberPanel, own: true, ...W } },
  quote: { ruled: { draw: quoteRuled, own: true, ...W }, boxed: { draw: quoteBoxed, own: true, ...W }, portrait: { draw: quotePortrait, own: true, ...W } },
  'split-image-text': { bleed: { draw: splitBleed, ...W } },
  pillars: { ruled: { draw: pillarsRuled, ...W }, alternate: { draw: pillarsAlternate, ...W }, rings: { draw: pillarsRings, ...W } },
  swot: { rows: { draw: swotRows, ...W }, boxes: { draw: swotBoxes, ...W }, cross: { draw: swotCross, ...W } },
  pricing: { ledger: { draw: pricingLedger, ...W }, boxes: { draw: pricingBoxes, ...W }, spotlight: { draw: pricingSpotlight, fits: (c: Ctx, s: C<'pricing'>) => wide(c) && s.tiers.length <= 4 } },
  funnel: { stairs: { draw: funnelStairs, ...W }, segments: { draw: funnelSegments, ...W }, pills: { draw: funnelPills, ...W } },
  quiz: { rows: { draw: quizRows, ...W }, boxes: { draw: quizBoxes, ...W } },
  team: { roster: { draw: teamRoster, ...W }, boxes: { draw: teamBoxes, ...W }, portraits: { draw: teamPortraits, ...W } },
  roadmap: { gantt: { draw: roadmapGantt, ...W }, boxes: { draw: roadmapBoxes, ...W }, vertical: { draw: roadmapVertical, ...W } },
}

/** Cover compositions (title, section and thank-you slides) a design can name with `layouts.title`. */
export const COVERS: Record<string, { draw: (c: Ctx, s: Cover) => void; fits: (c: Ctx) => boolean }> = {
  dossier: { draw: coverDossier, ...W },
  memo: { draw: coverMemo, ...W },
}
