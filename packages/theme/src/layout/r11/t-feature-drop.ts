import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, initialsOf, inner, mix, n2, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 11, Product (FREE DOWNLOAD, 2026-12-17): the compositions of one template, none shared with any other (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4" to "Round 7").
 *  · FEATURE DROP (light)  fdr-*  a product launch / release deck on a soft grey ground. The signature is drawn hardware: a BROWSER WINDOW (white frame, three dots and an
 *    empty address pill, or one carrying the slide's own heading) and a PHONE (dark body, white screen, notch) that hold the slide's content, and RELEASE CARDS: white
 *    ticket tiles with side notches and a dashed tear line, an index tag in lime. Violet ink and violet figures, lime only as a fill (never as text on the grey).
 *    Decorative screens hold wordless UI (bars, toggles, a button pill): no fixed words or figures anywhere.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const V = (c: Ctx) => pal(c).primary
const L = (c: Ctx) => pal(c).accent
/** the ink: a violet so deep it reads as black (made from the primary), else the design's own text colour */
function ink(c: Ctx): string {
  if (isDarkBg(c)) return pal(c).textPrimary
  const d = mix(V(c), '#000000', 0.78)
  return contrastRatio(d, c.bodyBg) >= 10 ? d : pal(c).textPrimary
}
/** a colour moved toward the ink until it reads at `need` on `on` (default: the ground) */
function deepen(c: Ctx, hex: string, need: number, on?: string): string {
  const bg = on ?? c.bodyBg
  let x = hex
  for (let i = 0; i < 16 && contrastRatio(x, bg) < need; i++) x = mix(x, ink(c), 0.12)
  return x
}
/** violet as text: the primary, deepened only when it does not read on the face it sits on */
const violet = (c: Ctx, on?: string, need = 4.5) => deepen(c, V(c), need, on ?? face(c))
/** the white face of every device and card */
const face = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.08) : '#FFFFFF')
/** quiet supporting text: readable on the ground and on the white faces */
const quiet = (c: Ctx) => deepen(c, mix(ink(c), c.bodyBg, 0.34), 4.8, c.bodyBg)
/** hairlines and frame edges */
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.85)
/** the soft drop shadow under a card (a darker rectangle offset downwards) */
const shade = (c: Ctx) => mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.25 : 0.075)
/** the grey of wordless UI bars on a screen */
const bar = (c: Ctx) => mix(ink(c), face(c), 0.88)
/** violet tint (wordless UI blocks, index squares) */
const vTint = (c: Ctx, t = 0.86) => mix(V(c), face(c), t)
/** lime as a fill that holds text, and the ink on it */
const limeFill = (c: Ctx) => solid(L(c))
const onFill = (c: Ctx, f: string) => [ink(c), '#0B0F1A', '#FFFFFF'].find((x) => contrastRatio(x, f) >= 4.5) ?? (contrastRatio('#0B0F1A', f) >= contrastRatio('#FFFFFF', f) ? '#0B0F1A' : '#FFFFFF')
/** violet as a fill that holds text (the featured plan, a number disc) */
const violetFill = (c: Ctx) => solid(V(c))
/** the parts of a subtitle written with separators ("Spring release · 12 May 2027 · Plumtree Software") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** The ground: the soft grey of the design, a faint violet glow off the top right corner and a small field of dots (locked decoration). */
function ground(c: Ctx, o: { dots?: boolean } = {}) {
  shape(c, V(c), c.W * 0.62, -c.H * 0.55, c.W * 0.62, c.H * 1.05, { shape: 'ellipse', opacity: isDarkBg(c) ? 0.08 : 0.05, decorative: true, z: -95 })
  if (o.dots === false) return
  const dot = mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.2 : 0.14)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) shape(c, dot, 22 + i * 26, c.H - 40 - j * 26, 6, 6, { shape: 'ellipse', decorative: true, z: -90 })
}

/** A card: a white face with a fine edge over a soft shadow. */
function card(c: Ctx, x: number, y: number, w: number, h: number, o: { radius?: number; fill?: string; edge?: string; edgeW?: number; animate?: boolean } = {}) {
  const r = o.radius ?? 22
  shape(c, shade(c), x, y + 10, w, h, { radius: r, decorative: true })
  return shape(c, o.fill ?? face(c), x, y, w, h, { radius: r, stroke: o.edge ?? rule(c), strokeWidth: o.edgeW ?? 2, animate: o.animate === false ? false : 'card' })
}

/** a pill that carries a short text (an index, a tag): filled through solid(), the ink chosen against that fill. Returns its width. */
function tag(c: Ctx, label: string, x: number, y: number, o: { fill?: string; size?: number; h?: number; maxW?: number; minW?: number; align?: 'left' | 'center' } = {}): number {
  const size = o.size ?? 18, h = o.h ?? Math.round(size * 2.1)
  const f = o.fill ?? limeFill(c)
  const w = Math.round(Math.min(o.maxW ?? Infinity, Math.max(o.minW ?? 0, label.length * size * 0.7 + 44)))
  shape(c, f, x, y, w, h, { radius: Math.round(h / 2), animate: 'card' })
  text(c, 'caption', [para(label)], x + 16, y, w - 32, h, size, { weight: 700, color: onFill(c, f), align: 'center', valign: 'middle', min: 14, animate: false, uppercase: false, tracking: 0 })
  return w
}

/** a tick mark (a real polygon), drawn in a filled disc */
const TICK: [number, number][] = [[0.18, 0.52], [0.3, 0.4], [0.43, 0.53], [0.72, 0.24], [0.84, 0.36], [0.43, 0.77]]
function tick(c: Ctx, x: number, y: number, d: number, o: { fill?: string; mark?: string } = {}) {
  const f = o.fill ?? limeFill(c)
  shape(c, f, x, y, d, d, { shape: 'ellipse', decorative: true })
  shape(c, o.mark ?? onFill(c, f), x, y, d, d, { shape: 'polygon', points: TICK, decorative: true })
}

