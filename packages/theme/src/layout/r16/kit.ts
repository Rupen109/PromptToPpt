/**
 * Round 16 (Classic Corporate, 2026-12-24): what the five sober templates share. The frame of every slide (title at one place and size, its line, band or bar, the hairline above the
 * footer) is the engine's own header style (layout/header.ts: title-line, action-title, title-bar, index-band, letterhead), so slides added later and other slide sizes match it.
 * Here: a small set of plain drawing parts. Each template has a `Look` (how a block and a list are ruled) and picks its own arrangement for every slide type (drawers.ts, t-*.ts).
 *
 * The rule of the round: siblings share ONE text size (worked out from the longest of them), columns line up, and colour marks meaning only.
 */
import type { TextElement } from '@prompttoppt/validation'
import { estimateTextHeight, metricOptsFor } from '../../text-metrics'
import { contrastRatio, deepen, inner, isDarkBg, mix, pal, para, shape, solid, text, type C, type Ctx, type Para } from '../r15/kit'
export * from '../r15/kit'

export interface Look {
  /** how a block is drawn: a strong rule on top (ruled), a hairline with an accent start (hair), a form box with a shaded heading (headed), a surface with a bar at its edge (strip), a centred box (boxed) */
  panel: 'ruled' | 'hair' | 'headed' | 'strip' | 'boxed'
  /** how items are counted */
  mark: (i: number) => string
}
export interface Box { x: number; y: number; w: number; h: number }
type Role = TextElement['role']

// ─────────────── colours: every one is checked against the ground it is used on ───────────────
export const ink = (c: Ctx) => pal(c).textPrimary
/** the design's main colour as words on `on` */
export const pri = (c: Ctx, on = c.bodyBg) => deepen(pal(c).primary, 4.6, on)
/** the accent as words on `on` */
export const acc = (c: Ctx, on = c.bodyBg) => deepen(pal(c).accent, 4.6, on)
export const hair = (c: Ctx) => mix(c.bodyBg, ink(c), 0.22)
/** the shade of heading strips and index cells */
export const shade = (c: Ctx) => mix(c.bodyBg, pal(c).primary, isDarkBg(c) ? 0.2 : 0.09)
export const plate = (c: Ctx) => mix(c.bodyBg, isDarkBg(c) ? '#FFFFFF' : pal(c).primary, isDarkBg(c) ? 0.07 : 0.05)
export const quiet = (c: Ctx, on = c.bodyBg) => deepen(pal(c).textSecondary, 4.8, on, ink(c))
export const mainFill = (c: Ctx) => solid(pal(c).primary)
/** the colour words on a block of this look sit on */
export const blockBg = (c: Ctx, L: Look) => (L.panel === 'strip' ? plate(c) : c.bodyBg)

// ─────────────── text at an exact size (canvas px; 2 px = 1 pt) ───────────────
const paras = (t: string | Para): Para => (typeof t === 'string' ? [para(t)] : t)
export const listOf = (items: string[]): Para => items.map((b) => para(b, 'bullet'))
export interface TOpts { weight?: number; color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; lh?: number; animate?: 'body' | 'metric' | false; rotation?: number }
const WEIGHT: Partial<Record<Role, number>> = { heading: 700, metric: 700, title: 700, body: 400, caption: 400, subtitle: 400, quote: 400 }
const LH: Partial<Record<Role, number>> = { heading: 1.2, metric: 1.05, title: 1.12, body: 1.32, caption: 1.3, subtitle: 1.32, quote: 1.34 }
/** the height a text needs at this exact size */
export function need(c: Ctx, role: Role, t: string | Para, w: number, px: number, o: TOpts = {}): number {
  const proto = { role, weight: o.weight ?? WEIGHT[role], lineHeight: o.lh ?? LH[role], uppercase: false, letterSpacing: 0, bullet: c.style.bullet }
  return Math.ceil(estimateTextHeight(paras(t), px, w, metricOptsFor(proto as TextElement, c.theme))) + 2
}
export function put(c: Ctx, role: Role, t: string | Para, x: number, y: number, w: number, h: number, px: number, o: TOpts = {}): TextElement {
  const el = text(c, role, paras(t), Math.round(x), Math.round(y), Math.round(w), Math.max(4, Math.round(h)), px, {
    min: px, uppercase: false, tracking: 0, weight: o.weight ?? WEIGHT[role], lineHeight: o.lh ?? LH[role] ?? 1.3, color: o.color ?? ink(c), align: o.align ?? 'left', valign: o.valign ?? 'top',
    animate: o.animate ?? false, ...(o.rotation ? { rotation: o.rotation } : {}),
  })
  el.fontSize = px
  return el
}
/** the largest size (max down to min) at which every one of these texts fits its own box: siblings are set in one size */
export function oneSize(c: Ctx, role: Role, items: { t: string | Para; w: number; h: number }[], max: number, min: number, o: TOpts = {}): number {
  let px = max
  while (px > min && !items.every((i) => need(c, role, i.t, i.w, px, o) <= i.h)) px -= px > 60 ? 4 : 1
  return px
}
/** a size at which a figure stays on one line */
export function figure(c: Ctx, items: string[], width: number, max: number, min = 30): number {
  const w = width * 0.92
  let px = max
  while (px > min && !items.every((t) => need(c, 'metric', t, w, px) <= px * 1.05 + 4)) px -= 2
  return px
}
export const line = (c: Ctx, x: number, y: number, w: number, th = 2, color = hair(c)) => shape(c, color, x, y, w, th, { decorative: true })
export const vline = (c: Ctx, x: number, y: number, h: number, th = 2, color = hair(c)) => shape(c, color, x, y, th, h, { decorative: true })
export const box = (c: Ctx, x: number, y: number, w: number, h: number, stroke = hair(c), fill = 'none') => shape(c, fill, x, y, w, h, { stroke, strokeWidth: 2, animate: 'card' })

