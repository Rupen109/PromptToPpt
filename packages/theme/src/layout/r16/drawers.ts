import { effectSchema } from '@prompttoppt/validation'
import { header } from '../header'
import { initialsOf, inner, isPie, keyFigure, nativeChart, reading, shape, slidePicture, splitPicture, fitTable, mix, pal, speaker } from '../r15/kit'
import {
  acc, block, blockBg, blocks, box, figure, figureColumns, hair, headRoom, ink, isTotal, line, listOf, mainFill, need, onFill, oneSize, padOf, plate, pri, put, quiet, register, shade, statusFill, vline,
  type Box, type C, type Look, type Row,
} from './kit'
import type { Ctx } from '../primitives'

/**
 * Round 16: the arrangements the five Classic Corporate templates choose from. Every arrangement takes the template's `Look`, draws under the template's own frame (header) and uses the
 * whole width of the grid. A template names each one under its own prefix (t-*.ts), and no two templates use the same arrangement for the slide types a deck shows most.
 */
const area = (c: Ctx, y: number): Box => ({ x: c.M, y, w: inner(c), h: c.bottom - y })

// ═══════════════ words ═══════════════
/** the first point large at the left as the message, the others as a register at the right */
export const bodyLead = (L: Look) => (c: Ctx, s: C<'title-body'>) => {
  const y = header(c, s.title), [first, ...rest] = s.bullets
  if (!rest.length || s.bullets.length > 6) return register(c, L, area(c, y), s.bullets.map((t) => ({ words: t })))
  const lw = Math.round(inner(c) * 0.33), gap = 72, x2 = c.M + lw + gap
  const h = c.bottom - y
  const px = oneSize(c, 'heading', [{ t: first!, w: lw, h: h - 60 }], 44, 24, { lh: 1.3 })
  shape(c, pal(c).accent, c.M, y + 8, 64, 6, { decorative: true })
  put(c, 'heading', first!, c.M, y + 34, lw, h - 40, px, { color: pri(c), lh: 1.3 })
  register(c, L, { x: x2, y, w: inner(c) - lw - gap, h }, rest.map((t, i) => ({ mark: L.mark(i), words: t })), { cap: 150 })
}
/** numbered points, one under the other, across the slide */
export const bodyRows = (L: Look) => (c: Ctx, s: C<'title-body'>) => { const y = header(c, s.title); register(c, L, area(c, y), s.bullets.map((t, i) => ({ mark: L.mark(i), words: t })), { cap: 146 }) }
/** numbered points in two columns of form boxes */
export const bodyBoxes = (L: Look) => (c: Ctx, s: C<'title-body'>) => {
  const y = header(c, s.title), n = s.bullets.length, cols = n < 4 ? 1 : 2, rows = Math.ceil(n / cols), g = 24
  const w = (inner(c) - g * (cols - 1)) / cols, max = (c.bottom - y - g * (rows - 1)) / rows, mw = 76
  const px = oneSize(c, 'body', s.bullets.map((t) => ({ t, w: w - mw - 48, h: max - 24 })), 33, 16)
  const hh = Math.min(max, 220)
  s.bullets.forEach((t, i) => {
    const x = c.M + (i % cols) * (w + g), by = y + Math.floor(i / cols) * (hh + g)
    box(c, x, by, w, hh)
    shape(c, shade(c), x + 1, by + 1, mw, hh - 2)
    put(c, 'metric', L.mark(i), x, by, mw, hh, 32, { color: pri(c, shade(c)), align: 'center', valign: 'middle' })
    put(c, 'body', t, x + mw + 24, by + 8, w - mw - 48, hh - 16, px, { valign: 'middle' })
  })
}
/** two columns of numbered clauses with a rule between them */
export const bodyClauses = (L: Look) => (c: Ctx, s: C<'title-body'>) => {
  const y = header(c, s.title), n = s.bullets.length, half = Math.ceil(n / 2), g = 88, w = (inner(c) - g) / 2, h = c.bottom - y - 8, mw = 64
  const px = (() => { let p = 34; while (p > 16 && [s.bullets.slice(0, half), s.bullets.slice(half)].some((l) => l.reduce((a, t) => a + need(c, 'body', t, w - mw, p) + 34, 0) > h)) p -= 1; return p })()
  const rowH = Array.from({ length: half }, (_, r) => Math.max(...[s.bullets[r], s.bullets[r + half]].map((t) => (t ? need(c, 'body', t, w - mw, px) : 0))) + 34)
  const air = Math.min(108, Math.max(0, h - rowH.reduce((a, b) => a + b, 0)) / Math.max(1, half))
  if (n > 1) vline(c, c.M + w + g / 2 - 1, y, rowH.reduce((a, b) => a + b + air, 0) - air, 2, mix(c.bodyBg, pal(c).primary, 0.45))
  s.bullets.forEach((t, i) => {
    const col = i < half ? 0 : 1, r = i % half, x = c.M + col * (w + g), by = y + rowH.slice(0, r).reduce((a, b) => a + b + air, 0)
    put(c, 'metric', L.mark(i), x, by + (px * 0.12), mw - 12, px * 1.4, px, { color: pri(c) })
    put(c, 'body', t, x + mw, by, w - mw, rowH[r]! - 10, px)
  })
}

// ═══════════════ agenda ═══════════════
export const agendaRows = (L: Look, o: { cols?: 1 | 2 } = {}) => (c: Ctx, s: C<'agenda'>) => {
  const y = header(c, s.title), n = s.items.length
  const rows: Row[] = s.items.map((t, i) => ({ mark: L.mark(i), head: t.label, words: t.detail }))
  if ((o.cols ?? 1) === 1 || n < 4) return register(c, L, area(c, y), rows, { cap: 136, headW: 0.38 })
  const g = 80, w = (inner(c) - g) / 2, half = Math.ceil(n / 2)
  // both columns in the same rows, so their lines meet
  const px = (() => { let p = 32; const fit = (list: Row[]) => list.reduce((a, r) => a + need(c, 'heading', r.head ?? '', w - 84, p) + (r.words ? need(c, 'body', r.words, w - 84, p) + 4 : 0) + 32, 0) <= c.bottom - y; while (p > 16 && !(fit(rows.slice(0, half)) && fit(rows.slice(half)))) p -= 1; return p })()
  const cap = Math.min(170, Math.floor((c.bottom - y) / half))
  ;[rows.slice(0, half), rows.slice(half)].forEach((list, k) => register(c, L, { x: c.M + k * (w + g), y, w, h: Math.min(c.bottom - y, cap * list.length) }, list, { stackHead: true, max: px, cap }))
}
export const agendaTiles = (L: Look) => (c: Ctx, s: C<'agenda'>) => {
  const y = header(c, s.title), n = s.items.length, cols = n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols), g = 22
  const w = (inner(c) - g * (cols - 1)) / cols, h = Math.min(320, (c.bottom - y - g * (rows - 1)) / rows), iw = w - 60
  const hp = oneSize(c, 'heading', s.items.map((t) => ({ t: t.label, w: iw, h: 84 })), 32, 18)
  const hh = Math.max(...s.items.map((t) => need(c, 'heading', t.label, iw, hp)))
  const dp = oneSize(c, 'body', s.items.map((t) => ({ t: t.detail ?? '', w: iw, h: h - 76 - hh - 26 })), 28, 15)
  s.items.forEach((t, i) => {
    const x = c.M + (i % cols) * (w + g), by = y + Math.floor(i / cols) * (h + g)
    shape(c, plate(c), x, by, w, h, { animate: 'card' }); shape(c, pal(c).primary, x, by, 8, h, { decorative: true })
    put(c, 'metric', L.mark(i), x + 32, by + 18, iw, 44, 32, { color: pri(c, plate(c)) })
    put(c, 'heading', t.label, x + 32, by + 66, iw, hh, hp)
    if (t.detail) put(c, 'body', t.detail, x + 32, by + 66 + hh + 8, iw, h - 66 - hh - 18, dp, { color: quiet(c, plate(c)) })
  })
}