/**
 * The browser window: a white frame with a top bar (three dots, an address pill that is empty or carries the slide's own words) and a hairline under the bar.
 * `muted` greys the dots (the "before" window). Returns the content area under the bar.
 */
function browser(c: Ctx, x: number, y: number, w: number, h: number, o: { address?: string; muted?: boolean; edge?: string; edgeW?: number; bar?: number; pill?: string } = {}) {
  const bh = o.bar ?? 58
  card(c, x, y, w, h, { radius: 20, ...(o.edge ? { edge: o.edge } : {}), ...(o.edgeW ? { edgeW: o.edgeW } : {}) })
  const dots = o.muted ? [bar(c), bar(c), bar(c)] : [V(c), L(c), bar(c)]
  dots.forEach((d, i) => shape(c, d, x + 26 + i * 26, y + bh / 2 - 8, 16, 16, { shape: 'ellipse', decorative: true }))
  const ax = x + 26 + 3 * 26 + 24
  const aw = Math.min(w - (ax - x) - 26, o.address ? Math.max(260, w * 0.72) : Math.max(160, w * 0.42))
  const ah = bh - 22
  const pf = o.pill ?? mix(bar(c), face(c), 0.35)
  shape(c, pf, ax, y + 11, aw, ah, { radius: ah / 2, animate: false })
  if (o.address) text(c, 'heading', [para(o.address)], ax + 22, y + 11, aw - 44, ah, 22, { weight: 700, color: onFill(c, pf), valign: 'middle', min: 18, animate: false, uppercase: false, tracking: 0 })
  else shape(c, mix(bar(c), ink(c), 0.08), ax + 18, y + 11 + ah / 2 - 4, Math.min(140, aw * 0.4), 8, { radius: 4, decorative: true })
  shape(c, rule(c), x + 2, y + bh, w - 4, 2, { animate: false })
  return { x: x + 2, y: y + bh + 2, w: w - 4, h: h - bh - 4 }
}

/** The phone: a dark rounded body, a white screen, the notch and the home bar. Returns the screen area under the notch. */
function phone(c: Ctx, x: number, y: number, w: number, h: number, o: { screen?: string } = {}) {
  const r = Math.round(w * 0.16), b = Math.max(10, Math.round(w * 0.04))
  const body = isDarkBg(c) ? mix(ink(c), c.bodyBg, 0.75) : ink(c)
  shape(c, shade(c), x + 8, y + 14, w, h, { radius: r, decorative: true })
  shape(c, body, x, y, w, h, { radius: r, animate: 'card' })
  shape(c, o.screen ?? face(c), x + b, y + b, w - 2 * b, h - 2 * b, { radius: r - b, animate: false })
  const nw = Math.round(w * 0.3)
  shape(c, body, x + (w - nw) / 2, y + b + 12, nw, 24, { radius: 12, decorative: true })
  shape(c, bar(c), x + (w - w * 0.34) / 2, y + h - b - 22, w * 0.34, 8, { radius: 4, decorative: true })
  return { x: x + b, y: y + b + 50, w: w - 2 * b, h: h - 2 * b - 50 - 34 }
}

/** Wordless app UI on a screen: a header block, rows of grey bars with avatars, a toggle, a small bar chart and a violet button pill (decoration). */
function ui(c: Ctx, x: number, y: number, w: number, h: number, o: { chart?: boolean } = {}) {
  const p = Math.round(Math.min(w, h) * 0.08)
  let cy = y + p
  shape(c, vTint(c, 0.8), x + p, cy, w - 2 * p, Math.round(h * 0.2), { radius: 14, decorative: true })
  shape(c, V(c), x + p + 18, cy + 18, Math.round((w - 2 * p) * 0.38), 12, { radius: 6, decorative: true })
  shape(c, mix(V(c), face(c), 0.55), x + p + 18, cy + 40, Math.round((w - 2 * p) * 0.56), 10, { radius: 5, decorative: true })
  cy += Math.round(h * 0.2) + p
  if (o.chart) {
    const ch = Math.round(h * 0.26), n = 6, gw = (w - 2 * p) / n
    for (let i = 0; i < n; i++) {
      const bh = Math.round(ch * (0.35 + (0.65 * i) / (n - 1)) * (i % 2 ? 0.86 : 1))
      shape(c, i === n - 1 ? L(c) : vTint(c, 0.62), x + p + i * gw + gw * 0.18, cy + ch - bh, gw * 0.64, bh, { radius: 5, decorative: true })
    }
    cy += ch + p
  }
  const rows = Math.max(1, Math.floor((y + h - cy - p - 56) / 52))
  for (let i = 0; i < Math.min(rows, 4); i++) {
    const ry = cy + i * 52
    shape(c, i === 0 ? L(c) : bar(c), x + p, ry, 30, 30, { shape: 'ellipse', decorative: true })
    shape(c, bar(c), x + p + 44, ry + 4, (w - 2 * p - 44) * [0.7, 0.5, 0.62, 0.44][i]!, 10, { radius: 5, decorative: true })
    shape(c, mix(bar(c), face(c), 0.45), x + p + 44, ry + 20, (w - 2 * p - 44) * 0.36, 8, { radius: 4, decorative: true })
  }
  // the toggle and the button
  const by = y + h - p - 40
  shape(c, V(c), x + p, by, Math.round((w - 2 * p) * 0.52), 40, { radius: 20, decorative: true })
  shape(c, L(c), x + w - p - 64, by + 4, 64, 32, { radius: 16, decorative: true })
  shape(c, face(c), x + w - p - 32, by + 8, 24, 24, { shape: 'ellipse', decorative: true })
}

