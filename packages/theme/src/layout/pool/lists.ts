import type { SlideContent } from '@prompttoppt/validation'
import { accentOn, header, hairline, inkOn, inner, k, mix, n2, onBg, para, shape, solid, stepFill, strong, strong2, text, textNeed, type Ctx } from './kit'
import { card, cardBgHex } from '../primitives'
import { cardMuted, cardText } from '../content'
import type { PoolSet, PoolVariant } from './kit'
import { estimateTextHeight, metricOptsFor } from '../../text-metrics'

/**
 * Pool group "lists" (docs/TEMPLATE_REDESIGN_PLAN.md "Round 8"): shared compositions for title-body, agenda, pillars, process (timeline uses the same), roadmap, metrics,
 * comparison. Each is drawn by many templates, so it takes every colour, font, corner radius and card treatment from the template, and sizes itself from its words
 * (shortest to longest content). Most need a landscape slide (16:9 or 4:3); on a square or tall slide the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Steps = C<'process'> | C<'timeline'>
/** a landscape slide (16:9 and 4:3) */
const roomy = (c: Ctx) => c.W >= c.H * 1.3
/** a wide slide (16:9) */
const wide = (c: Ctx) => c.W >= c.H * 1.6
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

/**
 * Heights for a stack of blocks: each its need when they all fit (blocks grow by up to `grow` into spare room, the rest widens the gaps a little and moves the stack down
 * a touch), else every block shrunk in proportion (its text then shrinks to fit). Returns the top and height of each block.
 */
function stack(needs: number[], top: number, avail: number, gap: number, maxGap = gap * 2, grow = 1): { y: number[]; h: number[] } {
  const n = needs.length
  const total = sum(needs) + gap * (n - 1)
  if (total > avail) {
    const f = (avail - gap * (n - 1)) / sum(needs)
    const h = needs.map((x) => x * f)
    const y: number[] = []
    let at = top
    for (const hh of h) { y.push(at); at += hh + gap }
    return { y, h }
  }
  const f = Math.min(grow, (avail - gap * (n - 1)) / sum(needs))
  const h = needs.map((x) => Math.round(x * f))
  const g = n > 1 ? Math.min(maxGap, gap + (avail - sum(h) - gap * (n - 1)) / (n - 1)) : gap
  const used = sum(h) + g * (n - 1)
  let at = top + Math.round((avail - used) * 0.3)
  const y: number[] = []
  for (const hh of h) { y.push(at); at += hh + g }
  return { y, h }
}
/** the largest of `sizes` at which `need(size)` fits in `avail` (the last one otherwise: the text then shrinks in its box) */
function fitSize(sizes: number[], need: (size: number) => number, avail: number): number {
  for (const z of sizes) if (need(z) <= avail) return z
  return sizes[sizes.length - 1]!
}
/** the text size for a list of points in boxes `width` wide: the largest at which all of them (each plus `extra`, `gap` between) fit `avail` */
const listSize = (c: Ctx, items: string[], width: number, avail: number, extra: number, gap: number, sizes = [30, 26, 22]) =>
  fitSize(sizes, (z) => sum(items.map((b) => textNeed(c, 'body', [para(b)], width, z) + extra)) + gap * (items.length - 1), avail)
/** a filled number disc (or square), the number centred on it in a readable colour */
function disc(c: Ctx, x: number, y: number, d: number, fill: string, label: string, o: { square?: boolean; size?: number } = {}) {
  const f = solid(fill)
  shape(c, f, x, y, d, d, o.square ? { radius: Math.min(c.theme.radius, d * 0.2), animate: 'card' } : { shape: 'ellipse', animate: 'card' })
  text(c, 'metric', [para(label)], x, y, d, d, o.size ?? Math.round(d * 0.42), { color: onBg(c, f), align: 'center', valign: 'middle', min: 14, animate: false })
}
const bul = (b: string) => [para(b)]
/** a thin line between two points (a rotated bar), decorative */
function seg(c: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, th = 3) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2
  shape(c, color, cx - len / 2, cy - th / 2, len, th, { rotation: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, decorative: true })
}
/** label + detail sizes (heading, caption), largest first */
const LD: [number, number][] = [[36, 24], [30, 22], [26, 20], [22, 18], [20, 16]]
/** the same, starting larger (open space: one row of a few items) */
const BIG: [number, number][] = [[44, 28], [40, 26], ...LD]
/** how tall a label with its detail under it is at the sizes (ls, ds) in a column `w` wide */
const ldNeed = (c: Ctx, label: string, detail: string | undefined, w: number, ls: number, ds: number) =>
  textNeed(c, 'heading', [para(label)], w * safe(c), ls) + (detail ? 8 + textNeed(c, 'caption', [para(detail)], w * 0.92, ds) : 0)
/** labels are measured a little narrower than their box (more for capitals): a browser may wrap a line the estimate keeps whole */
const safe = (c: Ctx) => (c.style.uppercaseHeadings ? 0.8 : 0.92)
/** whether the longest word of a text fits one line of a box `w` wide at a size (a word is never broken in two) */
const wordFits = (c: Ctx, role: 'title' | 'heading' | 'caption' | 'body', t: string, w: number, z: number) => {
  const word = t.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '')
  return textNeed(c, role, [para(word)], w * 0.9, z) <= textNeed(c, role, [para('A')], w, z) * 1.05
}
/** the largest label/detail sizes at which every item fits a box `w` wide and `h` high */
function ldSize(c: Ctx, items: { label: string; detail?: string | undefined }[], w: number, h: number, sizes = LD): [number, number] {
  for (const [ls, ds] of sizes) if (Math.max(...items.map((it) => ldNeed(c, it.label, it.detail, w, ls, ds))) <= h) return [ls, ds]
  return sizes[sizes.length - 1]!
}
/** a label with its detail under it, in a box; the pair sits at the top, middle or bottom of the box */
function labelDetail(c: Ctx, label: string, detail: string | undefined, x: number, y: number, w: number, h: number, ls: number, ds: number, o: { align?: 'left' | 'center' | 'right'; color?: string; muted?: string; valign?: 'top' | 'middle' | 'bottom'; animate?: boolean } = {}) {
  // measured a little narrower than the box: a browser may wrap a line the estimate keeps whole, and the detail must never sit on the label
  const lh = Math.min(h, textNeed(c, 'heading', [para(label)], w * safe(c), ls) + 4)
  const dh = detail ? Math.max(0, Math.min(h - lh - 8, textNeed(c, 'caption', [para(detail)], w * 0.92, ds) + 4)) : 0
  const used = lh + (detail ? 8 + dh : 0)
  const top = y + (o.valign === 'middle' ? (h - used) / 2 : o.valign === 'bottom' ? h - used : 0)
  text(c, 'heading', [para(label)], x, top, w, lh, ls, { align: o.align ?? 'left', min: 18, ...(o.color ? { color: o.color } : {}), animate: o.animate === false ? false : 'body' })
  if (detail && dh > 0) text(c, 'caption', [para(detail)], x, top + lh + 8, w, dh, ds, { align: o.align ?? 'left', min: 16, color: o.muted ?? 'textSecondary', animate: false })
}

// ═══════════════════════════ TITLE + BULLETS ═══════════════════════════
// A deck has several of these in a row: `c.variant` mirrors or re-weights each composition so neighbours differ.

/** The first point set large as the lead statement under a numeral; the other points as a ruled list in the other column (the columns swap on alternate slides). */
function tbLead(c: Ctx, s: C<'title-body'>) {
  const y = header(c, s.title)
  const avail = c.bottom - y
  const [lead, ...rest] = s.bullets
  if (!rest.length) {
    shape(c, strong(c), c.M, y + 8, 10, avail - 16, { radius: 5, animate: 'accent' })
    text(c, 'body', bul(lead!), c.M + 56, y, inner(c) * 0.8, avail, 40, { valign: 'middle', min: 26, weight: 600 })
    return
  }
  const flip = (c.variant ?? 0) % 2 === 1
  const gap = 80
  const lw = Math.round(inner(c) * 0.4)
  const rw = inner(c) - lw - gap
  const lx = flip ? c.M + rw + gap : c.M
  const rx = flip ? c.M : c.M + lw + gap
  // the rest: numbered rows between hairlines, as large as the room allows
  const tw = rw - 96
  const size = listSize(c, rest, tw, avail - 24, 44, 0, [30, 26, 22])
  const needs = rest.map((b) => textNeed(c, 'body', bul(b), tw, size) + 44)
  const st = stack(needs, y, avail, 0, 40)
  // the lead: its numeral, an accent rule, the statement, level with the list
  const top = st.y[0]!
  text(c, 'metric', [para('01')], lx, top, lw, 84, 72, { color: strong(c), min: 40, weight: 300 })
  shape(c, strong(c), lx, top + 96, 96, 6, { radius: 3, animate: 'accent' })
  const lsize = fitSize([36, 30, 26], (z) => textNeed(c, 'body', bul(lead!), lw, z), c.bottom - top - 130)
  text(c, 'body', bul(lead!), lx, top + 130, lw, c.bottom - top - 130, lsize, { min: 24, weight: 600 })
  shape(c, hairline(c), (flip ? c.M + rw : c.M + lw) + gap / 2 - 1, y, 2, avail)
  rest.forEach((b, i) => {
    const ry = st.y[i]!, rh = st.h[i]!
    if (i > 0) shape(c, hairline(c), rx, ry - 1, rw, 2)
    text(c, 'caption', [para(n2(i + 1))], rx, ry + 22, 80, 40, 20, { color: strong2(c), min: 16, weight: 700, animate: false })
    text(c, 'body', bul(b), rx + 96, ry + 20, tw, rh - 24, size, { min: 20, animate: i === 0 ? 'body' : false })
  })
}