// ═══════════════ figures ═══════════════
/** two by two, a cross of hairlines between them: the figure at the left, what it is at the right */
export const metricsCross = (c: Ctx, s: C<'metrics'>) => {
  const y = header(c, s.title), n = s.metrics.length, cols = n === 4 ? 2 : 1, rows = Math.ceil(n / cols), g = 96
  const w = (inner(c) - g * (cols - 1)) / cols, h = Math.min(350, (c.bottom - y) / rows)
  const fw = Math.round(w * (cols === 2 ? 0.44 : 0.32)), tw = w - fw - 28
  const fp = figure(c, s.metrics.map((m) => m.value), fw, 96)
  const lp = oneSize(c, 'heading', s.metrics.map((m) => ({ t: m.label, w: tw, h: h * 0.42 })), 34, 18)
  const dp = oneSize(c, 'body', s.metrics.map((m) => ({ t: m.detail ?? '', w: tw, h: h * 0.42 })), 30, 15)
  s.metrics.forEach((m, i) => {
    const x = c.M + (i % cols) * (w + g), by = y + Math.floor(i / cols) * h
    put(c, 'metric', m.value, x, by + 8, fw, h - 16, fp, { color: pri(c), valign: 'middle', animate: 'metric' })
    const lh = need(c, 'heading', m.label, tw, lp), dh = m.detail ? need(c, 'body', m.detail, tw, dp) : 0, t = by + (h - lh - (dh ? dh + 8 : 0)) / 2
    put(c, 'heading', m.label, x + fw + 28, t, tw, lh, lp)
    if (m.detail) put(c, 'body', m.detail, x + fw + 28, t + lh + 8, tw, dh, dp, { color: quiet(c) })
    if (i % cols === 0 && Math.floor(i / cols) < rows - 1) line(c, c.M, by + h - 1, inner(c))
  })
  if (cols === 2) vline(c, c.M + w + g / 2 - 1, y + 16, h * rows - 32)
}
/** one figure a row: the figure, its name, its note, in three columns */
export const metricsRows = (L: Look) => (c: Ctx, s: C<'metrics'>) => {
  const y = header(c, s.title), n = s.metrics.length, h = Math.min(172, (c.bottom - y) / n), fw = Math.round(inner(c) * 0.24), lw = Math.round(inner(c) * 0.3), dx = c.M + fw + lw + 80, dw = c.W - c.M - dx
  const detail = s.metrics.some((m) => m.detail), nw = detail ? lw : inner(c) - fw - 40
  const fp = figure(c, s.metrics.map((m) => m.value), fw, 76)
  const lp = oneSize(c, 'heading', s.metrics.map((m) => ({ t: m.label, w: nw, h: h - 24 })), 36, 18), dp = oneSize(c, 'body', s.metrics.map((m) => ({ t: m.detail ?? '', w: dw, h: h - 24 })), 32, 16)
  line(c, c.M, y, inner(c), 3, pal(c).primary)
  s.metrics.forEach((m, i) => {
    const by = y + i * h
    put(c, 'metric', m.value, c.M, by + 6, fw, h - 12, fp, { color: pri(c), valign: 'middle', animate: 'metric' })
    put(c, 'heading', m.label, c.M + fw + 40, by + 8, nw, h - 16, lp, { valign: 'middle' })
    if (m.detail) put(c, 'body', m.detail, dx, by + 8, dw, h - 16, dp, { valign: 'middle', color: quiet(c) })
    line(c, c.M, by + h - 1, inner(c))
  })
}
/** the figures as blocks in a row: name in the block's heading, the figure, a line, the note */
export const metricsBlocks = (L: Look, o: { cols?: number } = {}) => (c: Ctx, s: C<'metrics'>) => {
  const y = header(c, s.title), n = s.metrics.length, cols = o.cols && n === 4 ? o.cols : n, rows = Math.ceil(n / cols), g = 26, w = (inner(c) - g * (cols - 1)) / cols, iw = w - 2 * padOf(L), chMax = (c.bottom - y - g * (rows - 1)) / rows
  const hp = oneSize(c, 'heading', s.metrics.map((m) => ({ t: m.label, w: iw, h: 84 })), 31, 17), hh = Math.max(...s.metrics.map((m) => need(c, 'heading', m.label, iw, hp)))
  const fp = figure(c, s.metrics.map((m) => m.value), iw, 92), top = headRoom(L, hh), fh = Math.round(fp * 1.2)
  const dRoom = chMax - top - fh - 60 - padOf(L), detail = s.metrics.some((m) => m.detail)
  const dp = oneSize(c, 'body', s.metrics.map((m) => ({ t: m.detail ?? '', w: iw, h: dRoom })), 30, 15), dh = detail ? Math.max(...s.metrics.map((m) => (m.detail ? need(c, 'body', m.detail, iw, dp) : 0))) : 0
  const ch = Math.min(chMax, Math.max(top + 24 + fh + (dh ? 36 + dh : 0) + 30 + padOf(L), Math.min(440, chMax * 0.66))), extra = Math.max(0, ch - (top + 24 + fh + (dh ? 36 + dh : 0) + 30 + padOf(L))) * 0.4, al = L.panel === 'boxed' ? ('center' as const) : ('left' as const)
  s.metrics.forEach((m, i) => {
    const b = { x: c.M + (i % cols) * (w + g), y: y + Math.floor(i / cols) * (ch + g), w, h: ch }
    const r = block(c, L, b, { head: m.label, headH: hh, headPx: hp }), bg = blockBg(c, L)
    put(c, 'metric', m.value, r.x, r.y + 14 + extra * 0.7, r.w, fh, fp, { color: pri(c, bg), valign: 'middle', align: al, animate: 'metric' })
    if (m.detail) { line(c, r.x, r.y + 28 + fh + extra, r.w); put(c, 'body', m.detail, r.x, r.y + fh + 46 + extra, r.w, dh, dp, { color: quiet(c, bg), align: al }) }
  })
}
/** one key figure and what stands behind it; the picture, when there is one, in a plain frame at one side */
export const bigNumber = (L: Look, o: { photo: 'left' | 'right'; plate?: boolean; centre?: boolean }) => (c: Ctx, s: C<'big-number'>) => {
  const y = s.title ? header(c, s.title) : c.M, h = c.bottom - y, pw = c.photo ? Math.round(inner(c) * 0.32) : 0, g = pw ? 72 : 0
  const x = c.M + (o.photo === 'left' && pw ? pw + g : 0), w = inner(c) - pw - g
  if (pw) { const px = o.photo === 'left' ? c.M : c.W - c.M - pw; slidePicture(c, px, y, pw, h); shape(c, 'none', px, y, pw, h, { stroke: hair(c), strokeWidth: 2, decorative: true }) }
  const n = s.context.length, vh = n ? Math.round(h * 0.33) : Math.round(h * 0.55), al = o.centre ? ('center' as const) : ('left' as const)
  const f = o.plate ? mainFill(c) : c.bodyBg, on = o.plate ? onFill(c, f) : pri(c), pad = o.plate ? 40 : 0
  if (o.plate) shape(c, f, x, y, w, vh, { animate: 'card' })
  const vw = o.centre ? w : Math.round((w - 2 * pad) * 0.5), fp = figure(c, [s.value], vw, Math.min(150, Math.floor(vh * (o.centre ? 0.5 : 0.62))), 48)
  put(c, 'metric', s.value, x + pad, y, vw, o.centre ? Math.round(vh * 0.62) : vh, fp, { color: on, valign: 'middle', align: al, animate: 'metric' })
  const lx = o.centre ? x : x + pad + vw + 32, lw = o.centre ? w : w - 2 * pad - vw - 32, lh = o.centre ? Math.round(vh * 0.38) : vh
  put(c, 'heading', s.label, lx, o.centre ? y + vh - lh : y, lw, lh, oneSize(c, 'heading', [{ t: s.label, w: lw, h: lh - 8 }], 34, 18), { color: o.plate ? on : ink(c), valign: 'middle', align: al })
  if (n) register(c, L, { x, y: y + vh + 28, w, h: h - vh - 28 }, s.context.map((t, i) => ({ mark: L.mark(i), words: t })), { cap: 136, top: L.panel === 'ruled' })
}