/** A release card: a card with two side notches and a dashed tear line at `tear` from its top (a ticket). */
function ticket(c: Ctx, x: number, y: number, w: number, h: number, tear: number, o: { fill?: string; edge?: string; edgeW?: number } = {}) {
  card(c, x, y, w, h, { radius: 22, ...o })
  const ty = y + tear, d = 30
  shape(c, c.bodyBg, x - d / 2, ty - d / 2, d, d, { shape: 'ellipse', decorative: true })
  shape(c, c.bodyBg, x + w - d / 2, ty - d / 2, d, d, { shape: 'ellipse', decorative: true })
  const dash = o.fill ? mix(o.fill, ink(c), isDarkBg(c) ? 0.3 : 0.2) : rule(c)
  for (let dx = x + d / 2 + 10; dx < x + w - d / 2 - 22; dx += 22) shape(c, dash, dx, ty - 1, 12, 3, { decorative: true })
}

/** the drop: three release cards fanned like a fresh stack (decoration) */
function stack(c: Ctx, x: number, y: number, w: number, h: number) {
  shape(c, shade(c), x + 10, y + 24, w, h, { radius: 20, rotation: -12, decorative: true })
  shape(c, vTint(c, 0.7), x, y + 10, w, h, { radius: 20, rotation: -12, decorative: true })
  shape(c, L(c), x + w * 0.12, y, w, h, { radius: 20, rotation: -4, decorative: true })
  shape(c, face(c), x + w * 0.26, y - 6, w, h, { radius: 20, rotation: 5, stroke: rule(c), strokeWidth: 2, decorative: true })
  shape(c, V(c), x + w * 0.26 + 28, y + 22, w * 0.42, 14, { radius: 7, rotation: 5, decorative: true })
  shape(c, bar(c), x + w * 0.26 + 30, y + 50, w * 0.62, 10, { radius: 5, rotation: 5, decorative: true })
  shape(c, bar(c), x + w * 0.26 + 32, y + 72, w * 0.5, 10, { radius: 5, rotation: 5, decorative: true })
}

/** small spaced capitals (a kicker, a column name) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { uppercase: true, tracking: 2, weight: 700, min: 14, animate: false, color: o.color ?? violet(c, c.bodyBg), align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The heading of every content slide: a short lime bar and a violet dot (the release mark), an optional kicker tag with the content's words, then the title. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) { tag(c, o.kicker, x, top, { size: 16, h: 38, maxW: w }); top += 56 }
  else {
    shape(c, L(c), x, top + 4, 56, 14, { radius: 7, decorative: true })
    shape(c, V(c), x + 66, top + 4, 14, 14, { shape: 'ellipse', decorative: true })
    top += 34
  }
  const size = o.size ?? 56
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.2, textNeed(c, 'title', ps, w, size) * 1.04 + 6)))
  text(c, 'title', ps, x, top, w, h, size, { weight: 800, tracking: -1, lineHeight: 1.08, min: 40, valign: 'top', color: ink(c) })
  return top + h
}
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 24, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number; byParagraph?: boolean } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 18, { min: o.min ?? 18, animate: o.byParagraph ? undefined : false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
/** a note under a figure inside a card (role caption, as the after-edit check wants) */
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; align?: 'left' | 'center' } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { min: 16, animate: false, color: o.color ?? quiet(c), align: o.align ?? 'left', valign: 'top' })
const hair = (c: Ctx, x: number, y: number, w: number) => shape(c, rule(c), x, y, w, 2, { animate: false })
/** a title with its last word in violet */
function violetTail(c: Ctx, t: string): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ', color: ink(c) }, { text: w[w.length - 1]!, color: violet(c, c.bodyBg) }] }
}

