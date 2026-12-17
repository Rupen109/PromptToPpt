import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, contrastRatio, fmt, inner, mix, n2, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'
import { hexToHsl, hslToHex, readableOn } from '../../color'
import { textWidth } from '../../text-metrics'

/**
 * Round 11, Marketing (the free-download templates, 2026-12-17): the compositions of one template, none shared with any other.
 *  · CAMPAIGN BURST (light)  cbu-*  a campaign plan on white, playful but professional: bold flat colour blocks with hard offset shadows (a sticker sheet), STARBURST
 *    stickers (the signature: one rides the top corner of every content slide, a big one carries the cover's figure, the chart's reading and the plan's last step), photos
 *    as tilted stickers in a white frame, oversized numbers with a marker stripe under them, and a three-colour dash under every heading. Hot pink, sunflower yellow
 *    (made from the pink, so a design's own colours carry through) and cobalt.
 * Everything is a plain PowerPoint shape (rectangles, circles, star polygons), a native chart or a native table. Every word and figure comes from the slide's own content.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Pt = [number, number]
const wide = (c: Ctx) => c.W >= c.H * 1.6
const isDarkOn = (bg: string) => contrastRatio(bg, '#FFFFFF') > contrastRatio(bg, '#000000')
const isDarkBg = (c: Ctx) => isDarkOn(c.bodyBg)

// ─────────────────────────── colours ───────────────────────────

const ink = (c: Ctx) => pal(c).textPrimary
const quiet = (c: Ctx) => pal(c).textSecondary
/** a colour pushed towards black (or white on a dark ground) until it reads at `need` on `on` */
function deepen(hex: string, need: number, on: string): string {
  const to = isDarkOn(on) ? '#FFFFFF' : '#000000'
  let x = hex
  for (let i = 0; i < 24 && contrastRatio(x, on) < need; i++) x = mix(x, to, 0.08)
  return x
}
/** the three block colours, each a fill that dark or white text reads on */
const cobalt = (c: Ctx) => solid(pal(c).primary)
const pink = (c: Ctx) => solid(pal(c).accent)
/** sunflower: the accent's hue turned 70° (hot pink → sunflower yellow), bright */
const sun = (c: Ctx) => { const [h] = hexToHsl(pal(c).accent); return solid(hslToHex((h + 70) % 360, 0.96, 0.57)) }
const FILLS = [cobalt, pink, sun] as const
const fillAt = (c: Ctx, i: number) => FILLS[i % 3]!(c)
/** the text colour on a fill: white when it reads, else the ink, else near-black */
const onFill = (c: Ctx, fill: string) => readableOn(fill, ['#FFFFFF', ink(c), '#0B0F1A'], 4.5)
/** the hard offset shadow under blocks and stickers */
const shade = (c: Ctx) => (isDarkBg(c) ? '#000000' : mix(ink(c), '#000000', 0.2))
/** a pale wash of a colour on the ground (cards, marker stripes) */
const wash = (c: Ctx, col: string, t = 0.82) => mix(col, c.bodyBg, t)
/** the pink as text (the last word of a title) */
const pinkInk = (c: Ctx, need = 3, on?: string) => deepen(pal(c).accent, need, on ?? c.bodyBg)

/** the parts of a subtitle written with separators ("Q3 2027 · $350K across five channels · Popline") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const headFont = (c: Ctx) => c.theme.fonts.heading
const bodyFont = (c: Ctx) => c.theme.fonts.body

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** a many-pointed starburst, as polygon corners in fractions of its box */
const burstPts = (n = 14, depth = 0.8): Pt[] => Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2, r = i % 2 ? 0.5 * depth : 0.5; return [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r] as Pt })
/** A starburst sticker centred on (cx, cy) with its hard shadow. A burst that carries words is a real shape (`deco: false`); one that only decorates is locked. */
function burst(c: Ctx, fill: string, cx: number, cy: number, d: number, o: { rot?: number; n?: number; depth?: number; shadow?: number; deco?: boolean } = {}) {
  const pts = burstPts(o.n ?? 14, o.depth ?? 0.82)
  const off = o.shadow ?? Math.max(6, Math.round(d * 0.035))
  if (off) shape(c, shade(c), cx - d / 2 + off, cy - d / 2 + off, d, d, { shape: 'polygon', points: pts, rotation: o.rot ?? 0, decorative: true, animate: false })
  shape(c, fill, cx - d / 2, cy - d / 2, d, d, { shape: 'polygon', points: pts, rotation: o.rot ?? 0, decorative: o.deco ?? true, animate: o.deco === false ? 'accent' : false })
}
/** a flat colour block with a hard offset shadow (the sticker-sheet look); `line` gives it an ink outline */
function block(c: Ctx, fill: string, x: number, y: number, w: number, h: number, o: { radius?: number; off?: number; line?: boolean } = {}) {
  const off = o.off ?? 10
  const r = o.radius ?? 22
  if (off) shape(c, shade(c), x + off, y + off, w, h, { radius: r, decorative: true, animate: false })
  shape(c, fill, x, y, w, h, { radius: r, animate: false, ...(o.line ? { stroke: shade(c), strokeWidth: 3 } : {}) })
}
/** a round sticker (a dot of colour, with its shadow) holding a short index or letter */
function disc(c: Ctx, fill: string, cx: number, cy: number, d: number, label?: string, o: { size?: number; off?: number } = {}) {
  const off = o.off ?? Math.max(4, Math.round(d * 0.07))
  if (off) shape(c, shade(c), cx - d / 2 + off, cy - d / 2 + off, d, d, { shape: 'ellipse', decorative: true, animate: false })
  shape(c, fill, cx - d / 2, cy - d / 2, d, d, { shape: 'ellipse', animate: false })
  if (label) text(c, 'metric', [para(label)], cx - d / 2, cy - d / 2, d, d, o.size ?? Math.round(d * 0.4), { weight: 800, align: 'center', valign: 'middle', min: 18, color: onFill(c, fill), animate: false, tracking: 0 })
}
/** an outlined circle (no fill), for the confetti */
const hoop = (c: Ctx, col: string, x: number, y: number, d: number, w = 7) => shape(c, 'none', x, y, d, d, { shape: 'ellipse', stroke: col, strokeWidth: w, decorative: true, animate: false })