/** The title on a solid panel at one side; numbered tabs of the panel's colour stick out of it, one per point, each point beside its tab (the panel swaps sides on alternate slides). */
function tbTabs(c: Ctx, s: C<'title-body'>) {
  const flip = (c.variant ?? 0) % 2 === 1
  const pw = Math.round(inner(c) * 0.34)
  const tab = 84
  const gap = 40
  const top = c.M, h = c.bottom - c.M
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  const px = flip ? c.W - c.M - pw : c.M
  shape(c, fill, px, top, pw, h, { radius: c.theme.radius, animate: 'card' })
  const tsize = fitSize([84, 72, 60], (z) => textNeed(c, 'title', [para(s.title)], pw - 96, z), (h - 96) * 0.7)
  text(c, 'title', [para(s.title)], px + 48, top + 48, pw - 96, h - 96, tsize, { color: fg, min: 28 })
  const tx = flip ? c.M : c.M + pw + tab + gap
  const tw = inner(c) - pw - tab - gap
  const n = s.bullets.length
  const size = listSize(c, s.bullets, tw, h - 48, 24, 28, [30, 26, 24, 22])
  const needs = s.bullets.map((b) => Math.max(tab, textNeed(c, 'body', bul(b), tw, size) + 24))
  const st = stack(needs, top + 24, h - 48, 28, 80)
  s.bullets.forEach((b, i) => {
    const ry = st.y[i]!, rh = st.h[i]!
    const th = Math.min(tab, rh)
    const tabX = flip ? px - tab : px + pw - 4
    const ty = ry + Math.min(4, (rh - th) / 2)
    shape(c, fill, tabX, ty, tab + 4, th, { radius: Math.min(c.theme.radius, 14), animate: false })
    text(c, 'metric', [para(String(i + 1))], flip ? tabX : tabX + 4, ty, tab, th, 36, { color: fg, align: 'center', valign: 'middle', min: 16, animate: false })
    text(c, 'body', bul(b), tx, ry + 8, tw, rh - 8, size, { min: 20, valign: n === 1 ? 'middle' : 'top', align: flip ? 'right' : 'left', animate: i === 0 ? 'body' : false })
  })
}

/** A bento grid: the first point on a large solid tile spanning the height, the others on smaller tiles in two rows beside it (mirrored on alternate slides). */
function tbBento(c: Ctx, s: C<'title-body'>) {
  const y = header(c, s.title)
  const [lead, ...rest] = s.bullets
  const flip = (c.variant ?? 0) % 2 === 1
  const gap = 28
  const avail = c.bottom - y
  const bw = rest.length ? Math.round(inner(c) * (rest.length >= 5 ? 0.3 : rest.length >= 3 ? 0.36 : 0.44)) : inner(c)
  const bx = flip ? c.W - c.M - bw : c.M
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, bx, y, bw, avail, { radius: c.theme.radius, animate: 'card' })
  text(c, 'metric', [para('01')], bx + 44, y + 36, bw - 88, 72, 60, { color: fg, min: 30, animate: false })
  const lsize = fitSize([36, 30, 26, 22], (z) => textNeed(c, 'body', bul(lead!), bw - 88, z), avail - 170)
  text(c, 'body', bul(lead!), bx + 44, y + 128, bw - 88, avail - 168, rest.length ? lsize : 40, { color: fg, min: 22, valign: rest.length ? 'top' : 'middle', weight: 600 })
  if (!rest.length) return
  const rx = flip ? c.M : c.M + bw + gap
  const rw = inner(c) - bw - gap
  const rows = rest.length === 1 ? [1] : [Math.floor(rest.length / 2), Math.ceil(rest.length / 2)]
  const rh = (avail - gap * (rows.length - 1)) / rows.length
  // one text size for every small tile: the largest at which the fullest tile fits
  const boxes: { x: number; y: number; w: number }[] = []
  rows.forEach((cols, r) => {
    const cw = (rw - gap * (cols - 1)) / cols
    for (let j = 0; j < cols; j++) boxes.push({ x: rx + j * (cw + gap), y: y + r * (rh + gap), w: cw })
  })
  const pad0 = c.style.card === 'accent-left' ? 40 : c.style.card === 'paper' ? 40 : 32
  const size = fitSize([30, 26, 22], (z) => Math.max(...rest.map((b, i) => textNeed(c, 'body', bul(b), boxes[i]!.w - 2 * pad0, z))), rh - 100)
  rest.forEach((b, i) => {
    const { x, y: ty, w: cw } = boxes[i]!
    const tone = (i % 2 ? 'accent' : 'primary') as 'primary' | 'accent'
    const pad = card(c, x, ty, cw, rh, { tone })
    text(c, 'caption', [para(n2(i + 1))], x + pad, ty + 24, cw - 2 * pad, 40, 22, { color: accentOn(c, cardBgHex(c, tone)), min: 16, weight: 700, animate: false })
    text(c, 'body', bul(b), x + pad, ty + 76, cw - 2 * pad, rh - 76 - 22, size, { color: cardText(c, tone), min: 20, animate: i === 0 ? 'body' : false })
  })
}

/** Points on solid bands that step across like a staircase, each band a shade further along the brand colours, its number at the start (rising or falling on alternate slides). */
function tbCascade(c: Ctx, s: C<'title-body'>) {
  const y = header(c, s.title)
  const n = s.bullets.length
  const flip = (c.variant ?? 0) % 2 === 1
  const step = n > 1 ? Math.min(64, Math.round(inner(c) * 0.04)) : 0
  const bw = inner(c) - step * (n - 1)
  const numW = 104
  const tw = bw - numW - 64
  const avail = c.bottom - y
  const size = listSize(c, s.bullets, tw, avail, 40, 16, [30, 26, 22])
  const needs = s.bullets.map((b) => Math.max(96, textNeed(c, 'body', bul(b), tw, size) + 40))
  const st = stack(needs, y, avail, 16, 24, 1.5)
  s.bullets.forEach((b, i) => {
    const off = (flip ? n - 1 - i : i) * step
    const x = c.M + off
    const fill = solid(stepFill(c, i, n))
    const fg = onBg(c, fill)
    const ry = st.y[i]!, rh = st.h[i]!
    shape(c, fill, x, ry, bw, rh, { radius: Math.min(c.theme.radius, 18), animate: 'card' })
    text(c, 'metric', [para(String(i + 1))], x + 28, ry, numW - 28, rh, 48, { color: fg, valign: 'middle', min: 20, animate: false })
    shape(c, mix(fill, fg, 0.4), x + numW, ry + 16, 2, rh - 32)
    text(c, 'body', bul(b), x + numW + 32, ry + 8, tw, rh - 16, size, { color: fg, valign: 'middle', min: 20, animate: false })
  })
}

/** Rounded capsules, one per point, a number disc at the start of each; one column for a few points, two for more (the discs alternate colours on alternate slides). */
function tbCapsules(c: Ctx, s: C<'title-body'>) {
  const y = header(c, s.title)
  const n = s.bullets.length
  const cols = n >= 4 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gap = 32
  const colW = cols === 1 ? Math.round(inner(c) * 0.86) : (inner(c) - gap) / 2
  const x0 = c.M + (cols === 1 ? 0 : 0)
  const D = 72
  const tw = colW - D - 24 - 64
  const fillBg = mix(k(c).primary, c.bodyBg, 0.9)
  const ink = inkOn(c, fillBg)
  const avail = c.bottom - y
  const swap = (c.variant ?? 0) % 2 === 1
  const size = Math.min(...Array.from({ length: cols }, (_, col) => listSize(c, s.bullets.slice(col * per, col * per + per), tw, avail, 44, 22, [30, 26, 22])))
  for (let col = 0; col < cols; col++) {
    const items = s.bullets.slice(col * per, col * per + per)
    const needs = items.map((b) => Math.max(D + 32, textNeed(c, 'body', bul(b), tw, size) + 44))
    const st = stack(needs, y, avail, 22, 48, 1.3)
    items.forEach((b, j) => {
      const i = col * per + j
      // one capsule column steps in from the left on alternate slides
      const x = x0 + col * (colW + gap) + (cols === 1 && swap ? inner(c) - colW : 0)
      const ry = st.y[j]!, rh = st.h[j]!
      shape(c, fillBg, x, ry, colW, rh, { radius: Math.min(rh / 2, 64), animate: 'card' })
      disc(c, x + 16, ry + (rh - D) / 2, D, (i % 2 === 0) !== swap ? k(c).primary : k(c).accent, String(i + 1), { size: 30 })
      text(c, 'body', bul(b), x + D + 44, ry + 10, tw, rh - 20, size, { color: ink, valign: 'middle', min: 20, animate: false })
    })
  }
}

/** Open columns, each under a large light numeral and a hairline: one row for up to three points, two rows for more (the first column leads, set wider, on alternate slides). */
function tbNumerals(c: Ctx, s: C<'title-body'>) {
  const y = header(c, s.title)
  const n = s.bullets.length
  const rows = n >= 4 ? 2 : 1
  const per = Math.ceil(n / rows)
  const gap = 64
  const avail = c.bottom - y
  const rowGap = 40
  const rh = (avail - rowGap * (rows - 1)) / rows
  const numH = rows === 1 ? 130 : 80
  const lead = (c.variant ?? 0) % 2 === 1 && n > 1
  const cells: { x: number; y: number; w: number; big: boolean }[] = []
  for (let r = 0; r < rows; r++) {
    const cnt = Math.min(per, n - r * per)
    const shares = Array.from({ length: cnt }, (_, j) => (lead && r === 0 && j === 0 && cnt > 1 ? 1.6 : 1))
    const unit = (inner(c) - gap * (cnt - 1)) / sum(shares)
    let x = c.M
    for (let j = 0; j < cnt; j++) { const w = unit * shares[j]!; cells.push({ x, y: y + r * (rh + rowGap), w, big: shares[j]! > 1 }); x += w + gap }
  }
  const room = rh - numH - 36
  const tallest = (z: number) => Math.max(...s.bullets.map((b, i) => textNeed(c, 'body', bul(b), cells[i]!.w, z)))
  const size = fitSize([34, 30, 26, 22], tallest, room)
  // the block sits a little down in the room when its words are short
  const lift = Math.max(0, Math.round((room - tallest(size) - 20) * (rows === 1 ? 0.4 : 0.2)))
  s.bullets.forEach((b, i) => {
    const { x, w, big } = cells[i]!
    const ty = cells[i]!.y + (cells[i]!.y > y ? 2 * lift : lift)
    text(c, 'metric', [para(n2(i))], x, ty, w, numH, rows === 1 ? 120 : 72, { color: i % 2 ? strong2(c) : strong(c), min: 36, weight: 300, valign: 'bottom' })
    shape(c, hairline(c), x, ty + numH + 14, w, 2)
    text(c, 'body', bul(b), x, ty + numH + 36, w, room - lift, big ? Math.min(36, size + 4) : size, { min: 20, weight: big ? 600 : undefined, animate: i === 0 ? 'body' : false })
  })
}