/** a figure written in words ("₹78 Cr", "+38%", "4,800"): its value; null when there is none */
function figureOf(t: string): { v: number; text: string } | null {
  const m = t.match(/(?<![A-Za-z\d.,])([+−–-])?\s?([₹$€£])?\s?(\d+(?:,\d{2,3})*(?:\.\d+)?)(?:\s?(?:Cr|cr|lakh|L|M|K|k|bn|B|%|×|x)(?![A-Za-z]))?/)
  if (!m) return null
  const v = Number.parseFloat(m[3]!.replace(/,/g, ''))
  if (!Number.isFinite(v)) return null
  const neg = m[1] === '−' || m[1] === '–' || m[1] === '-'
  return { v: neg ? -v : v, text: m[0].trim() }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: the deck's first subtitle part in a lime tag, the name very large with its last word in violet, its line under it, the foot parts at the bottom; at the right a browser window holding the picture and a phone with wordless UI in front of it. */
function coverTitle(c: Ctx, s: Cover) {
  ground(c)
  const bx = Math.round(c.W * 0.5), by = c.M + 20, bw = c.W - c.M - bx, bh = Math.round(c.H * 0.6)
  const area = browser(c, bx, by, bw, bh)
  if (c.photo) picture(c, c.photo, area.x + 14, area.y + 14, area.w - 28, area.h - 28, { radius: 12, kb: false })
  else ui(c, area.x, area.y, area.w, area.h, { chart: true })
  const pw = 250, ph = 500, px = bx - 80, py = c.bottom - ph
  const scr = phone(c, px, py, pw, ph)
  ui(c, scr.x, scr.y, scr.w, scr.h, { chart: true })
  // a lime disc behind the window's far corner (the drop)
  shape(c, L(c), c.W - c.M - 400, by + bh - 260, 400, 400, { shape: 'ellipse', decorative: true, z: -60 })
  const x = c.M, w = px - c.M - 48
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 40 ? ps[0]! : ''
  const line = ps.length >= 2 ? ps[1]! : ps[0] ?? ''
  const foot = ps.length >= 3 ? ps.slice(2) : []
  let y = c.M + 40
  if (kicker) { tag(c, kicker, x, y, { size: 18, h: 44, maxW: w }); y += 76 }
  const tw = bx - 48 - x
  const th = Math.round(Math.min(430, Math.max(130, textNeed(c, 'title', [para(s.title)], tw, 100) * 1.04 + 8)))
  text(c, 'title', [violetTail(c, s.title)], x, y, tw, th, 100, { weight: 800, tracking: -2, lineHeight: 1.04, valign: 'top', min: 56 })
  y += th + 24
  if (line) { const lh = Math.min(170, textNeed(c, 'body', [para(line)], w, 24) + 10); body(c, [para(line)], x, y, w, lh, { size: 24, color: ink(c), weight: 500 }); y += lh }
  if (foot.length) {
    const fy = Math.max(y + 24, c.bottom - 76)
    hair(c, x, fy, Math.min(w, 120))
    text(c, 'caption', [{ runs: [{ text: foot[0]!, bold: true, color: ink(c) }, ...(foot.length > 1 ? [{ text: ` · ${foot.slice(1).join(' · ')}`, color: quiet(c) }] : [])] }], x, fy + 18, w, c.bottom - fy - 18, 20, { min: 16, valign: 'top', animate: false })
  }
}

/** Section: the section name large with its last word in violet, its line under it; at the right a browser window with the picture (or wordless UI). */
function coverSection(c: Ctx, s: Cover) {
  ground(c)
  const bx = Math.round(c.W * 0.56), bw = c.W - c.M - bx, bh = Math.round(c.H * 0.62), by = Math.round((c.H - bh) / 2)
  const area = browser(c, bx, by, bw, bh)
  if (c.photo) picture(c, c.photo, area.x + 14, area.y + 14, area.w - 28, area.h - 28, { radius: 12, kb: false })
  else ui(c, area.x, area.y, area.w, area.h, { chart: true })
  const x = c.M, w = bx - c.M - 80
  const th = Math.round(Math.min(420, Math.max(120, textNeed(c, 'title', [para(s.title)], w, 92) * 1.04 + 6)))
  const sh = s.subtitle ? Math.min(160, textNeed(c, 'body', [para(s.subtitle)], w, 20) + 10) : 0
  const y = Math.round((c.H - th - (sh ? 30 + sh : 0)) / 2)
  shape(c, L(c), x, y - 44, 56, 14, { radius: 7, decorative: true })
  shape(c, V(c), x + 66, y - 44, 14, 14, { shape: 'ellipse', decorative: true })
  text(c, 'title', [violetTail(c, s.title)], x, y, w, th, 92, { weight: 800, tracking: -2, lineHeight: 1.04, valign: 'top', min: 48 })
  if (s.subtitle) body(c, [para(s.subtitle)], x, y + th + 30, w, sh, { size: 20 })
}

/** Closing: the closing words very large, the contact parts as small release cards along the foot; at the right a phone holding the picture over a lime disc. */
function coverClosing(c: Ctx, s: Cover) {
  ground(c)
  const pw = 330, ph = 660, px = c.W - c.M - pw - 70, py = Math.round((c.H - ph) / 2)
  shape(c, L(c), px - 110, py + 70, 560, 560, { shape: 'ellipse', decorative: true, z: -60 })
  const scr = phone(c, px, py, pw, ph)
  if (c.photo) picture(c, c.photo, scr.x, scr.y - 36, scr.w, scr.h + 50, { radius: 30, kb: false })
  else ui(c, scr.x, scr.y, scr.w, scr.h, { chart: true })
  const x = c.M, w = px - 130 - c.M
  const ps = parts(s.subtitle).slice(0, 3)
  const n = ps.length
  const cardH = 150, gap = 22
  const fy = n ? c.bottom - cardH : c.bottom
  const ty = c.M + 60
  shape(c, L(c), x, ty - 30, 56, 14, { radius: 7, decorative: true })
  shape(c, V(c), x + 66, ty - 30, 14, 14, { shape: 'ellipse', decorative: true })
  text(c, 'title', [violetTail(c, s.title)], x, ty, w, fy - 50 - ty, 120, { weight: 800, tracking: -2, lineHeight: 1.02, valign: 'middle', min: 56 })
  if (!n) return
  const cw = (w - gap * (n - 1)) / n
  ps.forEach((p, i) => {
    const cx = x + i * (cw + gap)
    ticket(c, cx, fy, cw, cardH, 50)
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    tag(c, m ? m[1]! : n2(i), cx + 24, fy + 8, { size: 16, h: 36, maxW: cw - 48 })
    body(c, [para(m ? m[2]! : p)], cx + 24, fy + 62, cw - 48, cardH - 70, { size: 17, color: ink(c), weight: 600, min: 16, valign: 'middle' })
  })
}

function coverFdr(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as release notes in a browser window: one row per item with a two-digit index square (the first in lime), its name and its line, on hairlines. The heading at the left over a fanned stack of release cards. */
function agendaFdr(c: Ctx, s: C<'agenda'>) {
  ground(c)
  const lw = Math.round(inner(c) * 0.32)
  head(c, s.title, c.M, c.M + 10, lw, { size: 60, maxH: 340 })
  stack(c, c.M + 20, c.bottom - 250, 240, 170)
  const bx = c.M + Math.round(inner(c) * 0.37), bw = c.W - c.M - bx
  const area = browser(c, bx, c.M, bw, c.bottom - c.M)
  const n = s.items.length
  const pad = 36
  const top = area.y + 20, room = area.h - 40
  const rh = Math.min(124, room / n)
  const y0 = top + Math.max(0, (room - rh * n) / 2)
  s.items.forEach((it, i) => {
    const y = y0 + i * rh
    const sq = 52
    const f = i === 0 ? limeFill(c) : vTint(c, 0.84)
    shape(c, f, area.x + pad, y + (rh - sq) / 2, sq, sq, { radius: 14, animate: 'card' })
    text(c, 'caption', [para(n2(i))], area.x + pad, y + (rh - sq) / 2, sq, sq, 18, { weight: 800, align: 'center', valign: 'middle', min: 14, animate: false, color: i === 0 ? onFill(c, f) : violet(c, f) })
    const tx = area.x + pad + sq + 28, tw = area.x + area.w - pad - tx
    if (it.detail && rh >= 92) {
      sub(c, it.label, tx, y + 8, tw, rh * 0.5 - 6, { size: 28, valign: 'bottom' })
      body(c, [para(it.detail)], tx, y + rh * 0.5 + 4, tw, rh * 0.5 - 10, { size: 19, min: 16 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 28, valign: 'middle' })
    if (i < n - 1) hair(c, tx, y + rh - 1, tw)
  })
}

/** Figures on release cards in a row: the value very large in violet over a lime bar, then the tear line, the name and its note. */
function metricsFdr(c: Ctx, s: C<'metrics'>) {
  ground(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72)
  const n = s.metrics.length
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 34
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 28))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(150, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad, 21) : 0))) + 10) : 0
  const stub = 230
  const need = stub + 30 + lh + (dh ? 10 + dh + 20 : 0) + pad
  const room = c.bottom - y0 - 60
  const ch = Math.min(room, Math.max(need + 40, Math.round(room * 0.7)))
  const top = Math.round(y0 + 50 + (room - ch) * 0.5)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    ticket(c, x, top, cw, ch, stub)
    tag(c, n2(i), x + pad, top + 26, { size: 20, h: 42, fill: i === 0 ? limeFill(c) : vTint(c, 0.84) })
    text(c, 'metric', [para(m.value)], x + pad, top + 74, cw - 2 * pad, 110, 96, { weight: 800, tracking: -2, valign: 'middle', min: 40, color: violet(c) })
    shape(c, L(c), x + pad, top + 194, 64, 10, { radius: 5, decorative: true })
    sub(c, m.label, x + pad, top + stub + 30, cw - 2 * pad, lh, { size: 28 })
    if (m.detail) note(c, m.detail, x + pad, top + stub + 30 + lh + 10, cw - 2 * pad, dh + 20, { size: 21 })
  })
}

