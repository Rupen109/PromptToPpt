import type { SlideContent } from '@prompttoppt/validation'
import { W, accentOn, chartEl, contentImage, contrastRatio, fmt, hairline, header, hug, inkOn, inner, kick, mix, n2, pal, para, picture, shape, solid, strong, text, textNeed, withUnit, type Cover, type Ctx, type R5Set } from './kit'
import { reveal } from '../families'

/**
 * Round 6, EDUCATION: three templates, none sharing a composition with any other template (docs/TEMPLATE_REDESIGN_PLAN.md "Round 6").
 *  · EXIT TICKET (light)   tkt-*   a lesson built on tickets: notched stubs and perforations; objectives as tear-off tickets, a hook number on a big ticket, a worked
 *                                   example as a perforated strip, a knowledge check on ticket options, the exit ticket picture slide with a stamp-edged photo.
 *  · JOURNAL (light)       jrnl-*  a thesis defence / research results deck set like a journal paper: a masthead cover with a figure panel, double running rules,
 *                                   a contents list, research questions with marginal numbers, a method flow, booktabs figures and tables, figure captions, margin notes.
 *  · SKILL TREE (dark)     sktr-*  a gamified training programme: a skill tree cover with an XP bar, levels rising as steps, a quest bar, branches off a root node,
 *                                   XP bars for completion, a HUD chart with series readouts, a rubric in a HUD frame, a level check with key caps.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
const k = pal
const isDark = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** a face slightly raised off the slide body (lighter on a dark slide, darker on a light one) */
const raise = (c: Ctx, t: number) => mix(c.bodyBg, isDark(c) ? '#FFFFFF' : '#000000', t)
/** the brand colour i of n along the way from primary to accent, as a fill text can sit on */
const lerp = (c: Ctx, i: number, n: number) => solid(mix(k(c).primary, k(c).accent, n <= 1 ? 0 : i / (n - 1)))
const LETTERS = ['A', 'B', 'C', 'D']