/** Two columns of points, each point after a small square in the brand colour; one of the two columns sits on a soft tint panel (left or right on alternate slides). */
function tbTwoColumn(c: Ctx, s: C<'title-body'>) {
  const y = header(c, s.title)
  const n = s.bullets.length
  const cols = n >= 2 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gap = 64
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const avail = c.bottom - y
  const tintCol = cols === 2 ? (c.variant ?? 0) % 2 : 0
  const pad = 40
  const tw = cw - 2 * pad - 44
  const cut = (col: number) => s.bullets.slice(col * per, col * per + per)
  const size = Math.min(...Array.from({ length: cols }, (_, col) => listSize(c, cut(col), tw, avail - 80, 8, 36, [34, 30, 26, 22])))
  // the columns are as tall as the fuller one needs (not the whole room), and sit a little down in it
  const colNeed = Math.max(...Array.from({ length: cols }, (_, col) => sum(cut(col).map((b) => textNeed(c, 'body', bul(b), tw, size) + 8)) + 48 * (cut(col).length - 1)))
  const blockH = Math.min(avail, Math.round(colNeed + 100))
  const top = y + Math.round((avail - blockH) * 0.3)
  for (let col = 0; col < cols; col++) {
    const x = c.M + col * (cw + gap)
    const tinted = col === tintCol
    const bg = tinted ? mix(k(c).accent, c.bodyBg, 0.88) : c.bodyBg
    if (tinted) shape(c, bg, x, top, cw, blockH, { radius: c.theme.radius, animate: 'card' })
    const items = cut(col)
    const needs = items.map((b) => textNeed(c, 'body', bul(b), tw, size) + 8)
    // every column starts at the same height (a shorter column ends sooner rather than floating down)
    const st = stack(needs, top + 40, Math.min(blockH - 80, sum(needs) + 48 * (needs.length - 1)), 36, 48)
    const lh = size * 1.4 * 1.3
    items.forEach((b, j) => {
      const ry = st.y[j]!
      const mark = accentOn(c, bg)
      shape(c, mark, x + pad, ry + lh * 0.38, 18, 18, { radius: 3, animate: false })
      text(c, 'body', bul(b), x + pad + 44, ry, tw, st.h[j]!, size, { min: 20, color: inkOn(c, bg), animate: j === 0 ? 'body' : false })
    })
  }
}

// ═══════════════════════════ AGENDA ═══════════════════════════

/** The title in a solid hub in the middle of the slide; the items in two columns either side of it, each with a number bubble joined to the hub by a spoke. */
function agHub(c: Ctx, s: C<'agenda'>) {
  const n = s.items.length
  const top = c.M, H0 = c.bottom - c.M
  const D = Math.round(Math.min(inner(c) * 0.3, H0 * 0.62, 460))
  const cx = c.W / 2, cy = top + H0 / 2
  const b = 64, gap = 56
  const colW = (inner(c) - D - 2 * gap) / 2
  const tw = colW - b - 28
  const left = Math.ceil(n / 2)
  const sides = [s.items.slice(0, left), s.items.slice(left)]
  const per = left
  const rowH = H0 / per
  const [ls, ds] = ldSize(c, s.items, tw, rowH - 16)
  const spoke = hairline(c)
  const spots = sides.flatMap((items, side) => items.map((it, j) => {
    const yc = top + rowH * (j + 0.5) + (side === 1 && items.length < per ? rowH / 2 : 0)
    const bx = side === 0 ? c.M + colW - b : c.W - c.M - colW
    return { it, side, yc, bx }
  }))
  for (const p of spots) seg(c, p.bx + b / 2, p.yc, cx, cy, spoke, 3)
  const fill = solid(k(c).primary)
  shape(c, 'none', cx - D / 2 - 18, cy - D / 2 - 18, D + 36, D + 36, { shape: 'ellipse', stroke: mix(fill, c.bodyBg, 0.5), strokeWidth: 3, decorative: true })
  shape(c, fill, cx - D / 2, cy - D / 2, D, D, { shape: 'ellipse', animate: 'card' })
  const iw = D * 0.7
  const ts = fitSize([60, 52, 44, 38, 32], (z) => (wordFits(c, 'title', s.title, iw, z) ? textNeed(c, 'title', [para(s.title)], iw, z) : Infinity), iw)
  text(c, 'title', [para(s.title)], cx - iw / 2, cy - iw / 2, iw, iw, ts, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 24 })
  spots.forEach((p, i) => {
    disc(c, p.bx, p.yc - b / 2, b, i % 2 ? k(c).accent : k(c).primary, String(i + 1), { size: 28 })
    const tx = p.side === 0 ? c.M : p.bx + b + 28
    labelDetail(c, p.it.label, p.it.detail, tx, p.yc - (rowH - 16) / 2, tw, rowH - 16, ls, ds, { align: p.side === 0 ? 'right' : 'left', valign: 'middle' })
  })
}

/** One solid band per item across the slide, each a shade further along the brand colours: the number large at the start, the item, its detail at the right. */
function agBands(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const n = s.items.length
  const avail = c.bottom - y
  const gap = 8
  const bh = Math.min(150, (avail - gap * (n - 1)) / n)
  const top = y + Math.round((avail - (bh * n + gap * (n - 1))) * 0.3)
  const anyDetail = s.items.some((it) => it.detail)
  const numW = Math.min(150, bh * 1.6)
  const lw = anyDetail ? Math.round((inner(c) - numW) * 0.46) : inner(c) - numW - 48
  const dw = inner(c) - numW - lw - 72
  const ls = fitSize([30, 26, 22, 20], (z) => Math.max(...s.items.map((it) => textNeed(c, 'heading', [para(it.label)], lw, z))), bh - 16)
  const ds = fitSize([22, 20, 18, 16], (z) => Math.max(...s.items.map((it) => (it.detail ? textNeed(c, 'caption', [para(it.detail)], dw, z) : 0))), bh - 16)
  s.items.forEach((it, i) => {
    const ry = top + i * (bh + gap)
    const fill = solid(stepFill(c, i, n))
    const fg = onBg(c, fill)
    shape(c, fill, c.M, ry, inner(c), bh, { radius: Math.min(c.theme.radius, 14), animate: 'card' })
    text(c, 'metric', [para(n2(i))], c.M + 28, ry, numW - 28, bh, Math.round(Math.min(60, bh * 0.56)), { color: fg, valign: 'middle', min: 20, animate: false, weight: 800 })
    text(c, 'heading', [para(it.label)], c.M + numW, ry + 6, lw, bh - 12, ls, { color: fg, valign: 'middle', min: 18, animate: false })
    if (it.detail) {
      shape(c, mix(fill, fg, 0.35), c.M + numW + lw + 34, ry + 16, 2, bh - 32)
      text(c, 'caption', [para(it.detail)], c.M + numW + lw + 64, ry + 6, dw - 24, bh - 12, ds, { color: fg, valign: 'middle', min: 16, animate: false })
    }
  })
}

/** A contents page: each item, a hairline leader running to its number at the right, the detail under the item; two columns for a long agenda. */
function agLeaders(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const n = s.items.length
  const cols = n > 5 ? 2 : 1
  const per = Math.ceil(n / cols)
  const gap = 96
  const colW = cols === 1 ? Math.min(inner(c), Math.round(inner(c) * 0.8)) : (inner(c) - gap) / 2
  const numW = 96
  const tw = colW - numW - 64
  const avail = c.bottom - y
  const rowH = Math.min(190, avail / per)
  const [ls, ds] = ldSize(c, s.items, tw, rowH - 28, [[40, 26], ...LD])
  const top = y + Math.round((avail - rowH * per) * 0.3)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / per), row = i % per
    const x = c.M + col * (colW + gap)
    const ry = top + row * rowH
    const lsz = Math.round(ls * 1.2)
    const first = textNeed(c, 'heading', [para('Ag')], tw, ls)
    const oneLine = it.label.length * lsz * 0.56 < tw
    const estW = oneLine ? it.label.length * lsz * 0.56 : tw
    labelDetail(c, it.label, it.detail, x, ry + 8, tw, rowH - 24, ls, ds)
    const lx = x + estW + 28, rx = x + colW - numW - 16
    if (rx - lx > 40) shape(c, hairline(c), lx, ry + 8 + first * 0.72, rx - lx, 2)
    text(c, 'metric', [para(n2(i))], x + colW - numW, ry + 8, numW, first + 4, 40, { color: i % 2 ? strong2(c) : strong(c), align: 'right', min: 22, animate: false, weight: 300 })
  })
}

/** Stations on a track across the slide: a numbered stop for each item, the item and its detail under it (alternating above and below for a long agenda). */
function agStations(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const n = s.items.length
  const avail = c.bottom - y
  const alt = n > 5
  const slot = inner(c) / n
  const D = 64
  const line = alt ? Math.round(y + avail / 2) : y + 40 + D / 2
  shape(c, mix(k(c).primary, c.bodyBg, 0.55), c.M, line - 4, inner(c), 8, { radius: 4, animate: 'accent' })
  const bw = alt ? Math.min(2 * slot - 32, 520) : slot - 32
  const room = alt ? avail / 2 - D / 2 - 28 : c.bottom - (line + D / 2 + 28)
  const [ls, ds] = ldSize(c, s.items, bw, room)
  s.items.forEach((it, i) => {
    const cx = c.M + slot * (i + 0.5)
    disc(c, cx - D / 2, line - D / 2, D, i % 2 ? k(c).accent : k(c).primary, String(i + 1), { size: 28 })
    const x = Math.max(c.M, Math.min(c.W - c.M - bw, cx - bw / 2))
    const above = alt && i % 2 === 0
    const ty = above ? y : line + D / 2 + 28
    labelDetail(c, it.label, it.detail, x, ty, bw, room, ls, ds, { align: 'center', valign: above ? 'bottom' : 'top' })
  })
}

/** A spine down the middle of the slide: the items hang off it alternately left and right, each level with a ringed number on the spine. */
function agSpine(c: Ctx, s: C<'agenda'>) {
  const y = header(c, s.title)
  const n = s.items.length
  const avail = c.bottom - y
  const cx = c.W / 2
  const D = 60
  const slot = avail / n
  shape(c, hairline(c), cx - 1, y + slot / 2, 3, avail - slot)
  const side = inner(c) / 2 - D / 2 - 56
  const room = Math.min(2 * slot - 24, 300)
  const [ls, ds] = ldSize(c, s.items, side, room)
  const ring = strong(c)
  s.items.forEach((it, i) => {
    const yc = y + slot * (i + 0.5)
    const left = i % 2 === 0
    shape(c, c.bodyBg, cx - D / 2, yc - D / 2, D, D, { shape: 'ellipse', stroke: ring, strokeWidth: 3, animate: 'card' })
    text(c, 'metric', [para(String(i + 1))], cx - D / 2, yc - D / 2, D, D, 26, { color: ring, align: 'center', valign: 'middle', min: 14, animate: false })
    // the item's first line sits level with its number
    const line = textNeed(c, 'heading', [para('Ag')], side, ls)
    const need = Math.min(room, ldNeed(c, it.label, it.detail, side, ls, ds) + 12)
    const top = Math.max(y, Math.min(c.bottom - need, yc - line / 2))
    const x = left ? c.M : cx + D / 2 + 56
    labelDetail(c, it.label, it.detail, x, top, side, need, ls, ds, { align: left ? 'right' : 'left' })
  })
}