const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Wk|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** a chart figure with its unit: the chart's own, else a short unit written in brackets at the end of its title */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : u === '%' ? `${fmt(x)}%` : `${fmt(x)} ${u}`
}
/** The chart inside a browser window (the last bar in violet, the rest a violet tint); at the right a release card with the latest reading, the takeaway and the change. */
function chartFdr(c: Ctx, s: C<'chart'>) {
  ground(c)
  const range = !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : undefined
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72, { kicker: range && range.length <= 36 ? range : undefined }) + 36
  const cw = Math.round(inner(c) * 0.64)
  const area = browser(c, c.M, y0, cw, c.bottom - y0)
  const single = s.chartType === 'bar' && s.series.length === 1
  const v = s.series[0]?.values ?? []
  const second = deepen(c, mix(L(c), ink(c), 0.2), 2.4, face(c))
  let colors: string[]
  let highlight: string[] | undefined
  if (single) { colors = [vTint(c, 0.6), V(c)]; const at = Math.min(v.length, s.labels.length) - 1; highlight = at >= 0 ? [s.labels[at]!] : undefined }
  else if (isPie(s)) colors = s.labels.map((_, i) => [V(c), second, vTint(c, 0.55), mix(ink(c), face(c), 0.55), vTint(c, 0.3), mix(second, face(c), 0.4)][i % 6]!)
  else colors = s.series.map((_, i) => [V(c), second, mix(ink(c), face(c), 0.5), vTint(c, 0.5)][i % 4]!)
  const nSeries = isPie(s) ? s.labels.length : s.series.length
  c.els.push({ type: 'chart', id: c.id(), x: area.x + 30, y: area.y + 24, width: area.w - 60, height: area.h - 44, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: nSeries > 1 ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the reading card
  const px = c.M + cw + 40, pw = c.W - c.M - px, ph = c.bottom - y0
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const has = at >= 0 && v[at] !== undefined
  const stub = has ? 214 : 0
  if (has) ticket(c, px, y0, pw, ph, stub); else card(c, px, y0, pw, ph)
  const pad = 34, ix = px + pad, iw = pw - 2 * pad
  let y = y0 + 30
  if (has) {
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    tag(c, cap, ix, y, { size: 15, h: 34, maxW: iw })
    text(c, 'metric', [para(reading(s, v[at]!))], ix, y + 50, iw, 110, 80, { weight: 800, tracking: -2, valign: 'middle', min: 36, color: violet(c) })
    y = y0 + stub + 30
  }
  const st = seriesStats(s)
  const change = timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1 ? `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% · ${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : ''
  const chH = change ? 56 : 0
  body(c, [para(s.takeaway)], ix, y, iw, y0 + ph - pad - chH - y, { size: 23, color: ink(c), weight: 500, min: 17 })
  if (change) caps(c, change, ix, y0 + ph - pad - 34, iw, 34, { color: violet(c), valign: 'bottom' })
}

/** the one cell in lime: the last column of a "Total" row, else none */
function limeCell(s: C<'table'>): { row: number; column: number } | null {
  if (s.header.length < 2) return null
  const total = s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  if (total < 0) return null
  const col = s.header.length - 1
  return figureOf(s.rows[total]![col] ?? '') ? { row: total, column: col } : null
}
/** The table inside a browser window: a violet header band, white and soft-grey rows, the total in lime. */
function tableFdr(c: Ctx, s: C<'table'>) {
  ground(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.74) + 30
  const pad = 32
  const room = c.bottom - y0 - 60 - 2 * pad
  const tw = inner(c) - 2 * pad - 4
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.6 : 1.3) : 1))
  const t = fitTable(c, s.header, s.rows, tw, room, { max: 34, min: 20, weights: shares })
  const wh = Math.min(c.bottom - y0, t.h + 60 + 2 * pad)
  const wy = y0 + Math.round((c.bottom - y0 - wh) * 0.3)
  const area = browser(c, c.M, wy, inner(c), wh)
  const hf = violetFill(c)
  const hl = limeCell(s)
  c.els.push({ type: 'table', id: c.id(), x: area.x + pad, y: area.y + pad, width: tw, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onFill(c, hf), rowFill: face(c), altRowFill: mix(c.bodyBg, face(c), 0.45), textColor: ink(c), borderColor: rule(c), ...(hl ? { highlights: [{ ...hl, fill: limeFill(c) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The steps as phones in a row, a chevron between them: on each screen a violet number disc, the step's name and its line, wordless UI at the foot. */
function processFdr(c: Ctx, s: C<'process'>) {
  ground(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72) + 34
  const n = s.steps.length
  const ag = n >= 5 ? 50 : 70
  const pw = Math.min(360, (inner(c) - ag * (n - 1)) / n)
  const total = pw * n + ag * (n - 1)
  const x0 = c.M + (inner(c) - total) / 2
  const b0 = Math.max(10, Math.round(pw * 0.04)), tw0 = pw - 2 * b0 - 44
  const lneed = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], tw0, 28))) + 8)
  const dneed = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], tw0, 20)))
  const room = c.bottom - y0 - 10
  const ph = Math.round(Math.min(room, Math.max(pw * 1.5, 2 * b0 + 50 + 34 + 80 + lneed + 10 + dneed + 90)))
  const py = Math.round(y0 + (room - ph) * 0.45)
  s.steps.forEach((st, i) => {
    const x = x0 + i * (pw + ag)
    const scr = phone(c, x, py, pw, ph)
    const p = 22, tx = scr.x + p, tw = scr.w - 2 * p
    const f = i === n - 1 ? limeFill(c) : violetFill(c)
    shape(c, f, tx, scr.y + 6, 56, 56, { shape: 'ellipse', animate: 'card' })
    text(c, 'caption', [para(String(i + 1))], tx, scr.y + 6, 56, 56, 22, { weight: 800, align: 'center', valign: 'middle', min: 16, animate: false, color: onFill(c, f) })
    const lh = lneed
    sub(c, st.label, tx, scr.y + 80, tw, lh, { size: 28 })
    const dy = scr.y + 80 + lh + 10
    const dh = scr.y + scr.h - 70 - dy
    body(c, [para(st.detail)], tx, dy, tw, dh, { size: 20, min: 16 })
    // wordless UI at the foot of the screen
    shape(c, i === n - 1 ? L(c) : vTint(c, 0.78), tx, scr.y + scr.h - 48, tw * 0.6, 34, { radius: 17, decorative: true })
    shape(c, bar(c), tx + tw * 0.66, scr.y + scr.h - 40, tw * 0.34, 18, { radius: 9, decorative: true })
    if (i < n - 1) {
      const ax = x + pw + ag / 2 - 17, ay = py + ph / 2 - 22
      shape(c, V(c), ax, ay, 34, 44, { shape: 'chevron', decorative: true })
    }
  })
}

/** Two browser windows side by side: the "before" one greyed with grey dashes, the "after" one with a violet edge and lime ticks; each window's own heading in its address pill, a lime arrow disc between. */
function comparisonFdr(c: Ctx, s: C<'comparison'>) {
  ground(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72) + 34
  const gap = 110
  const w = (inner(c) - gap) / 2, h = c.bottom - y0
  const sides = [{ s: s.left, muted: true }, { s: s.right, muted: false }]
  sides.forEach(({ s: side, muted }, k) => {
    const x = c.M + k * (w + gap)
    const area = browser(c, x, y0, w, h, { address: side.heading, muted, bar: 72, ...(muted ? {} : { edge: V(c), edgeW: 3, pill: limeFill(c) }) })
    const pad = 36
    const n = side.bullets.length
    const rowH = (area.h - 2 * pad + 20) / Math.max(n, 3)
    side.bullets.forEach((b, i) => {
      const y = area.y + pad + i * rowH
      if (muted) shape(c, mix(bar(c), ink(c), 0.15), area.x + pad, y + 18, 28, 8, { radius: 4, decorative: true })
      else tick(c, area.x + pad - 2, y + 2, 34)
      body(c, [para(b)], area.x + pad + 56, y, area.w - 2 * pad - 56, rowH - 20, { size: 23, min: 17, color: muted ? quiet(c) : ink(c), weight: muted ? 400 : 500 })
    })
  })
  // the arrow between the windows
  const d = 80, ax = c.M + w + (gap - d) / 2, ay = y0 + h / 2 - d / 2
  shape(c, limeFill(c), ax, ay, d, d, { shape: 'ellipse', decorative: true })
  shape(c, onFill(c, limeFill(c)), ax + 28, ay + 22, 28, 36, { shape: 'chevron', decorative: true })
}

/** The headline features as release cards: an index tag and the feature's name above the tear line, its line below. The intro beside the heading. */
function pillarsFdr(c: Ctx, s: C<'pillars'>) {
  ground(c)
  const tw = inner(c) * (s.intro ? 0.52 : 0.72)
  const y0 = head(c, s.title, c.M, c.M + 10, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.58, c.M + 20, inner(c) * 0.42, Math.max(140, y0 - c.M - 10), { size: 20, valign: 'bottom' })
  const n = s.pillars.length
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 34
  const hh = Math.min(120, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 32))) + 8)
  const stub = 28 + 40 + 24 + hh + 26
  const dneed = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 22)))
  const room = c.bottom - Math.max(y0 + 50, c.M + 230)
  const ch = Math.round(Math.min(room, Math.max(room * 0.62, stub + 30 + dneed + 40 + pad + 40)))
  const top = Math.max(y0 + 50, c.M + 230) + Math.round((room - ch) * 0.4)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    ticket(c, x, top, cw, ch, stub)
    tag(c, n2(i), x + pad, top + 28, { size: 16, h: 40, fill: i === 0 ? limeFill(c) : violetFill(c) })
    sub(c, p.heading, x + pad, top + 28 + 40 + 24, cw - 2 * pad, hh, { size: 32 })
    body(c, [para(p.detail)], x + pad, top + stub + 30, cw - 2 * pad, ch - stub - 30 - pad - 40, { size: 22, min: 16, color: ink(c) })
    // wordless UI bars at the foot of the card
    shape(c, i === 0 ? L(c) : vTint(c, 0.8), x + pad, top + ch - pad - 14, cw * 0.3, 14, { radius: 7, decorative: true })
    shape(c, bar(c), x + pad + cw * 0.34, top + ch - pad - 14, cw * 0.18, 14, { radius: 7, decorative: true })
  })
}

/** The plans as release cards side by side: the plan's name in a tag, the price very large, its period, a tear line, the features with ticks; the featured plan on a violet card with a lime tag. The note at the foot. */
function pricingFdr(c: Ctx, s: C<'pricing'>) {
  ground(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72) + 40
  const n = s.tiers.length
  const gap = 32
  const nh = s.note ? 50 : 0
  const cw = Math.min(520, (inner(c) - gap * (n - 1)) / n)
  const x0 = c.M + (inner(c) - (cw * n + gap * (n - 1))) / 2
  const top = y0, ch = c.bottom - nh - top
  const pad = 34, stub = 230
  const featured = s.tiers.findIndex((t) => t.featured)
  s.tiers.forEach((t, i) => {
    const x = x0 + i * (cw + gap)
    const feat = i === featured
    const f = feat ? violetFill(c) : face(c)
    const inkC = feat ? onFill(c, f) : ink(c)
    const soft = feat ? mix(onFill(c, f), f, 0.18) : quiet(c)
    ticket(c, x, top, cw, ch, stub, feat ? { fill: f, edge: f } : {})
    tag(c, t.name, x + pad, top + 28, { size: 18, h: 42, maxW: cw - 2 * pad, fill: feat ? limeFill(c) : vTint(c, 0.84) })
    text(c, 'metric', [para(t.price)], x + pad, top + 80, cw - 2 * pad, 100, 92, { weight: 800, tracking: -2, valign: 'middle', min: 36, color: feat ? inkC : violet(c) })
    if (t.period) note(c, t.period, x + pad, top + 180, cw - 2 * pad, 40, { size: 18, color: soft })
    const fy = top + stub + 34
    const rowH = Math.min(86, (top + ch - pad - fy) / Math.max(3, t.features.length))
    t.features.forEach((ft, j) => {
      const y = fy + j * rowH
      tick(c, x + pad, y + 4, 32, feat ? { fill: limeFill(c) } : { fill: vTint(c, 0.8), mark: violet(c, vTint(c, 0.8), 3) })
      body(c, [para(ft)], x + pad + 50, y, cw - 2 * pad - 50, rowH - 6, { size: 20, min: 16, color: inkC })
    })
  })
  if (s.note) note(c, s.note, c.M, c.bottom - 36, inner(c), 40, { size: 18, align: 'center' })
}

/** The rollout along a track: a thick line with a marker per step (the first in violet, the others lime rings), the step's name above, its line on a card below that points up to the marker. */
function timelineFdr(c: Ctx, s: C<'timeline'>) {
  ground(c)
  const n = s.steps.length
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72)
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const labH = 100
  const pad = 30
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 2 * pad, 21))) + 2 * pad + 24
  const cardH = Math.max(280, Math.min(c.bottom - (y0 + 40 + labH + 60), need + 60))
  const ly = Math.round(Math.max(y0 + 40 + labH, c.bottom - cardH - 60 - (c.bottom - y0 - 40 - labH - 60 - cardH) * 0.6))
  shape(c, vTint(c, 0.7), c.M, ly - 5, inner(c), 10, { radius: 5, animate: 'accent' })
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const mx = x + 30
    if (i === 0) shape(c, violetFill(c), mx - 18, ly - 18, 36, 36, { shape: 'ellipse', animate: 'card' })
    else { shape(c, L(c), mx - 18, ly - 18, 36, 36, { shape: 'ellipse', animate: 'card' }); shape(c, face(c), mx - 8, ly - 8, 16, 16, { shape: 'ellipse', decorative: true }) }
    sub(c, st.label, x, ly - 30 - labH, cw, labH, { size: 28, valign: 'bottom', color: i === 0 ? violet(c, c.bodyBg) : ink(c) })
    const by = ly + 50
    card(c, x, by, cw, cardH)
    shape(c, face(c), mx - 14, by - 13, 28, 28, { rotation: 45, decorative: true })
    shape(c, i === 0 ? V(c) : L(c), x + pad, by + pad, 48, 8, { radius: 4, decorative: true })
    body(c, [para(st.detail)], x + pad, by + pad + 24, cw - 2 * pad, cardH - 2 * pad - 24, { size: 21, color: ink(c) })
  })
}

/** One figure very large in violet, what it is, the context as ticked lines; at the right a phone holding the picture (or wordless UI) over a lime disc. */
function bigNumberFdr(c: Ctx, s: C<'big-number'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  ground(c)
  const pw = 320, ph = 640, px = c.W - c.M - pw - 60, py = Math.round((c.H - ph) / 2)
  shape(c, L(c), px - 130, py + 40, 580, 580, { shape: 'ellipse', decorative: true, z: -60 })
  const scr = phone(c, px, py, pw, ph)
  if (c.photo) picture(c, c.photo, scr.x, scr.y - 36, scr.w, scr.h + 50, { radius: 30, kb: false })
  else ui(c, scr.x, scr.y, scr.w, scr.h, { chart: true })
  const x = c.M, w = px - 130 - c.M - 50
  const y0 = s.title ? head(c, s.title, x, c.M + 10, w, { size: 48 }) + 10 : c.M
  const n = s.context.length
  const rowH = 84
  const ctxH = n * rowH
  const labelH = Math.min(140, textNeed(c, 'body', [para(s.label)], w, 26) + 10)
  const vh = Math.min(260, c.bottom - ctxH - (n ? 30 : 0) - labelH - 16 - y0)
  const vy = y0 + Math.max(0, (c.bottom - ctxH - (n ? 30 : 0) - labelH - 16 - y0 - vh) * 0.5)
  text(c, 'metric', [para(s.value)], x, vy, w, vh, 220, { weight: 800, tracking: -4, valign: 'bottom', min: 80, color: violet(c, c.bodyBg), lineHeight: 1 })
  body(c, [para(s.label)], x, vy + vh + 16, w, labelH, { size: 26, color: ink(c), weight: 600 })
  if (!n) return
  const top = c.bottom - ctxH
  s.context.forEach((t, i) => {
    const y = top + i * rowH
    tick(c, x, y + (rowH - 34) / 2, 34)
    body(c, [para(t)], x + 56, y, w - 56, rowH - 8, { size: 20, color: ink(c), valign: 'middle', min: 16 })
  })
}

/** The words in a large white message bubble with a lime opening mark and a tail; the speaker under it beside a round avatar (the picture, when there is one); a ghost bubble of wordless lines behind. */
function quoteFdr(c: Ctx, s: C<'quote'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  ground(c)
  // the ghost bubble
  const gx = c.W - c.M - 520, gy = c.M - 50
  shape(c, vTint(c, 0.82), gx, gy, 520, 150, { radius: 40, decorative: true })
  shape(c, V(c), gx + 40, gy + 44, 260, 14, { radius: 7, decorative: true })
  shape(c, mix(V(c), face(c), 0.5), gx + 40, gy + 78, 380, 12, { radius: 6, decorative: true })
  shape(c, mix(V(c), face(c), 0.5), gx + 40, gy + 104, 300, 12, { radius: 6, decorative: true })
  const ah = s.attribution ? 130 : 0
  const bx = c.M, by = c.M + 110, bw = inner(c) * 0.86, bh = c.bottom - by - ah - 40
  card(c, bx, by, bw, bh, { radius: 44 })
  // the tail
  shape(c, face(c), bx + 90, by + bh - 30, 60, 60, { rotation: 45, decorative: true })
  shape(c, face(c), bx + 70, by + bh - 50, 120, 46, { decorative: true })
  const qf = limeFill(c)
  shape(c, qf, bx + 50, by - 50, 100, 100, { shape: 'ellipse', animate: 'accent' })
  text(c, 'metric', [para('“')], bx + 50, by - 42, 100, 110, 130, { weight: 800, color: onFill(c, qf), align: 'center', valign: 'middle', min: 80, animate: false, lineHeight: 1 })
  text(c, 'title', [para(s.quote)], bx + 70, by + 80, bw - 140, bh - 120, 50, { weight: 700, tracking: -1, lineHeight: 1.18, valign: 'middle', min: 30, color: ink(c) })
  if (!s.attribution) return
  const ay = c.bottom - ah + 10
  const tx = bx + 70 + 140
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  // the avatar: the speaker's initials on a violet disc
  const af = violetFill(c)
  shape(c, af, bx + 70, ay, 110, 110, { shape: 'ellipse', animate: 'card' })
  text(c, 'heading', [para(initialsOf((m ? m[1]! : s.attribution).trim()))], bx + 70, ay, 110, 110, 34, { weight: 800, align: 'center', valign: 'middle', min: 24, animate: false, uppercase: false, tracking: 0, color: onFill(c, af) })
  if (m) {
    sub(c, m[1]!.trim(), tx, ay + 8, c.W - c.M - tx, 46, { size: 26 })
    body(c, [para(m[2]!.trim())], tx, ay + 58, c.W - c.M - tx, 50, { size: 19, min: 16 })
  } else sub(c, s.attribution, tx, ay, c.W - c.M - tx, 110, { size: 26, valign: 'middle' })
}

/** The picture inside a large browser window on the left; the heading and the points with lime ticks on the right (the first point in bold ink). */
function splitFdr(c: Ctx, s: C<'split-image-text'>) {
  ground(c)
  const bw = Math.round(c.W * 0.47), bh = c.bottom - c.M + 20
  const area = browser(c, c.M - 30, c.M - 10, bw, bh)
  const ix = area.x + 14, iy = area.y + 14
  c.els.push({ type: 'image', id: c.id(), x: ix, y: iy, width: area.w - 28, height: area.h - 28, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'none', radius: 12, prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  const x = c.M - 30 + bw + 80, w = c.W - c.M - x
  const y0 = head(c, s.title, x, c.M + 10, w, { size: 52 }) + 40
  const n = s.bullets.length
  const gap = 18
  const rh = Math.min(150, (c.bottom - y0 - gap * (n - 1)) / Math.max(1, n))
  s.bullets.forEach((b, i) => {
    const y = y0 + i * (rh + gap)
    const first = i === 0
    tick(c, x, y + 2, 38, first ? {} : { fill: vTint(c, 0.82), mark: violet(c, vTint(c, 0.82), 3) })
    body(c, [para(b)], x + 62, y, w - 62, rh, { size: first ? 25 : 23, color: first ? ink(c) : quiet(c), weight: first ? 600 : 400, min: 17 })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'fdr-notes': { draw: agendaFdr, fits: wide } },
    metrics: { 'fdr-stats': { draw: metricsFdr, fits: wide } },
    chart: { 'fdr-console': { draw: chartFdr, fits: wide } },
    table: { 'fdr-sheet': { draw: tableFdr, fits: wide } },
    process: { 'fdr-screens': { draw: processFdr, fits: wide } },
    comparison: { 'fdr-versus': { draw: comparisonFdr, fits: wide } },
    pillars: { 'fdr-cards': { draw: pillarsFdr, fits: wide } },
    pricing: { 'fdr-tiers': { draw: pricingFdr, fits: wide } },
    timeline: { 'fdr-rollout': { draw: timelineFdr, fits: wide } },
    'big-number': { 'fdr-hero': { draw: bigNumberFdr, own: true, fits: wide } },
    quote: { 'fdr-review': { draw: quoteFdr, own: true, fits: wide } },
    'split-image-text': { 'fdr-window': { draw: splitFdr, fits: wide } },
  },
  covers: { 'fdr-cover': { draw: coverFdr, fits: wide } },
}
