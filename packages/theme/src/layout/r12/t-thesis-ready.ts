import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, contrastRatio, fmt, inkOn, mix, pal, para, picture, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 12, Education (a FREE DOWNLOAD template, 2026-12-18): the compositions of one template, none shared with any other.
 *  · THESIS READY (light)  thr-*  an M.Tech / PhD / MSc thesis or viva on ivory paper, set like a hardbound thesis: every content slide has the BOUND SPINE at its left edge
 *    (a slim Oxford-blue band with pairs of gilt raised bands, and a gilt label panel that steps down the spine chapter by chapter: contents at the top, the results lower,
 *    the conclusion at the foot), a running-head rule across the top and a gilt diamond ornament at the foot of the page. Serif headings in Oxford blue with a short ochre rule,
 *    booktabs tables, figures in ruled plates, pictures mounted as plates on a white mat with gilt corner mounts. The cover is the book itself: a wide spine with its gilt
 *    label panel and a seal drawn in rings.
 * Every word and figure a composition writes comes from the slide's own content (numbers and roman numerals only count the slide's own items); the ornaments are shapes only.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')

/** the spine's width on a content slide, and where the page's text starts (clear of the spine) */
const SP = 60
const X0 = (c: Ctx) => c.M + 54
const RW = (c: Ctx) => c.W - c.M - X0(c)

/** the ink: Oxford blue when it reads as near-black on the paper, else the design's own text colour */
const ink = (c: Ctx) => { const p = pal(c).primary; return contrastRatio(p, c.bodyBg) >= 7 ? p : pal(c).textPrimary }
/** a colour moved toward the ink until it reads at `need` on `on` (the paper by default) */
function toward(c: Ctx, hex: string, need: number, on?: string): string {
  const bg = on ?? c.bodyBg
  let x = hex
  for (let i = 0; i < 18 && contrastRatio(x, bg) < need; i++) x = mix(x, ink(c), 0.12)
  return x
}
/** the gilt ochre: as a mark it only has to show (3:1); as small text it is deepened to 4.5:1 */
const ochre = (c: Ctx, on?: string) => toward(c, pal(c).accent, 3, on)
const ochreText = (c: Ctx, on?: string) => toward(c, pal(c).accent, 4.5, on)
/** quiet supporting text, still well above 4.5:1 */
const quiet = (c: Ctx) => toward(c, mix(ink(c), c.bodyBg, 0.3), 5.5)
/** thin rules, and the faint tint of a panel */
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.78)
const tint = (c: Ctx, t = 0.93) => mix(ink(c), c.bodyBg, t)
/** the white mat and card paper: a little whiter than the ivory page (on a dark design, a little lighter than its ground) */
const sheet = (c: Ctx) => (isDarkBg(c) ? mix(c.bodyBg, '#FFFFFF', 0.07) : mix(c.bodyBg, '#FFFFFF', 0.7))
/** the binding: the design's primary a shade deeper */
const binding = (c: Ctx) => mix(pal(c).primary, '#000000', 0.14)
const GILT = (c: Ctx) => pal(c).accent
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii']

/** the parts of a subtitle written with separators ("M.Tech Thesis · Candidate: Ananya Rao · June 2027") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
const labelled = (p: string) => p.match(/^([^:]{2,22}):\s+(.+)$/)

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** where the gilt label sits on the spine for each slide type: the contents at the top, the problem and objectives next, the review, the method, the results, the conclusion at the foot */
const MARK: Record<string, number> = { agenda: 0, 'big-number': 1, pillars: 1, table: 2, comparison: 2, process: 3, chart: 4, metrics: 4, 'split-image-text': 5, timeline: 5 }

/** The bound spine down the left edge: the binding, the hinge shadow where it meets the page, five pairs of gilt raised bands, and the gilt chapter label in panel `mark`. Locked decoration. */
function spine(c: Ctx, mark: number) {
  const col = binding(c), g = GILT(c)
  shape(c, col, 0, 0, SP, c.H, { decorative: true })
  shape(c, '#000000', SP, 0, 8, c.H, { opacity: 0.1, decorative: true })
  const panels = 6, ph = c.H / panels
  for (let k = 1; k < panels; k++) {
    const y = Math.round(k * ph)
    shape(c, g, 12, y - 9, SP - 24, 4, { decorative: true })
    shape(c, g, 12, y + 5, SP - 24, 4, { decorative: true })
  }
  if (mark < 0) return
  const y = Math.round(mark * ph)
  shape(c, g, 12, y + 26, SP - 24, Math.round(ph - 52), { decorative: true })
  shape(c, 'none', 18, y + 34, SP - 36, Math.round(ph - 68), { stroke: col, strokeWidth: 3, decorative: true })
}