/** A table with its own text size: column shares follow what each column holds; the size is the largest (30 to 44) at which every wrapped row fits the room. */
function tblPlan(s: C<'table'>, w: number, room: number) {
  const lens = s.header.map((hd, ci) => Math.max(ci === 0 ? 12 : 8, Math.min(40, Math.max(hd.length, ...s.rows.map((r) => (r[ci] ?? '').length))) * (ci === 0 ? 1.15 : 1)))
  const sum = lens.reduce((a, b) => a + b, 0)
  const shares = lens.map((l) => Math.max(6, Math.round((l / sum) * 100)))
  const tot = shares.reduce((a, b) => a + b, 0)
  const height = (fs: number) => {
    const pad = (40 * fs) / 30
    const lines = (row: string[], bold: number) => Math.max(...row.map((v, ci) => Math.max(1, Math.ceil((v.length * 0.56 * fs * bold) / Math.max(40, (shares[ci]! / tot) * w - pad)))))
    return (lines(s.header, 1.12) * 1.25 * fs + 1.07 * fs) + s.rows.reduce((acc, r) => acc + lines(r, 1) * 1.25 * fs + 0.93 * fs, 0)
  }
  let fs = 44
  while (fs > 30 && height(fs) > room * 0.97) fs -= 2
  return { fontSize: fs, shares, h: Math.min(room, Math.round(height(fs) * 1.04)), tot }
}
function tbl(c: Ctx, s: C<'table'>, x: number, y: number, w: number, room: number, o: Record<string, unknown> = {}) {
  const p = tblPlan(s, w, room)
  c.els.push({ type: 'table', id: c.id(), x, y, width: w, height: p.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: p.fontSize, columnWidths: p.shares, ...o, animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
  return p.h
}
/** the largest point of a chart's first series (its label and value) — read from the slide's own figures, never invented */
function peak(s: C<'chart'>) {
  const v = s.series[0]?.values ?? []
  let bi = -1
  v.forEach((x, i) => { if (bi < 0 || x > v[bi]!) bi = i })
  return bi < 0 ? undefined : { label: s.labels[bi] ?? '', value: withUnit(fmt(v[bi]!), s.unit), i: bi }
}
function trough(s: C<'chart'>) {
  const v = s.series[0]?.values ?? []
  let bi = -1
  v.forEach((x, i) => { if (bi < 0 || x < v[bi]!) bi = i })
  return bi < 0 ? undefined : { label: s.labels[bi] ?? '', value: withUnit(fmt(v[bi]!), s.unit), i: bi }
}
/** a paragraph per point, as a list */
const list = (items: string[], kind: 'bullet' | 'number' = 'bullet') => items.map((t) => para(t, kind))

// ═══════════════════════════════ EXIT TICKET ═══════════════════════════════

/** a ticket's perforation across (vertical line at x): a notch cut into each edge in the colour behind, and dashes between them */
function perfV(c: Ctx, x: number, y: number, h: number, on: string, under = c.bodyBg) {
  const d = 34
  shape(c, under, x - d / 2, y - d / 2, d, d, { shape: 'ellipse', decorative: true })
  shape(c, under, x - d / 2, y + h - d / 2, d, d, { shape: 'ellipse', decorative: true })
  const dash = mix(on, inkOn(c, on), 0.4)
  for (let yy = y + d / 2 + 10; yy + 12 < y + h - d / 2 - 6; yy += 24) shape(c, dash, x - 2, yy, 4, 12, { radius: 2, decorative: true })
}
/** the same perforation running along (horizontal line at y) */
function perfH(c: Ctx, x: number, y: number, w: number, on: string, under = c.bodyBg) {
  const d = 34
  shape(c, under, x - d / 2, y - d / 2, d, d, { shape: 'ellipse', decorative: true })
  shape(c, under, x + w - d / 2, y - d / 2, d, d, { shape: 'ellipse', decorative: true })
  const dash = mix(on, inkOn(c, on), 0.4)
  for (let xx = x + d / 2 + 10; xx + 12 < x + w - d / 2 - 6; xx += 24) shape(c, dash, xx, y - 2, 12, 4, { radius: 2, decorative: true })
}
/** a rounded block whose corners are only rounded on the sides asked for (a stub joined to its ticket) */
function seg(c: Ctx, fill: string, x: number, y: number, w: number, h: number, o: { l?: boolean; r?: boolean; t?: boolean; b?: boolean; animate?: 'card' | false } = {}) {
  const R = 16
  const round = o.l || o.r || o.t || o.b
  shape(c, fill, x, y, w, h, { radius: round ? R : 0, animate: o.animate ?? false })
  if (!round) return
  if (o.l !== undefined && !o.l) shape(c, fill, x, y, R + 2, h)
  if (o.r !== undefined && !o.r) shape(c, fill, x + w - R - 2, y, R + 2, h)
  if (o.t !== undefined && !o.t) shape(c, fill, x, y, w, R + 2)
  if (o.b !== undefined && !o.b) shape(c, fill, x, y + h - R - 2, w, R + 2)
}
/** a soft drop shadow under a ticket */
const drop = (c: Ctx, x: number, y: number, w: number, h: number) => shape(c, isDark(c) ? '#000000' : k(c).textPrimary, x + 8, y + 12, w, h, { radius: 16, opacity: isDark(c) ? 0.35 : 0.1 })
/** a barcode of thin bars (decoration on a stub) */
function barcode(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  const widths = [6, 3, 3, 8, 3, 5, 3, 3, 7, 4, 3, 6, 3, 8, 3, 4, 6, 3]
  let xx = x
  for (let i = 0; xx < x + w - 8; i++) {
    const bw = widths[i % widths.length]!
    if (i % 2 === 0) shape(c, color, xx, y, bw, h, { decorative: true })
    xx += bw + 4
  }
}

/** A big ticket across the slide (a second one peeking out behind it): the title on the ticket, the picture or a barcode on the stub at its right. */
function coverTkAdmit(c: Ctx, s: Cover) {
  const ph = c.photo
  const tx = c.M, ty = Math.round(c.H * 0.17), tw = inner(c), th = Math.round(c.H * 0.64)
  shape(c, solid(k(c).accent), tx + 60, ty - 40, tw - 120, th, { radius: 18, rotation: -2.2, decorative: true, opacity: 0.9 })
  drop(c, tx, ty, tw, th)
  const face = solid(k(c).primary)
  const stub = solid(k(c).accent)
  const sw = Math.round(tw * (ph ? 0.34 : 0.22))
  const sx = tx + tw - sw
  seg(c, face, tx, ty, tw - sw, th, { l: true, r: false, animate: 'card' })
  seg(c, stub, sx, ty, sw, th, { l: false, r: true })
  perfV(c, sx, ty, th, face)
  if (ph) picture(c, ph, sx + 30, ty + 30, sw - 60, th - 60, { radius: 10 })
  else {
    barcode(c, sx + 44, ty + th - 190, sw - 88, 120, inkOn(c, stub))
    text(c, 'metric', [para('01')], sx + 40, ty + 50, sw - 80, 150, 120, { color: inkOn(c, stub), min: 40, animate: false })
  }
  const fg = inkOn(c, face)
  const x = tx + 90, w = tw - sw - 170
  ;[0, 1, 2].forEach((i) => shape(c, i === 0 ? stub : mix(face, fg, 0.35), x + i * 34, ty + 48, 22, 22, { shape: 'ellipse', decorative: true }))
  const tH = Math.round(th * 0.56)
  text(c, 'title', [para(s.title)], x, ty + 96, w, tH, 124, { color: fg, valign: 'bottom', min: 44, lineHeight: 1 })
  shape(c, stub, x, ty + 96 + tH + 20, 150, 10, { radius: 5, animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], x, ty + 96 + tH + 50, w, th - 96 - tH - 76, 30, { color: fg, min: 18 })
}

/** Learning objectives as tear-off tickets: a coloured stub with the number, the objective and its detail on the ticket, an empty tick circle at the end. */
function agendaTkGoals(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const n = s.items.length
  const cols = n > 4 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const gx = 48, gy = 22
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const rh = Math.min(170, (c.bottom - y - gy * (rows - 1)) / rows)
  const top = y + Math.round((c.bottom - y - rows * rh - (rows - 1) * gy) * 0.3)
  const face = k(c).surface
  const sw = Math.min(140, Math.round(rh * 0.95))
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const x = c.M + col * (cw + gx), ry = top + row * (rh + gy)
    const stub = solid(i % 2 ? k(c).accent : k(c).primary)
    shape(c, face, x, ry, cw, rh, { radius: 16, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    seg(c, stub, x, ry, sw, rh, { l: true, r: false })
    perfV(c, x + sw, ry, rh, stub)
    text(c, 'metric', [para(n2(i))], x, ry, sw, rh, 60, { color: inkOn(c, stub), align: 'center', valign: 'middle', min: 26, animate: false })
    const tx = x + sw + 34, tw = cw - sw - 34 - 90
    const lh = Math.min(it.detail ? (rh - 24) * 0.55 : rh - 24, textNeed(c, 'heading', [para(it.label)], tw, 30) + 4)
    const dh = it.detail ? Math.min(rh - 24 - lh, textNeed(c, 'caption', [para(it.detail)], tw, 22) + 4) : 0
    const by = ry + Math.max(12, (rh - lh - dh) / 2)
    text(c, 'heading', [para(it.label)], tx, by, tw, lh, 30, { color: inkOn(c, face), min: 16, animate: false })
    if (it.detail) text(c, 'caption', [para(it.detail)], tx, by + lh, tw, dh, 22, { color: 'textSecondary', min: 14, animate: false })
    shape(c, 'none', x + cw - 68, ry + rh / 2 - 22, 44, 44, { shape: 'ellipse', stroke: strong(c), strokeWidth: 4 })
  })
}

/** The hook: one number huge on a big ticket; what it means under it; the context lines (or the picture) on the stub at the right. */
function bigNumberTkHook(c: Ctx, s: C<'big-number'>) {
  const th = Math.min(c.H - 2 * c.M - 40, 700)
  const tx = c.M, ty = Math.round((c.H - th) / 2), tw = inner(c)
  const has = s.context.length > 0
  const ph = !has ? c.photo : undefined
  const sw = has || ph ? Math.round(tw * 0.36) : Math.round(tw * 0.16)
  const sx = tx + tw - sw
  drop(c, tx, ty, tw, th)
  const face = solid(k(c).primary), stub = k(c).surface
  seg(c, face, tx, ty, tw - sw, th, { l: true, r: false, animate: 'card' })
  seg(c, stub, sx, ty, sw, th, { l: false, r: true })
  perfV(c, sx, ty, th, face)
  const fg = inkOn(c, face)
  const x = tx + 80, w = tw - sw - 150
  if (s.title) text(c, 'caption', [para(s.title)], x, ty + 56, w, 50, 22, { color: fg, uppercase: true, tracking: 3, weight: 700, min: 14, animate: false })
  const size = s.value.length <= 4 ? 300 : s.value.length <= 7 ? 220 : 150
  const vh = Math.round(th * 0.46)
  text(c, 'metric', [para(s.value)], x, ty + 100, w, vh, size, { color: fg, min: 60, valign: 'middle' })
  shape(c, solid(k(c).accent), x, ty + 110 + vh, 130, 10, { radius: 5, animate: 'accent' })
  text(c, 'subtitle', [para(s.label)], x, ty + 140 + vh, w, th - 170 - vh, 38, { color: fg, min: 20 })
  if (has) {
    const cx = sx + 56, cwid = sw - 100
    const rh = (th - 120) / s.context.length
    s.context.forEach((t, i) => {
      const ry = ty + 60 + i * rh
      shape(c, solid(i % 2 ? k(c).primary : k(c).accent), cx, ry + 16, 18, 18, { radius: 4 })
      text(c, 'body', [para(t)], cx + 40, ry, cwid - 40, rh - 16, 24, { color: inkOn(c, stub), min: 15, animate: false })
      if (i < s.context.length - 1) shape(c, hairline(c), cx, ry + rh - 8, cwid, 2)
    })
  } else if (ph) picture(c, ph, sx + 40, ty + 40, sw - 80, th - 80, { radius: 10 })
  else barcode(c, sx + 40, ty + 60, sw - 80, th - 120, mix(stub, inkOn(c, stub), 0.5))
}

/** Key ideas as standing tickets: the number on a coloured stub at the top, a notched perforation, the idea and its detail on the ticket below. */
function pillarsTkStubs(c: Ctx, s: C<'pillars'>) {
  let y = header(c, s.title)
  if (s.intro) {
    const ih = Math.min(150, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.8, 24) + 6)
    text(c, 'body', [para(s.intro)], c.M, y - 6, inner(c) * 0.8, ih, 24, { color: 'textSecondary', min: 16 })
    y += ih + 20
  }
  const n = s.pillars.length
  const gap = 40
  const cw = (inner(c) - gap * (n - 1)) / n
  const stubH = 140
  const face = k(c).surface
  const need = stubH + 40 + Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 64, 32) + textNeed(c, 'body', [para(p.detail)], cw - 64, 24))) + 70
  const fit = hug(c.bottom - y - 12, need)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap), top = y + fit.lift
    const stub = solid(i % 2 ? k(c).accent : k(c).primary)
    drop(c, x, top, cw, fit.h)
    shape(c, face, x, top, cw, fit.h, { radius: 16, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    seg(c, stub, x, top, cw, stubH, { t: true, b: false })
    perfH(c, x, top + stubH, cw, stub)
    text(c, 'metric', [para(n2(i))], x + 32, top, cw - 64, stubH, 96, { color: inkOn(c, stub), valign: 'middle', min: 36, animate: false })
    const hh = Math.min(fit.h * 0.35, textNeed(c, 'heading', [para(p.heading)], cw - 64, 32) + 4)
    text(c, 'heading', [para(p.heading)], x + 32, top + stubH + 36, cw - 64, hh, 32, { color: inkOn(c, face), min: 18, animate: false })
    text(c, 'body', [para(p.detail)], x + 32, top + stubH + 48 + hh, cw - 64, fit.h - stubH - 70 - hh, 24, { color: 'textSecondary', min: 15, animate: false })
  })
}