// ═══════════════════════════ PILLARS ═══════════════════════════

/** the pillars' intro under the title, in the secondary colour; returns where the pillars start */
function intro(c: Ctx, s: C<'pillars'>, y: number, x = c.M, w = inner(c)): number {
  if (!s.intro) return y
  const h = Math.min(150, textNeed(c, 'body', [para(s.intro)], w * 0.94, 22) + 8)
  text(c, 'body', [para(s.intro)], x, y - 6, w, h, 22, { color: 'textSecondary', min: 18 })
  return y + h + 28
}
/** sizes (heading, detail) at which every pillar fits a box `w` wide and `h` high */
const pillarSize = (c: Ctx, s: C<'pillars'>, w: number, h: number, sizes = LD) => ldSize(c, s.pillars.map((p) => ({ label: p.heading, detail: p.detail })), w, h, sizes)

/** Tall arched windows drawn in a hairline, side by side: a light numeral in the dome, the pillar's name and words under it, centred. */
function plArches(c: Ctx, s: C<'pillars'>) {
  const y = intro(c, s, header(c, s.title))
  const n = s.pillars.length
  const gap = 40
  const slot = (inner(c) - gap * (n - 1)) / n
  const h = c.bottom - y
  // an arch is clearly taller than it is wide
  const cw = Math.min(slot, Math.max(h * 0.66, slot * 0.8))
  const inset = Math.round(cw * 0.12)
  const numTop = Math.round(Math.min(cw * 0.18, 72))
  const numH = 96
  const bodyTop = numTop + numH + 28
  const room = h - bodyTop - cw * 0.2
  const [ls, ds] = pillarSize(c, s, cw - 2 * inset, room, BIG)
  const need = Math.max(...s.pillars.map((p) => ldNeed(c, p.heading, p.detail, cw - 2 * inset, ls, ds)))
  const line = mix(k(c).textSecondary, c.bodyBg, 0.45)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (slot + gap) + (slot - cw) / 2
    shape(c, 'none', x, y, cw, h, { radius: cw / 2, stroke: line, strokeWidth: 3, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x, y + numTop, cw, numH, 80, { color: i % 2 ? strong2(c) : strong(c), align: 'center', valign: 'middle', min: 36, weight: 300 })
    shape(c, strong(c), x + cw / 2 - 28, y + numTop + numH + 4, 56, 4, { radius: 2 })
    labelDetail(c, p.heading, p.detail, x + inset, y + bodyTop + Math.max(0, (room - need) * 0.25), cw - 2 * inset, Math.min(room, need + 8), ls, ds, { align: 'center' })
  })
}

/** Solid colour fields side by side with no gap between them, each a step along the brand colours: a big number, the pillar's name, its words. */
function plFields(c: Ctx, s: C<'pillars'>) {
  const y = intro(c, s, header(c, s.title))
  const n = s.pillars.length
  const cw = inner(c) / n
  const h = c.bottom - y
  const pad = 40
  const numH = Math.min(140, h * 0.3)
  const [ls, ds] = pillarSize(c, s, cw - 2 * pad, h - numH - 2 * pad - 16, BIG)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * cw
    const fill = solid(stepFill(c, i, n))
    const fg = onBg(c, fill)
    shape(c, fill, x, y, cw + (i < n - 1 ? 1 : 0), h, { radius: n > 1 && (i === 0 || i === n - 1) ? 0 : 0, animate: 'card' })
    text(c, 'metric', [para(String(i + 1))], x + pad, y + pad - 12, cw - 2 * pad, numH, Math.round(numH * 0.9), { color: fg, min: 40, weight: 900, valign: 'top' })
    labelDetail(c, p.heading, p.detail, x + pad, y + pad + numH + 8, cw - 2 * pad, h - numH - 2 * pad - 8, ls, ds, { color: fg, muted: fg })
  })
}

/** The title and intro on a soft tinted panel at the left; the pillars on cards in a grid beside it (two by two for four, a column for three). */
function plSplit(c: Ctx, s: C<'pillars'>) {
  const top = c.M, h = c.bottom - c.M
  const pw = Math.round(inner(c) * 0.32)
  const bg = mix(k(c).primary, c.bodyBg, 0.9)
  shape(c, bg, c.M, top, pw, h, { radius: c.theme.radius, animate: 'card' })
  const ink = inkOn(c, bg)
  const tw = pw - 96
  const ts = fitSize([64, 56, 48, 40], (z) => textNeed(c, 'title', [para(s.title)], tw, z), s.intro ? h * 0.45 : h * 0.8)
  const th = Math.min(h - 96, textNeed(c, 'title', [para(s.title)], tw, ts) + 8)
  text(c, 'title', [para(s.title)], c.M + 48, top + 48, tw, th, ts, { color: ink, min: 28 })
  shape(c, accentOn(c, bg), c.M + 48, top + 48 + th + 20, 72, 6, { radius: 3 })
  if (s.intro) text(c, 'body', [para(s.intro)], c.M + 48, top + 48 + th + 52, tw, h - th - 52 - 96, 22, { color: inkOn(c, bg), min: 18 })
  const n = s.pillars.length
  const gx = c.M + pw + 40, gw = inner(c) - pw - 40
  const cols = n === 4 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const gap = 28
  const cw = (gw - gap * (cols - 1)) / cols
  const ch = (h - gap * (rows - 1)) / rows
  const padX = c.style.card === 'accent-left' ? 44 : 36
  const D = 64
  const [ls, ds] = cols === 1
    ? pillarSize(c, s, cw - 2 * padX - D - 24, ch - 40)
    : pillarSize(c, s, cw - 2 * padX, ch - D - 64)
  s.pillars.forEach((p, i) => {
    const x = gx + (i % cols) * (cw + gap), ty = top + Math.floor(i / cols) * (ch + gap)
    const tone = (i % 2 ? 'accent' : 'primary') as 'primary' | 'accent'
    card(c, x, ty, cw, ch, { tone })
    const fg = cardText(c, tone), muted = cardMuted(c, tone)
    if (cols === 1) {
      disc(c, x + padX, ty + (ch - D) / 2, D, i % 2 ? k(c).accent : k(c).primary, String(i + 1), { square: true, size: 30 })
      labelDetail(c, p.heading, p.detail, x + padX + D + 24, ty + 20, cw - 2 * padX - D - 24, ch - 40, ls, ds, { color: fg, muted, valign: 'middle' })
    } else {
      disc(c, x + padX, ty + 28, D, i % 2 ? k(c).accent : k(c).primary, String(i + 1), { square: true, size: 30 })
      labelDetail(c, p.heading, p.detail, x + padX, ty + 28 + D + 20, cw - 2 * padX, ch - D - 68, ls, ds, { color: fg, muted })
    }
  })
}

/** Cards side by side, each with a round number badge sitting across its top edge; the name and words centred under it. */
function plBadged(c: Ctx, s: C<'pillars'>) {
  const y0 = intro(c, s, header(c, s.title))
  const n = s.pillars.length
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const D = Math.round(Math.min(120, cw * 0.36))
  const y = y0 + D / 2
  const avail = c.bottom - y
  const pad = 32
  const [ls, ds] = pillarSize(c, s, cw - 2 * pad, avail - D / 2 - 56, BIG)
  const need = Math.max(...s.pillars.map((p) => ldNeed(c, p.heading, p.detail, cw - 2 * pad, ls, ds)))
  const ch = Math.min(avail, Math.max(avail * 0.6, need + D / 2 + 80))
  const top = y + Math.round((avail - ch) * 0.3)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const tone = (i % 2 ? 'accent' : 'primary') as 'primary' | 'accent'
    card(c, x, top, cw, ch, { tone })
    shape(c, c.bodyBg, x + cw / 2 - D / 2 - 8, top - D / 2 - 8, D + 16, D + 16, { shape: 'ellipse' })
    disc(c, x + cw / 2 - D / 2, top - D / 2, D, stepFill(c, i, n), String(i + 1), { size: Math.round(D * 0.42) })
    labelDetail(c, p.heading, p.detail, x + pad, top + D / 2 + 32, cw - 2 * pad, ch - D / 2 - 56, ls, ds, { align: 'center', color: cardText(c, tone), muted: cardMuted(c, tone) })
  })
}

/** A glossary: one ruled row per pillar, its name set large on the left under a small numeral, its words beside it on the right. */
function plDefinitions(c: Ctx, s: C<'pillars'>) {
  const y = intro(c, s, header(c, s.title))
  const n = s.pillars.length
  const avail = c.bottom - y
  const lw = Math.round(inner(c) * 0.38)
  const gap = 64
  const dw = inner(c) - lw - gap
  const rowH = avail / n
  const hs = fitSize([40, 34, 30, 26, 22], (z) => Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], lw * 0.92, z))), rowH - 64)
  const bs = fitSize([26, 24, 22, 20, 18], (z) => Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], dw * 0.94, z))), rowH - 64)
  s.pillars.forEach((p, i) => {
    const ry = y + i * rowH
    shape(c, i === 0 ? strong(c) : hairline(c), c.M, ry, inner(c), i === 0 ? 4 : 2)
    text(c, 'caption', [para(n2(i))], c.M, ry + 16, lw, 36, 20, { color: strong(c), min: 16, weight: 700, animate: false })
    text(c, 'heading', [para(p.heading)], c.M, ry + 52, lw, rowH - 64, hs, { min: 18 })
    text(c, 'body', [para(p.detail)], c.M + lw + gap, ry + 52, dw, rowH - 60, bs, { color: 'textSecondary', min: 18, animate: false })
  })
}

// ═══════════════════════════ PROCESS / TIMELINE ═══════════════════════════
// The same compositions draw a timeline (up to six steps).

const stepItems = (s: Steps) => s.steps.map((st) => ({ label: st.label, detail: st.detail }))

/** A solid band across the slide carrying the step numbers large, divided by chevrons; each step's name and words in a column under its number. */
function stBand(c: Ctx, s: Steps) {
  const y = header(c, s.title)
  const n = s.steps.length
  const avail = c.bottom - y
  const bandH = Math.round(Math.min(170, avail * 0.26))
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, c.M, y, inner(c), bandH, { radius: Math.min(c.theme.radius, 16), animate: 'card' })
  const slot = inner(c) / n
  const pad = 28
  const cw = slot - 2 * pad
  const room = avail - bandH - 36
  const [ls, ds] = ldSize(c, stepItems(s), cw, room, BIG)
  s.steps.forEach((st, i) => {
    const x = c.M + i * slot
    text(c, 'metric', [para(n2(i))], x + pad, y, cw, bandH, Math.round(bandH * 0.56), { color: fg, valign: 'middle', min: 30, weight: 800 })
    if (i > 0) {
      const mx = x - 6, cy = y + bandH / 2, a = bandH * 0.22
      seg(c, mx - a * 0.45, cy - a, mx + a * 0.45, cy, mix(fill, fg, 0.5), 4)
      seg(c, mx - a * 0.45, cy + a, mx + a * 0.45, cy, mix(fill, fg, 0.5), 4)
    }
    labelDetail(c, st.label, st.detail, x + pad, y + bandH + 36, cw, room, ls, ds)
  })
}