/** A content page: the spine, the running-head rule across the top, and the foot ornament (a rule broken by a gilt diamond). */
function page(c: Ctx, layout: string) {
  spine(c, MARK[layout] ?? -1)
  const x = X0(c), w = RW(c)
  shape(c, ink(c), x, 48, w, 3, { decorative: true })
  const fy = c.H - 46, mid = Math.round(x + w / 2)
  shape(c, rule(c), x, fy, Math.round(w / 2 - 36), 2, { decorative: true })
  shape(c, rule(c), mid + 36, fy, Math.round(w / 2 - 36), 2, { decorative: true })
  shape(c, ochre(c), mid - 11, fy - 10, 22, 22, { rotation: 45, decorative: true })
}

/** small spaced capitals */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { color: o.color ?? ochreText(c), uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The heading of every content slide: a serif in Oxford blue with a short ochre rule under it. Returns the y under the rule. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 60
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.4, Math.max(size * 1.2, textNeed(c, 'title', ps, w, size) * 1.05 + 6)))
  text(c, 'title', ps, x, y, w, h, size, { weight: 700, lineHeight: 1.1, min: 38, valign: 'top', color: ink(c), tracking: 0, uppercase: false })
  shape(c, ochre(c), x, y + h + 16, 96, 6, { animate: 'accent' })
  return y + h + 52
}
/** a serif sub-heading */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 30, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, lineHeight: 1.14, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** body copy */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 15, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a serif figure */
const figure = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; min?: number; italic?: boolean } = {}) =>
  text(c, 'metric', [{ runs: [{ text: t, ...(o.italic ? { italic: true } : {}) }] }], x, y, w, h, size, { weight: 700, tracking: 0, lineHeight: 1, min: o.min ?? 32, valign: o.valign ?? 'bottom', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** the largest size (up to `max`) at which a figure stays on one line in `w` */
function oneLine(c: Ctx, t: string, w: number, max: number, min = 36): number {
  let size = max
  while (size > min && textNeed(c, 'metric', [para(t)], w * 0.9, size) > size * 1.3) size -= 4
  return size
}

/**
 * A plate: a picture mounted on a white mat inside an Oxford-blue frame, with gilt corner mounts at two corners and a soft shadow. `draw` places the picture in the inset box;
 * with no picture, the mat shows a seal drawn in rings over three faint lines of "caption" (no words).
 */
function plate(c: Ctx, x: number, y: number, w: number, h: number, draw?: (ix: number, iy: number, iw: number, ih: number) => void) {
  const pad = 18
  shape(c, '#000000', x + 10, y + 14, w, h, { opacity: 0.1, decorative: true })
  shape(c, sheet(c), x, y, w, h, { decorative: true })
  if (draw) draw(x + pad, y + pad, w - 2 * pad, h - 2 * pad)
  else seal(c, x + w / 2, y + h * 0.42, Math.min(w, h) * 0.24, [x + w * 0.2, y + h * 0.74, w * 0.6])
  shape(c, 'none', x, y, w, h, { stroke: ink(c), strokeWidth: 3, decorative: true })
  const g = ochre(c), m = 64
  shape(c, g, x - 8, y - 8, m, 10, { decorative: true })
  shape(c, g, x - 8, y - 8, 10, m, { decorative: true })
  shape(c, g, x + w - m + 8, y + h - 2, m, 10, { decorative: true })
  shape(c, g, x + w - 2, y + h - m + 8, 10, m, { decorative: true })
}
/** the slide's own photo inside a plate; false when it has none */
function photoPlate(c: Ctx, x: number, y: number, w: number, h: number) {
  if (!c.photo) return false
  plate(c, x, y, w, h, (ix, iy, iw, ih) => picture(c, c.photo!, ix, iy, iw, ih, { kb: false, radius: 0 }))
  return true
}
/** A seal drawn in rings (a gilt ring, an ink ring inside it, a gilt diamond at the centre) and, when asked, three faint lines under it. No words. */
function seal(c: Ctx, cx: number, cy: number, r: number, lines?: [number, number, number]) {
  const g = ochre(c)
  shape(c, 'none', Math.round(cx - r), Math.round(cy - r), Math.round(2 * r), Math.round(2 * r), { shape: 'ellipse', stroke: g, strokeWidth: 7, decorative: true })
  shape(c, 'none', Math.round(cx - r * 0.78), Math.round(cy - r * 0.78), Math.round(1.56 * r), Math.round(1.56 * r), { shape: 'ellipse', stroke: ink(c), strokeWidth: 3, decorative: true })
  shape(c, 'none', Math.round(cx - r * 0.62), Math.round(cy - r * 0.62), Math.round(1.24 * r), Math.round(1.24 * r), { shape: 'ellipse', stroke: g, strokeWidth: 3, opacity: 0.7, decorative: true })
  const d = Math.round(r * 0.42)
  shape(c, g, Math.round(cx - d / 2), Math.round(cy - d / 2), d, d, { rotation: 45, decorative: true })
  if (!lines) return
  const [lx, ly, lw] = lines
  ;[1, 0.78, 0.9].forEach((f, i) => shape(c, tint(c, 0.86), Math.round(lx + (lw * (1 - f)) / 2), Math.round(ly + i * 30), Math.round(lw * f), 10, { radius: 5, decorative: true }))
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** The book's spine as the cover's left panel: the binding, the hinge shadow, gilt raised bands at head and tail, the gilt title label (empty, with a tooled border) and a seal in gilt rings. */
function bookSpine(c: Ctx, w: number) {
  const col = binding(c), g = GILT(c)
  shape(c, col, 0, 0, w, c.H, { decorative: true })
  shape(c, '#000000', w, 0, 12, c.H, { opacity: 0.12, decorative: true })
  for (const y of [96, 128, c.H - 132, c.H - 100]) shape(c, g, 34, y, w - 68, 6, { decorative: true })
  const ly = 236, lh = Math.round(c.H * 0.36)
  shape(c, g, 40, ly, w - 80, lh, { decorative: true })
  shape(c, 'none', 52, ly + 12, w - 104, lh - 24, { stroke: col, strokeWidth: 3, decorative: true })
  shape(c, 'none', 62, ly + 22, w - 124, lh - 44, { stroke: col, strokeWidth: 2, opacity: 0.6, decorative: true })
  const cy = Math.round(ly + lh + (c.H - 132 - ly - lh) / 2), r = Math.round(Math.min(78, (w - 100) / 2))
  shape(c, 'none', Math.round(w / 2 - r), cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: g, strokeWidth: 6, decorative: true })
  shape(c, 'none', Math.round(w / 2 - r * 0.72), Math.round(cy - r * 0.72), Math.round(1.44 * r), Math.round(1.44 * r), { shape: 'ellipse', stroke: g, strokeWidth: 3, opacity: 0.7, decorative: true })
  const d = Math.round(r * 0.5)
  shape(c, g, Math.round(w / 2 - d / 2), Math.round(cy - d / 2), d, d, { rotation: 45, decorative: true })
}

/** what a cover's subtitle holds: a kicker (a short first part), a sentence (a first part with no "Label:"), and "Label: value" rows (the candidate, the guide, the date) */
function coverParts(subtitle?: string) {
  const ps = parts(subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 48 && !labelled(ps[0]!) ? ps[0]! : ''
  let rest = kicker ? ps.slice(1) : ps
  let sentence = ''
  if (rest.length && !labelled(rest[0]!) && (rest[0]!.length > 44 || rest.length === 1)) { sentence = rest[0]!; rest = rest.slice(1) }
  return { kicker, sentence, rows: rest.slice(0, 4) }
}

/**
 * Title, section and closing: the book's spine as a wide panel at the left; on the page, the kicker in spaced gilt capitals, the title very large in Oxford-blue serif over a
 * short ochre rule, the sentence under it, and the "Label: value" lines (candidate, guide, department, date) as a ruled list at the foot; the photo as a plate at the right.
 */
function coverThr(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  const spw = 300
  bookSpine(c, spw)
  const has = !!c.photo
  const pw = kind === 'thank-you' ? 520 : 560
  const px = c.W - c.M - pw
  if (has) photoPlate(c, px, 120, pw, c.H - 240)
  const x = spw + 110, w = (has ? px - 90 : c.W - c.M) - x
  const { kicker, sentence, rows } = coverParts(s.subtitle)
  const tSize = kind === 'title' ? 92 : 84
  const tp = [para(s.title)]
  const tH = Math.round(Math.min(rows.length >= 3 ? 330 : 400, Math.max(tSize * 1.15, textNeed(c, 'title', tp, w, tSize) * 1.05 + 8)))
  const sH = sentence ? Math.round(Math.min(150, textNeed(c, 'subtitle', [para(sentence)], w, 26) + 10)) : 0
  const rh = 72
  const rowsH = rows.length * rh
  const block = (kicker ? 62 : 0) + tH + 54 + (sH ? sH + 20 : 0) + (rowsH ? 40 + rowsH : 0)
  let y = Math.max(c.M - 10, Math.round((c.H - block) / 2))
  if (kicker) { caps(c, kicker, x, y, w, 44, { size: 20, valign: 'middle' }); y += 64 }
  text(c, 'title', tp, x, y, w, tH, tSize, { weight: 700, lineHeight: 1.06, min: 48, valign: 'bottom', color: ink(c), tracking: -0.5, uppercase: false })
  y += tH + 22
  shape(c, ochre(c), x, y, 150, 8, { animate: 'accent' })
  y += 32
  if (sentence) { text(c, 'subtitle', [para(sentence)], x, y, w, sH, 26, { min: 20, animate: false, color: quiet(c), valign: 'top' }); y += sH + 20 }
  if (!rows.length) return
  y += 40
  shape(c, ink(c), x, y - 6, w, 3, { decorative: true })
  rows.forEach((p, i) => {
    const yy = y + i * rh
    if (i) shape(c, rule(c), x, yy - 2, w, 2, { decorative: true })
    const m = labelled(p)
    if (m) {
      const lw = Math.min(220, Math.round(w * 0.3))
      caps(c, m[1]!, x, yy + 4, lw, rh - 10, { valign: 'middle', size: 17 })
      body(c, [para(m[2]!)], x + lw + 20, yy + 4, w - lw - 20, rh - 10, { size: 20, color: ink(c), valign: 'middle', min: 14 })
    } else body(c, [para(p)], x, yy + 4, w, rh - 10, { size: 20, color: ink(c), valign: 'middle', min: 14 })
  })
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents page: the items numbered in ochre serif (down one column, or two when there are more than four), each name in Oxford-blue serif with its line under it and a rule like a leader closing the row. */
function agendaThr(c: Ctx, s: C<'agenda'>) {
  page(c, 'agenda')
  const x = X0(c), w = RW(c)
  const y0 = head(c, s.title, x, 80, w * 0.7)
  const n = s.items.length
  const cols = n <= 4 ? 1 : 2
  const rows = Math.ceil(n / cols)
  const gap = 110
  const cw = cols === 1 ? Math.round(w * 0.78) : (w - gap) / 2
  const room = c.bottom - y0
  const rh = Math.min(cols === 1 ? 190 : 210, room / rows)
  const top = Math.round(y0 + Math.max(0, room - rh * rows) * 0.3)
  if (cols === 2) shape(c, rule(c), Math.round(x + cw + gap / 2 - 1), top, 2, Math.round(rh * rows - 20), { decorative: true })
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const cx = x + col * (cw + gap), y = top + row * rh
    figure(c, String(i + 1), cx, y + 6, 84, Math.min(86, rh - 24), 60, { color: ochre(c), valign: 'top', min: 30 })
    const tx = cx + 100, tw = cw - 100
    const lh = Math.round(Math.min(it.detail ? rh * 0.52 : rh - 30, textNeed(c, 'heading', [para(it.label)], tw, 34) + 8))
    sub(c, it.label, tx, y + 10, tw, lh, { size: 34 })
    if (it.detail) body(c, [para(it.detail)], tx, y + 14 + lh, tw, Math.max(30, rh - lh - 40), { size: 22, min: 14 })
    shape(c, rule(c), tx, Math.round(y + rh - 14), tw, 2, { decorative: true })
    shape(c, ochre(c), tx + tw - 10, Math.round(y + rh - 18), 10, 10, { rotation: 45, decorative: true })
  })
}

/**
 * The problem in one number: the figure very large in Oxford-blue serif with a gilt rule under it, what it means in serif, and the context as a short numbered list on rules;
 * the photo as a plate at the right.
 */
function bigNumberThr(c: Ctx, s: C<'big-number'>) {
  page(c, 'big-number')
  const x = X0(c), w = RW(c)
  const pw = 560
  const has = photoPlate(c, x + w - pw, 80, pw, c.bottom - 80)
  const lw = has ? w - pw - 100 : w
  const y0 = s.title ? head(c, s.title, x, 80, lw, { size: 52, maxH: 150 }) : 80
  const n = s.context.length
  const labelH = Math.round(Math.min(130, textNeed(c, 'subtitle', [para(s.label)], lw, 32) + 10))
  const ctxNeed = s.context.map((t) => Math.min(120, textNeed(c, 'body', [para(t)], lw - 60, 22) + 8))
  const ctxH = n ? ctxNeed.reduce((a, b) => a + b, 0) + 22 * n : 0
  const room = c.bottom - y0
  const vSize = Math.min(oneLine(c, s.value, lw, 200, 80), Math.max(80, Math.round((room - labelH - ctxH - 90) / 1.1)))
  const vh = Math.round(vSize * 1.08)
  const block = vh + 30 + labelH + (n ? 30 + ctxH : 0)
  let y = Math.round(y0 + Math.max(0, room - block) * 0.35)
  figure(c, s.value, x - 4, y, lw, vh, vSize, { min: 60 })
  y += vh + 10
  shape(c, ochre(c), x, y, 180, 8, { animate: 'accent' })
  y += 20
  text(c, 'subtitle', [para(s.label)], x, y, lw, labelH, 32, { min: 18, animate: false, color: ink(c), weight: 600, valign: 'top' })
  y += labelH + 30
  if (!n) return
  const scale = Math.min(1, (c.bottom - y) / Math.max(1, ctxH))
  s.context.forEach((t, i) => {
    const h = Math.max(32, Math.floor(ctxNeed[i]! * scale))
    shape(c, rule(c), x, y, lw, 2, { decorative: true })
    figure(c, ROMAN[i]!, x, y + 10, 50, 40, 30, { color: ochre(c), valign: 'top', min: 20, italic: true })
    body(c, [para(t)], x + 60, y + 10, lw - 60, h, { size: 22, color: ink(c), min: 14 })
    y += h + Math.floor(22 * scale)
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 12

/** Objectives as index cards on a white sheet: a gilt bookmark ribbon hanging from each card's top, a roman numeral in ochre italic, the objective in serif and its line under it. */
function pillarsThr(c: Ctx, s: C<'pillars'>) {
  page(c, 'pillars')
  const x = X0(c), w = RW(c)
  let y = head(c, s.title, x, 80, w * 0.72)
  if (s.intro) {
    const ip = [para(s.intro)]
    const ih = Math.round(Math.min(110, textNeed(c, 'body', ip, w * 0.78, 22) + 8))
    body(c, ip, x, y - 12, w * 0.78, ih, { size: 22, min: 15 })
    y += ih - 12
  }
  const n = s.pillars.length
  const gap = 40
  const cw = (w - gap * (n - 1)) / n
  const pad = 34
  const hh = Math.round(Math.min(130, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 34))) + 8))
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 23))) + 12
  const minTop = y + 36
  const cardH = Math.round(Math.min(c.bottom - minTop, Math.max(460, 120 + hh + 18 + dh + 30)))
  const top = Math.round(minTop + (c.bottom - minTop - cardH) * 0.4)
  const paper = sheet(c)
  s.pillars.forEach((p, i) => {
    const cx = Math.round(x + i * (cw + gap))
    shape(c, '#000000', cx + 8, top + 10, Math.round(cw), cardH, { opacity: 0.07, decorative: true })
    shape(c, paper, cx, top, Math.round(cw), cardH, { stroke: rule(c), strokeWidth: 2, animate: 'card' })
    shape(c, ink(c), cx, top, Math.round(cw), 8, { decorative: true })
    shape(c, ochre(c), Math.round(cx + cw - 96), top - 6, 44, 116, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0.5, 0.8], [0, 1]], decorative: true })
    figure(c, ROMAN[i]!, cx + pad, top + 30, 150, 74, 60, { color: ochre(c, paper), valign: 'top', min: 36, italic: true })
    sub(c, p.heading, cx + pad, top + 120, cw - 2 * pad, hh, { size: 34 })
    body(c, [para(p.detail)], cx + pad, top + 120 + hh + 18, cw - 2 * pad, cardH - (120 + hh + 18) - 24, { size: 23, min: 14 })
  })
}