/** Confetti: a few flat dots, triangles, hoops and short pills scattered in a box (deterministic; `k` turns the pattern). Locked decoration, never under words. */
function confetti(c: Ctx, x: number, y: number, w: number, h: number, k = 0, cols?: string[]) {
  const cs = cols ?? [pal(c).accent, sun(c), pal(c).primary]
  const at: [number, number, 'dot' | 'tri' | 'hoop' | 'pill', number][] = [[0.08, 0.18, 'dot', 20], [0.42, 0.06, 'tri', 30], [0.82, 0.24, 'hoop', 34], [0.22, 0.72, 'pill', 46], [0.64, 0.62, 'dot', 14], [0.94, 0.86, 'tri', 24], [0.5, 0.94, 'hoop', 24]]
  at.forEach(([fx, fy, kind, d], i) => {
    const col = cs[(i + k) % cs.length]!
    const px = x + fx * w - d / 2, py = y + fy * h - d / 2
    if (kind === 'dot') shape(c, col, px, py, d, d, { shape: 'ellipse', decorative: true, animate: false })
    else if (kind === 'tri') shape(c, col, px, py, d, d * 0.9, { shape: 'triangle', rotation: (i * 47 + k * 23) % 360, decorative: true, animate: false })
    else if (kind === 'hoop') hoop(c, col, px, py, d, 6)
    else shape(c, col, px, py + d * 0.36, d, d * 0.28, { radius: d * 0.14, rotation: -32 + k * 14, decorative: true, animate: false })
  })
}

/** The corner mark of every content slide: a sunflower burst with a pink dot and a cobalt hoop, in the top-right corner. Returns how much width it takes from the heading. */
function corner(c: Ctx): number {
  const d = 132
  const cx = c.W - c.M - d / 2 + 26, cy = c.M + 34
  burst(c, sun(c), cx, cy, d, { rot: 12 })
  shape(c, pal(c).accent, cx - d / 2 - 54, cy + 40, 30, 30, { shape: 'ellipse', decorative: true, animate: false })
  hoop(c, pal(c).primary, cx + 6, cy + d / 2 + 4, 40, 7)
  return d + 110
}
/** the three-colour dash under every heading (a pink pill, a yellow pill, a cobalt dot) */
function dash(c: Ctx, x: number, y: number) {
  shape(c, pal(c).accent, x, y, 76, 14, { radius: 7, animate: false, decorative: true })
  shape(c, sun(c), x + 88, y, 34, 14, { radius: 7, animate: false, decorative: true })
  shape(c, pal(c).primary, x + 134, y, 14, 14, { shape: 'ellipse', animate: false, decorative: true })
}

/** small spaced capitals */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number; rotation?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { color: o.color ?? quiet(c), uppercase: true, tracking: 2, weight: 700, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top', ...(o.rotation ? { rotation: o.rotation } : {}) })
/** The heading of every content slide: big, heavy and tight, the three-colour dash under it. Returns the y under the dash. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 58
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, textNeed(c, 'title', ps, w, size) * 1.06 + 6)))
  text(c, 'title', ps, x, y, w, h, size, { weight: 800, tracking: -1, lineHeight: 1.08, min: 40, valign: 'top' })
  dash(c, x, y + h + 18)
  return y + h + 32
}
/** a bold sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 24, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.color ? { color: o.color } : {}) })
/** body text (asked size × 1.4 on the type scale: 18 → 26 px) */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 18, { min: o.min ?? 18, animate: o.byParagraph ? undefined : false, color: o.color ?? ink(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
/** a small note under a figure (caption: 16 → 20 px) */
const note = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { min: 14, animate: false, color: o.color ?? quiet(c), align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** a title with its last word on a sunflower marker stripe (a run highlight, which PowerPoint draws natively) */
function marked(c: Ctx, t: string): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, highlight: sun(c) }] }
}
/** a title with its last word in pink */
function pinkTail(c: Ctx, t: string, on?: string): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, color: pinkInk(c, 3, on) }] }
}
/** the widest size (up to `max`) at which one line of heavy figures fits `w` */
function fitLine(c: Ctx, t: string, w: number, max: number, min = 40, weight = 800, tracking = -2) {
  let z = max
  while (z > min && textWidth(t, z, { font: headFont(c), weight, tracking }) > w) z -= 4
  return z
}
/** A sticker pill holding a short label (spaced capitals), sized to its words; returns its width. */
function pill(c: Ctx, label: string, x: number, y: number, raw: string, o: { size?: number; maxW?: number; rot?: number; off?: number } = {}) {
  const fill = solid(raw)
  const size = o.size ?? 16
  const shown = Math.round(size * 1.25)
  const tw = textWidth(label, shown, { font: bodyFont(c), uppercase: true, tracking: 2, weight: 700 })
  const w = Math.round(Math.min(o.maxW ?? 900, tw + shown * 2.4 + 12))
  const h = Math.round(shown * 2.3)
  const off = o.off ?? 6
  if (off) shape(c, shade(c), x + off, y + off, w, h, { radius: h / 2, rotation: o.rot ?? 0, decorative: true, animate: false })
  shape(c, fill, x, y, w, h, { radius: h / 2, rotation: o.rot ?? 0, animate: false })
  caps(c, label, x + shown, y, w - shown * 2, h, { color: onFill(c, fill), valign: 'middle', align: 'center', size, ...(o.rot ? { rotation: o.rot } : {}) })
  return w
}