/** Steps as large discs overlapping in a row like coins, each a step along the brand colours, its number and name inside; the words under each disc. */
function stCoins(c: Ctx, s: Steps) {
  const y = header(c, s.title)
  const n = s.steps.length
  const avail = c.bottom - y
  const o = 0.2
  const D = Math.round(Math.min(inner(c) / (1 + (1 - o) * (n - 1)), avail * 0.58, 440))
  // each disc shows the part the next one leaves uncovered; the row is centred
  const step = Math.round(D * (1 - o))
  const vis = step
  const x0 = c.M + Math.round((inner(c) - (D + step * (n - 1))) / 2)
  const iw = Math.min(vis, D) * 0.72
  const lsz = fitSize([30, 26, 22, 20, 18, 16], (z) => (s.steps.every((st) => wordFits(c, 'heading', st.label, iw, z)) ? Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], iw * safe(c), z))) : Infinity), D * 0.42)
  const colW = step - 20
  const below = avail - D - 28
  const ds = fitSize([24, 22, 20, 18, 16], (z) => Math.max(...s.steps.map((st) => textNeed(c, 'caption', [para(st.detail)], colW * 0.92, z))), below)
  const need = D + 28 + Math.max(...s.steps.map((st) => textNeed(c, 'caption', [para(st.detail)], colW * 0.92, ds)))
  const top = y + Math.max(0, Math.round((avail - need) * 0.35))
  s.steps.forEach((st, i) => {
    const x = x0 + i * step
    const fill = solid(stepFill(c, i, n))
    const fg = onBg(c, fill)
    shape(c, fill, x, top, D, D, { shape: 'ellipse', stroke: c.bodyBg, strokeWidth: 8, animate: 'card' })
    const vx = i < n - 1 ? x + (vis - iw) / 2 : x + (D - iw) / 2
    text(c, 'metric', [para(n2(i))], vx, top + D * 0.16, iw, D * 0.24, Math.round(D * 0.17), { color: fg, align: 'center', valign: 'bottom', min: 18, animate: false, weight: 800 })
    text(c, 'heading', [para(st.label)], vx, top + D * 0.42, iw, D * 0.42, lsz, { color: fg, align: 'center', valign: 'top', min: 16, animate: false })
    const cx = i < n - 1 ? x + vis / 2 : x + D / 2
    text(c, 'caption', [para(st.detail)], cx - colW / 2, top + D + 28, colW, c.bottom - (top + D + 28), ds, { align: 'center', color: 'textSecondary', min: 16, animate: false })
  })
}

/** A great arc bleeding off the left edge with a numbered stop on it for each step; the steps' names and words in rows to its right, each level with its stop. */
function stArc(c: Ctx, s: Steps) {
  const y = header(c, s.title)
  const n = s.steps.length
  const avail = c.bottom - y
  const R = Math.round(avail / 2)
  const reach = Math.round(Math.min(300, inner(c) * 0.17))
  const acx = c.M + reach - R, acy = y + avail / 2
  shape(c, 'none', acx - R, acy - R, 2 * R, 2 * R, { shape: 'ellipse', stroke: mix(k(c).primary, c.bodyBg, 0.45), strokeWidth: 6, decorative: true })
  const D = 64
  const rowH = avail / n
  const tx = c.M + reach + D / 2 + 64
  const tw = c.W - c.M - tx
  const [ls, ds] = ldSize(c, stepItems(s), tw, rowH - 12, BIG)
  s.steps.forEach((st, i) => {
    const cy = y + rowH * (i + 0.5)
    const dx = Math.sqrt(Math.max(0, R * R - (cy - acy) ** 2))
    const px = acx + dx
    shape(c, hairline(c), px + D / 2 + 8, cy - 1, tx - px - D / 2 - 24, 2)
    disc(c, px - D / 2, cy - D / 2, D, i % 2 ? k(c).accent : k(c).primary, String(i + 1), { size: 28 })
    labelDetail(c, st.label, st.detail, tx, cy - (rowH - 12) / 2, tw, rowH - 12, ls, ds, { valign: 'middle' })
  })
}

/** A snake: the first half of the steps on cards left to right, the rest right to left in a second row under them, arrows leading from card to card. */
function stSnake(c: Ctx, s: Steps) {
  const y = header(c, s.title)
  const n = s.steps.length
  const cols = Math.ceil(n / 2)
  const hgap = 64, vgap = 64
  const cw = (inner(c) - hgap * (cols - 1)) / cols
  const ch = (c.bottom - y - vgap) / 2
  const pad = c.style.card === 'accent-left' || c.style.card === 'paper' ? 40 : 32
  const D = 56
  const [ls, ds] = ldSize(c, stepItems(s), cw - 2 * pad, ch - D - 64)
  const arrow = strong(c)
  const pos = (i: number) => {
    const r = i < cols ? 0 : 1
    const j = r === 0 ? i : cols - 1 - (i - cols)
    return { x: c.M + j * (cw + hgap), y: y + r * (ch + vgap), r }
  }
  s.steps.forEach((st, i) => {
    const p = pos(i)
    const tone = (i % 2 ? 'accent' : 'primary') as 'primary' | 'accent'
    card(c, p.x, p.y, cw, ch, { tone })
    disc(c, p.x + pad, p.y + 24, D, stepFill(c, i, n), String(i + 1), { size: 26 })
    labelDetail(c, st.label, st.detail, p.x + pad, p.y + 24 + D + 16, cw - 2 * pad, ch - D - 64, ls, ds, { color: cardText(c, tone), muted: cardMuted(c, tone) })
    if (i < n - 1) {
      const q = pos(i + 1)
      const a = 26
      if (q.r === p.r) {
        const right = q.x > p.x
        const ax = right ? p.x + cw + (hgap - a) / 2 : q.x + cw + (hgap - a) / 2
        shape(c, arrow, ax, p.y + ch / 2 - a / 2, a, a, { shape: 'triangle', rotation: right ? 90 : -90, decorative: true })
      } else shape(c, arrow, p.x + cw / 2 - a / 2, p.y + ch + (vgap - a) / 2, a, a, { shape: 'triangle', rotation: 180, decorative: true })
    }
  })
}

/** A descent: the steps as open text stepping down from the top left to the bottom right, each under a light numeral, a hairline joining the numerals. */
function stDescent(c: Ctx, s: Steps) {
  const y = header(c, s.title)
  const n = s.steps.length
  const avail = c.bottom - y
  const rowH = avail / n
  const bw = Math.round(inner(c) * (n >= 5 ? 0.56 : 0.5))
  const dx = n > 1 ? (inner(c) - bw) / (n - 1) : 0
  const numW = 120
  const tw = bw - numW
  const [ls, ds] = ldSize(c, stepItems(s), tw, rowH - 10, BIG)
  const numH = Math.min(100, rowH * 0.8)
  const pts = s.steps.map((_, i) => ({ x: c.M + i * dx, y: y + i * rowH }))
  for (let i = 0; i < n - 1; i++) seg(c, pts[i]!.x + numW * 0.4, pts[i]!.y + numH + 6, pts[i + 1]!.x + numW * 0.4 - 6, pts[i + 1]!.y + 4, hairline(c), 2)
  s.steps.forEach((st, i) => {
    const { x, y: ry } = pts[i]!
    text(c, 'metric', [para(n2(i))], x, ry, numW - 16, numH, Math.round(numH * 0.82), { color: i % 2 ? strong2(c) : strong(c), min: 30, weight: 300, valign: 'top' })
    labelDetail(c, st.label, st.detail, x + numW, ry + 4, tw, rowH - 10, ls, ds)
  })
}

// ═══════════════════════════ ROADMAP ═══════════════════════════

type Phase = C<'roadmap'>['phases'][number]
const pts = (b: string[]) => b.map((x) => para(x, 'bullet'))
/** how tall a phase's heading with its points under it is at (heading size, points size) in a column `w` wide */
const phaseNeed = (c: Ctx, p: Phase, w: number, hs: number, bs: number) => textNeed(c, 'heading', [para(p.heading)], w * safe(c), hs) + 10 + textNeed(c, 'caption', pts(p.bullets), w * 0.92, bs)
function phaseSize(c: Ctx, phases: Phase[], w: number, h: number, sizes: [number, number][] = [[30, 22], [26, 20], [22, 18], [20, 16]]): [number, number] {
  for (const [hs, bs] of sizes) if (Math.max(...phases.map((p) => phaseNeed(c, p, w, hs, bs))) <= h) return [hs, bs]
  return sizes[sizes.length - 1]!
}
/** a phase's heading with its points under it */
function phaseBody(c: Ctx, p: Phase, x: number, y: number, w: number, h: number, hs: number, bs: number, o: { color?: string; muted?: string } = {}) {
  const hh = Math.min(h, textNeed(c, 'heading', [para(p.heading)], w * safe(c), hs) + 4)
  text(c, 'heading', [para(p.heading)], x, y, w, hh, hs, { min: 18, ...(o.color ? { color: o.color } : {}), animate: 'body' })
  text(c, 'caption', pts(p.bullets), x, y + hh + 10, w, Math.max(30, h - hh - 10), bs, { min: 16, color: o.muted ?? 'textSecondary', animate: false })
}