/** A booktabs table: a heavy rule over it, a light rule under the header, no vertical lines, every other row a faint gilt wash, and a heavy rule closing it. */
function tableThr(c: Ctx, s: C<'table'>) {
  page(c, 'table')
  const x = X0(c), w = RW(c)
  const y0 = head(c, s.title, x, 80, w * 0.76) + 12
  const room = c.bottom - y0 - 20
  const weights = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.25) : 1))
  const t = fitTable(c, s.header, s.rows, w, room, { max: 38, min: 20, weights })
  shape(c, ink(c), x, y0 - 8, w, 6, { decorative: true })
  c.els.push({ type: 'table', id: c.id(), x, y: y0, width: w, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: 'none', headerColor: ink(c), rowFill: 'none', altRowFill: mix(pal(c).accent, c.bodyBg, 0.88), textColor: ink(c), borderColor: rule(c), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
  shape(c, ink(c), x, Math.min(c.H - 70, y0 + t.h + 4), w, 6, { decorative: true })
}

/**
 * The research gap: what is known on a pale Oxford-blue panel at the left, what is missing on a white sheet edged in gilt at the right, a gilt arrow in a blue disc bridging
 * the two; hollow square markers on the known side, solid gilt squares on the gap side.
 */
function comparisonThr(c: Ctx, s: C<'comparison'>) {
  page(c, 'comparison')
  const x = X0(c), w = RW(c)
  const y0 = head(c, s.title, x, 80, w * 0.74)
  const gut = 110
  const cw = (w - gut) / 2
  const top = y0, ph = c.bottom - top
  const pad = 40
  const fills = [tint(c, 0.92), sheet(c)]
  shape(c, fills[0]!, x, top, Math.round(cw), ph, { animate: 'card' })
  shape(c, fills[1]!, Math.round(x + cw + gut), top, Math.round(cw), ph, { stroke: ochre(c), strokeWidth: 4, animate: 'card' })
  // the bridge
  const bx = Math.round(x + cw + gut / 2), by = Math.round(top + ph / 2)
  shape(c, binding(c), bx - 40, by - 40, 80, 80, { shape: 'ellipse', decorative: true })
  shape(c, GILT(c), bx - 12, by - 20, 30, 40, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  const sides = [s.left, s.right]
  const hh = Math.round(Math.min(120, Math.max(...sides.map((sd) => textNeed(c, 'heading', [para(sd.heading)], cw - 2 * pad, 36))) + 8))
  const most = Math.max(s.left.bullets.length, s.right.bullets.length, 1)
  sides.forEach((sd, k) => {
    const sx = Math.round(x + k * (cw + gut)) + pad, sw = cw - 2 * pad
    sub(c, sd.heading, sx, top + 34, sw, hh, { size: 36, color: k === 0 ? ink(c) : ochreText(c, fills[1]) })
    shape(c, k === 0 ? ink(c) : ochre(c), sx, top + 34 + hh + 12, 64, 5, { decorative: true })
    const ly = top + 34 + hh + 44
    const rh = Math.min(170, (c.bottom - 24 - ly) / most)
    sd.bullets.forEach((b, i) => {
      const y = ly + i * rh
      if (i) shape(c, k === 0 ? mix(ink(c), fills[0]!, 0.8) : rule(c), sx, Math.round(y - 10), sw, 2, { decorative: true })
      if (k === 0) shape(c, 'none', sx, Math.round(y + 12), 18, 18, { stroke: ink(c), strokeWidth: 3, decorative: true })
      else shape(c, ochre(c, fills[1]), sx, Math.round(y + 12), 18, 18, { decorative: true })
      body(c, [para(b)], sx + 40, Math.round(y), sw - 40, Math.round(rh - 18), { size: 24, color: ink(c), min: 14 })
    })
  })
}

/** The method as a row of ruled cards joined by gilt arrows: each card with an Oxford-blue head band, its step number in a blue disc on the band, the step's name in serif and what it does. */
function processThr(c: Ctx, s: C<'process'>) {
  page(c, 'process')
  const x = X0(c), w = RW(c)
  const y0 = head(c, s.title, x, 80, w * 0.74)
  const n = s.steps.length
  const gap = 60
  const cw = (w - gap * (n - 1)) / n
  const pad = 28
  const lh = Math.round(Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 30))) + 8))
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 2 * pad, 22))) + 12
  const minTop = y0 + 30
  const cardH = Math.round(Math.min(c.bottom - minTop, Math.max(420, 76 + lh + 14 + dh + 24)))
  const top = Math.round(minTop + (c.bottom - minTop - cardH) * 0.4)
  const paper = sheet(c)
  const disc = solid(pal(c).primary)
  s.steps.forEach((st, i) => {
    const cx = Math.round(x + i * (cw + gap))
    shape(c, paper, cx, top, Math.round(cw), cardH, { stroke: rule(c), strokeWidth: 2, animate: 'card' })
    shape(c, ink(c), cx, top, Math.round(cw), 10, { decorative: true })
    shape(c, disc, cx + pad - 4, top - 30, 64, 64, { shape: 'ellipse', animate: false })
    text(c, 'metric', [para(String(i + 1))], cx + pad - 4, top - 30, 64, 64, 30, { color: inkOn(c, disc), weight: 700, align: 'center', valign: 'middle', min: 20, animate: false, tracking: 0 })
    sub(c, st.label, cx + pad, top + 56, cw - 2 * pad, lh, { size: 30 })
    body(c, [para(st.detail)], cx + pad, top + 56 + lh + 14, cw - 2 * pad, cardH - (56 + lh + 14) - 20, { size: 22, min: 14 })
    if (i < n - 1) shape(c, ochre(c), Math.round(cx + cw + gap / 2 - 11), Math.round(top + cardH / 2 - 18), 24, 36, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(MPa)" gives "41.2 MPa") */
function reading(s: C<'chart'>, v: number): string {
  if (s.unit) return withUnit(fmt(v), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(v)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  if (cur) return `${cur[1]}${fmt(v)}${cur[2] ? ` ${cur[2]}` : ''}`
  return u === '%' ? `${fmt(v)}%` : `${fmt(v)} ${u}`
}

/**
 * A figure in a ruled plate: the chart in Oxford-blue tints with the first series (or the largest bar or slice) in gilt; at the right, under a heavy rule, the reading to
 * notice: its name in spaced capitals, the figure in serif, a gilt rule and the takeaway.
 */
function chartThr(c: Ctx, s: C<'chart'>) {
  page(c, 'chart')
  const x = X0(c), w = RW(c)
  const y0 = head(c, s.title, x, 80, w * 0.74, { size: 54 })
  const cw = Math.round(w * 0.66)
  shape(c, 'none', x, y0, cw, c.bottom - y0, { stroke: rule(c), strokeWidth: 2, decorative: true })
  const v = s.series[0]?.values ?? []
  const single = s.chartType === 'bar' && s.series.length === 1
  const big = v.length ? v.indexOf(Math.max(...v.slice(0, s.labels.length))) : -1
  const tints = [0, 0.35, 0.55, 0.7, 0.2, 0.45]
  let colors: string[]
  if (single) colors = [mix(ink(c), c.bodyBg, 0.45), ochre(c)]
  else if (isPie(s)) { let k = 0; colors = s.labels.map((_, i) => (i === big ? ochre(c) : mix(ink(c), c.bodyBg, tints[k++ % 6]!))) }
  else colors = s.series.map((_, i) => (i === 0 ? ochre(c) : mix(ink(c), c.bodyBg, tints[(i - 1) % 6]!)))
  const many = isPie(s) ? s.labels.length > 1 : s.series.length > 1
  c.els.push({ type: 'chart', id: c.id(), x: x + 26, y: y0 + 26, width: cw - 52, height: c.bottom - y0 - 52, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: many ? 'bottom' : 'none', ...(single && big >= 0 ? { highlight: [s.labels[big]!] } : {}), animation: { type: 'wipe', delay: 200, duration: 700 } } as never)
  const px = x + cw + 64, pw = x + w - px
  shape(c, ink(c), px, y0, pw, 5, { decorative: true })
  const at = isPie(s) || single ? big : Math.min(v.length, s.labels.length) - 1
  let y = y0 + 30
  const tkNeed = textNeed(c, 'body', [para(s.takeaway)], pw, 22) + 10
  if (at >= 0 && v[at] !== undefined) {
    const cap = isPie(s) || single ? (s.labels[at] ?? '') : [s.series[0]!.name, s.labels[at] ?? ''].filter(Boolean).join(' · ')
    const capH = Math.round(Math.min(80, textNeed(c, 'caption', [para(cap.toUpperCase())], pw, 16) + 8))
    caps(c, cap, px, y, pw, capH)
    y += capH + 10
    const rd = reading(s, v[at]!)
    const fs = oneLine(c, rd, pw, 84, 36)
    figure(c, rd, px, y, pw, Math.round(fs * 1.2), fs, { valign: 'top', min: 32 })
    y += Math.round(fs * 1.2) + 18
    shape(c, ochre(c), px, y, 80, 6, { decorative: true })
    y += 30
  }
  body(c, [para(s.takeaway)], px, y, pw, Math.max(60, Math.min(tkNeed, c.bottom - y)), { size: 22, color: ink(c), min: 14 })
}

/** Key findings as result cards: each headed by an Oxford-blue block holding the figure in large serif, a gilt strip under it, then the finding's name in serif and its note. */
function metricsThr(c: Ctx, s: C<'metrics'>) {
  page(c, 'metrics')
  const x = X0(c), w = RW(c)
  const y0 = head(c, s.title, x, 80, w * 0.74)
  const n = s.metrics.length
  const gap = 40
  const cw = (w - gap * (n - 1)) / n
  const pad = 30
  const fill = solid(pal(c).primary)
  const fs = Math.min(...s.metrics.map((m) => oneLine(c, m.value, cw - 2 * pad, 96, 40)))
  const bh = Math.round(fs * 1.25 + 60)
  const lh = Math.round(Math.min(120, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 30))) + 8))
  const dh = s.metrics.some((m) => m.detail) ? Math.round(Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw - 2 * pad, 20) : 0))) + 10) : 0
  const room = c.bottom - y0
  const cardH = Math.round(Math.min(room, bh + 8 + 30 + lh + (dh ? 14 + dh : 0) + 30))
  const top = Math.round(y0 + Math.max(0, room - cardH) * 0.4)
  const paper = sheet(c)
  s.metrics.forEach((m, i) => {
    const cx = Math.round(x + i * (cw + gap))
    shape(c, paper, cx, top, Math.round(cw), cardH, { stroke: rule(c), strokeWidth: 2, animate: 'card' })
    shape(c, fill, cx, top, Math.round(cw), bh, { animate: false })
    shape(c, ochre(c), cx, top + bh, Math.round(cw), 8, { decorative: true })
    figure(c, m.value, cx + pad, top + 20, cw - 2 * pad, bh - 40, fs, { color: inkOn(c, fill), valign: 'middle', min: 36 })
    const ly = top + bh + 8 + 26
    sub(c, m.label, cx + pad, ly, cw - 2 * pad, lh, { size: 30 })
    if (m.detail) text(c, 'caption', [para(m.detail)], cx + pad, ly + lh + 12, cw - 2 * pad, Math.max(30, cardH - (ly - top) - lh - 12 - 18), 20, { min: 14, color: quiet(c), animate: false })
  })
}