/** A photo as a tilted sticker: a white frame with a hard shadow and the picture inset (the slide's photo, or the split slide's own picture). */
function photoSticker(c: Ctx, x: number, y: number, w: number, h: number, rot: number, src?: C<'split-image-text'>) {
  const b = Math.round(Math.min(w, h) * 0.04) + 8
  shape(c, shade(c), x + 16, y + 16, w, h, { radius: 8, rotation: rot, decorative: true, animate: false })
  shape(c, '#FFFFFF', x, y, w, h, { radius: 8, rotation: rot, decorative: true, animate: false })
  if (src) contentImage(c, src, x + b, y + b, w - 2 * b, h - 2 * b, 4, { rotation: rot })
  else if (c.photo) picture(c, c.photo, x + b, y + b, w - 2 * b, h - 2 * b, { rotation: rot, radius: 4, kb: false })
}

/** a figure written in words ("$350K", "12M", "18,000", "4.5%") as a number, with K/M/B scaled, for conversions; null when there is none */
function amount(t: string): number | null {
  const m = t.match(/(\d+(?:,\d{3})*(?:\.\d+)?)\s?(K|k|M|m|bn|B|Cr|L)?(?![A-Za-z])/)
  if (!m) return null
  const v = Number.parseFloat(m[1]!.replace(/,/g, ''))
  if (!Number.isFinite(v)) return null
  const mul: Record<string, number> = { K: 1e3, k: 1e3, M: 1e6, m: 1e6, bn: 1e9, B: 1e9, Cr: 1e7, L: 1e5 }
  return v * (m[2] ? mul[m[2]]! : 1)
}
/** the figure a cover shows in its burst: a money amount, a multiple or a share written in the title or subtitle */
function coverFigure(t: string): string | null {
  const m = t.match(/[₹$€£]\s?\d[\d,.]*\s?(?:Cr|M|bn|B|K|L)?(?![A-Za-z\d])|\d+(?:\.\d+)?\s?[×x](?=\s|$)|\d+(?:\.\d+)?%/)
  return m ? m[0].trim() : null
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: a pink kicker sticker, the name huge with its last word on a sunflower marker, a quiet line; a cobalt block on the right holding the photo as a tilted sticker, and a big sunflower burst on the block's edge carrying the deck's figure. */
function coverTitle(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.4), px = c.W - pw
  shape(c, pal(c).primary, px, 0, pw, c.H, { decorative: true, animate: false })
  confetti(c, px + 40, 30, pw - 80, 120, 0, [pal(c).accent, sun(c), '#FFFFFF'])
  if (c.photo) photoSticker(c, px + 96, c.M + 120, pw - 180, Math.round(c.H * 0.56), -4)
  else { burst(c, pal(c).accent, px + pw / 2 + 40, c.H * 0.42, pw * 0.62, { rot: -8, n: 18 }); hoop(c, sun(c), px + pw * 0.2, c.H * 0.66, 120, 14) }
  const fig = coverFigure(`${s.subtitle ?? ''} ${s.title}`)
  const bd = 310, bcx = px - 10, bcy = c.H - c.M - 140
  burst(c, sun(c), bcx, bcy, bd, { rot: 10, deco: !fig })
  if (fig) text(c, 'metric', [para(fig)], bcx - bd * 0.31, bcy - bd * 0.2, bd * 0.62, bd * 0.4, fitLine(c, fig, bd * 0.58, 72, 32), { weight: 800, tracking: -2, align: 'center', valign: 'middle', min: 32, color: onFill(c, sun(c)) })
  const x = c.M, w = px - c.M - 80
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 40 ? ps[0]! : ''
  const line = ps.length >= 2 ? ps[1]! : ps[0] ?? ''
  const foot = ps.length >= 3 ? ps.slice(2) : []
  if (kicker) pill(c, kicker, x, c.M + 10, pal(c).accent, { rot: -3, maxW: w })
  const ty = c.M + 110
  const size = 116
  const th = Math.round(Math.min(c.H * 0.46, Math.max(size * 1.1, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  text(c, 'title', [marked(c, s.title)], x, ty, w, th, size, { weight: 800, tracking: -3, lineHeight: 1.04, valign: 'top', min: 56 })
  if (line) body(c, [para(line)], x, ty + th + 28, w - 40, 120, { size: 20, color: quiet(c), min: 18 })
  if (foot.length) {
    const fw = bcx - bd / 2 - 40 - x
    const [first, ...rest] = foot
    text(c, 'caption', [{ runs: [{ text: first!, bold: true, color: ink(c) }, ...(rest.length ? [{ text: ` · ${rest.join(' · ')}`, color: quiet(c) }] : [])] }], x, c.bottom - 70, fw, 70, 18, { min: 16, valign: 'bottom', animate: false })
  }
}

/** Section: a sunflower block on the left holding the photo as a sticker tilted the other way, a pink burst on its edge; the section name large on white, its last word in pink. */
function coverSection(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.36)
  shape(c, sun(c), 0, 0, pw, c.H, { decorative: true, animate: false })
  confetti(c, 30, c.H - 170, pw - 60, 130, 1, [pal(c).accent, pal(c).primary, '#FFFFFF'])
  if (c.photo) photoSticker(c, 84, c.M + 40, pw - 160, Math.round(c.H * 0.6), 3)
  else hoop(c, pal(c).primary, pw * 0.2, c.H * 0.3, pw * 0.5, 18)
  burst(c, pal(c).accent, pw, c.M + 96, 190, { rot: -6 })
  const x = pw + 150, w = c.W - c.M - x
  const size = 92
  const th = Math.round(Math.min(c.H * 0.5, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const sh = s.subtitle ? Math.min(160, textNeed(c, 'body', [para(s.subtitle)], w * 0.9, 20) + 12) : 0
  const y = Math.round((c.H - th - (sh ? 40 + sh : 0)) / 2)
  dash(c, x, y - 44)
  text(c, 'title', [pinkTail(c, s.title)], x, y, w, th, size, { weight: 800, tracking: -2, lineHeight: 1.04, valign: 'bottom', min: 48 })
  if (s.subtitle) body(c, [para(s.subtitle)], x, y + th + 40, w * 0.9, sh, { size: 20, color: quiet(c) })
}

/** Closing: the closing words very large with the last word on the marker, the contact lines as columns along the foot (a pink label over each); a pink block on the right with the photo sticker and a cobalt burst. */
function coverClosing(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.36), px = c.W - pw
  shape(c, pal(c).accent, px, 0, pw, c.H, { decorative: true, animate: false })
  confetti(c, px + 40, c.H - 160, pw - 80, 120, 2, [sun(c), pal(c).primary, '#FFFFFF'])
  if (c.photo) photoSticker(c, px + 80, c.M + 30, pw - 150, Math.round(c.H * 0.6), -3)
  else burst(c, sun(c), px + pw / 2, c.H * 0.42, pw * 0.6, { rot: 8, n: 18 })
  burst(c, pal(c).primary, px, c.M + 70, 170, { rot: 14 })
  const x = c.M, w = px - c.M - 150
  const ps = parts(s.subtitle).slice(0, 3)
  const fh = ps.length ? 120 : 0
  dash(c, x, c.M + 40)
  text(c, 'title', [marked(c, s.title)], x, c.M + 100, w, c.bottom - c.M - 100 - fh - 70, 128, { weight: 800, tracking: -3, lineHeight: 1.04, valign: 'middle', min: 56 })
  if (!ps.length) return
  const n = ps.length, gap = 36
  const cw = (w - gap * (n - 1)) / n
  const y = c.bottom - fh
  ps.forEach((p, i) => {
    const cx = x + i * (cw + gap)
    shape(c, fillAt(c, i + 1), cx, y - 26, 44, 10, { radius: 5, decorative: true, animate: false })
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    if (m) {
      caps(c, m[1]!, cx, y, cw, 30, { color: pinkInk(c, 4.5) })
      body(c, [para(m[2]!)], cx, y + 38, cw, fh - 38, { size: 16, weight: 600, min: 16 })
    } else body(c, [para(p)], cx, y, cw, fh, { size: 16, weight: 600, min: 16 })
  })
}

function coverCbu(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a sticker list: a round colour sticker with each index, the item in bold and its note under it, in one or two columns; a big burst under the heading at the left. */
function agendaCbu(c: Ctx, s: C<'agenda'>) {
  const lw = Math.round(inner(c) * 0.3)
  head(c, s.title, c.M, c.M + 10, lw, { size: 64, maxH: 330 })
  // the left column's sticker pile
  const bd = Math.min(280, lw * 0.8)
  burst(c, sun(c), c.M + bd / 2, c.bottom - bd / 2 - 10, bd, { rot: 8, n: 16 })
  shape(c, pal(c).accent, c.M + bd * 0.8, c.bottom - bd * 1.1, 60, 60, { shape: 'ellipse', decorative: true, animate: false })
  hoop(c, pal(c).primary, c.M + bd * 0.95, c.bottom - bd * 0.48, 70, 9)
  const n = s.items.length
  const cols = n > 5 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const x0 = c.M + lw + 110, gx = 56
  const cw = (c.W - c.M - x0 - gx * (cols - 1)) / cols
  const top = c.M + 10
  const gap = rows > 3 ? 16 : 30
  const rh = Math.min(200, (c.bottom - top - gap * (rows - 1)) / rows)
  const y0 = Math.round(top + (c.bottom - top - (rh * rows + gap * (rows - 1))) * 0.5)
  const d = Math.min(108, rh - 24)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const x = x0 + col * (cw + gx), y = y0 + row * (rh + gap)
    disc(c, fillAt(c, i), x + d / 2, y + rh / 2, d, n2(i), { size: Math.round(d * 0.38) })
    const tx = x + d + 32, tw = cw - d - 32
    if (it.detail && rh >= 100) {
      const lh = Math.round(rh * 0.46)
      sub(c, it.label, tx, y + 4, tw, lh - 4, { size: 30, valign: 'bottom' })
      body(c, [para(it.detail)], tx, y + lh + 6, tw, rh - lh - 6, { size: 19, color: quiet(c), min: 16 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 30, valign: 'middle' })
  })
}

/** Oversized figures on white sticker cards (ink outline, hard shadow): a colour tab, the figure on a marker stripe of its own colour (sunflower, pink, cobalt washes), its name and note at the card's foot. */
function metricsCbu(c: Ctx, s: C<'metrics'>) {
  const cut = corner(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) - cut)
  const n = s.metrics.length
  const gap = n > 3 ? 36 : 48
  const cw = (inner(c) - 10 - gap * (n - 1)) / n
  const pad = 36
  const iw = cw - 2 * pad
  const vmax = n > 3 ? 120 : 150
  const vsize = Math.min(...s.metrics.map((m) => fitLine(c, m.value, iw - 20, vmax, 48)))
  const vh = Math.round(vsize * 1.15)
  const lh = Math.min(110, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], iw, 28))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(140, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], iw, 18) : 0))) + 10) : 0
  const need = pad + 14 + 40 + vh + 40 + lh + (dh ? 12 + dh : 0) + pad
  const room = c.bottom - 10 - (y0 + 50)
  const ch = Math.min(room, need + 110)
  const top = Math.round(y0 + 50 + (room - ch) * 0.4)
  const stripes = [sun(c), wash(c, pal(c).accent, 0.55), wash(c, pal(c).primary, 0.7)]
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    block(c, c.bodyBg.slice(0, 7), x, top, cw, ch, { radius: 22, line: true })
    shape(c, fillAt(c, i), x + pad, top + pad, 64, 14, { radius: 7, animate: false, decorative: true })
    const vy = top + pad + 14 + 40
    const tw = Math.min(iw + 12, textWidth(m.value, vsize, { font: headFont(c), weight: 800, tracking: -3 }) + 28)
    shape(c, stripes[i % 3]!, x + pad - 8, vy + Math.round(vh * 0.56), tw, Math.round(vh * 0.36), { radius: 6, animate: 'card' })
    text(c, 'metric', [para(m.value)], x + pad, vy, iw, vh, vsize, { weight: 800, tracking: -3, valign: 'middle', min: 40, lineHeight: 1 })
    const ly = top + ch - pad - (dh ? dh + 12 : 0) - lh
    sub(c, m.label, x + pad, ly, iw, lh, { size: 28, valign: 'bottom' })
    if (m.detail) note(c, m.detail, x + pad, ly + lh + 12, iw, dh, { color: ink(c), size: 18 })
  })
}