// ─────────────── a block (one column, one cell of a matrix, one plan) ───────────────
export const padOf = (L: Look) => (L.panel === 'ruled' || L.panel === 'hair' ? 0 : 26)
/** the room a block's heading takes, from its top edge to where its words start */
export const headRoom = (L: Look, headH: number) => (!headH ? padOf(L) || 20 : L.panel === 'headed' ? headH + 24 + 20 : L.panel === 'boxed' ? headH + 34 + 20 : headH + 22 + 12)
export function block(c: Ctx, L: Look, b: Box, o: { head?: string; headH?: number; headPx?: number; strong?: boolean; tone?: string } = {}): Box {
  const { x, y, w, h } = b, pad = padOf(L), hh = o.headH ?? 0, px = o.headPx ?? 28
  let color = L.panel === 'hair' ? pri(c) : ink(c), hy = y + 22, align: 'left' | 'center' = 'left'
  switch (L.panel) {
    case 'ruled': shape(c, o.strong ? pal(c).accent : pal(c).primary, x, y, w, 5, { decorative: true }); break
    case 'hair': line(c, x, y, w); shape(c, o.strong ? pal(c).primary : pal(c).accent, x, y - 2, 64, 6, { decorative: true }); break
    case 'headed': {
      const f = o.strong ? mainFill(c) : shade(c)
      box(c, x, y, w, h)
      if (hh) { shape(c, f, x, y, w, hh + 24); color = o.strong ? onFill(c, f) : ink(c); hy = y + 12 }
      break
    }
    case 'strip': shape(c, plate(c), x, y, w, h, { animate: 'card' }); shape(c, o.tone ?? (o.strong ? pal(c).accent : pal(c).primary), x, y, 8, h, { decorative: true }); break
    case 'boxed': box(c, x, y, w, h, mix(c.bodyBg, pal(c).primary, 0.45)); if (hh) line(c, x + pad, y + hh + 32, w - 2 * pad, 2, pal(c).primary); color = pri(c); hy = y + 18; align = 'center'; break
  }
  if (o.head && hh) put(c, 'heading', o.head, x + pad, hy, w - 2 * pad, hh, px, { color, valign: L.panel === 'headed' ? 'middle' : 'bottom', align })
  const top = headRoom(L, hh)
  return { x: x + pad, y: y + top, w: w - 2 * pad, h: h - top - (pad || 8) }
}
export const onFill = (c: Ctx, f: string) => (contrastRatio('#FFFFFF', f) >= 4.5 ? '#FFFFFF' : contrastRatio(ink(c), f) >= 4.5 ? ink(c) : '#0B0F1A')