/** Discussion beside a mounted plate: the picture on its mat down the left, then the heading and the points numbered in ochre serif on thin rules. */
function splitThr(c: Ctx, s: C<'split-image-text'>) {
  page(c, 'split-image-text')
  const x = X0(c), w = RW(c)
  const pw = Math.round(w * 0.4)
  plate(c, x + 8, 84, pw - 8, c.bottom - 84, (ix, iy, iw, ih) => contentImage(c, s, ix, iy, iw, ih, 0))
  const tx = x + pw + 84, tw = x + w - tx
  const y0 = head(c, s.title, tx, 80, tw, { size: 50, maxH: 200 })
  const n = s.bullets.length
  const needs = s.bullets.map((b) => Math.min(190, textNeed(c, 'body', [para(b)], tw - 70, 23) + 10))
  const total = needs.reduce((a, b) => a + b, 0) + 34 * n
  const scale = Math.min(1, (c.bottom - y0) / total)
  let y = y0
  s.bullets.forEach((b, i) => {
    const h = Math.max(36, Math.floor(needs[i]! * scale))
    shape(c, i === 0 ? ink(c) : rule(c), tx, y, tw, i === 0 ? 3 : 2, { decorative: true })
    figure(c, String(i + 1), tx, y + 14, 54, 46, 38, { color: ochre(c), valign: 'top', min: 24 })
    body(c, [para(b)], tx + 70, y + 16, tw - 70, h, { size: 23, color: ink(c), min: 14 })
    y += h + Math.floor(34 * scale)
  })
}