/** a chart figure with its unit: the chart's own, else a short unit written in brackets at the end of its title ("($K)" gives "$120K") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  if (cur) return `${cur[1]}${fmt(x)}${cur[2] ? (cur[2].length <= 2 ? cur[2] : ` ${cur[2]}`) : ''}`
  return u.length <= 2 ? `${fmt(x)}${u}` : `${fmt(x)} ${u}`
}
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Wk|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** The chart at the left in cobalt with one pink mark (the last bar, the first line, the largest slice); at the right a big sunflower burst carrying the reading, the takeaway under it and the change as a pink sticker. */
function chartCbu(c: Ctx, s: C<'chart'>) {
  const cut = corner(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) - cut) + 40
  const cw = Math.round(inner(c) * 0.6)
  const single = s.chartType === 'bar' && s.series.length === 1
  const v = s.series[0]?.values ?? []
  const P = pal(c).primary, A = pinkInk(c, 2.2), S = sun(c), I = mix(ink(c), c.bodyBg, 0.4)
  let colors: string[]
  let highlight: string[] | undefined
  // the one pink mark: the latest bar of a series over time, else the largest
  const mark = isPie(s) || !timeLike(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  if (single) { colors = [P, A]; highlight = mark >= 0 && s.labels[mark] ? [s.labels[mark]!] : undefined }
  else if (isPie(s)) { const big = v.indexOf(Math.max(...v)); const rest = [P, S, I, mix(P, c.bodyBg, 0.5), mix(S, c.bodyBg, 0.4), mix(I, c.bodyBg, 0.5)]; let k = 0; colors = s.labels.map((_, i) => (i === big ? A : rest[k++ % rest.length]!)) }
  else colors = s.series.map((_, i) => [A, P, S, I][i % 4]!)
  const n = isPie(s) ? s.labels.length : s.series.length
  c.els.push({ type: 'chart', id: c.id(), x: c.M, y: y0, width: cw, height: c.bottom - y0, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the reading: the burst
  const px = c.M + cw + 70, pw = c.W - c.M - px
  const at = mark
  const has = at >= 0 && v[at] !== undefined
  let y = y0
  if (has) {
    const d = Math.min(330, pw * 0.82)
    const cx = px + d / 2 + 6, cy = y0 + d / 2
    burst(c, sun(c), cx, cy, d, { rot: 8, n: 16, deco: false })
    const fig = reading(s, v[at]!)
    text(c, 'metric', [para(fig)], cx - d * 0.31, cy - d * 0.17, d * 0.62, d * 0.34, fitLine(c, fig, d * 0.58, 76, 30), { weight: 800, tracking: -2, align: 'center', valign: 'middle', min: 30, color: onFill(c, sun(c)) })
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    y = y0 + d + 30
    caps(c, cap, px, y, pw, 30, { color: ink(c) })
    y += 50
  }
  const st = seriesStats(s)
  const change = timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1 ? `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% since ${s.labels[0]}` : ''
  const ch = change ? 70 : 0
  body(c, [para(s.takeaway)], px, y, pw, c.bottom - ch - y, { size: 19, weight: 500, min: 16 })
  if (change) pill(c, change, px, c.bottom - 52, pal(c).accent, { maxW: pw, rot: -2, off: 5 })
}

/** the largest text size (up to `max`) at which the table's rows fit in `room` (layout/table-fit.ts) */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 36) {
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.25) : 1))
  const t = fitTable(c, s.header, s.rows, width, room, { max, min: 20, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** the one cell on the sunflower: the "Total" row's figure, else the largest figure of the column named budget, target or total, else of the last figure column */
function sunCell(s: C<'table'>): { row: number; column: number } | null {
  if (s.header.length < 2) return null
  const numeric = (i: number) => s.rows.filter((r) => amount(r[i] ?? '') !== null).length >= Math.max(2, s.rows.length - 1)
  const cols = s.header.map((_, i) => i).filter((i) => i > 0 && numeric(i))
  if (!cols.length) return null
  const col = cols.find((i) => /budget|spend|target|goal|total/i.test(s.header[i] ?? '')) ?? cols[cols.length - 1]!
  const total = s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  if (total >= 0 && amount(s.rows[total]![col] ?? '') !== null) return { row: total, column: col }
  const vals = s.rows.map((r) => amount(r[col] ?? '') ?? Number.NaN)
  if (vals.filter(Number.isFinite).length < 2) return null
  const best = vals.reduce((bi, x, i) => (Number.isFinite(x) && (bi < 0 || x > vals[bi]!) ? i : bi), -1)
  return best >= 0 ? { row: best, column: col } : null
}
/** A native table with a cobalt header band, faint sunflower bands on alternate rows and one cell on the sunflower; the corner burst above it. */
function tableCbu(c: Ctx, s: C<'table'>) {
  const cut = corner(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) - cut) + 44
  const room = c.bottom - y0
  const f = tableFit(c, s, room, inner(c))
  const y = y0 + Math.round(Math.max(0, room - f.h) * 0.3)
  const hl = sunCell(s)
  const hf = cobalt(c)
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: hf, headerColor: onFill(c, hf), rowFill: c.bodyBg.slice(0, 7), altRowFill: wash(c, sun(c), 0.8), textColor: ink(c), borderColor: mix(ink(c), c.bodyBg, 0.82), ...(hl ? { highlights: [{ ...hl, fill: sun(c) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The plan as a fuse: a thick ink line across the slide with a round colour sticker for each step (its index in it), the last step a burst; each step's name above, its note on a pale card below. */
function processCbu(c: Ctx, s: C<'process'>) {
  const cut = corner(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) - cut)
  const n = s.steps.length
  const colW = inner(c) / n
  const pad = 14
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], colW - 2 * pad, 28))) + 8)
  const d = 112
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], colW - 2 * pad - 56, 20))) + 64
  // the label, the fuse with its stickers and the cards, as one block in the room under the heading
  const fixed = lh + 30 + 84 + 84 + 44
  const room = c.bottom - (y0 + 40)
  const cardH = Math.max(200, Math.min(room - fixed, need + 20))
  const ly = Math.round(y0 + 40 + Math.max(0, room - fixed - cardH) * 0.45)
  const ty = ly + lh + 30 + 84
  const x0 = c.M + colW / 2, x1 = c.M + (n - 1) * colW + colW / 2
  shape(c, shade(c), x0, ty - 6, x1 - x0, 12, { radius: 6, animate: 'accent' })
  const cardTop = ty + 84 + 44
  s.steps.forEach((st, i) => {
    const cx = c.M + i * colW + colW / 2
    const last = i === n - 1
    sub(c, st.label, c.M + i * colW + pad, ly, colW - 2 * pad, lh, { size: 28, valign: 'bottom', align: 'center' })
    if (last) {
      burst(c, sun(c), cx, ty, d * 1.5, { rot: 10, n: 14, deco: false })
      text(c, 'metric', [para(n2(i))], cx - d / 2, ty - d / 2, d, d, 42, { weight: 800, align: 'center', valign: 'middle', min: 24, color: onFill(c, sun(c)), animate: false, tracking: 0 })
    } else disc(c, fillAt(c, i), cx, ty, d, n2(i), { size: 42 })
    const kx = c.M + i * colW + pad
    shape(c, wash(c, fillAt(c, i), 0.86), kx, cardTop, colW - 2 * pad, cardH, { radius: 20, animate: 'card' })
    body(c, [para(st.detail)], kx + 28, cardTop + 30, colW - 2 * pad - 56, cardH - 60, { size: 20, min: 16 })
  })
}