/** Blocks side by side (or in rows of `cols`) with headings and words of one size each. `room` is all the space; blocks are as tall as they need, at least `fill` of it. */
export function blocks(c: Ctx, L: Look, y: number, room: number, list: { head: string; items?: string[]; words?: string; strong?: boolean; tone?: string }[], o: { cols?: number; gap?: number; max?: number; fill?: number; x?: number; w?: number } = {}): Box[] {
  const n = list.length, cols = o.cols ?? n, rows = Math.ceil(n / cols), gap = o.gap ?? (padOf(L) ? 26 : 48), x0 = o.x ?? c.M, W = o.w ?? inner(c)
  const cw = (W - gap * (cols - 1)) / cols, iw = cw - 2 * padOf(L), chMax = (room - gap * (rows - 1)) / rows
  const headPx = oneSize(c, 'heading', list.map((l) => ({ t: l.head, w: iw, h: 96 })), 38, 20)
  const headH = Math.max(...list.map((l) => need(c, 'heading', l.head, iw, headPx)))
  const t = list.map((l) => (l.items ? listOf(l.items) : (l.words ?? '')))
  const top = headRoom(L, headH), bh = chMax - top - (padOf(L) || 8)
  const px = oneSize(c, 'body', t.map((x) => ({ t: x, w: iw, h: bh })), o.max ?? 37, 16)
  const need1 = top + Math.max(...t.map((x) => need(c, 'body', x, iw, px))) + (padOf(L) || 8)
  const ch = Math.round(Math.min(chMax, Math.max(need1, chMax * (o.fill ?? 0.6))))
  return list.map((l, i) => {
    const b = { x: x0 + (i % cols) * (cw + gap), y: y + Math.floor(i / cols) * (ch + gap), w: cw, h: ch }
    const r = block(c, L, b, { head: l.head, headH, headPx, ...(l.strong ? { strong: true } : {}), ...(l.tone ? { tone: l.tone } : {}) })
    put(c, 'body', t[i]!, r.x, r.y, r.w, r.h, px, { color: l.items ? ink(c) : quiet(c, blockBg(c, L)) })
    return b
  })
}