/** The chart on a white card; at its right a standing ticket: the highest point on the stub, the takeaway below the perforation. */
function chartTkStub(c: Ctx, s: C<'chart'>) {
  const y = header(c, s.title)
  const h = c.bottom - y
  const cw = Math.round(inner(c) * 0.68)
  const face = k(c).surface
  shape(c, face, c.M, y, cw, h, { radius: 16, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  chartEl(c, s, c.M + 30, y + 30, cw - 60, h - 60)
  const x = c.M + cw + 44, w = c.W - c.M - x
  const stub = solid(k(c).accent)
  const stubH = 230
  drop(c, x, y, w, h)
  shape(c, face, x, y, w, h, { radius: 16, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  seg(c, stub, x, y, w, stubH, { t: true, b: false })
  perfH(c, x, y + stubH, w, stub)
  const pk = peak(s)
  if (pk) {
    text(c, 'caption', [para(`${s.series[0]?.name ?? ''} · ${pk.label}`)], x + 32, y + 26, w - 64, 60, 20, { color: inkOn(c, stub), weight: 700, min: 14, animate: false })
    text(c, 'metric', [para(pk.value)], x + 32, y + 84, w - 64, 120, 84, { color: inkOn(c, stub), min: 32 })
  }
  text(c, 'body', [para(s.takeaway)], x + 32, y + stubH + 40, w - 64, h - stubH - 70, 26, { color: inkOn(c, face), min: 16 })
}

/** A worked example as one long perforated strip: each step a panel (ink and paper in turn), its number large, a notched perforation between steps. */
function processTkStrip(c: Ctx, s: C<'process'>) {
  const y = header(c, s.title)
  const n = s.steps.length
  const sw = inner(c) / n
  const need = Math.max(...s.steps.map((st) => 130 + textNeed(c, 'heading', [para(st.label)], sw - 64, 30) + textNeed(c, 'body', [para(st.detail)], sw - 64, 22))) + 70
  const fit = hug(c.bottom - y - 12, need)
  const top = y + fit.lift
  drop(c, c.M, top, inner(c), fit.h)
  const fills = s.steps.map((_, i) => (i % 2 === 0 ? solid(k(c).primary) : k(c).surface))
  s.steps.forEach((st, i) => {
    const x = c.M + i * sw
    seg(c, fills[i]!, x, top, sw, fit.h, { l: i === 0, r: i === n - 1, animate: 'card' })
  })
  shape(c, 'none', c.M, top, inner(c), fit.h, { radius: 16, stroke: hairline(c), strokeWidth: 2 })
  s.steps.forEach((st, i) => {
    const x = c.M + i * sw, f = fills[i]!
    if (i > 0) perfV(c, x, top, fit.h, f)
    const fg = inkOn(c, f)
    text(c, 'metric', [para(n2(i))], x + 32, top + 24, sw - 64, 100, 84, { color: i % 2 === 0 ? fg : accentOn(c, f), min: 36, animate: false })
    const hh = Math.min(fit.h * 0.32, textNeed(c, 'heading', [para(st.label)], sw - 64, 30) + 4)
    text(c, 'heading', [para(st.label)], x + 32, top + 136, sw - 64, hh, 30, { color: fg, min: 16, animate: false })
    text(c, 'body', [para(st.detail)], x + 32, top + 148 + hh, sw - 64, fit.h - 170 - hh, 22, { color: fg, min: 14, animate: false })
  })
}

/** The table on a ticket with a punched stub down its left edge. */
function tableTkPunch(c: Ctx, s: C<'table'>) {
  const y = header(c, s.title)
  const sw = 96
  const room = c.bottom - y
  const tw = inner(c) - sw - 80
  const p = tblPlan(s, tw, room - 56)
  const h = Math.min(room, p.h + 56)
  const face = k(c).surface
  const stub = solid(k(c).accent)
  drop(c, c.M, y, inner(c), h)
  shape(c, face, c.M, y, inner(c), h, { radius: 16, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  seg(c, stub, c.M, y, sw, h, { l: true, r: false })
  perfV(c, c.M + sw, y, h, stub)
  for (let yy = y + 44; yy + 24 < y + h - 30; yy += 74) shape(c, c.bodyBg, c.M + sw / 2 - 13, yy, 26, 26, { shape: 'ellipse', decorative: true })
  const head = solid(k(c).primary)
  tbl(c, s, c.M + sw + 40, y + 28, tw, h - 56, { headerFill: head, headerColor: inkOn(c, head), rowFill: 'none', altRowFill: mix(face, k(c).primary, 0.07), textColor: inkOn(c, face), borderColor: hairline(c) })
}

/** One ticket torn in two: the first side in ink, the second on paper, a notched perforation down the middle; each side's points under its heading. */
function comparisonTkSplit(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const h = c.bottom - y - 10
  const half = inner(c) / 2
  drop(c, c.M, y, inner(c), h)
  const fills = [solid(k(c).primary), k(c).surface]
  seg(c, fills[0]!, c.M, y, half, h, { l: true, r: false, animate: 'card' })
  seg(c, fills[1]!, c.M + half, y, half, h, { l: false, r: true, animate: 'card' })
  shape(c, 'none', c.M, y, inner(c), h, { radius: 16, stroke: hairline(c), strokeWidth: 2 })
  perfV(c, c.M + half, y, h, fills[0]!)
  ;[s.left, s.right].forEach((col, ci) => {
    const f = fills[ci]!, fg = inkOn(c, f)
    const x = c.M + ci * half + 60, w = half - 120
    const hh = Math.min(170, textNeed(c, 'heading', [para(col.heading)], w, 38) * 1.4 + 10)
    shape(c, ci === 0 ? solid(k(c).accent) : strong(c), x, y + 44, 90, 8, { radius: 4 })
    text(c, 'heading', [para(col.heading)], x, y + 72, w, hh, 38, { color: fg, min: 20, animate: false })
    const by = y + 100 + hh
    const room = y + h - 40 - by
    const needs = col.bullets.map((b) => textNeed(c, 'body', [para(b)], w - 44, 24) + 22)
    const tot = needs.reduce((a, b) => a + b, 0)
    const extra = Math.min(50, Math.max(0, (room - tot) / needs.length))
    let ry = by
    col.bullets.forEach((b, i) => {
      const rh = tot + extra * needs.length > room ? (needs[i]! / tot) * room : needs[i]! + extra
      shape(c, ci === 0 ? solid(k(c).accent) : strong(c), x, ry + 14, 16, 16, { shape: ci === 0 ? 'rect' : 'ellipse', radius: 3 })
      text(c, 'body', [para(b)], x + 44, ry, w - 44, rh - 10, 24, { color: fg, min: 15, animate: false })
      ry += rh
    })
  })
}

/** A knowledge check on tickets: the question on a long ink ticket; the options on small tickets with a lettered stub; the right one and why appear on the click. */
function quizTkCheck(c: Ctx, s: C<'quiz'>) {
  const y0 = header(c, s.title, { size: 56 })
  const face = solid(k(c).primary)
  const qsw = 110
  const qh = Math.min(210, textNeed(c, 'heading', [para(s.question)], inner(c) - qsw - 100, 34) + 56)
  seg(c, solid(k(c).accent), c.M, y0, qsw, qh, { l: true, r: false })
  seg(c, face, c.M + qsw, y0, inner(c) - qsw, qh, { l: false, r: true, animate: 'card' })
  perfV(c, c.M + qsw, y0, qh, face)
  text(c, 'metric', [para('?')], c.M, y0, qsw, qh, 64, { color: inkOn(c, solid(k(c).accent)), align: 'center', valign: 'middle', min: 30, animate: false })
  text(c, 'heading', [para(s.question)], c.M + qsw + 50, y0 + 20, inner(c) - qsw - 100, qh - 40, 34, { color: inkOn(c, face), valign: 'middle', min: 18 })
  const expH = s.explanation ? Math.min(140, textNeed(c, 'body', [para(s.explanation)], inner(c) - 40, 22) + 10) : 0
  const n = s.options.length
  const cols = n === 3 ? 3 : 2
  const rows = Math.ceil(n / cols)
  const gx = 36, gy = 24
  const top = y0 + qh + 36
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const rh = Math.min(170, (c.bottom - expH - (expH ? 20 : 0) - top - gy * (rows - 1)) / rows)
  const card = k(c).surface
  const boxes = s.options.map((o, i) => {
    const x = c.M + (i % cols) * (cw + gx), ry = top + Math.floor(i / cols) * (rh + gy)
    const st = mix(card, k(c).primary, 0.12)
    shape(c, card, x, ry, cw, rh, { radius: 16, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
    seg(c, st, x, ry, 96, rh, { l: true, r: false })
    perfV(c, x + 96, ry, rh, st)
    text(c, 'metric', [para(LETTERS[i]!)], x, ry, 96, rh, 50, { color: accentOn(c, st), align: 'center', valign: 'middle', min: 24, animate: false })
    text(c, 'body', [para(o)], x + 126, ry + 8, cw - 150, rh - 16, 24, { color: inkOn(c, card), valign: 'middle', min: 14, animate: i === 0 ? 'body' : false })
    return { x, y: ry, w: cw, h: rh }
  })
  const ids: string[] = []
  const r = boxes[s.answer]
  if (r) ids.push(shape(c, 'none', r.x - 8, r.y - 8, r.w + 16, r.h + 16, { stroke: strong(c), strokeWidth: 6, radius: 20 }).id)
  const ey = Math.min(c.bottom - expH, top + rows * rh + (rows - 1) * gy + 30)
  if (s.explanation) ids.push(text(c, 'body', [para(s.explanation)], c.M + 20, ey, inner(c) - 40, expH, 22, { color: 'textSecondary', valign: 'top', min: 13, animate: false }).id)
  reveal(c, ids)
}

/** The exit ticket: the picture runs down the left with a stamp-cut edge; the points on the right, numbered large, with perforations between them. */
function splitTkExit(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.4)
  contentImage(c, s, 0, 0, pw, c.H, 0)
  const d = 30
  for (let yy = 18; yy < c.H; yy += 54) shape(c, c.bodyBg, pw - d / 2, yy, d, d, { shape: 'ellipse', decorative: true })
  const x = pw + 90, w = c.W - c.M - x
  const y = header(c, s.title, { x, width: w })
  const n = s.bullets.length
  const rh = Math.min(160, (c.bottom - y) / n)
  const off = Math.round((c.bottom - y - rh * n) * 0.3)
  s.bullets.forEach((b, i) => {
    const ry = y + off + i * rh
    text(c, 'metric', [para(n2(i))], x, ry, 110, rh, 60, { color: i % 2 ? strong(c) : accentOn(c, c.bodyBg), valign: 'middle', min: 28, animate: false })
    text(c, 'body', [para(b)], x + 130, ry, w - 130, rh, 28, { valign: 'middle', min: 16 })
    if (i < n - 1) for (let xx = x; xx + 12 < x + w; xx += 24) shape(c, hairline(c), xx, ry + rh - 2, 12, 4, { radius: 2, decorative: true })
  })
}

// ═══════════════════════════════ JOURNAL ═══════════════════════════════

/** the journal's ink: the primary when it reads on the page, else the text colour */
const jInk = (c: Ctx) => (contrastRatio(k(c).primary, c.bodyBg) >= 3 ? k(c).primary : k(c).textPrimary)
/** a running head: a heavy rule over a thin one across the top, then the title */
function jHead(c: Ctx, title: string, o: { x?: number; w?: number } = {}) {
  const x = o.x ?? c.M, w = o.w ?? inner(c)
  const r = Math.round(c.M * 0.6)
  shape(c, jInk(c), x, r, w, 7)
  shape(c, jInk(c), x, r + 15, w, 2)
  const th = Math.min(150, textNeed(c, 'title', [para(title)], w, 60) + 8)
  text(c, 'title', [para(title)], x, r + 40, w, th, 60, { min: 32, valign: 'top' })
  return r + 40 + th + 26
}
/** booktabs rules: heavy at the top and the foot of a block, nothing in between */
const heavy = (c: Ctx, x: number, y: number, w: number) => shape(c, jInk(c), x, y, w, 5)

/** A journal front page: the masthead rules, the title large on the left, a figure panel at the right (the picture, else a small bar figure) over lines of text. */
function coverJrFront(c: Ctx, s: Cover) {
  const ink = jInk(c)
  shape(c, ink, c.M, c.M, inner(c), 12)
  shape(c, ink, c.M, c.M + 22, inner(c), 2)
  shape(c, solid(k(c).accent), c.M, c.M + 52, 28, 28)
  shape(c, hairline(c), c.M + 48, c.M + 65, 260, 3)
  const lw = Math.round(inner(c) * 0.56)
  text(c, 'title', [para(s.title)], c.M, c.H * 0.2, lw, c.H * 0.46, 92, { valign: 'bottom', min: 40, lineHeight: 1.05 })
  shape(c, ink, c.M, c.H * 0.69, lw, 3, { animate: 'accent' })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, c.H * 0.715, lw, c.H * 0.17, 30, { color: 'textSecondary', min: 18 })
  const rx = c.M + lw + 90, rw = c.W - c.M - rx
  const py = c.M + 110, phh = c.H - c.M - 20 - py
  const panel = mix(c.bodyBg, k(c).primary, 0.06)
  shape(c, panel, rx, py, rw, phh, { animate: 'card' })
  const fh = Math.round(phh * 0.6)
  if (c.photo) picture(c, c.photo, rx + 28, py + 28, rw - 56, fh, {})
  else {
    const bars = [0.42, 0.58, 0.5, 0.74, 0.66, 0.9]
    const bw = (rw - 56) / bars.length
    shape(c, ink, rx + 28, py + 28 + fh, rw - 56, 3)
    bars.forEach((b, i) => shape(c, i === bars.length - 1 ? solid(k(c).accent) : ink, rx + 28 + i * bw + 10, py + 28 + fh * (1 - b), bw - 20, fh * b, { decorative: true }))
  }
  shape(c, solid(k(c).accent), rx + 28, py + fh + 52, 20, 20)
  const lines = [0.9, 1, 0.96, 0.7, 1, 0.84, 0.92, 0.6]
  lines.forEach((f, i) => {
    const ly = py + fh + 92 + i * 26
    if (ly + 10 < py + phh - 20) shape(c, mix(panel, k(c).textSecondary, 0.3), rx + 28, ly, (rw - 56) * f, 10, { radius: 2, decorative: true })
  })
}

/** Contents: each section with its number in the margin, a rule down the margin, the heading and its note in italic under it. */
function agendaJrContents(c: Ctx, s: C<'agenda'>) {
  const y = jHead(c, s.title)
  const n = s.items.length
  const rh = Math.min(130, (c.bottom - y) / n)
  const nx = c.M, nw = 110, lx = c.M + nw + 50, lw = c.W - c.M - lx
  shape(c, jInk(c), c.M + nw + 20, y, 4, rh * n - 10)
  s.items.forEach((it, i) => {
    const ry = y + i * rh
    text(c, 'metric', [para(String(i + 1))], nx, ry, nw, rh - 10, 52, { color: accentOn(c, c.bodyBg), align: 'right', valign: 'middle', min: 22, animate: false, weight: 400 })
    const lh = it.detail ? (rh - 14) * 0.56 : rh - 14
    text(c, 'heading', [para(it.label)], lx, ry + 2, lw, lh, 32, { valign: it.detail ? 'bottom' : 'middle', min: 16, animate: i === 0 ? 'body' : false })
    if (it.detail) text(c, 'caption', [{ runs: [{ text: it.detail, italic: true }] }], lx, ry + 4 + lh, lw, rh - 18 - lh, 22, { color: 'textSecondary', min: 14, animate: false })
    if (i < n - 1) shape(c, hairline(c), lx, ry + rh - 3, lw, 2)
  })
}

/** Research questions: a ruled list, a ringed number in the margin, the question in bold on the left, what it asks on the right; the abstract-style intro above with a margin bar. */
function pillarsJrQuestions(c: Ctx, s: C<'pillars'>) {
  let y = jHead(c, s.title)
  if (s.intro) {
    const ih = Math.min(140, textNeed(c, 'body', [para(s.intro)], inner(c) - 40, 24) + 6)
    shape(c, solid(k(c).accent), c.M, y, 6, ih)
    text(c, 'body', [{ runs: [{ text: s.intro, italic: true }] }], c.M + 34, y, inner(c) - 34, ih, 24, { color: 'textSecondary', min: 16 })
    y += ih + 24
  }
  const n = s.pillars.length
  const rh = (c.bottom - y) / n
  heavy(c, c.M, y, inner(c))
  s.pillars.forEach((p, i) => {
    const ry = y + i * rh
    const d = Math.min(84, rh - 30)
    shape(c, 'none', c.M, ry + (rh - d) / 2, d, d, { shape: 'ellipse', stroke: jInk(c), strokeWidth: 3, animate: 'card' })
    text(c, 'metric', [para(String(i + 1))], c.M, ry + (rh - d) / 2, d, d, 40, { color: jInk(c), align: 'center', valign: 'middle', min: 18, animate: false })
    const hx = c.M + d + 40, hw = inner(c) * 0.36
    text(c, 'heading', [para(p.heading)], hx, ry + 10, hw, rh - 20, 32, { valign: 'middle', min: 16, animate: false })
    const dx = hx + hw + 40
    text(c, 'body', [para(p.detail)], dx, ry + 10, c.W - c.M - dx, rh - 20, 24, { color: 'textSecondary', valign: 'middle', min: 15, animate: false })
    shape(c, i === n - 1 ? jInk(c) : hairline(c), c.M, ry + rh - (i === n - 1 ? 5 : 2), inner(c), i === n - 1 ? 5 : 2)
  })
}

/** The method as a flow diagram: outlined boxes with a numbered ink band on top, arrows between them. */
function processJrMethod(c: Ctx, s: C<'process'>) {
  const y = jHead(c, s.title)
  const n = s.steps.length
  const aw = 60
  const bw = (inner(c) - aw * (n - 1)) / n
  const need = Math.max(...s.steps.map((st) => 80 + textNeed(c, 'heading', [para(st.label)], bw - 56, 32) + textNeed(c, 'body', [para(st.detail)], bw - 56, 22))) + 90
  const fit = hug(c.bottom - y - 10, Math.max(need, (c.bottom - y) * 0.62))
  const top = y + fit.lift
  const ink = solid(jInk(c))
  s.steps.forEach((st, i) => {
    const x = c.M + i * (bw + aw)
    shape(c, k(c).surface, x, top, bw, fit.h, { stroke: ink, strokeWidth: 3, animate: 'card' })
    shape(c, ink, x, top, bw, 64)
    text(c, 'caption', [para(String(i + 1))], x + 28, top, bw - 56, 64, 26, { color: inkOn(c, ink), valign: 'middle', weight: 700, min: 16, animate: false })
    const hh = Math.min(fit.h * 0.35, textNeed(c, 'heading', [para(st.label)], bw - 56, 32) + 4)
    text(c, 'heading', [para(st.label)], x + 28, top + 92, bw - 56, hh, 32, { color: inkOn(c, k(c).surface), min: 16, animate: false })
    text(c, 'body', [para(st.detail)], x + 28, top + 108 + hh, bw - 56, fit.h - 128 - hh, 22, { color: 'textSecondary', min: 14, animate: false })
    if (i < n - 1) {
      const ax = x + bw + 10, ay = top + fit.h / 2
      shape(c, solid(k(c).accent), ax, ay - 2, aw - 30, 4)
      shape(c, solid(k(c).accent), ax + aw - 34, ay - 14, 18, 28, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]] })
    }
  })
}

/** Sample characteristics as a booktabs row: heavy rules above and below, each figure in its column between hairlines, its label and note under it. */
function metricsJrSample(c: Ctx, s: C<'metrics'>) {
  const y = jHead(c, s.title)
  const n = s.metrics.length
  const cw = inner(c) / n
  const need = 220 + Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 64, 30) + (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 64, 22) + 20 : 0))) + 60
  const fit = hug(c.bottom - y - 20, Math.max(need, (c.bottom - y) * 0.62))
  const top = y + fit.lift
  heavy(c, c.M, top, inner(c))
  heavy(c, c.M, top + fit.h, inner(c))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * cw
    if (i > 0) shape(c, hairline(c), x, top + 30, 2, fit.h - 60)
    text(c, 'metric', [para(m.value)], x + 32, top + 40, cw - 64, 170, 140, { color: i % 2 ? accentOn(c, c.bodyBg) : jInk(c), min: 40 })
    shape(c, hairline(c), x + 32, top + 222, cw * 0.4, 2)
    const lh = Math.min(fit.h * 0.3, textNeed(c, 'heading', [para(m.label)], cw - 64, 30) + 4)
    text(c, 'heading', [para(m.label)], x + 32, top + 242, cw - 64, lh, 30, { min: 16, animate: false })
    if (m.detail) text(c, 'body', [{ runs: [{ text: m.detail, italic: true }] }], x + 32, top + 254 + lh, cw - 64, fit.h - 280 - lh, 22, { color: 'textSecondary', min: 14, animate: false })
  })
}