/** The weeks as a row of tickets: each a white card with an ink outline and a hard shadow, its colour header holding the step's name, a perforation and two notches under the header, the note below. */
function timelineCbu(c: Ctx, s: C<'timeline'>) {
  const cut = corner(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) - cut) + 50
  const n = s.steps.length
  const gap = n > 4 ? 26 : 36
  const cw = (inner(c) - 10 - gap * (n - 1)) / n
  const pad = 26
  const hh = Math.round(Math.min(170, Math.max(120, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 28))) + 56)))
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 2 * pad, 20))) + 90
  const th = Math.min(c.bottom - y0 - 10, Math.max(hh + 250, hh + need))
  const y = Math.round(y0 + Math.max(0, (c.bottom - 10 - y0 - th) * 0.4))
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const f = fillAt(c, i)
    block(c, c.bodyBg.slice(0, 7), x, y, cw, th, { radius: 20, line: true })
    shape(c, f, x, y, cw, hh, { radius: 20, animate: false })
    shape(c, f, x, y + hh - 24, cw, 24, { animate: false })
    sub(c, st.label, x + pad, y + 14, cw - 2 * pad, hh - 28, { size: 28, valign: 'middle', color: onFill(c, f) })
    // the perforation and the notches
    for (let dx = x + 30; dx < x + cw - 30; dx += 26) shape(c, mix(ink(c), c.bodyBg, 0.7), dx, y + hh + 18, 12, 4, { radius: 2, decorative: true, animate: false })
    shape(c, c.bodyBg.slice(0, 7), x - 14, y + hh + 6, 28, 28, { shape: 'ellipse', decorative: true, animate: false })
    shape(c, c.bodyBg.slice(0, 7), x + cw - 14, y + hh + 6, 28, 28, { shape: 'ellipse', decorative: true, animate: false })
    body(c, [para(st.detail)], x + pad, y + hh + 52, cw - 2 * pad, th - hh - 52 - 28, { size: 20, min: 16 })
  })
}