// ═══════════════ ideas, steps, dates ═══════════════
const introLine = (c: Ctx, t: string | undefined, y: number) => {
  if (!t) return y
  const px = oneSize(c, 'body', [{ t, w: inner(c), h: 90 }], 32, 18), h = need(c, 'body', t, inner(c), px)
  put(c, 'body', t, c.M, y - 6, inner(c), h, px, { color: quiet(c) })
  return y + h + 26
}
export const pillarBlocks = (L: Look) => (c: Ctx, s: C<'pillars'>) => { const y = introLine(c, s.intro, header(c, s.title)); blocks(c, L, y, c.bottom - y, s.pillars.map((p) => ({ head: p.heading, words: p.detail })), { fill: 0.55 }) }
export const pillarRows = (L: Look) => (c: Ctx, s: C<'pillars'>) => { const y = introLine(c, s.intro, header(c, s.title)); register(c, L, area(c, y), s.pillars.map((p, i) => ({ mark: L.mark(i), head: p.heading, words: p.detail })), { cap: 170 }) }

type Steps = C<'process'> | C<'timeline'>
export const stepRows = (L: Look, o: { marks?: boolean } = {}) => (c: Ctx, s: Steps) => { const y = header(c, s.title); register(c, L, area(c, y), s.steps.map((t, i) => ({ ...(o.marks === false ? {} : { mark: L.mark(i) }), head: t.label, words: t.detail })), { cap: 150, headW: o.marks === false ? 0.26 : 0.3 }) }
/** numbered squares on one line, the words in columns under them */
export const stepLine = (c: Ctx, s: Steps) => {
  const y = header(c, s.title), n = s.steps.length, g = 36, w = (inner(c) - g * (n - 1)) / n, d = 80, ly = y + 64
  const hp = oneSize(c, 'heading', s.steps.map((t) => ({ t: t.label, w, h: 110 })), 34, 18), hh = Math.max(...s.steps.map((t) => need(c, 'heading', t.label, w, hp)))
  const ty = ly + d + 34, dh = c.bottom - ty - hh - 24, dp = oneSize(c, 'body', s.steps.map((t) => ({ t: t.detail, w, h: dh })), 35, 15)
  line(c, c.M, ly + d / 2 - 1, inner(c), 3, pal(c).primary)
  s.steps.forEach((t, i) => {
    const x = c.M + i * (w + g), f = mainFill(c)
    shape(c, c.bodyBg, x - (i ? 14 : 0), ly - 2, d + (i ? 28 : 14), d + 4, { decorative: true })
    shape(c, f, x, ly, d, d, { animate: 'card' })
    put(c, 'metric', String(i + 1), x, ly, d, d, 34, { color: onFill(c, f), align: 'center', valign: 'middle' })
    put(c, 'heading', t.label, x, ty, w, hh, hp)
    put(c, 'body', t.detail, x, ty + hh + 12, w, dh, dp, { color: quiet(c) })
  })
}
/** the chevron flow of a consulting deck: names in the arrows, the work under each in a ruled column */
export const stepChevrons = (c: Ctx, s: Steps) => {
  const y = header(c, s.title), n = s.steps.length, over = 26, w = (inner(c) + over * (n - 1)) / n, h = 132, tip = 0.13
  const iw = w * (1 - 2 * tip) - 8, hp = oneSize(c, 'heading', s.steps.map((t) => ({ t: t.label, w: iw, h: h - 20 })), 34, 16)
  const by = y + h + 44, cw = w * (1 - tip) - 30, dh = c.bottom - by - 24, dp = oneSize(c, 'body', s.steps.map((t) => ({ t: t.detail, w: cw, h: dh })), 32, 16)
  s.steps.forEach((t, i) => {
    const x = c.M + i * (w - over), last = i === n - 1, f = last ? mainFill(c) : shade(c)
    shape(c, f, x, y, w, h, { shape: 'polygon', points: i === 0 ? [[0, 0], [1 - tip, 0], [1, 0.5], [1 - tip, 1], [0, 1]] : [[0, 0], [1 - tip, 0], [1, 0.5], [1 - tip, 1], [0, 1], [tip, 0.5]], animate: 'card' })
    put(c, 'heading', t.label, x + w * tip + (i ? 6 : -14), y + 6, iw, h - 12, hp, { color: last ? onFill(c, f) : pri(c, f), valign: 'middle' })
    const cx = x + (i ? w * tip : 0)
    line(c, cx, by, cw); shape(c, pal(c).accent, cx, by - 2, 48, 6, { decorative: true })
    put(c, 'body', t.detail, cx, by + 24, cw, dh, dp)
  })
}
/** boxes joined by small arrows */
export const stepBoxes = (L: Look) => (c: Ctx, s: Steps) => {
  const y = header(c, s.title), n = s.steps.length, g = 52
  const bs = blocks(c, L, y, c.bottom - y, s.steps.map((t, i) => ({ head: `${L.mark(i)} ${t.label}`.trim(), words: t.detail })), { gap: g, fill: 0.6 })
  bs.slice(0, -1).forEach((b) => shape(c, pal(c).primary, b.x + b.w + g / 2 - 11, b.y + b.h / 2 - 14, 22, 28, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true }))
}
/** a dated axis: the dates over the line, the events under it in columns */
export const axisLine = (c: Ctx, s: Steps) => {
  const y = header(c, s.title), n = s.steps.length, g = 34, w = (inner(c) - g * (n - 1)) / n
  const hp = oneSize(c, 'heading', s.steps.map((t) => ({ t: t.label, w, h: 92 })), 36, 18), hh = Math.max(...s.steps.map((t) => need(c, 'heading', t.label, w, hp)))
  const ly = y + 72 + hh + 24, ty = ly + 44, dh = c.bottom - ty, dp = oneSize(c, 'body', s.steps.map((t) => ({ t: t.detail, w: w - 20, h: dh })), 35, 15)
  line(c, c.M, ly, inner(c), 4, pal(c).primary)
  s.steps.forEach((t, i) => {
    const x = c.M + i * (w + g), last = i === n - 1
    put(c, 'heading', t.label, x, y + 72, w, hh, hp, { color: last ? acc(c) : pri(c), valign: 'bottom' })
    shape(c, last ? pal(c).accent : pal(c).primary, x, ly - 8, 20, 20, { decorative: true })
    vline(c, x, ly + 12, Math.max(40, Math.max(...s.steps.map((q) => need(c, 'body', q.detail, w - 20, dp))) + 34))
    put(c, 'body', t.detail, x + 20, ty, w - 20, dh, dp)
  })
}
/** dates in shaded heads, one step darker each time, the event under each */
export const dateHeads = (c: Ctx, s: Steps) => {
  const y = header(c, s.title), n = s.steps.length, g = 14, w = (inner(c) - g * (n - 1)) / n, hp = oneSize(c, 'heading', s.steps.map((t) => ({ t: t.label, w: w - 36, h: 84 })), 33, 16), hh = Math.max(80, Math.max(...s.steps.map((t) => need(c, 'heading', t.label, w - 36, hp))) + 24)
  const ty = y + hh + 26, dh = c.bottom - ty - 10, iw = w - 36, dp = oneSize(c, 'body', s.steps.map((t) => ({ t: t.detail, w: iw, h: dh })), 32, 15), th = Math.max(...s.steps.map((t) => need(c, 'body', t.detail, iw, dp)))
  s.steps.forEach((t, i) => {
    const x = c.M + i * (w + g), last = i === n - 1, f = last ? mainFill(c) : mix(c.bodyBg, pal(c).primary, 0.1 + (0.16 * i) / Math.max(1, n - 1))
    shape(c, f, x, y, w, hh, { animate: 'card' })
    put(c, 'heading', t.label, x + 18, y, w - 36, hh, hp, { color: last ? onFill(c, f) : pri(c, f), valign: 'middle' })
    put(c, 'body', t.detail, x + 18, ty, iw, dh, dp)
    if (i) vline(c, x - g / 2 - 1, ty, Math.min(dh, th + 60))
  })
}
/** milestones on an axis, one above the line and the next below it, each on its own stem */
export const milestones = (c: Ctx, s: Steps) => {
  const y = header(c, s.title), n = s.steps.length, h = c.bottom - y, mid = Math.round(y + h / 2), stem = 38, room = h / 2 - stem - 24
  // evenly spaced, the last column ending at the margin; neighbours on one side of the line are two steps apart
  const w = Math.min(560, (2 * inner(c) - 36 * (n - 1)) / (n + 1)), pitch = (inner(c) - w) / (n - 1), place = s.steps.map((_, i) => c.M + pitch * i + 11)
  const hp = oneSize(c, 'heading', s.steps.map((t) => ({ t: t.label, w: w - 34, h: 84 })), 34, 18), hs = s.steps.map((t) => need(c, 'heading', t.label, w - 34, hp)), dp = oneSize(c, 'body', s.steps.map((t, i) => ({ t: t.detail, w: w - 34, h: room - hs[i]! - 8 })), 31, 15)
  line(c, c.M, mid - 2, inner(c), 5, mix(c.bodyBg, ink(c), 0.35))
  s.steps.forEach((t, i) => {
    const up = i % 2 === 0, x = place[i]!, a = hs[i]!, d = need(c, 'body', t.detail, w - 34, dp), top = up ? mid - stem - 14 - a - d - 8 : mid + stem + 14, last = i === n - 1, col = last ? pal(c).accent : pal(c).primary
    vline(c, x, up ? top : mid, up ? mid - top : stem + 14 + a + d + 8, 3, col)
    shape(c, col, x - 11, mid - 13, 26, 26, { shape: 'polygon', points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], decorative: true })
    put(c, 'heading', t.label, x + 22, top, w - 34, need(c, 'heading', t.label, w - 34, hp), hp, { color: last ? acc(c) : pri(c) })
    put(c, 'body', t.detail, x + 22, top + need(c, 'heading', t.label, w - 34, hp) + 6, w - 34, need(c, 'body', t.detail, w - 34, dp), dp)
  })
}
/** dates at the left of a vertical line, events at the right of it */
export const verticalDates = (c: Ctx, s: Steps) => {
  const y = header(c, s.title), n = s.steps.length, lw = Math.round(inner(c) * 0.25), lx = c.M + lw + 40, rx = lx + 44, rw = c.W - c.M - rx, h = Math.min(170, (c.bottom - y) / n)
  const hp = oneSize(c, 'heading', s.steps.map((t) => ({ t: t.label, w: lw, h: h - 12 })), 36, 17), dp = oneSize(c, 'body', s.steps.map((t) => ({ t: t.detail, w: rw, h: h - 14 })), 33, 15)
  vline(c, lx - 1, y + h / 2, h * (n - 1), 3, pal(c).primary)
  s.steps.forEach((t, i) => {
    const by = y + i * h, last = i === n - 1
    put(c, 'heading', t.label, c.M, by + 4, lw, h - 8, hp, { align: 'right', valign: 'middle', color: pri(c) })
    shape(c, c.bodyBg, lx - 12, by + h / 2 - 11, 24, 24, { shape: 'ellipse', stroke: pal(c).primary, strokeWidth: 4, decorative: true })
    if (last) shape(c, pal(c).primary, lx - 6, by + h / 2 - 5, 12, 12, { shape: 'ellipse', decorative: true })
    put(c, 'body', t.detail, rx, by + 4, rw, h - 8, dp, { valign: 'middle' })
  })
}