/** A figure: the chart between a heavy and a thin rule, its caption under it (series in bold, then the takeaway); margin notes at the right with the highest and lowest points. */
function chartJrFigure(c: Ctx, s: C<'chart'>) {
  const y = jHead(c, s.title)
  const fw = Math.round(inner(c) * 0.7)
  const name = s.series[0]?.name ?? ''
  const capW = fw - 40
  const capH = Math.min(170, textNeed(c, 'body', [para(`${name}. ${s.takeaway}`)], capW, 22) + 8)
  const figH = c.bottom - y - capH - 46
  heavy(c, c.M, y, fw)
  chartEl(c, s, c.M, y + 20, fw, figH - 30)
  shape(c, jInk(c), c.M, y + figH, fw, 2)
  shape(c, solid(k(c).accent), c.M, y + figH + 28, 18, 18)
  text(c, 'body', [{ runs: [{ text: `${name}. `, bold: true }, { text: s.takeaway }] }], c.M + 40, y + figH + 18, capW, capH, 22, { color: 'textSecondary', min: 14 })
  const x = c.M + fw + 60, w = c.W - c.M - x
  shape(c, hairline(c), x - 30, y, 2, c.bottom - y)
  const notes = [peak(s), trough(s)].filter((v): v is NonNullable<ReturnType<typeof peak>> => !!v)
  if (notes.length === 2 && notes[0]!.i === notes[1]!.i) notes.pop()
  notes.forEach((nt, i) => {
    const ny = y + i * 230
    shape(c, i === 0 ? solid(k(c).accent) : solid(jInk(c)), x, ny + 12, 22, 20, { shape: 'polygon', points: i === 0 ? [[0.5, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [0.5, 1]] })
    text(c, 'caption', [para(nt.label)], x + 38, ny, w - 38, 50, 22, { color: 'textSecondary', weight: 700, min: 14, animate: false })
    text(c, 'metric', [para(nt.value)], x, ny + 56, w, 110, 76, { color: i === 0 ? accentOn(c, c.bodyBg) : jInk(c), min: 30 })
    shape(c, hairline(c), x, ny + 190, w, 2)
  })
}

/** A booktabs table: a heavy rule above and below, hairlines between rows, no fills. */
function tableJrBooktabs(c: Ctx, s: C<'table'>) {
  const y = jHead(c, s.title)
  const room = c.bottom - y - 30
  heavy(c, c.M, y, inner(c))
  shape(c, jInk(c), c.M, y + 12, inner(c), 2)
  tbl(c, s, c.M, y + 22, inner(c), room, { headerFill: 'none', headerColor: jInk(c), rowFill: 'none', altRowFill: 'none', textColor: inkOn(c, c.bodyBg), borderColor: hairline(c) })
}

/** Two columns of a journal page with a gutter rule: each heading over a heavy rule, the points as numbered notes. */
function comparisonJrColumns(c: Ctx, s: C<'comparison'>) {
  const y = jHead(c, s.title)
  const gap = 100
  const cw = (inner(c) - gap) / 2
  shape(c, hairline(c), c.M + cw + gap / 2 - 1, y, 2, c.bottom - y)
  ;[s.left, s.right].forEach((col, ci) => {
    const x = c.M + ci * (cw + gap)
    shape(c, ci === 0 ? solid(jInk(c)) : solid(k(c).accent), x, y + 8, 22, 22)
    const hh = Math.min(110, textNeed(c, 'heading', [para(col.heading)], cw - 44, 34) + 6)
    text(c, 'heading', [para(col.heading)], x + 44, y, cw - 44, hh, 34, { min: 18, animate: false })
    heavy(c, x, y + hh + 12, cw)
    const by = y + hh + 40
    const room = c.bottom - by
    const needs = col.bullets.map((b) => textNeed(c, 'body', [para(b)], cw - 60, 27) + 24)
    const tot = needs.reduce((a, b) => a + b, 0)
    const extra = Math.min(70, Math.max(0, (room - tot) / needs.length))
    let ry = by
    col.bullets.forEach((b, i) => {
      const rh = tot + extra * needs.length > room ? (needs[i]! / tot) * room : needs[i]! + extra
      if (i > 0) shape(c, hairline(c), x + 60, ry - 14, cw - 60, 2)
      text(c, 'caption', [para(String(i + 1))], x, ry, 44, 40, 22, { color: ci === 0 ? jInk(c) : accentOn(c, c.bodyBg), weight: 700, min: 14, animate: false })
      text(c, 'body', [para(b)], x + 60, ry, cw - 60, rh - 12, 27, { min: 15, animate: false })
      ry += rh
    })
  })
}

/** A plate: the picture in a thin ink frame at the right with its description in italic under it; the points numbered in the margin on the left. */
function splitJrPlate(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.42)
  const px = c.W - c.M - pw, py = c.M
  const capH = 90
  const ph = c.H - 2 * c.M - capH
  shape(c, 'none', px, py, pw, ph, { stroke: jInk(c), strokeWidth: 3 })
  contentImage(c, s, px + 16, py + 16, pw - 32, ph - 32, 0)
  shape(c, solid(k(c).accent), px, py + ph + 26, 18, 18)
  text(c, 'caption', [{ runs: [{ text: s.imageAlt, italic: true }] }], px + 36, py + ph + 14, pw - 36, capH - 14, 22, { color: 'textSecondary', min: 14, animate: false })
  const w = px - 90 - c.M
  const y = jHead(c, s.title, { w })
  const n = s.bullets.length
  const rh = Math.min(150, (c.bottom - y) / n)
  s.bullets.forEach((b, i) => {
    const ry = y + i * rh
    text(c, 'metric', [para(String(i + 1))], c.M, ry + 6, 60, 60, 40, { color: accentOn(c, c.bodyBg), min: 20, animate: false, weight: 400 })
    text(c, 'body', [para(b)], c.M + 80, ry, w - 80, rh - 14, 28, { min: 16 })
    if (i < n - 1) shape(c, hairline(c), c.M + 80, ry + rh - 6, w - 80, 2)
  })
}