/** The funnel as centred colour bars that narrow stage by stage (cobalt, pink, sunflower), each with its figure in it and a hard shadow; the stage and its note at the left; the conversion from the stage before as a sticker at the right. */
function funnelCbu(c: Ctx, s: C<'funnel'>) {
  const cut = corner(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) - cut) + 44
  const n = s.stages.length
  const vals = s.stages.map((st) => (st.value ? amount(st.value) : null))
  const lw = Math.round(inner(c) * 0.3)
  const ax = c.M + lw + 40, aw = c.W - c.M - ax - 200
  const gap = 20
  const rh = Math.min(150, (c.bottom - y0 - gap * (n - 1)) / n)
  s.stages.forEach((st, i) => {
    const y = y0 + i * (rh + gap)
    const bw = Math.round(aw * (1 - (0.6 * i) / Math.max(1, n - 1)))
    const bx = Math.round(ax + (aw - bw) / 2)
    const f = fillAt(c, i)
    block(c, f, bx, y, bw, rh, { radius: Math.min(26, rh / 2), off: 8 })
    if (st.value) text(c, 'metric', [para(st.value)], bx + 16, y, bw - 32, rh, fitLine(c, st.value, bw - 40, 60, 28), { weight: 800, tracking: -1, align: 'center', valign: 'middle', min: 28, animate: false, color: onFill(c, f) })
    if (st.detail) {
      const lh = Math.round(rh * 0.44)
      sub(c, st.label, c.M, y, lw, lh, { size: 28, valign: 'bottom' })
      body(c, [para(st.detail)], c.M, y + lh + 4, lw, rh - lh - 4, { size: 18, color: quiet(c), min: 16 })
    } else sub(c, st.label, c.M, y, lw, rh, { size: 28, valign: 'middle' })
    // the conversion from the stage before
    const a = vals[i - 1], b = vals[i]
    if (i > 0 && a && b && b < a) {
      const pct = (b / a) * 100
      const t = `${pct < 1 ? pct.toFixed(2) : pct < 10 ? pct.toFixed(1) : Math.round(pct)}%`
      const pwid = 150, ph = 50
      const px = c.W - c.M - pwid, py = y - gap / 2 - ph / 2
      shape(c, shade(c), px + 5, py + 5, pwid, ph, { radius: ph / 2, decorative: true, animate: false })
      shape(c, '#FFFFFF', px, py, pwid, ph, { radius: ph / 2, stroke: shade(c), strokeWidth: 3, animate: false })
      text(c, 'heading', [para(t)], px, py, pwid, ph, 22, { weight: 800, align: 'center', valign: 'middle', min: 18, animate: false, tracking: 0, uppercase: false, color: '#0B0F1A' })
    }
  })
}