// ═══════════════ plans over time ═══════════════
export const roadmapBlocks = (L: Look) => (c: Ctx, s: C<'roadmap'>) => {
  const y0 = header(c, s.title), n = s.phases.length, g = padOf(L) ? 22 : 40, w = (inner(c) - g * (n - 1)) / n, lp = oneSize(c, 'heading', s.phases.map((p) => ({ t: p.label, w, h: 40 })), 32, 18)
  s.phases.forEach((p, i) => put(c, 'heading', p.label, c.M + i * (w + g), y0, w, 42, lp, { color: acc(c), valign: 'middle', align: L.panel === 'boxed' ? 'center' : 'left' }))
  const y = y0 + 58
  blocks(c, L, y, c.bottom - y, s.phases.map((p) => ({ head: p.heading, items: p.bullets })), { gap: g, fill: 0.62 })
}
export const roadmapChevrons = (c: Ctx, s: C<'roadmap'>) => {
  const y = header(c, s.title), n = s.phases.length, over = 22, w = (inner(c) + over * (n - 1)) / n, h = 84, tip = 0.1, iw = w * 0.74, cw = w * (1 - tip) - 30
  const lp = oneSize(c, 'heading', s.phases.map((p) => ({ t: p.label, w: iw, h: h - 12 })), 30, 16), ty = y + h + 34
  const hp = oneSize(c, 'heading', s.phases.map((p) => ({ t: p.heading, w: cw, h: 110 })), 34, 18), hh = Math.max(...s.phases.map((p) => need(c, 'heading', p.heading, cw, hp))), by = ty + hh + 20, dh = c.bottom - by - 20
  const dp = oneSize(c, 'body', s.phases.map((p) => ({ t: listOf(p.bullets), w: cw, h: dh })), 31, 15)
  s.phases.forEach((p, i) => {
    const x = c.M + i * (w - over), f = i === 0 ? mainFill(c) : shade(c), cx = x + (i ? w * tip : 0)
    shape(c, f, x, y, w, h, { shape: 'polygon', points: i === 0 ? [[0, 0], [1 - tip, 0], [1, 0.5], [1 - tip, 1], [0, 1]] : [[0, 0], [1 - tip, 0], [1, 0.5], [1 - tip, 1], [0, 1], [tip, 0.5]], animate: 'card' })
    put(c, 'heading', p.label, x + w * tip + (i ? 6 : -12), y, iw, h, lp, { color: i === 0 ? onFill(c, f) : pri(c, f), valign: 'middle' })
    put(c, 'heading', p.heading, cx, ty, cw, hh, hp)
    line(c, cx, by - 8, cw)
    put(c, 'body', listOf(p.bullets), cx, by + 12, cw, dh, dp, { color: quiet(c) })
  })
}
/** the plan as a schedule: a row for every phase, its bar one step further along the same grid */
export const roadmapGantt = (L: Look) => (c: Ctx, s: C<'roadmap'>) => {
  const y = header(c, s.title), n = s.phases.length, lw = Math.round(inner(c) * 0.27), gx = c.M + lw + 32, gw = c.W - c.M - gx, step = gw / n, hh = 44
  s.phases.forEach((p, i) => { put(c, 'heading', p.label, gx + i * step + 8, y, step - 12, hh, oneSize(c, 'heading', s.phases.map((q) => ({ t: q.label, w: step - 12, h: hh })), 29, 15), { color: pri(c), valign: 'middle' }) })
  const top = y + hh + 8, h = Math.min(190, (c.bottom - top) / n), hp = oneSize(c, 'heading', s.phases.map((p) => ({ t: p.heading, w: lw, h: h - 20 })), 32, 16)
const dp = oneSize(c, 'body', s.phases.map((p) => ({ t: listOf(p.bullets), w: step - 20, h: h - 58 })), 27, 13)
  for (let i = 0; i <= n; i++) vline(c, gx + i * step, top, h * n)
  s.phases.forEach((p, i) => {
    const by = top + i * h, x = gx + i * step
    line(c, c.M, by, inner(c))
    put(c, 'heading', p.heading, c.M, by + 6, lw, h - 12, hp, { valign: 'middle' })
    shape(c, i === 0 ? pal(c).accent : pal(c).primary, x, by + 16, step, 22, { animate: 'card' })
    put(c, 'body', listOf(p.bullets), x + 12, by + 46, step - 20, h - 52, dp, { color: quiet(c) })
  })
  line(c, c.M, top + n * h, inner(c))
}

// ═══════════════ side by side ═══════════════
export const compareBlocks = (L: Look) => (c: Ctx, s: C<'comparison'>) => { const y = header(c, s.title); blocks(c, L, y, c.bottom - y, [{ head: s.left.heading, items: s.left.bullets }, { head: s.right.heading, items: s.right.bullets, strong: true }], { gap: padOf(L) ? 40 : 88, fill: 0.62 }) }
/** two columns read across: the points of both sides in the same rows */
export const compareLedger = (L: Look) => (c: Ctx, s: C<'comparison'>) => {
  const y = header(c, s.title), n = Math.max(s.left.bullets.length, s.right.bullets.length), boxed = L.panel === 'headed', g = boxed ? 0 : 72, w = (inner(c) - g) / 2, pad = boxed ? 28 : 0, iw = w - 2 * pad
  const hp = oneSize(c, 'heading', [s.left, s.right].map((q) => ({ t: q.heading, w: iw, h: 84 })), 35, 18), hh = Math.max(...[s.left, s.right].map((q) => need(c, 'heading', q.heading, iw, hp))) + 28
  const h = Math.min(142, (c.bottom - y - hh) / n), all = [...s.left.bullets, ...s.right.bullets], px = oneSize(c, 'body', all.map((t) => ({ t, w: iw, h: h - 20 })), 34, 15)
  ;[s.left, s.right].forEach((q, k) => {
    const x = c.M + k * (w + g), f = k ? mainFill(c) : shade(c)
    if (boxed) shape(c, f, x, y, w, hh)
    else { line(c, x, y + hh - 3, w, 5, k ? pal(c).accent : mix(c.bodyBg, ink(c), 0.45)) }
    put(c, 'heading', q.heading, x + pad, y, iw, hh - 6, hp, { valign: 'middle', color: boxed ? (k ? onFill(c, f) : ink(c)) : k ? pri(c) : ink(c) })
    q.bullets.forEach((t, i) => { put(c, 'body', t, x + pad, y + hh + i * h + 6, iw, h - 12, px, { valign: 'middle' }) })
    if (!boxed) for (let i = 1; i <= n; i++) line(c, x, y + hh + i * h - 1, w)
  })
  if (boxed) { for (let i = 1; i < n; i++) line(c, c.M, y + hh + i * h - 1, inner(c)); box(c, c.M, y, inner(c), hh + n * h); vline(c, c.M + w - 1, y + hh, n * h) }
}