// ─────────────── a register: numbered rows in aligned columns, the backbone of a corporate deck ───────────────
export interface Row { mark?: string | undefined; head?: string | undefined; words?: string | Para | undefined; strong?: boolean; tone?: string | undefined }
export function register(c: Ctx, L: Look, b: Box, rows: Row[], o: { headW?: number; markW?: number; max?: number; min?: number; cap?: number; top?: boolean; markPx?: number; headPxMax?: number; stackHead?: boolean } = {}): { y: number; h: number }[] {
  const n = rows.length, boxed = L.panel === 'headed' || L.panel === 'boxed', strip = L.panel === 'strip'
  const gapY = strip ? 12 : 0, padY = strip ? 14 : 16, side = strip ? 32 : boxed ? 24 : 0
  const markW = rows.some((r) => r.mark) ? (o.markW ?? 96) : 0
  const hasHead = rows.some((r) => r.head), hasWords = rows.some((r) => r.words)
  const x1 = b.x + side + markW, all = b.w - 2 * side - markW, g = 36
  const stack = !!o.stackHead && hasHead && hasWords
  const hw = !hasHead ? 0 : !hasWords || stack ? all : Math.round(all * (o.headW ?? 0.34)) - g
  const wx = stack || !hasHead ? x1 : x1 + hw + g, ww = stack || !hasHead ? all : all - hw - g
  const room = (b.h - gapY * (n - 1)) / 1
  const rowNeed = (r: Row, px: number) => {
    const a = r.head ? need(c, 'heading', r.head, hw, px) : 0, d = r.words ? need(c, 'body', r.words, ww, px) : 0
    return (stack ? a + (d ? d + 4 : 0) : Math.max(a, d)) + 2 * padY
  }
  let px = o.max ?? 34
  while (px > (o.min ?? 16) && rows.reduce((s, r) => s + rowNeed(r, px), 0) > room) px -= 1
  // rows of one height read as a table: a slightly smaller size is worth it when only one row runs to a second line
  const equal = (p: number) => Math.max(...rows.map((r) => rowNeed(r, p))) * n <= room
  for (let k = 1; k <= 4 && !equal(px) && px - k >= 20; k++) if (equal(px - k)) px -= k
  const hs = rows.map((r) => rowNeed(r, px))
  const spare = room - hs.reduce((s, h) => s + h, 0)
  if (spare < 0) hs.forEach((h, i) => { hs[i] = Math.floor((h * room) / (room - spare)) })
  else { // even rows first, then a little air, never past the cap
    const cap = o.cap ?? 136, even = Math.min(cap, Math.floor(room / n))
    if (Math.max(...hs) <= even) hs.fill(Math.max(Math.max(...hs), even))
    else { const add = Math.min(26, spare / n); hs.forEach((h, i) => { hs[i] = Math.floor(h + add) }) }
  }
  const total = hs.reduce((s, h) => s + h, 0)
  if (boxed) {
    box(c, b.x, b.y, b.w, total, L.panel === 'boxed' ? mix(c.bodyBg, pal(c).primary, 0.45) : hair(c))
    if (markW && L.panel === 'headed') shape(c, shade(c), b.x + 1, b.y + 1, markW + side - 14, total - 2)
  } else if (!strip && o.top) line(c, b.x, b.y, b.w)
  const on = strip ? plate(c) : c.bodyBg
  let y = b.y
  return rows.map((r, i) => {
    const h = hs[i]!
    if (strip) { shape(c, plate(c), b.x, y, b.w, h, { animate: 'card' }); shape(c, r.tone ?? (r.strong ? pal(c).accent : pal(c).primary), b.x, y, 8, h, { decorative: true }) }
    else if (i < n - 1) line(c, b.x, y + h - 1, b.w)
    const markBg = L.panel === 'headed' ? shade(c) : on
    if (r.mark) put(c, 'metric', r.mark, b.x + side, y, markW - 18, h, Math.min(o.markPx ?? px + 4, h - 8), { color: L.panel === 'hair' ? acc(c, markBg) : pri(c, markBg), valign: 'middle' })
    if (stack) {
      const a = need(c, 'heading', r.head ?? '', hw, px), d = r.words ? need(c, 'body', r.words, ww, px) + 4 : 0
      const t = y + Math.max(4, (h - a - d) / 2)
      put(c, 'heading', r.head ?? '', x1, t, hw, a, px)
      if (r.words) put(c, 'body', r.words, wx, t + a + 4, ww, Math.max(d - 2, y + h - t - a - 6), px, { color: quiet(c, on) })
    } else {
      if (r.head) put(c, 'heading', r.head, x1, y + 6, hw, h - 12, px, { valign: 'middle' })
      if (r.words) put(c, 'body', r.words, wx, y + 6, ww, h - 12, px, { valign: 'middle', color: hasHead ? quiet(c, on) : ink(c) })
    }
    const at = { y, h }
    y += h + gapY
    return at
  })
}

// ─────────────── status and rating words: the only place a colour is not the design's own ───────────────
const GOOD = /^(green|on track|complete|completed|done|closed|met|compliant|implemented|low|satisfactory|favourable)$/i
const WATCH = /^(amber|yellow|at risk|in progress|partly met|partially met|medium|moderate|open|needs improvement)$/i
const BAD = /^(red|delayed|overdue|off track|not met|high|critical|non-compliant|not compliant|unsatisfactory|adverse)$/i
export function statusFill(c: Ctx, t: string): string | null {
  const w = t.trim(), dark = isDarkBg(c)
  if (GOOD.test(w)) return dark ? '#2F7D51' : '#D3EADA'
  if (WATCH.test(w)) return dark ? '#E9B949' : '#FBE6B4'
  if (BAD.test(w)) return dark ? '#B23A30' : '#F5D0CB'
  return null
}
/** a column of figures is set to the right, as in any set of accounts */
const isFigure = (t: string) => /^[\s(+\-–−±~<>≤≥]*(?:[₹$€£¥]|rs\.?|inr|usd)?\s*[\d(]/i.test(t) && !/^\d{1,2}[\s-][a-z]{3}/i.test(t) && !/^q[1-4]/i.test(t) && (t.match(/[a-z]/gi)?.length ?? 0) <= 9 || /^[—–-]$/.test(t.trim())
export const figureColumns = (header: string[], rows: string[][]) => header.map((_, i) => i > 0 && rows.length > 0 && rows.filter((r) => isFigure(r[i] ?? '')).length >= rows.length * 0.7)
export const isTotal = (r: string[]) => /^(grand total|total|sub-?total|net (?:profit|income|cash|debt|surplus|assets|worth)|overall|ebitda|operating profit|profit)/i.test((r[0] ?? '').trim())
export type { C }