// ═══════════════════════════════ SKILL TREE ═══════════════════════════════

/** a HUD frame: a box with its top-left and bottom-right corners cut off */
function hud(c: Ctx, fill: string, x: number, y: number, w: number, h: number, o: { stroke?: string; animate?: 'card' | false } = {}) {
  const cut = 26
  const cx = cut / w, cy = cut / h
  return shape(c, fill, x, y, w, h, { shape: 'polygon', points: [[cx, 0], [1, 0], [1, 1 - cy], [1 - cx, 1], [0, 1], [0, cy]], ...(o.stroke ? { stroke: o.stroke, strokeWidth: 2 } : {}), animate: o.animate ?? false })
}
const lime = (c: Ctx) => solid(k(c).primary)
const line = (c: Ctx) => mix(k(c).textSecondary, c.bodyBg, 0.55)
/** the title with a small lit square before it, and a row of level pips at the right of the rule under it */
function sHead(c: Ctx, title: string, o: { x?: number; w?: number } = {}) {
  const x = o.x ?? c.M, w = o.w ?? inner(c)
  shape(c, lime(c), x, c.M + 22, 20, 20, { animate: 'accent' })
  const th = Math.min(150, textNeed(c, 'title', [para(title)], w - 44, 60) + 8)
  text(c, 'title', [para(title)], x + 44, c.M, w - 44, th, 60, { min: 32, valign: 'top' })
  const ry = c.M + th + 16
  shape(c, line(c), x, ry, w - 150, 2)
  for (let i = 0; i < 5; i++) shape(c, i < 3 ? lime(c) : line(c), x + w - 130 + i * 27, ry - 8, 18, 18, { radius: 3, decorative: true })
  return ry + 34
}