/** A ledger of the plan: one ruled row per phase, its label large in the brand colour at the left, the heading in the middle, the points at the right. */
function rmLedger(c: Ctx, s: C<'roadmap'>) {
  const y = header(c, s.title)
  const avail = c.bottom - y
  const lw = Math.round(inner(c) * 0.17), hw = Math.round(inner(c) * 0.28), gap = 36
  const bw = inner(c) - lw - hw - 2 * gap
  const hs = fitSize([36, 30, 26, 22, 20], (z) => Math.max(...s.phases.map((p) => textNeed(c, 'heading', [para(p.heading)], hw * safe(c), z))), avail / s.phases.length - 36)
  const bs = fitSize([26, 24, 22, 20, 18, 16], (z) => sum(s.phases.map((p) => textNeed(c, 'caption', pts(p.bullets), bw * 0.92, z) + 36)) <= avail ? 0 : Infinity, 1)
  const needs = s.phases.map((p) => Math.max(textNeed(c, 'heading', [para(p.heading)], hw * safe(c), hs), textNeed(c, 'caption', pts(p.bullets), bw * 0.92, bs), 60) + 36)
  const st = stack(needs, y, avail, 0, 0, 2)
  s.phases.forEach((p, i) => {
    const ry = st.y[i]!, rh = st.h[i]!
    shape(c, i === 0 ? strong(c) : hairline(c), c.M, ry, inner(c), i === 0 ? 4 : 2)
    text(c, 'metric', [para(p.label)], c.M, ry + 18, lw, rh - 28, 40, { color: i % 2 ? strong2(c) : strong(c), min: 20, weight: 300, animate: false })
    text(c, 'heading', [para(p.heading)], c.M + lw + gap, ry + 18, hw, rh - 28, hs, { min: 18, animate: 'body' })
    text(c, 'caption', pts(p.bullets), c.M + lw + hw + 2 * gap, ry + 20, bw, rh - 28, bs, { min: 16, color: 'textSecondary', animate: false })
  })
}

/** The phase under way first, large on a solid panel at the left; the later phases as ruled rows beside it, each under a pill with its label. */
function rmLead(c: Ctx, s: C<'roadmap'>) {
  const y = header(c, s.title)
  const avail = c.bottom - y
  const [first, ...rest] = s.phases
  const pw = Math.round(inner(c) * 0.36)
  const fill = solid(k(c).primary)
  const fg = onBg(c, fill)
  shape(c, fill, c.M, y, pw, avail, { radius: c.theme.radius, animate: 'card' })
  const px = c.M + 44, pwi = pw - 88
  text(c, 'caption', [para(first!.label)], px, y + 36, pwi, 44, 24, { color: fg, uppercase: true, tracking: 3, weight: 700, min: 16, animate: false })
  shape(c, mix(fill, fg, 0.5), px, y + 90, 64, 5, { radius: 2 })
  const [fh, fb] = phaseSize(c, [first!], pwi, avail - 150, [[40, 26], [34, 24], [30, 22], [26, 20], [22, 18], [20, 16]])
  phaseBody(c, first!, px, y + 120, pwi, avail - 150, fh, fb, { color: fg, muted: fg })
  const x2 = c.M + pw + 56, w2 = inner(c) - pw - 56
  const rowH = avail / rest.length
  const pillH = 40
  // each later phase: its label pill and heading at the left of the row, its points at the right
  const hw = Math.round(w2 * 0.36), bx = x2 + hw + 32, bw = w2 - hw - 32
  const hs = fitSize([30, 26, 22, 20], (z) => Math.max(...rest.map((p) => textNeed(c, 'heading', [para(p.heading)], hw * safe(c), z))), rowH - pillH - 32)
  const bs = fitSize([24, 22, 20, 18, 16], (z) => Math.max(...rest.map((p) => textNeed(c, 'caption', pts(p.bullets), bw * 0.92, z))), rowH - 24)
  rest.forEach((p, i) => {
    const ry = y + i * rowH
    if (i > 0) shape(c, hairline(c), x2, ry, w2, 2)
    const tone = strong(c)
    const pwid = Math.min(hw, Math.max(120, p.label.length * 17 + 56))
    shape(c, 'none', x2, ry + 14, pwid, pillH, { radius: pillH / 2, stroke: tone, strokeWidth: 3 })
    text(c, 'caption', [para(p.label)], x2 + 20, ry + 14, pwid - 40, pillH, 20, { color: tone, valign: 'middle', weight: 700, min: 14, animate: false })
    text(c, 'heading', [para(p.heading)], x2, ry + 14 + pillH + 10, hw, rowH - pillH - 32, hs, { min: 18, animate: 'body' })
    text(c, 'caption', pts(p.bullets), bx, ry + 16, bw, rowH - 24, bs, { min: 16, color: 'textSecondary', animate: false })
  })
}

/** Folder dividers: one card per phase in a row, its label on a tab whose place along the top steps to the right phase by phase; the heading and points on the card. */
function rmTabs(c: Ctx, s: C<'roadmap'>) {
  const y = header(c, s.title)
  const n = s.phases.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const tabH = 56
  const tabW = Math.min(cw - 16, Math.max(150, cw * 0.62))
  const top = y + tabH
  const avail = c.bottom - top
  const pad = c.style.card === 'accent-left' || c.style.card === 'paper' ? 40 : 30
  const [hs, bs] = phaseSize(c, s.phases, cw - 2 * pad, avail - 2 * pad, [[36, 24], [30, 22], [26, 20], [22, 18], [20, 16]])
  const need = Math.max(...s.phases.map((p) => phaseNeed(c, p, cw - 2 * pad, hs, bs)))
  const ch = Math.min(avail, Math.max(avail * 0.6, need + 2 * pad + 16))
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const tone = (i % 2 ? 'accent' : 'primary') as 'primary' | 'accent'
    const tf = solid(stepFill(c, i, n))
    const tx = x + (n > 1 ? ((cw - tabW) * i) / (n - 1) : 0)
    shape(c, tf, tx, top - tabH, tabW, tabH + 16, { radius: Math.min(14, c.theme.radius || 8), animate: false })
    text(c, 'caption', [para(p.label)], tx + 16, top - tabH, tabW - 32, tabH, 20, { color: onBg(c, tf), align: 'center', valign: 'middle', weight: 700, min: 14, animate: false })
    card(c, x, top, cw, ch, { tone })
    phaseBody(c, p, x + pad, top + pad, cw - 2 * pad, ch - 2 * pad, hs, bs, { color: cardText(c, tone), muted: cardMuted(c, tone) })
  })
}

// ═══════════════════════════ METRICS ═══════════════════════════

type Metric = C<'metrics'>['metrics'][number]
/** the figure's size: as large as `max` while the whole figure fits on one line `w` wide */
const figSize = (c: Ctx, m: Metric[], w: number, max: number, minS = 28) => {
  const longest = Math.max(...m.map((x) => x.value.length))
  return Math.max(minS, Math.min(max, Math.floor(w / (longest * 0.62))))
}
const mItems = (m: Metric[]) => m.map((x) => ({ label: x.label, detail: x.detail }))

/** A measuring rule across the slide with fine ticks: each figure stands large above its own long tick, its label and note hang below the rule. */
function mtRuler(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const avail = c.bottom - y
  const slot = inner(c) / n
  const pad = 24
  const fs = figSize(c, s.metrics, slot - 2 * pad, 140)
  const figH = Math.round(fs * 1.15)
  const below = avail - figH - 72
  const [ls, ds] = ldSize(c, mItems(s.metrics), slot - 2 * pad, below, BIG)
  const need = figH + 72 + Math.max(...s.metrics.map((m) => ldNeed(c, m.label, m.detail, slot - 2 * pad, ls, ds)))
  const top = y + Math.max(0, Math.round((avail - need) * 0.4))
  const line = top + figH + 28
  shape(c, hairline(c), c.M, line, inner(c), 3)
  const tickGap = 32
  for (let x = c.M; x <= c.W - c.M; x += tickGap) shape(c, hairline(c), x - 1, line - 12, 2, 12, { decorative: true })
  s.metrics.forEach((m, i) => {
    const x = c.M + i * slot
    shape(c, i % 2 ? strong2(c) : strong(c), x + pad, line - 36, 5, 40, { radius: 2 })
    text(c, 'metric', [para(m.value)], x + pad + 20, top, slot - 2 * pad - 20, figH, fs, { color: i % 2 ? strong2(c) : strong(c), valign: 'bottom', min: 28, weight: 300 })
    labelDetail(c, m.label, m.detail, x + pad + 20, line + 36, slot - 2 * pad - 20, c.bottom - line - 36, ls, ds)
  })
}

/** Cards in a row, each capped by a solid block carrying the figure; the label and note on the card under the cap. */
function mtCapped(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const avail = c.bottom - y
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = c.style.card === 'accent-left' || c.style.card === 'paper' ? 40 : 32
  const capH = Math.round(Math.min(220, avail * 0.36))
  const fs = figSize(c, s.metrics, cw - 2 * pad, Math.round(capH * 0.6))
  const [ls, ds] = ldSize(c, mItems(s.metrics), cw - 2 * pad, avail - capH - 2 * pad, BIG)
  const need = capH + 2 * pad + Math.max(...s.metrics.map((m) => ldNeed(c, m.label, m.detail, cw - 2 * pad, ls, ds)))
  const ch = Math.min(avail, Math.max(avail * 0.7, need + 16))
  const top = y + Math.round((avail - ch) * 0.3)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    const tone = (i % 2 ? 'accent' : 'primary') as 'primary' | 'accent'
    card(c, x, top, cw, ch, { tone })
    const fill = solid(i % 2 ? k(c).accent : k(c).primary)
    shape(c, fill, x, top, cw, capH, { radius: c.theme.radius, animate: false })
    text(c, 'metric', [para(m.value)], x + pad, top, cw - 2 * pad, capH, fs, { color: onBg(c, fill), valign: 'middle', min: 26 })
    labelDetail(c, m.label, m.detail, x + pad, top + capH + pad, cw - 2 * pad, ch - capH - 2 * pad, ls, ds, { color: cardText(c, tone), muted: cardMuted(c, tone) })
  })
}

/** Each figure inside a large solid diamond (primary and accent in turn); the label and note centred under it. */
function mtDiamonds(c: Ctx, s: C<'metrics'>) {
  const y = header(c, s.title)
  const n = s.metrics.length
  const avail = c.bottom - y
  const slot = inner(c) / n
  const D = Math.round(Math.min(slot * 0.78, avail * 0.56, 360))
  const iw = D * 0.56
  const fs = figSize(c, s.metrics, iw, Math.round(D * 0.26), 20)
  const colW = slot - 40
  const below = avail - D - 32
  const [ls, ds] = ldSize(c, mItems(s.metrics), colW, below, BIG)
  const need = D + 32 + Math.max(...s.metrics.map((m) => ldNeed(c, m.label, m.detail, colW, ls, ds)))
  const top = y + Math.max(0, Math.round((avail - need) * 0.45))
  s.metrics.forEach((m, i) => {
    const cx = c.M + slot * (i + 0.5)
    const fill = solid(i % 2 ? k(c).accent : k(c).primary)
    shape(c, fill, cx - D / 2, top, D, D, { shape: 'polygon', points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], animate: 'card' })
    text(c, 'metric', [para(m.value)], cx - iw / 2, top + D / 2 - iw / 2, iw, iw, fs, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 18, weight: 800 })
    labelDetail(c, m.label, m.detail, cx - colW / 2, top + D + 32, colW, c.bottom - (top + D + 32), ls, ds, { align: 'center' })
  })
}