/** The four lists as colour blocks with hard shadows (cobalt, white outlined, sunflower, pink): a round letter sticker and the list's name in spaced capitals, its points under it. */
function swotCbu(c: Ctx, s: C<'swot'>) {
  const cut = corner(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) - cut) + 36
  const names = [s.labels?.strengths ?? 'Strengths', s.labels?.weaknesses ?? 'Weaknesses', s.labels?.opportunities ?? 'Opportunities', s.labels?.threats ?? 'Threats']
  const lists = [s.strengths, s.weaknesses, s.opportunities, s.threats]
  const fills = [cobalt(c), c.bodyBg.slice(0, 7), sun(c), pink(c)]
  const gap = 34
  const w = (inner(c) - gap - 10) / 2, h = (c.bottom - y0 - gap - 10) / 2
  lists.forEach((items, i) => {
    const x = c.M + (i % 2) * (w + gap), y = y0 + Math.floor(i / 2) * (h + gap)
    const f = fills[i]!
    block(c, f, x, y, w, h, { radius: 22, line: i === 1 })
    const on = onFill(c, f)
    const dfill = i === 1 ? cobalt(c) : '#FFFFFF'
    disc(c, dfill, x + 30 + 30, y + 26 + 30, 60, (names[i]!.trim()[0] ?? '').toUpperCase(), { size: 26, off: 0 })
    caps(c, names[i]!, x + 110, y + 26, w - 140, 60, { valign: 'middle', size: 18, color: on })
    body(c, items.map((t) => para(t, items.length > 1 ? 'bullet' : undefined)), x + 32, y + 108, w - 64, h - 108 - 24, { size: 19, byParagraph: true, color: on, min: 16 })
  })
}

/** The pillars as tall colour blocks with hard shadows (cobalt, pink, sunflower, ink): an oversized index, the heading and its line; the intro beside the heading; a small burst on the last block's corner. */
function pillarsCbu(c: Ctx, s: C<'pillars'>) {
  const tw = inner(c) * (s.intro ? 0.5 : 0.75)
  const y0 = head(c, s.title, c.M, c.M + 10, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.56, c.M + 14, inner(c) * 0.44, 200, { size: 19, color: quiet(c), min: 16 })
  const n = s.pillars.length
  const gap = 36
  const cw = (inner(c) - 10 - gap * (n - 1)) / n
  const top = Math.max(y0 + 60, c.M + 250)
  const h = c.bottom - 10 - top
  const pad = 36
  const fills = [cobalt(c), pink(c), sun(c), solid(ink(c))]
  const hh = Math.min(110, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 30))) + 8)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const f = fills[i % fills.length]!
    block(c, f, x, top, cw, h, { radius: 24 })
    const on = onFill(c, f)
    text(c, 'metric', [para(n2(i))], x + pad, top + pad - 10, 260, 140, 128, { weight: 800, tracking: -3, align: 'left', valign: 'top', min: 40, animate: false, color: on, lineHeight: 1 })
    const dh = Math.min(h - (pad + 120 + hh + 14) - pad, textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 19) + 12)
    const dy = top + h - pad - dh
    shape(c, on, x + pad, dy - hh - 40, 48, 8, { radius: 4, decorative: true, animate: false })
    sub(c, p.heading, x + pad, dy - hh - 14, cw - 2 * pad, hh, { size: 30, color: on, valign: 'bottom' })
    body(c, [para(p.detail)], x + pad, dy, cw - 2 * pad, dh, { size: 19, color: on, min: 16 })
  })
  const lx = c.M + (n - 1) * (cw + gap) + cw
  burst(c, fills[(n - 1) % fills.length] === sun(c) ? pal(c).accent : sun(c), lx - 20, top + 10, 120, { rot: 14 })
}

/** One figure very large in cobalt on a sunflower marker stripe, what it is under it, the context as rows with colour dots; a sunflower block at the right with the photo sticker and a pink burst. */
function bigNumberCbu(c: Ctx, s: C<'big-number'>) {
  const pw = c.photo ? Math.round(c.W * 0.38) : 0
  if (pw) {
    const px = c.W - pw
    shape(c, sun(c), px, 0, pw, c.H, { decorative: true, animate: false })
    photoSticker(c, px + 84, c.M + 60, pw - 160, Math.round(c.H * 0.62), 3)
    burst(c, pal(c).accent, px, c.bottom - 120, 200, { rot: -10 })
    confetti(c, px + 40, c.bottom - 130, pw - 80, 120, 1, [pal(c).primary, pal(c).accent, '#FFFFFF'])
  } else corner(c)
  const x = c.M, w = c.W - (pw ? pw + 140 : c.M + 260) - c.M
  const y0 = s.title ? head(c, s.title, x, c.M + 10, w, { size: 50 }) + 10 : c.M
  const n = s.context.length
  const rowH = 80
  const ctxH = n ? n * rowH : 0
  const labelH = Math.min(130, textNeed(c, 'body', [para(s.label)], w, 22) + 10)
  const room = c.bottom - ctxH - (n ? 36 : 0) - labelH - 24 - y0
  const vsize = Math.min(fitLine(c, s.value, w - 40, 250, 80, 800, -6), Math.round(room / 1.05))
  const vh = Math.round(vsize * 1.08)
  const vy = y0 + Math.max(0, room - vh)
  const tw = Math.min(w, textWidth(s.value, vsize, { font: headFont(c), weight: 800, tracking: -6 }) + 40)
  shape(c, sun(c), x - 10, vy + Math.round(vh * 0.58), tw, Math.round(vh * 0.32), { radius: 10, animate: 'card' })
  text(c, 'metric', [para(s.value)], x, vy, w, vh, vsize, { weight: 800, tracking: -6, valign: 'middle', min: 80, color: deepen(pal(c).primary, 4.5, c.bodyBg), lineHeight: 1 })
  body(c, [para(s.label)], x, vy + vh + 24, w, labelH, { size: 22, weight: 600, min: 18 })
  if (!n) return
  const top = c.bottom - ctxH
  s.context.forEach((t, i) => {
    const y = top + i * rowH
    shape(c, fillAt(c, i), x, y + rowH / 2 - 11, 22, 22, { shape: 'ellipse', animate: false })
    body(c, [para(t)], x + 44, y, w - 44, rowH, { size: 18, color: ink(c), valign: 'middle', min: 16 })
  })
}