/** A skill tree at the right: a root node, branches up to unlocked and locked nodes, the picture as the goal node at the top; the title and an XP bar on the left. */
function coverSkTree(c: Ctx, s: Cover) {
  const x0 = c.W * 0.56, tw = c.W - c.M - x0
  const cx = x0 + tw / 2
  const L = line(c), on = lime(c), acc = solid(k(c).accent)
  const rootY = c.H * 0.84, midY = c.H * 0.6, topY = c.H * 0.3
  const mids = [cx - tw * 0.3, cx + tw * 0.3]
  const tops = [cx - tw * 0.42, cx, cx + tw * 0.42]
  // connectors (orthogonal): root up to a bus, up to the two branches; the left branch up to a bus and its three children
  shape(c, on, cx - 3, (rootY + midY) / 2, 6, rootY - (rootY + midY) / 2, { decorative: true })
  shape(c, on, mids[0]! - 3, (rootY + midY) / 2, cx - mids[0]! + 3, 6, { decorative: true })
  shape(c, L, cx, (rootY + midY) / 2, mids[1]! - cx + 3, 4, { decorative: true })
  shape(c, on, mids[0]! - 3, midY, 6, (rootY + midY) / 2 - midY, { decorative: true })
  shape(c, L, mids[1]! - 2, midY, 4, (rootY + midY) / 2 - midY, { decorative: true })
  const busY = (midY + topY) / 2 + 30
  shape(c, on, mids[0]! - 3, busY, 6, midY - busY, { decorative: true })
  shape(c, on, tops[0]! - 3, busY, tops[1]! - tops[0]! + 6, 6, { decorative: true })
  shape(c, L, tops[1]!, busY, tops[2]! - tops[1]! + 2, 4, { decorative: true })
  shape(c, L, mids[1]! - 2, busY, 4, midY - busY, { decorative: true })
  tops.forEach((tx, i) => shape(c, i < 2 ? on : L, tx - (i < 2 ? 3 : 2), topY, i < 2 ? 6 : 4, busY - topY, { decorative: true }))
  const node = (x: number, y: number, d: number, lit: boolean, fill = on) => {
    shape(c, lit ? fill : c.bodyBg, x - d / 2, y - d / 2, d, d, { shape: 'ellipse', stroke: lit ? c.bodyBg : L, strokeWidth: 5, decorative: true })
    if (lit) shape(c, c.bodyBg, x - d * 0.18, y - d * 0.18, d * 0.36, d * 0.36, { shape: 'ellipse', decorative: true })
  }
  node(cx, rootY, 96, true)
  node(mids[0]!, midY, 76, true, acc)
  node(mids[1]!, midY, 76, false)
  node(tops[0]!, topY, 64, true)
  node(tops[2]!, topY, 64, false)
  const D = Math.min(c.H * 0.3, tw * 0.34)
  shape(c, 'none', tops[1]! - D / 2 - 14, topY - D / 2 - 14, D + 28, D + 28, { shape: 'ellipse', stroke: on, strokeWidth: 6, decorative: true })
  if (c.photo) picture(c, c.photo, tops[1]! - D / 2, topY - D / 2, D, D, { clip: 'circle' })
  else shape(c, acc, tops[1]! - D / 2, topY - D / 2, D, D, { shape: 'ellipse', animate: 'card' })
  const lw = x0 - c.M - 80
  text(c, 'title', [para(s.title)], c.M, c.H * 0.16, lw, c.H * 0.44, 88, { valign: 'bottom', min: 36, weight: 700 })
  const by = c.H * 0.64
  shape(c, raise(c, 0.1), c.M, by, Math.min(560, lw), 26, { radius: 6 })
  shape(c, on, c.M, by, Math.min(560, lw) * 0.64, 26, { radius: 6, animate: 'accent' })
  for (let xx = c.M + 52; xx < c.M + Math.min(560, lw) - 10; xx += 56) shape(c, c.bodyBg, xx, by, 4, 26, { decorative: true })
  if (s.subtitle) text(c, 'subtitle', [para(s.subtitle)], c.M, by + 60, lw, c.H * 0.2, 30, { color: 'textSecondary', min: 18 })
}

/** Levels as a staircase: each phase a HUD column rising higher than the one before, a shield badge with its level, its label, heading and points. */
function roadmapSkLevels(c: Ctx, s: C<'roadmap'>) {
  const y = sHead(c, s.title)
  const n = s.phases.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const room = c.bottom - y
  const need = Math.max(...s.phases.map((p) => 130 + textNeed(c, 'heading', [para(p.heading)], cw - 52, 30) + textNeed(c, 'body', list(p.bullets), cw - 52, 21))) + 50
  const step = n > 1 ? Math.max(0, Math.min(70, (room - need) / (n - 1))) : 0
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const top = y + (n - 1 - i) * step
    const h = c.bottom - top
    const panel = raise(c, 0.07)
    const col = lerp(c, i, n)
    hud(c, panel, x, top, cw, h, { animate: 'card' })
    shape(c, col, x + 26, top, cw - 26, 6)
    shape(c, col, x + 26, top + 26, 60, 72, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 0.62], [0.5, 1], [0, 0.62]] })
    text(c, 'caption', [para(String(i + 1))], x + 26, top + 26, 60, 52, 26, { color: inkOn(c, col), align: 'center', valign: 'middle', weight: 700, min: 16, animate: false })
    text(c, 'caption', [para(p.label)], x + 104, top + 30, cw - 124, 60, 20, { color: accentOn(c, panel), weight: 700, valign: 'middle', min: 13, animate: false })
    const hh = Math.min((h - 130) * 0.4, textNeed(c, 'heading', [para(p.heading)], cw - 52, 30) + 4)
    text(c, 'heading', [para(p.heading)], x + 26, top + 118, cw - 52, hh, 30, { color: inkOn(c, panel), min: 15, animate: false })
    text(c, 'body', list(p.bullets), x + 26, top + 132 + hh, cw - 52, h - 154 - hh, 21, { color: 'textSecondary', min: 13, animate: false })
  })
}