const quadrants = (c: Ctx, L: Look, b: Box, list: { head: string; items: string[]; strong?: boolean }[]) => {
  const g = padOf(L) ? 20 : 56, gy = padOf(L) ? 20 : 28
  blocks(c, L, b.y, b.h, list.map((q) => ({ head: q.head, items: q.items, ...(q.strong ? { strong: true } : {}) })), { cols: 2, gap: Math.max(g, gy), x: b.x, w: b.w, max: 31, fill: 0.86 })
}
export const matrixGrid = (L: Look) => (c: Ctx, s: C<'matrix'>) => {
  const y = header(c, s.title), ax = s.yLabel ? 72 : 0, ay = s.xLabel ? 44 : 0, b = { x: c.M + ax, y, w: inner(c) - ax, h: c.bottom - y - ay }
  quadrants(c, L, b, s.quadrants.map((q, i) => ({ head: q.heading, items: q.bullets, ...(i === 0 ? { strong: true } : {}) })))
  if (s.yLabel) { put(c, 'caption', s.yLabel, c.M + 17 - b.h / 2, y + b.h / 2 - 17, b.h, 34, 23, { color: quiet(c), align: 'center', valign: 'middle', rotation: -90, weight: 600 }); line(c, c.M + 40, y, 2, b.h) }
  if (s.xLabel) { line(c, b.x, c.bottom - 38, b.w); put(c, 'caption', s.xLabel, b.x, c.bottom - 34, b.w, 34, 23, { color: quiet(c), align: 'center', valign: 'middle', weight: 600 }) }
}
const SW = ['strengths', 'weaknesses', 'opportunities', 'threats'] as const
const swotName = (s: C<'swot'>, q: (typeof SW)[number]) => s.labels?.[q] ?? { strengths: 'Strengths', weaknesses: 'Weaknesses', opportunities: 'Opportunities', threats: 'Threats' }[q]
export const swotGrid = (L: Look) => (c: Ctx, s: C<'swot'>) => { const y = header(c, s.title); quadrants(c, L, area(c, y), SW.map((q) => ({ head: swotName(s, q), items: s[q] }))) }
export const swotColumns = (L: Look) => (c: Ctx, s: C<'swot'>) => { const y = header(c, s.title); blocks(c, L, y, c.bottom - y, SW.map((q) => ({ head: swotName(s, q), items: s[q] })), { gap: 36, fill: 0.7 }) }
export const swotRows = (L: Look) => (c: Ctx, s: C<'swot'>) => { const y = header(c, s.title); register(c, L, area(c, y), SW.map((q) => ({ mark: [...swotName(s, q)][0]!, head: swotName(s, q), words: listOf(s[q]) })), { cap: 190, headW: 0.22 }) }

export const pricingBlocks = (L: Look) => (c: Ctx, s: C<'pricing'>) => {
  const y = header(c, s.title), noteH = s.note ? need(c, 'caption', s.note, inner(c), 22) + 14 : 0, room = c.bottom - y - noteH, n = s.tiers.length, g = padOf(L) ? 24 : 48, w = (inner(c) - g * (n - 1)) / n, iw = w - 2 * padOf(L), bg = blockBg(c, L), al = L.panel === 'boxed' ? ('center' as const) : ('left' as const)
  const hp = oneSize(c, 'heading', s.tiers.map((t) => ({ t: t.name, w: iw, h: 44 })), 34, 18), hh = Math.max(...s.tiers.map((t) => need(c, 'heading', t.name, iw, hp))), pp = figure(c, s.tiers.map((t) => t.price), iw, 60, 28), top = headRoom(L, hh), ph = Math.round(pp * 1.25), perH = s.tiers.some((t) => t.period) ? 40 : 0
  const fh = room - top - ph - perH - 40 - (padOf(L) || 8), fp = oneSize(c, 'body', s.tiers.map((t) => ({ t: listOf(t.features), w: iw, h: fh })), 30, 14)
  const h = Math.min(room, top + ph + perH + 60 + Math.max(...s.tiers.map((t) => need(c, 'body', listOf(t.features), iw, fp))) + (padOf(L) || 8)), perPx = oneSize(c, 'caption', s.tiers.map((t) => ({ t: t.period ?? '', w: iw, h: 34 })), 23, 14)
  s.tiers.forEach((t, i) => {
    const r = block(c, L, { x: c.M + i * (w + g), y, w, h }, { head: t.name, headH: hh, headPx: hp, ...(t.featured ? { strong: true } : {}) })
    put(c, 'metric', t.price, r.x, r.y, r.w, ph, pp, { color: pri(c, bg), valign: 'middle', align: al })
    if (t.period) put(c, 'caption', t.period, r.x, r.y + ph, r.w, 36, perPx, { color: quiet(c, bg), align: al })
    line(c, r.x, r.y + ph + perH + 12, r.w)
    put(c, 'body', listOf(t.features), r.x, r.y + ph + perH + 34, r.w, r.y + r.h - (r.y + ph + perH + 34), fp)
  })
  if (s.note) put(c, 'caption', s.note, c.M, c.bottom - noteH + 14, inner(c), noteH - 12, 22, { color: quiet(c) })
}

// ═══════════════ people ═══════════════
export const teamBlocks = (L: Look) => (c: Ctx, s: C<'team'>) => {
  const y = header(c, s.title), n = s.people.length, cols = n <= 4 ? n : 3, rows = Math.ceil(n / cols), g = padOf(L) ? 24 : 48, w = (inner(c) - g * (cols - 1)) / cols, pad = padOf(L), iw = w - 2 * pad, bg = blockBg(c, L), al = L.panel === 'boxed' ? ('center' as const) : ('left' as const)
  const hMax = (c.bottom - y - g * (rows - 1)) / rows
  const hp = oneSize(c, 'heading', s.people.map((p) => ({ t: p.name, w: iw, h: 84 })), 34, 18), hh = Math.max(...s.people.map((p) => need(c, 'heading', p.name, iw, hp))), top = headRoom(L, hh)
  const rp = oneSize(c, 'heading', s.people.map((p) => ({ t: p.role, w: iw, h: 74 })), 29, 16, { weight: 600 }), rh = Math.max(...s.people.map((p) => need(c, 'heading', p.role, iw, rp, { weight: 600 })))
  const bh = hMax - top - rh - 14 - (pad || 8), bp = oneSize(c, 'body', s.people.map((p) => ({ t: p.bio ?? '', w: iw, h: bh })), 30, 14), bio = Math.max(...s.people.map((p) => (p.bio ? need(c, 'body', p.bio, iw, bp) : 0)))
  const h = Math.min(hMax, Math.max(top + rh + 14 + bio + (pad || 8) + 10, rows === 1 ? 400 : 0))
  s.people.forEach((p, i) => {
    const r = block(c, L, { x: c.M + (i % cols) * (w + g), y: y + Math.floor(i / cols) * (h + g), w, h }, { head: p.name, headH: hh, headPx: hp })
    put(c, 'heading', p.role, r.x, r.y, r.w, rh, rp, { color: acc(c, bg), weight: 600, align: al })
    if (p.bio) put(c, 'body', p.bio, r.x, r.y + rh + 14, r.w, r.h - rh - 14, bp, { color: quiet(c, bg), align: al })
  })
}
export const teamRows = (L: Look) => (c: Ctx, s: C<'team'>) => {
  const y = header(c, s.title)
  register(c, L, area(c, y), s.people.map((p) => ({ mark: initialsOf(p.name), head: p.name, words: [{ runs: [{ text: p.role, bold: true, color: ink(c) }] }, ...(p.bio ? [{ runs: [{ text: p.bio }] }] : [])] })), { cap: 170, markW: 120 })
}