/** Conclusion and future scope along a line: the first stage a solid Oxford-blue node (what the thesis concluded), the later ones gilt rings (what comes next), an arrow at the end; each name above the line, its note under it. */
function timelineThr(c: Ctx, s: C<'timeline'>) {
  page(c, 'timeline')
  const x = X0(c), w = RW(c)
  const y0 = head(c, s.title, x, 80, w * 0.74)
  const n = s.steps.length
  const cw = w / n
  const lh = Math.round(Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 40, 36))) + 8))
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 40, 23))) + 12
  const block = lh + 30 + 44 + dh
  const room = c.bottom - (y0 + 10)
  const T = Math.round(y0 + 10 + Math.max(0, room - block) * 0.4)
  const ly = T + lh + 30
  shape(c, ink(c), x, ly - 3, w - 30, 6, { animate: 'accent' })
  shape(c, ink(c), x + w - 34, ly - 17, 34, 34, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  const paper = sheet(c)
  s.steps.forEach((st, i) => {
    const cx = Math.round(x + i * cw)
    if (i === 0) shape(c, ink(c), cx, ly - 18, 36, 36, { shape: 'ellipse', decorative: true })
    else shape(c, paper, cx, ly - 18, 36, 36, { shape: 'ellipse', stroke: ochre(c), strokeWidth: 6, decorative: true })
    sub(c, st.label, cx, T, cw - 40, lh, { size: 36, valign: 'bottom', color: i === 0 ? ink(c) : ochreText(c) })
    if (i) shape(c, rule(c), cx - 20, ly + 40, 2, Math.max(40, c.bottom - ly - 50), { decorative: true })
    body(c, [para(st.detail)], cx, ly + 44, cw - 40, c.bottom - ly - 44, { size: 23, color: ink(c), min: 14 })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'thr-contents': { draw: agendaThr, fits: wide } },
    'big-number': { 'thr-statement': { draw: bigNumberThr, own: true, fits: bigFits } },
    pillars: { 'thr-objectives': { draw: pillarsThr, fits: wide } },
    table: { 'thr-booktabs': { draw: tableThr, fits: wide } },
    comparison: { 'thr-gap': { draw: comparisonThr, fits: wide } },
    process: { 'thr-method': { draw: processThr, fits: wide } },
    chart: { 'thr-figure': { draw: chartThr, fits: wide } },
    metrics: { 'thr-findings': { draw: metricsThr, fits: wide } },
    'split-image-text': { 'thr-plate': { draw: splitThr, fits: wide } },
    timeline: { 'thr-scope': { draw: timelineThr, fits: wide } },
  },
  covers: { 'thr-cover': { draw: coverThr, fits: wide } },
}