/** A quest bar: the steps as segments of one progress bar, a diamond with the number on each, the step's name above the bar and its note below. */
function timelineSkQuest(c: Ctx, s: C<'timeline'>) {
  const y = sHead(c, s.title)
  const n = s.steps.length
  const sw = inner(c) / n
  const room = c.bottom - y
  const aboveH = Math.min(room * 0.34, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], sw - 30, 28))) + 10)
  const belowNeed = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], sw - 30, 22))) + 10
  const block = aboveH + 56 + 76 + belowNeed
  const y0 = y + Math.max(0, Math.round((room - block) * 0.4))
  const barY = y0 + aboveH + 56
  s.steps.forEach((st, i) => {
    const x = c.M + i * sw
    const col = lerp(c, i, n)
    shape(c, col, x + 4, barY, sw - 8, 26, { radius: 6, animate: i === 0 ? 'accent' : false })
    const cx = x + sw / 2
    shape(c, col, cx - 38, barY + 13 - 38, 76, 76, { shape: 'polygon', points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], stroke: c.bodyBg, strokeWidth: 5 })
    text(c, 'caption', [para(n2(i))], cx - 38, barY + 13 - 38, 76, 76, 22, { color: inkOn(c, col), align: 'center', valign: 'middle', weight: 700, min: 14, animate: false })
    text(c, 'heading', [para(st.label)], x + 15, y0, sw - 30, aboveH, 28, { align: 'center', valign: 'bottom', min: 15, animate: false })
    const dy = barY + 76
    text(c, 'body', [para(st.detail)], x + 15, dy, sw - 30, c.bottom - dy, 22, { color: 'textSecondary', align: 'center', min: 13, animate: false })
  })
}

/** Skill branches: a root node at the foot, a bus, and the ideas as HUD cards branching off it, each with a lit node where its line joins. */
function pillarsSkBranches(c: Ctx, s: C<'pillars'>) {
  let y = sHead(c, s.title)
  if (s.intro) {
    const ih = Math.min(130, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.85, 22) + 6)
    text(c, 'body', [para(s.intro)], c.M, y - 8, inner(c) * 0.85, ih, 22, { color: 'textSecondary', min: 15 })
    y += ih + 10
  }
  const n = s.pillars.length
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const rootD = 64
  const rootY = c.bottom - rootD
  const busY = rootY - 44
  const need = 150 + Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 60, 30) + textNeed(c, 'body', [para(p.detail)], cw - 60, 22))) + 40
  const ch = Math.round(Math.min(busY - 40 - y, Math.max((busY - 40 - y) * 0.8, need)))
  y = busY - 40 - ch
  const on = lime(c)
  shape(c, on, c.W / 2 - 3, busY, 6, rootY - busY + 4, { decorative: true })
  const cxs = s.pillars.map((_, i) => c.M + i * (cw + gap) + cw / 2)
  shape(c, on, cxs[0]! - 3, busY, cxs[n - 1]! - cxs[0]! + 6, 6, { decorative: true })
  shape(c, on, c.W / 2 - rootD / 2, rootY, rootD, rootD, { shape: 'ellipse', decorative: true })
  shape(c, c.bodyBg, c.W / 2 - 12, rootY + rootD / 2 - 12, 24, 24, { shape: 'ellipse', decorative: true })
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const col = lerp(c, i, n)
    const panel = raise(c, 0.07)
    shape(c, on, cxs[i]! - 3, y + ch, 6, busY - y - ch, { decorative: true })
    hud(c, panel, x, y, cw, ch, { stroke: mix(col, c.bodyBg, 0.4), animate: 'card' })
    shape(c, col, cxs[i]! - 20, y + ch - 20, 40, 40, { shape: 'ellipse', stroke: c.bodyBg, strokeWidth: 5, decorative: true })
    text(c, 'metric', [para(n2(i))], x + 30, y + 26, cw - 60, 80, 60, { color: accentOn(c, panel), min: 28, animate: false })
    const hh = Math.min(ch * 0.3, textNeed(c, 'heading', [para(p.heading)], cw - 60, 30) + 4)
    text(c, 'heading', [para(p.heading)], x + 30, y + 112, cw - 60, hh, 30, { color: inkOn(c, panel), min: 15, animate: false })
    text(c, 'body', [para(p.detail)], x + 30, y + 122 + hh, cw - 60, ch - 160 - hh, 22, { color: 'textSecondary', min: 13, animate: false })
  })
}

/** Completion as XP bars: each stage's name at the left, a segmented bar filled to its share of the first stage, the figure at the right, the note under the bar. */
function funnelSkXp(c: Ctx, s: C<'funnel'>) {
  const y = sHead(c, s.title)
  const n = s.stages.length
  const rh = Math.min(170, (c.bottom - y) / n)
  const off = Math.round((c.bottom - y - rh * n) * 0.3)
  const lw = Math.round(inner(c) * 0.24)
  const bx = c.M + lw + 30, vw = 220
  const bw = c.W - c.M - vw - 30 - bx
  const bh = 44
  const first = Number.parseFloat((s.stages[0]?.value ?? '').replace(/[^0-9.-]/g, ''))
  s.stages.forEach((st, i) => {
    const ry = y + off + i * rh
    const v = Number.parseFloat((st.value ?? '').replace(/[^0-9.-]/g, ''))
    const frac = Number.isFinite(v) && Number.isFinite(first) && first > 0 ? Math.max(0.04, Math.min(1, v / first)) : 1 - i * (0.65 / Math.max(1, n - 1))
    const col = lerp(c, i, n)
    const lh = st.detail ? rh * 0.5 : rh
    text(c, 'heading', [para(st.label)], c.M, ry, lw, lh, 28, { valign: st.detail ? 'bottom' : 'middle', min: 15, animate: false })
    const by = ry + (st.detail ? lh - bh : (rh - bh) / 2)
    shape(c, raise(c, 0.1), bx, by, bw, bh, { radius: 6 })
    shape(c, col, bx, by, bw * frac, bh, { radius: 6, animate: 'accent' })
    for (let xx = bx + bw / 20; xx < bx + bw - 4; xx += bw / 20) shape(c, c.bodyBg, xx - 2, by, 4, bh, { decorative: true })
    if (st.value) text(c, 'metric', [para(st.value)], c.W - c.M - vw, by - 20, vw, bh + 40, 48, { align: 'right', valign: 'middle', color: accentOn(c, c.bodyBg), min: 20, animate: false })
    if (st.detail) text(c, 'caption', [para(st.detail)], bx, by + bh + 8, c.W - c.M - bx, ry + rh - by - bh - 12, 22, { color: 'textSecondary', min: 13, animate: false })
  })
}

/** The chart in a HUD frame; at its right one readout per series (its latest point), the takeaway under them. */
function chartSkHud(c: Ctx, s: C<'chart'>) {
  const y = sHead(c, s.title)
  const h = c.bottom - y
  const pw = Math.round(inner(c) * 0.7)
  const panel = raise(c, 0.05)
  hud(c, panel, c.M, y, pw, h, { stroke: line(c), animate: 'card' })
  shape(c, lime(c), c.M + 26, y, 120, 6)
  chartEl(c, s, c.M + 36, y + 36, pw - 72, h - 72)
  const x = c.M + pw + 40, w = c.W - c.M - x
  const pie = s.chartType === 'pie' || s.chartType === 'doughnut'
  const last = s.labels[(s.series[0]?.values.length ?? 1) - 1] ?? ''
  const reads = pie ? [peak(s)].filter((v) => !!v).map((p) => ({ name: p!.label, value: p!.value })) : s.series.slice(0, 2).map((se) => ({ name: `${se.name} · ${last}`, value: withUnit(fmt(se.values[se.values.length - 1] ?? 0), s.unit) }))
  const rh = 160
  reads.forEach((r, i) => {
    const ry = y + i * (rh + 16)
    const f = raise(c, 0.09)
    hud(c, f, x, ry, w, rh)
    shape(c, i === 0 ? lime(c) : solid(k(c).accent), x, ry + 26, 6, rh - 52)
    text(c, 'caption', [para(r.name)], x + 30, ry + 18, w - 50, 50, 20, { color: 'textSecondary', weight: 700, min: 13, animate: false })
    text(c, 'metric', [para(r.value)], x + 30, ry + 66, w - 50, 80, 60, { color: i === 0 ? accentOn(c, f) : inkOn(c, f), min: 26 })
  })
  const ty = y + reads.length * (rh + 16) + 14
  text(c, 'caption', [para(s.takeaway)], x, ty, w, c.bottom - ty, 22, { color: inkOn(c, c.bodyBg), min: 14 })
}