// ═══════════════ charts and tables ═══════════════
/** the chart of a slide; two or more lines close together carry no figure on every point (they would print over each other): the axis gives the scale */
const drawChart: typeof nativeChart = (c, s, x, y, w, h, colors, o) => {
  nativeChart(c, s, x, y, w, h, colors, o)
  if (s.chartType === 'line' && s.series.length > 1) (c.els[c.els.length - 1] as { dataLabels?: boolean }).dataLabels = false
}
/** the first series in the main colour, the second in the accent, the others in quieter steps; the last bar of a single series in the accent */
const chartColors = (c: Ctx, s: Pick<C<'chart'>, 'labels' | 'series' | 'chartType'>): string[] => {
  const k = pal(c), step = (t: number) => mix(c.bodyBg, k.primary, t)
  if (isPie(s as C<'chart'>)) { const v = s.series[0]?.values ?? [], big = v.indexOf(Math.max(...v)); return s.labels.map((_, i) => (i === big ? k.accent : step([0.95, 0.72, 0.52, 0.36, 0.24, 0.62][i % 6]!))) }
  if (s.chartType === 'bar' && s.series.length === 1) return [k.primary, k.accent]
  return s.series.map((_, i) => [k.primary, k.accent, mix(c.bodyBg, ink(c), 0.5), step(0.4)][i % 4]!)
}
export const chartSide = (L: Look, o: { side: 'left' | 'right' } = { side: 'right' }) => (c: Ctx, s: C<'chart'>) => {
  const y = header(c, s.title), h = c.bottom - y, tw = Math.round(inner(c) * 0.29), g = 64, cw = inner(c) - tw - g, left = o.side === 'left', tx = left ? c.M : c.W - c.M - tw, cx = left ? c.M + tw + g : c.M
  drawChart(c, s, cx, y, cw, h, chartColors(c, s), { highlightLast: true })
  const kf = keyFigure(s), bg = blockBg(c, L)
  const val = kf ? reading(s, kf.value) : '', iw = tw - 2 * padOf(L), lp = kf ? oneSize(c, 'heading', [{ t: kf.label, w: iw, h: 76 }], 32, 17) : 0, lh = kf ? need(c, 'heading', kf.label, iw, lp) : 0
  const fp = kf ? figure(c, [val], iw, 76, 28) : 0, fh = kf ? Math.round(fp * 1.25) + 20 : 0, top = headRoom(L, lh)
  const px = oneSize(c, 'body', [{ t: s.takeaway, w: iw, h: h - top - fh - 30 }], 33, 16), th = need(c, 'body', s.takeaway, iw, px), bh = Math.min(h, top + fh + th + 24 + (padOf(L) || 8))
  const r = block(c, L, { x: tx, y: y + 8, w: tw, h: bh }, kf ? { head: kf.label, headH: lh, headPx: lp } : {})
  if (kf) { put(c, 'metric', val, r.x, r.y - 4, r.w, fh - 16, fp, { color: pri(c, bg), valign: 'middle', align: L.panel === 'boxed' ? 'center' : 'left', animate: 'metric' }); line(c, r.x, r.y + fh - 8, r.w) }
  put(c, 'body', s.takeaway, r.x, r.y + fh + 8, r.w, r.h - fh - 6, px)
}
/** the chart across the slide; what it means in a strip under it */
export const chartUnder = (L: Look) => (c: Ctx, s: C<'chart'>) => {
  const y = header(c, s.title), pad = 28, px = oneSize(c, 'body', [{ t: s.takeaway, w: inner(c) - 2 * pad - 12, h: 100 }], 33, 18, { weight: 600 }), th = need(c, 'body', s.takeaway, inner(c) - 2 * pad - 12, px, { weight: 600 }) + 36, ty = c.bottom - th
  drawChart(c, s, c.M, y, inner(c), ty - y - 26, chartColors(c, s), { highlightLast: true })
  shape(c, L.panel === 'boxed' ? c.bodyBg : shade(c), c.M, ty, inner(c), th, { animate: 'card', ...(L.panel === 'boxed' ? { stroke: mix(c.bodyBg, pal(c).primary, 0.45), strokeWidth: 2 } : {}) })
  if (L.panel !== 'boxed') shape(c, pal(c).accent, c.M, ty, 8, th, { decorative: true })
  put(c, 'body', s.takeaway, c.M + pad + 8, ty, inner(c) - 2 * pad - 12, th, px, { valign: 'middle', align: L.panel === 'boxed' ? 'center' : 'left', weight: 600 })
}
const num = (v: number) => (Math.abs(v) >= 1000 ? v.toLocaleString('en-IN') : String(Math.round(v * 100) / 100))
export interface TableLook { head: 'main' | 'shade' | 'none'; zebra?: boolean; lines: 'grid' | 'rows'; line?: 'hair' | 'main'; status?: boolean; max?: number }
export function table(c: Ctx, header_: string[], rows: string[][], b: Box, k: TableLook): { h: number } {
  const totals = rows.flatMap((r, i) => (isTotal(r) ? [i] : [])), marks: { row: number; column: number; fill: string }[] = []
  rows.forEach((r, i) => r.forEach((t, j) => { const f = k.status !== false ? statusFill(c, t) : null; if (f) marks.push({ row: i, column: j, fill: f }); else if (totals.includes(i)) marks.push({ row: i, column: j, fill: shade(c) }) }))
  const cols = figureColumns(header_, rows), t = fitTable(c, header_, rows, b.w, b.h, { max: k.max ?? 38, min: 15, bold: marks })
  const hf = k.head === 'main' ? mainFill(c) : k.head === 'shade' ? shade(c) : 'none'
  c.els.push({
    type: 'table', id: c.id(), x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.w), height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: header_, rows, fontSize: t.f, columnWidths: t.shares,
    headerFill: hf, headerColor: hf === 'none' ? pri(c) : k.head === 'main' ? onFill(c, hf) : ink(c), rowFill: 'none', altRowFill: k.zebra ? plate(c) : 'none', textColor: ink(c), borderColor: k.line === 'main' ? mix(c.bodyBg, pal(c).primary, 0.5) : hair(c), borderLines: k.lines,
    ...(marks.length ? { highlights: marks.slice(0, 40) } : {}),
    aligns: cols.flatMap((right, j) => (right ? [-1, ...rows.map((_, i) => i)].map((row) => ({ row, column: j, h: 'right' as const })) : [])).slice(0, 200),
    animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
  return { h: t.h }
}
export const tableFull = (k: TableLook) => (c: Ctx, s: C<'table'>) => {
  const y = header(c, s.title)
  table(c, s.header, s.rows, area(c, y), k)
  // a strong line only at the head: one under the table would come loose when a row is added, and PowerPoint sets the rows closer than the screen does
  if (k.lines === 'rows') line(c, c.M, y - 2, inner(c), 4, pal(c).primary)
}
/** the chart with its own figures in a table under it, as in a set of accounts; the takeaway closes the page */
export const chartWithTable = (L: Look, k: TableLook) => (c: Ctx, s: C<'chart'>) => {
  if (isPie(s) || s.labels.length > 8 || s.series.length > 3 || s.chartType === 'scatter') return chartUnder(L)(c, s)
  const y = header(c, s.title), px = oneSize(c, 'body', [{ t: s.takeaway, w: inner(c) - 40, h: 90 }], 31, 17), th = need(c, 'body', s.takeaway, inner(c) - 40, px) + 8
  const rows = s.series.map((q) => [q.name, ...s.labels.map((_, i) => (q.values[i] === undefined ? '' : num(q.values[i]!)))]), head = [s.unit ?? '', ...s.labels]
  const at = c.els.length, t = table(c, head, rows, { x: c.M, y: 0, w: inner(c), h: 280 }, { ...k, max: 28, status: false }), el = c.els[at] as { y: number }
  el.y = Math.round(c.bottom - th - 24 - t.h)
  drawChart(c, s, c.M, y, inner(c), el.y - y - 20, chartColors(c, s), { highlightLast: true })
  shape(c, pal(c).accent, c.M, c.bottom - th, 8, th, { decorative: true })
  put(c, 'body', s.takeaway, c.M + 32, c.bottom - th, inner(c) - 40, th, px, { valign: 'middle' })
}
/** key figures, the chart and its table from one set of figures, with the source at the foot */
export const dataSheet = (k: TableLook, o: { kpis: 'top' | 'side'; tableFirst?: boolean }) => (c: Ctx, s: C<'data'>) => {
  let y = introLine(c, s.intro, header(c, s.title)), x = c.M, w = inner(c)
  const noteH = s.note ? need(c, 'caption', s.note, w, 21) + 12 : 0, bottom = c.bottom - noteH, kp = s.kpis ?? []
  if (s.note) put(c, 'caption', s.note, c.M, bottom + 10, w, noteH - 8, 21, { color: quiet(c) })
  if (kp.length) {
    const side = o.kpis === 'side', n = kp.length, cw = side ? Math.round(w * 0.2) : w / n, ch = side ? Math.min(170, (bottom - y) / n) : 118
    const fp = figure(c, kp.map((q) => q.value), cw - 32, 50, 24), lp = oneSize(c, 'caption', kp.map((q) => ({ t: q.label, w: cw - 32, h: ch - fp * 1.3 - 14 })), 23, 14)
    kp.forEach((q, i) => {
      const bx = side ? x : x + i * cw, by = side ? y + i * ch : y
      put(c, 'metric', q.value, bx + (side || !i ? 0 : 24), by + 4, cw - 32, fp * 1.25, fp, { color: pri(c), valign: 'middle' })
      put(c, 'caption', q.label, bx + (side || !i ? 0 : 24), by + 6 + fp * 1.25, cw - 32, ch - fp * 1.25 - 12, lp, { color: quiet(c) })
      if (side) line(c, bx, by + ch - 2, cw - 24); else if (i) vline(c, bx, by + 6, ch - 16)
    })
    if (side) { x += cw + 24; w -= cw + 24 } else y += ch + 22
  }
  const h = bottom - y, g = 48
  const chart = (b: Box) => { const q = s.chart!; const as = { ...q, layout: 'chart' } as unknown as C<'chart'>; nativeChart(c, as, b.x, b.y, b.w, b.h, q.colors ?? chartColors(c, as), {}); const e = c.els[c.els.length - 1] as unknown as Record<string, unknown>; if (q.horizontal) e['horizontal'] = true; if (q.stack) e['stack'] = q.stack; if (q.highlight) e['highlight'] = q.highlight; if (q.threeD) e['threeD'] = true }
  if (s.chart && s.table) {
    const strip = s.table.rows.length <= 2 && s.table.header.length > 6
    if (strip) { const at = c.els.length, t = table(c, s.table.header, s.table.rows, { x, y, w, h: h * 0.4 }, { ...k, max: 25 }), el = c.els[at] as { y: number }; el.y = Math.round(bottom - t.h); chart({ x, y, w, h: h - t.h - 24 }) }
    else { const tw = Math.round((w - g) * 0.47), cw = w - g - tw; table(c, s.table.header, s.table.rows, { x: o.tableFirst ? x : x + cw + g, y, w: tw, h }, { ...k, max: 31 }); chart({ x: o.tableFirst ? x + tw + g : x, y, w: cw, h }) }
  } else if (s.table) table(c, s.table.header, s.table.rows, { x, y, w, h }, k)
  else if (s.chart) chart({ x, y, w, h })
}

// ═══════════════ narrowing, layers, a case, a quotation, a check, a picture ═══════════════
export const funnelBars = (L: Look, o: { align: 'left' | 'centre' | 'right' }) => (c: Ctx, s: C<'funnel'>) => {
  const y = header(c, s.title), n = s.stages.length, g = 10, h = Math.min(150, (c.bottom - y - g * (n - 1)) / n), detail = s.stages.some((t) => t.detail), bw = Math.round(inner(c) * (detail ? 0.52 : 0.94)), dw = inner(c) - bw - 64
  const flip = o.align === 'right', bx = flip ? c.W - c.M - bw : c.M, dx = flip ? c.M : c.M + bw + 64
  const widths = s.stages.map((_, i) => bw * (1 - (0.5 * i) / Math.max(1, n - 1))), inW = Math.min(...widths) - 44, vw = s.stages.some((t) => t.value) ? Math.round(inW * 0.36) : 0
  const lp = oneSize(c, 'heading', s.stages.map((t) => ({ t: t.label, w: inW - vw - (vw ? 16 : 0), h: h - 12 })), 32, 15), vp = figure(c, s.stages.map((t) => t.value ?? ''), vw || 100, 40, 20), dp = oneSize(c, 'body', s.stages.map((t) => ({ t: t.detail ?? '', w: dw, h: h - 12 })), 31, 15)
  s.stages.forEach((t, i) => {
    const w = widths[i]!, by = y + i * (h + g), x = o.align === 'centre' ? bx + (bw - w) / 2 : flip ? bx + bw - w : bx, last = i === n - 1, f = last ? mainFill(c) : mix(c.bodyBg, pal(c).primary, 0.12 + (0.14 * i) / Math.max(1, n - 1)), on = last ? onFill(c, f) : pri(c, f)
    shape(c, f, x, by, w, h, { animate: 'card' })
    const ix = o.align === 'centre' ? x + (w - inW) / 2 : flip ? x + w - inW - 22 : x + 22
    if (t.value) put(c, 'metric', t.value, ix, by, vw, h, vp, { color: on, valign: 'middle' })
    put(c, 'heading', t.label, ix + (vw ? vw + 16 : 0), by + 4, inW - (vw ? vw + 16 : 0), h - 8, lp, { color: last ? on : ink(c), valign: 'middle' })
    if (t.detail) { put(c, 'body', t.detail, dx, by + 4, dw, h - 8, dp, { valign: 'middle', color: quiet(c) }); if (i < n - 1) line(c, dx, by + h + g / 2 - 1, dw) }
  })
}
export const funnelRows = (L: Look) => (c: Ctx, s: C<'funnel'>) => {
  const y = header(c, s.title), values = s.stages.some((t) => t.value)
  register(c, L, area(c, y), s.stages.map((t, i) => ({ mark: values ? t.value ?? '' : L.mark(i), head: t.label, words: t.detail, ...(i === s.stages.length - 1 ? { strong: true } : {}) })), { cap: 140, markW: values ? 250 : 84, markPx: figure(c, s.stages.map((t) => t.value ?? ''), 220, 42, 22) })
}
export const layers = (L: Look) => (c: Ctx, s: C<'architecture'>) => {
  const y = header(c, s.title), noteH = s.note ? need(c, 'body', s.note, inner(c), 24) + 18 : 0, n = s.layers.length, g = 16, h = Math.min(190, (c.bottom - y - noteH - g * (n - 1)) / n), lw = Math.round(inner(c) * 0.22)
  const np = oneSize(c, 'heading', s.layers.map((l) => ({ t: l.name, w: lw - 48, h: h - 20 })), 31, 17), ig = 12, room = inner(c) - lw - 24
  const ip = oneSize(c, 'body', s.layers.flatMap((l) => l.items.map((t) => ({ t, w: (room - ig * (l.items.length - 1)) / l.items.length - 28, h: h - 40 }))), 30, 14)
  s.layers.forEach((l, i) => {
    const by = y + i * (h + g), f = i === 0 || L.panel === 'headed' ? mainFill(c) : mix(c.bodyBg, pal(c).primary, 0.24), iw = (room - ig * (l.items.length - 1)) / l.items.length
    shape(c, f, c.M, by, lw, h, { animate: 'card' })
    put(c, 'heading', l.name, c.M + 24, by, lw - 48, h, np, { color: onFill(c, f), valign: 'middle' })
    l.items.forEach((t, j) => {
      const x = c.M + lw + 24 + j * (iw + ig)
      if (L.panel === 'strip' || L.panel === 'hair') shape(c, plate(c), x, by, iw, h, { animate: 'card' }); else box(c, x, by, iw, h)
      put(c, 'body', t, x + 14, by + 8, iw - 28, h - 16, ip, { align: 'center', valign: 'middle', ...(L.panel === 'strip' || L.panel === 'hair' ? { color: quiet(c, plate(c)) } : {}) })
    })
  })
  if (s.note) put(c, 'body', s.note, c.M, y + n * h + (n - 1) * g + 18, inner(c), noteH - 14, 24, { color: quiet(c) })
}
const caseParts = (s: C<'case-study'>): Row[] => [{ head: s.client ? `Challenge: ${s.client}` : 'Challenge', words: s.challenge }, { head: 'Approach', words: listOf(s.approach) }, { head: 'Results', words: listOf(s.results), strong: true }]
/** the headline figure in a column of its own, the three parts of the case as rows beside it */
export const caseRows = (L: Look, o: { side: 'left' | 'right' }) => (c: Ctx, s: C<'case-study'>) => {
  const y = header(c, s.title), h = c.bottom - y, fw = Math.round(inner(c) * 0.25), g = 64, left = o.side === 'left', fx = left ? c.M : c.W - c.M - fw, f = mainFill(c), on = onFill(c, f), pad = 30
  const lp = oneSize(c, 'heading', [{ t: s.headline.label, w: fw - 2 * pad, h: 160 }], 30, 18), fp = figure(c, [s.headline.value], fw - 2 * pad, 92, 34), lh = need(c, 'heading', s.headline.label, fw - 2 * pad, lp), ph = Math.min(h, fp * 1.2 + lh + 110)
  shape(c, f, fx, y, fw, ph, { animate: 'card' })
  put(c, 'metric', s.headline.value, fx + pad, y + 34, fw - 2 * pad, fp * 1.2, fp, { color: on, valign: 'middle', animate: 'metric' })
  put(c, 'heading', s.headline.label, fx + pad, y + 34 + fp * 1.2 + 24, fw - 2 * pad, lh, lp, { color: on, weight: 600 })
  register(c, L, { x: left ? c.M + fw + g : c.M, y, w: inner(c) - fw - g, h }, caseParts(s), { headW: 0.24, cap: 240 })
}
/** the headline figure in a strip across the top, the three parts in columns under it */
export const caseColumns = (L: Look) => (c: Ctx, s: C<'case-study'>) => {
  const y = header(c, s.title), h = 132, f = shade(c), w = inner(c), fw = Math.round(w * 0.3), fp = figure(c, [s.headline.value], fw, 80, 34)
  shape(c, f, c.M, y, w, h, { animate: 'card' }); shape(c, pal(c).accent, c.M, y, 8, h, { decorative: true })
  put(c, 'metric', s.headline.value, c.M + 40, y, fw, h, fp, { color: pri(c, f), valign: 'middle', animate: 'metric' })
  put(c, 'heading', s.headline.label, c.M + fw + 72, y, w - fw - 104, h, oneSize(c, 'heading', [{ t: s.headline.label, w: w - fw - 104, h: h - 16 }], 32, 18), { valign: 'middle' })
  const top = y + h + 40
  blocks(c, L, top, c.bottom - top, [{ head: s.client ? `Challenge: ${s.client}` : 'Challenge', words: s.challenge }, { head: 'Approach', items: s.approach }, { head: 'Results', items: s.results, strong: true }], { fill: 0.7, max: 31 })
}
export const quotation = (o: { align: 'left' | 'center'; rules: boolean; photo?: 'left' | 'right' }) => (c: Ctx, s: C<'quote'>) => {
  const pw = c.photo ? Math.round(inner(c) * 0.3) : 0, g = pw ? 88 : 0, x = c.M + (pw && o.photo === 'left' ? pw + g : 0), w = inner(c) - pw - g, top = c.M + 24, h = c.bottom - top
  if (pw) { const px = o.photo === 'left' ? c.M : c.W - c.M - pw; slidePicture(c, px, top, pw, h); shape(c, 'none', px, top, pw, h, { stroke: hair(c), strokeWidth: 2, decorative: true }) }
  const sp = speaker(s.attribution ?? ''), ah = s.attribution ? 110 : 0, iw = o.align === 'center' ? w * 0.86 : w, ix = x + (w - iw) / 2, qp = oneSize(c, 'quote', [{ t: s.quote, w: iw, h: h - ah - 120 }], 50, 24), qh = need(c, 'quote', s.quote, iw, qp)
  const y0 = top + Math.max(0, (h - qh - ah - 60) * 0.42), rw = o.align === 'center' ? 160 : 96
  shape(c, pal(c).accent, o.align === 'center' ? x + (w - rw) / 2 : x, y0, rw, 6, { decorative: true })
  put(c, 'quote', s.quote, ix, y0 + 40, iw, qh, qp, { align: o.align })
  if (s.attribution) {
    const ay = y0 + 40 + qh + 34
    if (o.rules) line(c, ix, ay, iw)
    const rp = oneSize(c, 'body', [{ t: sp.rest, w: iw, h: 40 }], 25, 16)
    put(c, 'heading', sp.name, ix, ay + 16, iw, 40, oneSize(c, 'heading', [{ t: sp.name, w: iw, h: 40 }], 28, 16), { color: pri(c), align: o.align, valign: 'middle' })
    if (sp.rest) put(c, 'body', sp.rest, ix, ay + 56, iw, 42, rp, { color: quiet(c), align: o.align })
  }
}
/** a knowledge check: the question, the options as a register, the right one ringed and explained on the presenter's click */
export const check = (L: Look, o: { cols: 1 | 2 }) => (c: Ctx, s: C<'quiz'>) => {
  const y = header(c, s.title), W = inner(c), qp = oneSize(c, 'heading', [{ t: s.question, w: W, h: 150 }], 40, 20), qh = need(c, 'heading', s.question, W, qp), eh = s.explanation ? Math.min(120, need(c, 'body', s.explanation, W - 40, 24)) + 12 : 0
  put(c, 'heading', s.question, c.M, y, W, qh, qp, { color: pri(c) })
  const oy = y + qh + 30, n = s.options.length, cols = n > 2 ? o.cols : 1, rows = Math.ceil(n / cols), g = 18, w = (W - g * (cols - 1)) / cols, h = Math.min(cols === 2 ? 150 : 104, (c.bottom - eh - (eh ? 24 : 0) - oy - g * (rows - 1)) / rows), px = oneSize(c, 'body', s.options.map((t) => ({ t, w: w - 130, h: h - 16 })), 32, 15)
  const ids: string[] = []
  s.options.forEach((t, i) => {
    const x = c.M + (i % cols) * (w + g), by = oy + Math.floor(i / cols) * (h + g)
    box(c, x, by, w, h); shape(c, shade(c), x + 1, by + 1, 80, h - 2)
    put(c, 'metric', 'ABCD'[i]!, x, by, 82, h, 32, { color: pri(c, shade(c)), align: 'center', valign: 'middle' })
    put(c, 'body', t, x + 106, by + 6, w - 130, h - 12, px, { valign: 'middle' })
    if (i === s.answer) ids.push(shape(c, 'none', x - 5, by - 5, w + 10, h + 10, { stroke: pal(c).accent, strokeWidth: 6 }).id)
  })
  if (s.explanation) { const ey = c.bottom - eh; ids.push(shape(c, pal(c).accent, c.M, ey, 8, eh, {}).id, put(c, 'body', s.explanation, c.M + 32, ey, W - 40, eh, 24, { valign: 'middle' }).id) }
  if (ids.length) { c.effects ??= []; ids.forEach((id, i) => c.effects!.push(effectSchema.parse({ id: c.id(), elementId: id, category: 'entrance', type: 'fade-in', start: i === 0 ? 'click' : 'with', duration: 500 }))) }
}
/** a picture in a plain frame beside a register of points */
export const pictureBeside = (L: Look, o: { side: 'left' | 'right'; w: number }) => (c: Ctx, s: C<'split-image-text'>) => {
  const y = header(c, s.title), h = c.bottom - y, pw = Math.round(inner(c) * o.w), g = 72, px = o.side === 'left' ? c.M : c.W - c.M - pw, x = o.side === 'left' ? c.M + pw + g : c.M
  splitPicture(c, s, px, y, pw, h)
  shape(c, 'none', px, y, pw, h, { stroke: hair(c), strokeWidth: 2, decorative: true })
  register(c, L, { x, y, w: inner(c) - pw - g, h }, s.bullets.map((t, i) => ({ mark: L.mark(i), words: t })), { cap: 190 })
}