/** The title in a solid hub in the middle of the slide; the figures around it, at the left and right, each joined to the hub by a spoke. */
function mtOrbit(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length
  const top = c.M, H0 = c.bottom - c.M
  const D = Math.round(Math.min(inner(c) * 0.26, H0 * 0.56, 420))
  const cx = c.W / 2, cy = top + H0 / 2
  const gap = 72
  const bw = (inner(c) - D) / 2 - gap
  const left = Math.ceil(n / 2)
  const sides = [s.metrics.slice(0, left), s.metrics.slice(left)]
  const rowH = H0 / left
  const fs = figSize(c, s.metrics, bw, Math.round(Math.min(130, rowH * 0.42)))
  const figH = Math.round(fs * 1.15)
  const [ls, ds] = ldSize(c, mItems(s.metrics), bw, rowH - figH - 24, BIG)
  const spots = sides.flatMap((ms, side) => ms.map((m, j) => {
    const off = (left - ms.length) * rowH / 2
    const ry = top + off + j * rowH
    return { m, side, ry }
  }))
  for (const p of spots) seg(c, p.side === 0 ? c.M + bw + 16 : c.W - c.M - bw - 16, p.ry + figH * 0.6, cx, cy, hairline(c), 3)
  const fill = solid(k(c).primary)
  shape(c, 'none', cx - D / 2 - 20, cy - D / 2 - 20, D + 40, D + 40, { shape: 'ellipse', stroke: mix(fill, c.bodyBg, 0.5), strokeWidth: 3, decorative: true })
  shape(c, fill, cx - D / 2, cy - D / 2, D, D, { shape: 'ellipse', animate: 'card' })
  const iw = D * 0.7
  const ts = fitSize([56, 48, 42, 36, 30], (z) => (wordFits(c, 'title', s.title, iw, z) ? textNeed(c, 'title', [para(s.title)], iw, z) : Infinity), iw)
  text(c, 'title', [para(s.title)], cx - iw / 2, cy - iw / 2, iw, iw, ts, { color: onBg(c, fill), align: 'center', valign: 'middle', min: 24 })
  spots.forEach((p, i) => {
    const x = p.side === 0 ? c.M : c.W - c.M - bw
    const al = p.side === 0 ? 'right' : 'left'
    text(c, 'metric', [para(p.m.value)], x, p.ry, bw, figH, fs, { color: i % 2 ? strong2(c) : strong(c), align: al, valign: 'bottom', min: 28 })
    labelDetail(c, p.m.label, p.m.detail, x, p.ry + figH + 12, bw, rowH - figH - 24, ls, ds, { align: al })
  })
}

// ═══════════════════════════ COMPARISON ═══════════════════════════

type Side = C<'comparison'>['left']
const sides = (s: C<'comparison'>): readonly Side[] => [s.left, s.right]
/** how tall a side's points are as a list `w` wide at a size */
const listNeed = (c: Ctx, b: string[], w: number, z: number, list = true) => textNeed(c, 'body', b.map((x) => para(x, list ? 'bullet' : undefined)), w, z)
/** how tall the taller of the two headings is at a size in a box `w` wide */
const headNeed = (c: Ctx, s: C<'comparison'>, w: number, z: number) => Math.max(...sides(s).map((sd) => textNeed(c, 'heading', [para(sd.heading)], w * safe(c), z)))
/** the height of each paired row (point i of each side side by side) at a size, each cell `w` wide */
const pairNeeds = (c: Ctx, s: C<'comparison'>, w: number, z: number, extra: number) =>
  Array.from({ length: Math.max(s.left.bullets.length, s.right.bullets.length) }, (_, i) => Math.max(...sides(s).map((sd) => (sd.bullets[i] ? textNeed(c, 'body', bul(sd.bullets[i]!), w, z) : 0))) + extra)

/** A table of paired rows: the two headings as column heads over a rule each, point i of each side on one row, every other row on a tint band across both columns. */
function cmRows(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const avail = c.bottom - y
  const gap = 56, padX = 32, padY = 20
  const cw = (inner(c) - gap) / 2
  const tw = cw - 2 * padX
  const hs = fitSize([40, 34, 30, 26], (z) => headNeed(c, s, tw, z), 130)
  const hh = headNeed(c, s, tw, hs) + 8
  const head = hh + 10 + 6 + 20
  const size = fitSize([30, 26, 22, 20], (z) => sum(pairNeeds(c, s, tw, z, 2 * padY)), avail - head)
  const st = stack(pairNeeds(c, s, tw, size, 2 * padY), y + head, avail - head, 0, 0, 1.8)
  const top = st.y[0]! - head
  const n = st.y.length
  const band = mix(k(c).primary, c.bodyBg, 0.9)
  sides(s).forEach((sd, j) => {
    const x = c.M + j * (cw + gap)
    text(c, 'heading', [para(sd.heading)], x + padX, top, tw, hh, hs, { color: j ? strong2(c) : strong(c), valign: 'bottom', min: 20, animate: false })
    shape(c, j ? strong2(c) : strong(c), x, top + hh + 10, cw, 6, { radius: 3, animate: 'accent' })
  })
  for (let i = 0; i < n; i++) {
    const ry = st.y[i]!, rh = st.h[i]!
    const tinted = i % 2 === 1
    if (tinted) shape(c, band, c.M, ry, inner(c), rh, { radius: Math.min(c.theme.radius, 14) })
    sides(s).forEach((sd, j) => {
      const b = sd.bullets[i]
      if (!b) return
      text(c, 'body', bul(b), c.M + j * (cw + gap) + padX, ry + padY, tw, rh - 2 * padY, size, { valign: 'middle', min: 20, ...(tinted ? { color: inkOn(c, band) } : {}), animate: i === 0 ? 'body' : false })
    })
  }
  shape(c, hairline(c), c.M + cw + gap / 2 - 1, st.y[0]!, 2, st.y[n - 1]! + st.h[n - 1]! - st.y[0]!)
}

/** The two headings on solid blocks of the two brand colours that meet at a slanted seam; each side's points open beneath its block. */
function cmPoster(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const avail = c.bottom - y
  const half = inner(c) / 2
  const mid = c.M + half
  const pad = 40, g = 16, d = 36
  const tw = half - d - g / 2 - 16 - pad
  const hs = fitSize([48, 42, 36, 30, 26], (z) => headNeed(c, s, tw, z), 150)
  const bh = Math.max(128, headNeed(c, s, tw, hs) + 8 + 64)
  const size = fitSize([30, 26, 22, 20], (z) => Math.max(...sides(s).map((sd) => listNeed(c, sd.bullets, tw, z))), avail - bh - 44)
  const bodyH = Math.max(...sides(s).map((sd) => listNeed(c, sd.bullets, tw, size)))
  const top = y + Math.max(0, Math.round((avail - bh - 44 - bodyH) * 0.3))
  const fills = [solid(k(c).primary), solid(k(c).accent)]
  const LW = half + d - g / 2
  shape(c, fills[0]!, c.M, top, LW, bh, { shape: 'polygon', points: [[0, 0], [1, 0], [(LW - 2 * d) / LW, 1], [0, 1]], animate: 'card' })
  const rx = mid - d + g / 2, RW = c.W - c.M - rx
  shape(c, fills[1]!, rx, top, RW, bh, { shape: 'polygon', points: [[(2 * d) / RW, 0], [1, 0], [1, 1], [0, 1]], animate: 'card' })
  const xs = [c.M + pad, mid + d + g / 2 + 16]
  sides(s).forEach((sd, j) => {
    text(c, 'heading', [para(sd.heading)], xs[j]!, top + 8, tw, bh - 16, hs, { color: onBg(c, fills[j]!), valign: 'middle', min: 20, animate: false })
    text(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), xs[j]!, top + bh + 44, tw, c.bottom - top - bh - 44, size, { min: 20, byParagraph: true })
  })
  shape(c, hairline(c), mid - 1, top + bh + 44, 2, Math.min(bodyH, c.bottom - top - bh - 44))
}

/** A spine down the middle: the headings on either side of it at the top, point i of each side mirrored across it on one row (the first side set flush to the spine). */
function cmMirror(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const avail = c.bottom - y
  const gutter = 56
  const mid = c.M + inner(c) / 2
  const tw = inner(c) / 2 - gutter
  const hs = fitSize([44, 38, 32, 28], (z) => headNeed(c, s, tw, z), 140)
  const hh = headNeed(c, s, tw, hs) + 8
  const head = hh + 16 + 4 + 32
  const gap = 28
  const n = Math.max(s.left.bullets.length, s.right.bullets.length)
  const size = fitSize([30, 26, 22, 20], (z) => sum(pairNeeds(c, s, tw, z, 0)) + gap * (n - 1), avail - head)
  const st = stack(pairNeeds(c, s, tw, size, 0), y + head, avail - head, gap, 56)
  const top = st.y[0]! - head
  shape(c, hairline(c), mid - 1, top, 2, st.y[n - 1]! + st.h[n - 1]! - top)
  sides(s).forEach((sd, j) => {
    const x = j ? mid + gutter : c.M
    const col = j ? strong2(c) : strong(c)
    text(c, 'heading', [para(sd.heading)], x, top, tw, hh, hs, { color: col, align: j ? 'left' : 'right', valign: 'bottom', min: 20, animate: false })
    shape(c, col, j ? mid + gutter : mid - gutter - 96, top + hh + 16, 96, 4, { radius: 2, animate: 'accent' })
  })
  const lh = textNeed(c, 'body', bul('A'), tw, size)
  for (let i = 0; i < n; i++) {
    const ry = st.y[i]!, rh = st.h[i]!
    shape(c, strong(c), mid - 9, ry + lh / 2 - 9, 18, 18, { shape: 'polygon', points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], decorative: true })
    sides(s).forEach((sd, j) => {
      const b = sd.bullets[i]
      if (b) text(c, 'body', bul(b), j ? mid + gutter : c.M, ry, tw, rh, size, { align: j ? 'left' : 'right', min: 20, animate: i === 0 ? 'body' : false })
    })
  }
}