/** A rubric in a HUD frame: the header lit in the brand colour, the criteria column picked out. */
function tableSkRubric(c: Ctx, s: C<'table'>) {
  const y = sHead(c, s.title)
  const room = c.bottom - y
  const panel = c.bodyBg
  const on = lime(c)
  shape(c, on, c.M, y, 140, 6)
  shape(c, line(c), c.M + 160, y + 2, inner(c) - 320, 2)
  shape(c, on, c.W - c.M - 140, y, 140, 6)
  shape(c, on, c.M, y, 6, 60)
  shape(c, on, c.W - c.M - 6, y, 6, 60)
  const head = on
  tbl(c, s, c.M + 28, y + 28, inner(c) - 56, room - 28, { headerFill: head, headerColor: inkOn(c, head), rowFill: 'none', altRowFill: mix(panel, '#FFFFFF', isDark(c) ? 0.05 : 0), textColor: inkOn(c, panel), borderColor: line(c), highlights: s.rows.map((_, r) => ({ row: r, column: 0, fill: mix(panel, k(c).accent, 0.22) })) })
}

/** A level check: the question in a HUD panel, the options as game buttons with key caps; the right one lights up and the reason appears on the click. */
function quizSkLevel(c: Ctx, s: C<'quiz'>) {
  const y0 = sHead(c, s.title)
  const panel = raise(c, 0.07)
  const qh = Math.min(200, textNeed(c, 'heading', [para(s.question)], inner(c) - 100, 32) + 50)
  hud(c, panel, c.M, y0, inner(c), qh, { animate: 'card' })
  shape(c, lime(c), c.M, y0 + 26, 8, qh - 26)
  text(c, 'heading', [para(s.question)], c.M + 50, y0 + 18, inner(c) - 100, qh - 36, 32, { color: inkOn(c, panel), valign: 'middle', min: 17 })
  const expH = s.explanation ? Math.min(130, textNeed(c, 'body', [para(s.explanation)], inner(c), 22) + 10) : 0
  const n = s.options.length
  const cols = n === 3 ? 3 : 2
  const rows = Math.ceil(n / cols)
  const gx = 32, gy = 22
  const top = y0 + qh + 32
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const rh = Math.min(160, (c.bottom - expH - (expH ? 16 : 0) - top - gy * (rows - 1)) / rows)
  const btn = raise(c, 0.1)
  const boxes = s.options.map((o, i) => {
    const x = c.M + (i % cols) * (cw + gx), ry = top + Math.floor(i / cols) * (rh + gy)
    shape(c, btn, x, ry, cw, rh, { radius: 14, animate: 'card' })
    const kd = Math.min(70, rh - 30)
    shape(c, 'none', x + 24, ry + (rh - kd) / 2, kd, kd, { radius: 10, stroke: lime(c), strokeWidth: 3 })
    text(c, 'caption', [para(LETTERS[i]!)], x + 24, ry + (rh - kd) / 2, kd, kd, 26, { color: accentOn(c, btn), align: 'center', valign: 'middle', weight: 700, min: 16, animate: false })
    text(c, 'body', [para(o)], x + 48 + kd, ry + 8, cw - 72 - kd, rh - 16, 24, { color: inkOn(c, btn), valign: 'middle', min: 14, animate: i === 0 ? 'body' : false })
    return { x, y: ry, w: cw, h: rh }
  })
  const ids: string[] = []
  const r = boxes[s.answer]
  if (r) ids.push(shape(c, 'none', r.x - 6, r.y - 6, r.w + 12, r.h + 12, { stroke: lime(c), strokeWidth: 6, radius: 18 }).id)
  const ey = Math.min(c.bottom - expH, top + rows * rh + (rows - 1) * gy + 30)
  if (s.explanation) ids.push(text(c, 'body', [para(s.explanation)], c.M, ey, inner(c), expH, 22, { color: 'textSecondary', valign: 'top', min: 13, animate: false }).id)
  reveal(c, ids)
}

/** The picture on a trading card with a lit frame and a pip for every point; the points on the right as unlocked achievements with diamond badges. */
function splitSkCard(c: Ctx, s: C<'split-image-text'>) {
  const cw = Math.round(c.W * 0.36), chh = c.H - 2 * c.M
  const x0 = c.M, y0 = c.M
  const frame = lime(c)
  shape(c, frame, x0, y0, cw, chh, { radius: 24, animate: 'card' })
  contentImage(c, s, x0 + 18, y0 + 18, cw - 36, chh - 110, 14)
  const n = s.bullets.length
  for (let i = 0; i < n; i++) shape(c, inkOn(c, frame), x0 + 30 + i * 40, y0 + chh - 62, 24, 24, { shape: 'polygon', points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], decorative: true })
  const x = x0 + cw + 90, w = c.W - c.M - x
  const y = sHead(c, s.title, { x, w })
  const rh = Math.min(150, (c.bottom - y) / n)
  const off = Math.round((c.bottom - y - rh * n) * 0.3)
  s.bullets.forEach((b, i) => {
    const ry = y + off + i * rh
    const col = lerp(c, i, n)
    shape(c, col, x, ry + rh / 2 - 26, 52, 52, { shape: 'polygon', points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]] })
    text(c, 'body', [para(b)], x + 84, ry, w - 84, rh - 10, 28, { valign: 'middle', min: 16 })
    if (i < n - 1) shape(c, line(c), x + 84, ry + rh - 4, w - 84, 2)
  })
}

export const EDUCATION: R5Set = {
  variants: {
    agenda: { 'tkt-goals': { draw: agendaTkGoals as never, ...W }, 'jrnl-contents': { draw: agendaJrContents as never, ...W } },
    'big-number': { 'tkt-hook': { draw: bigNumberTkHook as never, own: true, ...W } },
    pillars: { 'tkt-stubs': { draw: pillarsTkStubs as never, ...W }, 'jrnl-questions': { draw: pillarsJrQuestions as never, ...W }, 'sktr-branches': { draw: pillarsSkBranches as never, ...W } },
    chart: { 'tkt-stub': { draw: chartTkStub as never, ...W }, 'jrnl-figure': { draw: chartJrFigure as never, ...W }, 'sktr-hud': { draw: chartSkHud as never, ...W } },
    process: { 'tkt-strip': { draw: processTkStrip as never, ...W }, 'jrnl-method': { draw: processJrMethod as never, ...W } },
    timeline: { 'sktr-quest': { draw: timelineSkQuest as never, ...W } },
    table: { 'tkt-punch': { draw: tableTkPunch as never, ...W }, 'jrnl-booktabs': { draw: tableJrBooktabs as never, ...W }, 'sktr-rubric': { draw: tableSkRubric as never, ...W } },
    comparison: { 'tkt-split': { draw: comparisonTkSplit as never, ...W }, 'jrnl-columns': { draw: comparisonJrColumns as never, ...W } },
    quiz: { 'tkt-check': { draw: quizTkCheck as never, ...W }, 'sktr-level': { draw: quizSkLevel as never, ...W } },
    metrics: { 'jrnl-sample': { draw: metricsJrSample as never, ...W } },
    roadmap: { 'sktr-levels': { draw: roadmapSkLevels as never, ...W } },
    funnel: { 'sktr-xp': { draw: funnelSkXp as never, ...W } },
    'split-image-text': { 'tkt-exit': { draw: splitTkExit as never, ...W }, 'jrnl-plate': { draw: splitJrPlate as never, ...W }, 'sktr-card': { draw: splitSkCard as never, ...W } },
  },
  covers: { 'tkt-admit': { draw: coverTkAdmit, ...W }, 'jrnl-front': { draw: coverJrFront, ...W }, 'sktr-tree': { draw: coverSkTree, ...W } },
}
void kick