/** A pink block at the left holding the photo as a tilted sticker; the words large on white, a cobalt burst with the opening mark over them, the speaker under the three-colour dash. */
function quoteCbu(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the lighter surface as its ground; this design keeps the white of every other slide (a locked full-bleed ground under everything)
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  if (pw) {
    shape(c, pal(c).accent, 0, 0, pw, c.H, { decorative: true, animate: false })
    photoSticker(c, 80, c.M + 40, pw - 150, Math.round(c.H * 0.66), -3)
    confetti(c, 30, c.bottom - 110, pw - 60, 110, 2, [sun(c), pal(c).primary, '#FFFFFF'])
  }
  const x = pw ? pw + 130 : c.M + inner(c) * 0.1, w = c.W - c.M - x - (pw ? 0 : inner(c) * 0.1)
  const d = 170
  const bf = cobalt(c)
  burst(c, bf, x + d / 2 - 10, c.M + d / 2 - 6, d, { rot: -8, n: 14, deco: false })
  text(c, 'metric', [para('“')], x + d / 2 - 10 - 60, c.M + d / 2 - 6 - 44, 120, 150, 160, { weight: 800, align: 'center', valign: 'top', min: 100, color: onFill(c, bf), animate: false, lineHeight: 1 })
  const ah = s.attribution ? 120 : 0
  const qy = c.M + d + 30
  text(c, 'title', [para(s.quote)], x, qy, w, c.bottom - qy - ah - 20, 50, { weight: 700, tracking: -1, lineHeight: 1.18, valign: 'top', min: 30 })
  if (!s.attribution) return
  const y = c.bottom - ah
  dash(c, x, y + 4)
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  if (m) {
    sub(c, m[1]!.trim(), x, y + 34, w, 44, { size: 26 })
    caps(c, m[2]!.trim(), x, y + 82, w, 36)
  } else sub(c, s.attribution, x, y + 34, w, 80, { size: 26 })
}

/** The heading and the points at the left, each behind a colour dot sticker; the picture at the right in a rounded frame on an offset cobalt block, a sunflower burst on its corner. */
function splitCbu(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.4)
  const ix = c.W - c.M - pw, iy = c.M, iw = pw - 40, ih = c.bottom - c.M - 40
  shape(c, pal(c).primary, ix + 40, iy + 40, iw, ih, { radius: 30, decorative: true, animate: false })
  contentImage(c, s, ix, iy, iw, ih, 30)
  burst(c, sun(c), ix + 10, iy + 70, 190, { rot: 12, n: 16 })
  shape(c, pal(c).accent, ix + iw - 30, iy + ih - 10, 56, 56, { shape: 'ellipse', decorative: true, animate: false })
  const x = c.M, w = ix - c.M - 150
  const y0 = head(c, s.title, x, c.M + 10, w) + 60
  const n = s.bullets.length
  const gap = 28
  const need = s.bullets.map((b) => Math.max(56, textNeed(c, 'body', [para(b)], w - 70, 20) + 8))
  const total = need.reduce((a, b) => a + b, 0) + gap * (n - 1)
  const room = c.bottom - y0
  const extra = Math.max(0, room - total)
  const rowGap = gap + Math.min(40, extra / Math.max(1, n))
  let y = y0 + Math.round(Math.max(0, room - total - Math.min(40, extra / Math.max(1, n)) * (n - 1)) * 0.3)
  s.bullets.forEach((b, i) => {
    const h = Math.min(need[i]!, c.bottom - y)
    disc(c, fillAt(c, i), x + 18, y + 22, 34, undefined, { off: 3 })
    body(c, [para(b)], x + 64, y, w - 64, h, { size: 20, color: ink(c), weight: i === 0 ? 600 : 400, min: 18, valign: 'top' })
    y += need[i]! + rowGap
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'cbu-stickers': { draw: agendaCbu, fits: wide } },
    metrics: { 'cbu-markers': { draw: metricsCbu, fits: wide } },
    chart: { 'cbu-reading': { draw: chartCbu, fits: wide } },
    table: { 'cbu-plan': { draw: tableCbu, fits: wide } },
    process: { 'cbu-fuse': { draw: processCbu, fits: wide } },
    timeline: { 'cbu-tickets': { draw: timelineCbu, fits: wide } },
    funnel: { 'cbu-funnel': { draw: funnelCbu, fits: wide } },
    swot: { 'cbu-blocks': { draw: swotCbu, fits: wide } },
    pillars: { 'cbu-columns': { draw: pillarsCbu, fits: wide } },
    'big-number': { 'cbu-headline': { draw: bigNumberCbu, own: true, fits: wide } },
    quote: { 'cbu-shoutout': { draw: quoteCbu, own: true, fits: wide } },
    'split-image-text': { 'cbu-sticker': { draw: splitCbu, fits: wide } },
  },
  covers: { 'cbu-cover': { draw: coverCbu, fits: wide } },
}