/** Uneven weight: the first side small and quiet in a hairline frame on the narrow left, the second side large on a card twice as wide. */
function cmWeighted(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const avail = c.bottom - y
  const gap = 48
  const lw = Math.round(inner(c) * (wide(c) ? 0.36 : 0.4))
  const rw = inner(c) - lw - gap
  const lp = 40, rp = c.style.card === 'accent-left' ? 56 : 48
  const ltw = lw - 2 * lp, rtw = rw - 2 * rp
  const need = (w: number, sd: Side, hz: number, bz: number) => textNeed(c, 'heading', [para(sd.heading)], w * safe(c), hz) + 8 + 24 + listNeed(c, sd.bullets, w, bz)
  const room = avail - 88
  const [lh, lb] = (([[36, 28], [32, 26], [28, 22], [24, 20]] as [number, number][]).find(([a, b]) => need(ltw, s.left, a, b) <= room) ?? [24, 20])
  const [rh, rb] = (([[44, 32], [40, 30], [36, 26], [32, 24], [28, 22], [26, 20]] as [number, number][]).find(([a, b]) => need(rtw, s.right, a, b) <= room) ?? [26, 20])
  const h = Math.min(avail, Math.max(need(ltw, s.left, lh, lb) + 128, need(rtw, s.right, rh, rb) + 128, Math.round(avail * 0.62)))
  const top = y + Math.round((avail - h) * 0.35)
  shape(c, 'none', c.M, top, lw, h, { radius: c.theme.radius, stroke: hairline(c), strokeWidth: 2, animate: 'card' })
  const lhH = textNeed(c, 'heading', [para(s.left.heading)], ltw * safe(c), lh) + 8
  text(c, 'heading', [para(s.left.heading)], c.M + lp, top + 44, ltw, lhH, lh, { color: 'textSecondary', min: 20, animate: false })
  text(c, 'body', s.left.bullets.map((b) => para(b, 'bullet')), c.M + lp, top + 44 + lhH + 24, ltw, h - 88 - lhH - 24, lb, { color: 'textSecondary', min: 20, byParagraph: true })
  const rx = c.M + lw + gap
  card(c, rx, top, rw, h, { tone: 'accent' })
  const rhH = textNeed(c, 'heading', [para(s.right.heading)], rtw * safe(c), rh) + 8
  text(c, 'heading', [para(s.right.heading)], rx + rp, top + 44, rtw, rhH, rh, { color: strong2(c), min: 22, animate: false })
  text(c, 'body', s.right.bullets.map((b) => para(b, 'bullet')), rx + rp, top + 44 + rhH + 24, rtw, h - 88 - rhH - 24, rb, { color: cardText(c, 'accent'), min: 20, byParagraph: true })
}

/** Each side's heading on a solid tab of its colour; every point on a tile of its own under it, point i of each side on one row, the tiles of a row the same height. */
function cmTiles(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const avail = c.bottom - y
  const gap = 32, vg = 12, pad = 28
  const n = Math.max(s.left.bullets.length, s.right.bullets.length)
  const py = n > 4 ? 14 : 22
  const cw = (inner(c) - gap) / 2
  const tw = cw - 2 * pad
  const hs = fitSize([40, 34, 30, 26], (z) => headNeed(c, s, tw, z), 130)
  const th = headNeed(c, s, tw, hs) + 8 + 2 * py + 8
  const size = fitSize([28, 26, 22, 20], (z) => sum(pairNeeds(c, s, tw, z, 2 * py)) + vg * (n - 1), avail - th - 16)
  const st = stack(pairNeeds(c, s, tw, size, 2 * py), y + th + 16, avail - th - 16, vg, 20, 1.4)
  const top = st.y[0]! - th - 16
  const fills = [solid(k(c).primary), solid(k(c).accent)]
  sides(s).forEach((sd, j) => {
    const x = c.M + j * (cw + gap)
    const f = fills[j]!
    shape(c, f, x, top, cw, th, { radius: c.theme.radius, animate: 'card' })
    text(c, 'heading', [para(sd.heading)], x + pad, top + py, tw, th - 2 * py, hs, { color: onBg(c, f), valign: 'middle', min: 20, animate: false })
    const tile = mix(j ? k(c).accent : k(c).primary, c.bodyBg, 0.84)
    sd.bullets.forEach((b, i) => {
      shape(c, tile, x, st.y[i]!, cw, st.h[i]!, { radius: c.theme.radius, animate: i === 0 ? 'card' : undefined })
      text(c, 'body', bul(b), x + pad, st.y[i]! + py, tw, st.h[i]! - 2 * py, size, { color: inkOn(c, tile), valign: 'middle', min: 20, animate: false })
    })
  })
}

/** Two cards that overlap a little, the second raised above the first, each side's heading and points on its card (the first card's words stop short of the overlap). */
function cmOverlap(c: Ctx, s: C<'comparison'>) {
  const y = header(c, s.title)
  const avail = c.bottom - y
  const ov = Math.round(inner(c) * 0.06), rise = 44
  const cw = (inner(c) + ov) / 2
  const lx = c.M, rx = c.M + inner(c) - cw
  const pad = c.style.card === 'accent-left' ? 52 : 44
  const tws = [rx - 36 - (lx + pad), cw - 2 * pad]
  const xs = [lx + pad, rx + pad]
  const hs = fitSize([40, 34, 30, 26], (z) => Math.max(...sides(s).map((sd, j) => textNeed(c, 'heading', [para(sd.heading)], tws[j]! * safe(c), z))), 130)
  const hh = Math.max(...sides(s).map((sd, j) => textNeed(c, 'heading', [para(sd.heading)], tws[j]! * safe(c), hs))) + 8
  const room = avail - rise - 44 - hh - 20 - 40
  const size = fitSize([30, 26, 22, 20], (z) => Math.max(...sides(s).map((sd, j) => listNeed(c, sd.bullets, tws[j]!, z))), room)
  const bodyH = Math.max(...sides(s).map((sd, j) => listNeed(c, sd.bullets, tws[j]!, size)))
  const ch = Math.min(avail - rise, 44 + hh + 20 + bodyH + 48)
  const top = y + Math.round((avail - rise - ch) * 0.3)
  const tones = ['primary', 'accent'] as const
  sides(s).forEach((sd, j) => {
    const x = j ? rx : lx, cy = j ? top : top + rise
    if (j) shape(c, c.bodyBg, x, cy, cw, ch, { radius: c.theme.radius })
    card(c, x, cy, cw, ch, { tone: tones[j]! })
    text(c, 'heading', [para(sd.heading)], xs[j]!, cy + 44, tws[j]!, hh, hs, { color: j ? strong2(c) : strong(c), min: 20, animate: false })
    text(c, 'body', sd.bullets.map((b) => para(b, 'bullet')), xs[j]!, cy + 44 + hh + 20, tws[j]!, ch - 44 - hh - 20 - 40, size, { color: cardText(c, tones[j]!), min: 20, byParagraph: true })
  })
}

// ═══════════════════════════ THE SET ═══════════════════════════

/**
 * Draws a composition on a scratch copy of the slide and says whether every text box holds its words at the smallest size it may shrink to (the same measure the validator
 * uses). Content past what a composition can hold (the longest words at every field's maximum on a 4:3 slide, say) then gets the slide type's default instead of overflowing.
 */
function holds(c: Ctx, s: never, draw: (c: Ctx, s: never) => void): boolean {
  const probe: Ctx = { ...c, els: [], z: 0, order: 0, id: () => 'probe', effects: [] }
  draw(probe, s)
  return probe.els.every((e) => e.type !== 'text' || estimateTextHeight(e.paragraphs, e.fontSize, e.width, metricOptsFor(e, c.theme)) <= e.height * 1.02)
}
const v = (draw: (c: Ctx, s: never) => void, mood: PoolVariant['mood'], fits: (c: Ctx, s: never) => boolean = roomy): PoolVariant => ({ draw, fits: (c, s) => fits(c, s) && holds(c, s, draw), mood })
type D<Lt extends SlideContent['layout']> = (c: Ctx, s: C<Lt>) => void
const as = <Lt extends SlideContent['layout']>(f: D<Lt>) => f as unknown as (c: Ctx, s: never) => void

export const LISTS: PoolSet = {
  'title-body': {
    'sl-lead-point': v(as(tbLead), ['editorial']),
    'sl-panel-tabs': v(as(tbTabs), ['bold']),
    'sl-bento': v(as(tbBento), ['clean', 'bold'], (c, s: C<'title-body'>) => roomy(c) && (wide(c) || s.bullets.length <= 4 || s.bullets.every((b) => b.length <= 120))),
    'sl-cascade': v(as(tbCascade), ['bold']),
    'sl-capsules': v(as(tbCapsules), ['clean']),
    'sl-numeral-columns': v(as(tbNumerals), ['editorial']),
    'sl-two-column': v(as(tbTwoColumn), ['clean', 'editorial']),
  },
  agenda: {
    'sl-agenda-hub': v(as(agHub), ['bold']),
    'sl-agenda-bands': v(as(agBands), ['bold']),
    'sl-agenda-leaders': v(as(agLeaders), ['editorial']),
    'sl-agenda-stations': v(as(agStations), ['clean']),
    'sl-agenda-spine': v(as(agSpine), ['editorial', 'clean']),
  },
  pillars: {
    'sl-pillar-arches': v(as(plArches), ['editorial']),
    'sl-pillar-fields': v(as(plFields), ['bold']),
    'sl-pillar-split': v(as(plSplit), ['clean']),
    'sl-pillar-badged': v(as(plBadged), ['clean', 'bold']),
    'sl-pillar-glossary': v(as(plDefinitions), ['editorial']),
  },
  process: {
    'sl-step-band': v(as<'process'>(stBand), ['bold']),
    'sl-step-coins': v(as<'process'>(stCoins), ['bold']),
    'sl-step-arc': v(as<'process'>(stArc), ['clean']),
    'sl-step-snake': v(as<'process'>(stSnake), ['clean']),
    'sl-step-descent': v(as<'process'>(stDescent), ['editorial']),
  },
  roadmap: {
    'sl-road-ledger': v(as(rmLedger), ['editorial']),
    'sl-road-lead-phase': v(as(rmLead), ['bold']),
    'sl-road-tabs': v(as(rmTabs), ['clean']),
  },
  metrics: {
    'sl-metric-ruler': v(as(mtRuler), ['editorial']),
    'sl-metric-capped': v(as(mtCapped), ['clean']),
    'sl-metric-diamonds': v(as(mtDiamonds), ['bold']),
    'sl-metric-orbit': v(as(mtOrbit), ['bold', 'clean']),
  },
  comparison: {
    'sl-compare-rows': v(as(cmRows), ['clean']),
    'sl-compare-poster': v(as(cmPoster), ['bold']),
    'sl-compare-mirror': v(as(cmMirror), ['editorial']),
    'sl-compare-weighted': v(as(cmWeighted), ['clean', 'editorial']),
    'sl-compare-tiles': v(as(cmTiles), ['bold']),
    'sl-compare-overlap': v(as(cmOverlap), ['clean']),
  },
}
void wide
