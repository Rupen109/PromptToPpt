import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, inner, mix, n2, pal, para, picture, seriesStats, shape, text, textNeed, withUnit, contentImage, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 11, Reports (2026-12-17, a FREE DOWNLOAD template): the compositions of one template, none shared with any other.
 *  · QUARTERLY CLEAN (light)  qcl-*  a quarterly business review set like a newspaper's business pages: white paper, a heavy-and-thin masthead rule at the top of every
 *    slide and a thin rule at the foot, columns divided by thin vertical column rules, serif headlines and big serif figures in deep navy, the charts given most of the
 *    slide, and exactly ONE orange highlight per slide (the first figure, the last bar, the lead item). Pictures sit inside the column grid, square-cornered, like press photos.
 * Every word and figure a composition writes comes from the slide's own content; the ornaments are rules and blocks only. All need a wide (16:9) canvas; elsewhere the slide
 * type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')

/** the ink: the design's navy when it reads as near-black on the paper, else the design's own text colour */
const ink = (c: Ctx) => { const p = pal(c).primary; return !isDarkBg(c) && contrastRatio(p, c.bodyBg) >= 9 ? p : pal(c).textPrimary }
/** a colour moved toward the ink until it reads at `need` on the paper */
function deepen(c: Ctx, hex: string, need: number): string {
  let x = hex
  for (let i = 0; i < 16 && contrastRatio(x, c.bodyBg) < need; i++) x = mix(x, ink(c), 0.12)
  return x
}
/** the one orange: as a mark (bars, blocks) and as large figures it only has to show (3:1); small orange text is deepened to 4.5:1 */
const orange = (c: Ctx) => deepen(c, pal(c).accent, 3)
const orangeText = (c: Ctx) => deepen(c, pal(c).accent, 4.5)
/** quiet supporting text, still well above 4.5:1 */
const quiet = (c: Ctx) => deepen(c, mix(ink(c), c.bodyBg, 0.34), 5.5)
/** the thin column rules and row rules */
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.8)
/** navy tints for the bars that are not the highlight */
const navyTint = (c: Ctx, t: number) => mix(ink(c), c.bodyBg, t)

// ─────────────────────────── the signature ───────────────────────────

/** The masthead: a heavy rule with a thin rule under it across the top of the page, and a thin rule across the foot. Locked decoration. */
function masthead(c: Ctx) {
  const x = c.M, w = inner(c)
  shape(c, ink(c), x, 40, w, 8, { decorative: true })
  shape(c, ink(c), x, 56, w, 2, { decorative: true })
  shape(c, rule(c), x, c.H - 46, w, 2, { decorative: true })
}
/** a vertical column rule */
const colRule = (c: Ctx, x: number, y: number, h: number) => shape(c, rule(c), Math.round(x) - 1, y, 2, Math.max(2, h), { animate: false })
/** a horizontal rule: thin (row) or heavy (top of a block) */
const hRule = (c: Ctx, x: number, y: number, w: number, heavy = false) => shape(c, heavy ? ink(c) : rule(c), x, y, w, heavy ? 6 : 2, { animate: false })

/** small spaced capitals (a kicker over a headline, the name over a figure) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { color: o.color ?? quiet(c), uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The headline of every content slide: a serif in deep navy, sentence case, with an optional orange kicker over it. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) { caps(c, o.kicker, x, top, w, 30, { color: orangeText(c) }); top += 42 }
  const size = o.size ?? 64
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, textNeed(c, 'title', ps, w, size) * 1.04 + 4)))
  text(c, 'title', ps, x, top, w, h, size, { weight: 400, tracking: 0, lineHeight: 1.08, min: 40, valign: 'top', color: ink(c) })
  return top + h
}
/** a serif sub-headline (an item's name) */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 30, { weight: 400, uppercase: false, tracking: 0, min: 22, animate: false, lineHeight: 1.12, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** body copy */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 18, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a big serif figure */
const figure = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; min?: number } = {}) =>
  text(c, 'metric', [para(t)], x, y, w, h, size, { weight: 400, tracking: 0, lineHeight: 1, min: o.min ?? 36, valign: o.valign ?? 'bottom', align: o.align ?? 'left', color: o.color ?? ink(c) })
/** the largest size (up to `max`) at which a figure stays on one line in `w`, with a margin for a wider stand-in font */
function oneLine(c: Ctx, t: string, w: number, max: number, min = 40): number {
  let size = max
  while (size > min && textNeed(c, 'metric', [para(t)], w * 0.9, size) > size * 1.3) size -= 4
  return size
}
/** the parts of a subtitle written with separators ("Quarterly report · Revenue up 14% · Calder Outdoor Co.") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
/** a press photo inside the grid: the slide's own picture, square-cornered */
function pressPhoto(c: Ctx, x: number, y: number, w: number, h: number) {
  if (!c.photo) return false
  picture(c, c.photo, x, y, w, h, { kb: false, radius: 0 })
  return true
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: a front page. The nameplate row between a heavy and a thin rule (the kicker at the left, the date line at the right), the headline very large in the
 *  left columns with a short orange bar under it, the deck line below, the byline at the foot; the press photo in the right columns behind a column rule. */
function coverTitle(c: Ctx, s: Cover) {
  const x = c.M, w = inner(c)
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 44 ? ps[0]! : ''
  const rest = kicker ? ps.slice(1) : ps
  const line = rest[0] ?? ''
  const foot = rest.slice(1)
  const dateline = foot.length >= 2 && foot[foot.length - 1]!.length <= 48 ? foot[foot.length - 1]! : ''
  const byline = dateline ? foot.slice(0, -1) : foot
  // the nameplate row
  shape(c, ink(c), x, c.M - 24, w, 12, { decorative: true })
  if (kicker) caps(c, kicker, x, c.M + 2, w * 0.55, 40, { color: ink(c), size: 20, valign: 'middle' })
  if (dateline) caps(c, dateline, x + w * 0.45, c.M + 2, w * 0.55, 40, { align: 'right', valign: 'middle', size: 18 })
  shape(c, ink(c), x, c.M + 56, w, 2, { decorative: true })
  const top = c.M + 100
  const footY = c.bottom - 40
  const has = !!c.photo
  const lw = has ? Math.round(w * 0.56) : Math.round(w * 0.8)
  const gut = 80
  if (has) {
    pressPhoto(c, x + lw + gut, top, w - lw - gut, footY - 36 - top)
    colRule(c, x + lw + gut / 2, top, footY - 36 - top)
  }
  // the headline, the orange bar, the deck line
  const size = 150
  const tp = [para(s.title)]
  const th = Math.round(Math.min(480, Math.max(size * 1.15, textNeed(c, 'title', tp, lw, size) * 1.04 + 6)))
  text(c, 'title', tp, x, top, lw, th, size, { weight: 400, tracking: -1, lineHeight: 1.02, valign: 'top', min: 60, color: ink(c) })
  shape(c, orange(c), x, top + th + 26, 140, 12, { animate: 'accent' })
  if (line) body(c, [para(line)], x, top + th + 70, lw * 0.94, Math.max(60, footY - 60 - (top + th + 70)), { size: 28, color: quiet(c), min: 20 })
  // the byline at the foot, over a thin rule
  hRule(c, x, footY - 36, has ? lw : w)
  if (byline.length) {
    const [first, ...more] = byline
    text(c, 'caption', [{ runs: [{ text: first!, bold: true, color: ink(c) }, ...(more.length ? [{ text: ` · ${more.join(' · ')}`, color: quiet(c) }] : [])] }], x, footY - 18, has ? lw : w, 50, 20, { min: 16, valign: 'top', animate: false })
  }
  shape(c, ink(c), x, c.H - 52, w, 6, { decorative: true })
}

/** Section: a section front. A heavy rule at the top, the section name very large in the left columns over a short orange bar, its line under it; the press photo in
 *  the right columns behind a column rule, or two columns of grey "copy" bars when there is none. */
function coverSection(c: Ctx, s: Cover) {
  const x = c.M, w = inner(c)
  shape(c, ink(c), x, c.M - 24, w, 12, { decorative: true })
  shape(c, ink(c), x, c.M - 4, w, 2, { decorative: true })
  shape(c, ink(c), x, c.H - 52, w, 6, { decorative: true })
  const top = c.M + 40, foot = c.bottom - 10
  const lw = Math.round(w * 0.54), gut = 80
  if (!pressPhoto(c, x + lw + gut, top, w - lw - gut, foot - top)) {
    // greyed "copy" in two narrow columns: a newspaper page with no words of its own
    const cx = x + lw + gut, cw = (w - lw - gut - 48) / 2
    for (let k = 0; k < 2; k++) for (let i = 0, y = top + 10; y < foot - 20; i++, y += 34) shape(c, mix(ink(c), c.bodyBg, 0.9), cx + k * (cw + 48), y, i % 7 === 6 ? cw * 0.55 : cw, 12, { decorative: true })
  }
  colRule(c, x + lw + gut / 2, top, foot - top)
  const size = 104
  const tp = [para(s.title)]
  const th = Math.round(Math.min(380, Math.max(size * 1.15, textNeed(c, 'title', tp, lw, size) * 1.04 + 6)))
  const sh = s.subtitle ? Math.min(170, textNeed(c, 'body', [para(s.subtitle)], lw, 24) + 12) : 0
  const y = Math.round(top + (foot - top - (th + 40 + (sh ? 30 + sh : 0))) * 0.5)
  shape(c, orange(c), x, y, 140, 12, { animate: 'accent' })
  text(c, 'title', tp, x, y + 40, lw, th, size, { weight: 400, tracking: -1, lineHeight: 1.04, valign: 'top', min: 56, color: ink(c) })
  if (s.subtitle) body(c, [para(s.subtitle)], x, y + 40 + th + 30, lw, sh, { size: 24 })
}

/** Closing: the closing words very large in the left columns over a short orange bar, the contact lines as a ruled box under them (a spaced-capital label at the left of
 *  each "Label: value" line); the press photo in the right columns behind a column rule. */
function coverClosing(c: Ctx, s: Cover) {
  const x = c.M, w = inner(c)
  shape(c, ink(c), x, c.M - 24, w, 12, { decorative: true })
  shape(c, ink(c), x, c.M - 4, w, 2, { decorative: true })
  shape(c, ink(c), x, c.H - 52, w, 6, { decorative: true })
  const top = c.M + 40, foot = c.bottom - 10
  const has = !!c.photo
  const lw = has ? Math.round(w * 0.56) : w, gut = 80
  if (has) { pressPhoto(c, x + lw + gut, top, w - lw - gut, foot - top); colRule(c, x + lw + gut / 2, top, foot - top) }
  const ps = parts(s.subtitle).slice(0, 4)
  const rh = 72
  const boxH = ps.length * rh
  const size = 120
  const tp = [para(s.title)]
  const room = foot - top - (boxH ? boxH + 60 : 0) - 40
  const th = Math.round(Math.min(room, Math.max(size * 1.15, textNeed(c, 'title', tp, lw, size) * 1.04 + 6)))
  const ty = Math.round(top + Math.max(0, room - th) * 0.4)
  text(c, 'title', tp, x, ty, lw, th, size, { weight: 400, tracking: -1, lineHeight: 1.02, valign: 'bottom', min: 56, color: ink(c) })
  shape(c, orange(c), x, ty + th + 22, 140, 12, { animate: 'accent' })
  if (!ps.length) return
  const by = foot - boxH
  hRule(c, x, by - 4, lw, true)
  ps.forEach((p, i) => {
    const y = by + i * rh + 6
    if (i) hRule(c, x, y - 6, lw)
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    if (m) {
      caps(c, m[1]!, x, y, 220, rh - 8, { valign: 'middle' })
      body(c, [para(m[2]!)], x + 240, y, lw - 240, rh - 8, { size: 18, color: ink(c), valign: 'middle', min: 16 })
    } else body(c, [para(p)], x, y, lw, rh - 8, { size: 18, color: ink(c), valign: 'middle', min: 16 })
  })
}

function coverQcl(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a newspaper's "inside" box: the items in columns divided by column rules (down the first column, then the next), each with a big serif numeral
 *  (the first in orange), its name in serif and its line under it, on thin row rules. Up to four items stand side by side as tall columns. */
function agendaQcl(c: Ctx, s: C<'agenda'>) {
  masthead(c)
  const y0 = head(c, s.title, c.M, c.M + 6, inner(c) * 0.7) + 44
  const n = s.items.length
  const cols = n <= 4 ? n : 2
  const rows = Math.ceil(n / cols)
  const gap = 80
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const room = c.bottom - y0
  for (let k = 1; k < cols; k++) colRule(c, c.M + k * (cw + gap) - gap / 2, y0, room)
  if (rows === 1) {
    s.items.forEach((it, i) => {
      const x = c.M + i * (cw + gap)
      hRule(c, x, y0, cw, true)
      figure(c, n2(i), x, y0 + 30, cw, 130, 120, { valign: 'top', ...(i === 0 ? { color: orange(c) } : {}) })
      const lh = Math.min(130, textNeed(c, 'heading', [para(it.label)], cw, 34) + 10)
      sub(c, it.label, x, y0 + 190, cw, lh, { size: 34 })
      if (it.detail) body(c, [para(it.detail)], x, y0 + 190 + lh + 16, cw, c.bottom - (y0 + 190 + lh + 16), { size: 20 })
    })
    return
  }
  const rh = Math.min(220, room / rows)
  const top = Math.round(y0 + (room - rh * rows) * 0.3)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const x = c.M + col * (cw + gap), y = top + row * rh
    hRule(c, x, y, cw, row === 0)
    const nx = 130
    figure(c, n2(i), x, y + 22, nx - 16, Math.min(90, rh - 40), 72, { valign: 'top', min: 40, ...(i === 0 ? { color: orange(c) } : {}) })
    const lh = Math.min(rh * 0.5, textNeed(c, 'heading', [para(it.label)], cw - nx, 36) + 8)
    sub(c, it.label, x + nx, y + 24, cw - nx, lh, { size: 36 })
    if (it.detail) body(c, [para(it.detail)], x + nx, y + 24 + lh + 8, cw - nx, rh - 24 - lh - 18, { size: 21, min: 16 })
  })
}

/** The quarter at a glance as a scoreboard: a heavy rule over a row of columns divided by column rules; in each the figure's name in spaced capitals, the figure very large
 *  in serif (the first in orange), a short rule and its note; a thin rule closes the row. */
function metricsQcl(c: Ctx, s: C<'metrics'>) {
  masthead(c)
  const y0 = head(c, s.title, c.M, c.M + 6, inner(c) * 0.72) + 40
  const n = s.metrics.length
  const gap = 80
  const cw = (inner(c) - gap * (n - 1)) / n
  const lh = Math.min(84, Math.max(...s.metrics.map((m) => textNeed(c, 'caption', [para(m.label.toUpperCase())], cw, 18))) + 10)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(150, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], cw, 20) : 0))) + 12) : 0
  const fs = Math.min(...s.metrics.map((m) => oneLine(c, m.value, cw, 132, 48)))
  const vh = Math.round(fs * 1.25)
  const block = 40 + lh + 28 + vh + 30 + (dh ? 26 + dh : 0) + 40
  const room = c.bottom - y0
  const T = Math.round(y0 + Math.max(0, room - block) * 0.5)
  hRule(c, c.M, T, inner(c), true)
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    if (i) colRule(c, x - gap / 2, T + 30, block - 30)
    caps(c, m.label, x, T + 40, cw, lh, { color: ink(c), size: 18, valign: 'bottom' })
    const vy = T + 40 + lh + 28
    figure(c, m.value, x, vy, cw, vh, fs, { min: 40, ...(i === 0 ? { color: orange(c) } : {}) })
    shape(c, i === 0 ? orange(c) : ink(c), x, vy + vh + 22, 56, 4, { animate: false })
    if (m.detail) text(c, 'caption', [para(m.detail)], x, vy + vh + 52, cw, dh, 20, { min: 16, color: quiet(c), animate: false })
  })
  hRule(c, c.M, T + block, inner(c))
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** a chart figure with its unit: the chart's own, else a short unit written in brackets at the end of its title ("($M)" gives "$48.6M", "(%)" gives "41%") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  if (cur) return `${cur[1]}${fmt(x)}${cur[2] ? (cur[2].length <= 2 ? cur[2] : ` ${cur[2]}`) : ''}`
  return u === '%' || u.length <= 2 ? `${fmt(x)}${u}` : `${fmt(x)} ${u}`
}
const pctUnit = (s: C<'chart'>) => s.unit === '%' || /\(\s*%\s*\)\s*$/.test(s.title)

/** Chart first: the takeaway as the standfirst under the headline, the chart across most of the page in navy tints with ONE orange mark (the last bar, the first line,
 *  the largest slice), and a narrow margin column behind a column rule with the reading: the latest (or largest) figure in big serif and the change across the range. */
function chartQcl(c: Ctx, s: C<'chart'>) {
  masthead(c)
  const range = !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : undefined
  let y = head(c, s.title, c.M, c.M + 6, inner(c) * 0.76, { kicker: range && range.length <= 50 ? range : undefined, size: 58 })
  const sp = [para(s.takeaway)]
  const tw = inner(c) * 0.76
  const tkh = Math.min(116, textNeed(c, 'body', sp, tw, 22) + 8)
  body(c, sp, c.M, y + 14, tw, tkh, { size: 22, min: 18 })
  y += 14 + tkh + 34
  const cw = Math.round(inner(c) * 0.74)
  const single = s.chartType === 'bar' && s.series.length === 1
  const v = s.series[0]?.values ?? []
  let colors: string[]
  let highlight: string[] | undefined
  if (single) { colors = [navyTint(c, 0.62), orange(c)]; const at = Math.min(v.length, s.labels.length) - 1; highlight = at >= 0 ? [s.labels[at]!] : undefined }
  else if (isPie(s)) { const big = v.indexOf(Math.max(...v)); const tints = [0, 0.3, 0.52, 0.7, 0.16, 0.42]; let k = 0; colors = s.labels.map((_, i) => (i === big ? orange(c) : navyTint(c, tints[k++ % 6]!))) }
  else colors = s.series.map((_, i) => (i === 0 ? orange(c) : navyTint(c, [0, 0.45, 0.65][(i - 1) % 3]!)))
  const many = isPie(s) ? s.labels.length > 1 : s.series.length > 1
  c.els.push({ type: 'chart', id: c.id(), x: c.M, y, width: cw, height: c.bottom - y, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: many ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the margin column: the reading
  const gx = c.M + cw + 56
  colRule(c, gx, y, c.bottom - y)
  const px = gx + 56, pw = c.W - c.M - px
  hRule(c, px, y, pw, true)
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  if (at < 0 || v[at] === undefined) return
  let ry = y + 30
  const cap = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
  const capH = Math.min(70, textNeed(c, 'caption', [para(cap.toUpperCase())], pw, 16) + 8)
  caps(c, cap, px, ry, pw, capH)
  ry += capH + 8
  const rd = reading(s, v[at]!)
  figure(c, rd, px, ry, pw, 120, oneLine(c, rd, pw, 96), { valign: 'top', min: 40 })
  ry += 150
  if (isPie(s)) {
    const k = Math.min(s.labels.length, v.length, 6)
    const rh2 = Math.min(64, (c.bottom - ry) / Math.max(1, k))
    for (let i = 0; i < k; i++) {
      const yy = ry + i * rh2
      hRule(c, px, yy, pw)
      shape(c, colors[i]!, px, yy + rh2 / 2 - 8, 16, 16, { animate: false })
      body(c, [para(s.labels[i]!)], px + 30, yy + 4, pw * 0.62 - 30, rh2 - 8, { size: 18, color: ink(c), valign: 'middle', min: 14 })
      body(c, [para(reading(s, v[i]!))], px + pw * 0.62, yy + 4, pw * 0.38, rh2 - 8, { size: 18, color: ink(c), weight: 700, align: 'right', valign: 'middle', min: 14 })
    }
    return
  }
  const st = seriesStats(s)
  if (!timeLike(s) || pctUnit(s) || st.change === undefined || Math.abs(st.change) < 0.5) return
  hRule(c, px, ry, pw)
  ry += 28
  const ch = `${st.change > 0 ? '+' : '−'}${Math.abs(st.change) >= 10 ? Math.round(Math.abs(st.change)) : Math.round(Math.abs(st.change) * 10) / 10}%`
  figure(c, ch, px, ry, pw, 76, 60, { valign: 'top', min: 32 })
  ry += 90
  caps(c, `${s.labels[0]} → ${s.labels[Math.min(v.length, s.labels.length) - 1]}`, px, ry, pw, 60)
}

/** a figure written in a cell ("$48.6M", "+14%", "212k"): its value; null when there is none */
function cellFigure(t: string): number | null {
  const m = t.match(/(?<![A-Za-z\d.,])([+−–-])?\s?[₹$€£]?\s?(\d+(?:,\d{3})*(?:\.\d+)?)/)
  if (!m) return null
  const v = Number.parseFloat(m[2]!.replace(/,/g, ''))
  if (!Number.isFinite(v)) return null
  return m[1] && m[1] !== '+' ? -v : v
}
/** the one orange cell: the last numeric column of a total row, else the largest figure of the last numeric column */
function orangeCell(s: C<'table'>): { row: number; column: number } | null {
  if (s.header.length < 2) return null
  const numeric = (i: number) => s.rows.filter((r) => cellFigure(r[i] ?? '') !== null).length >= Math.max(2, s.rows.length - 1)
  const cols = s.header.map((_, i) => i).filter((i) => i > 0 && numeric(i))
  if (!cols.length) return null
  const col = cols[cols.length - 1]!
  const total = s.rows.findIndex((r) => /^(total|overall|all|group|company)\b/i.test((r[0] ?? '').trim()))
  if (total >= 0 && cellFigure(s.rows[total]![col] ?? '') !== null) return { row: total, column: col }
  const vals = s.rows.map((r) => cellFigure(r[col] ?? '') ?? Number.NaN)
  const best = vals.reduce((bi, x, i) => (Number.isFinite(x) && (bi < 0 || x > vals[bi]!) ? i : bi), -1)
  return best >= 0 ? { row: best, column: col } : null
}
/** The figures table of a business page: a heavy rule over it, open rows divided by thin rules, a faint navy band on every other row, the header in serif, and ONE cell
 *  in pale orange (the total's last figure); a thin rule closes it. */
function tableQcl(c: Ctx, s: C<'table'>) {
  masthead(c)
  const y0 = head(c, s.title, c.M, c.M + 6, inner(c) * 0.76) + 56
  const room = c.bottom - y0 - 20
  const weights = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.6 : 1.3) : 1))
  const t = fitTable(c, s.header, s.rows, inner(c), room, { max: 44, min: 20, weights })
  const y = y0 + Math.round(Math.max(0, room - t.h) * 0.3)
  const hl = orangeCell(s)
  hRule(c, c.M, y - 14, inner(c), true)
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: 'none', headerColor: ink(c), rowFill: 'none', altRowFill: mix(ink(c), c.bodyBg, 0.955), textColor: ink(c), borderColor: rule(c), ...(hl ? { highlights: [{ ...hl, fill: mix(pal(c).accent, '#FFFFFF', 0.72) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** A feature page: the press photo down the left columns, a column rule, and at the right the headline over numbered paragraphs on thin rules (the first numeral in orange). */
function splitQcl(c: Ctx, s: C<'split-image-text'>) {
  masthead(c)
  const top = c.M + 6
  const pw = Math.round(inner(c) * 0.42)
  contentImage(c, s, c.M, top, pw, c.bottom - top, 0)
  colRule(c, c.M + pw + 48, top, c.bottom - top)
  const x = c.M + pw + 96, w = c.W - c.M - x
  const y0 = head(c, s.title, x, top, w, { size: 56 }) + 36
  const n = s.bullets.length
  const rh = Math.min(180, (c.bottom - y0) / Math.max(1, n))
  s.bullets.forEach((b, i) => {
    const y = y0 + i * rh
    hRule(c, x, y, w, i === 0)
    figure(c, String(i + 1), x, y + 18, 60, 60, 52, { valign: 'top', min: 32, ...(i === 0 ? { color: orange(c) } : {}) })
    body(c, [para(b)], x + 76, y + 22, w - 76, rh - 34, { size: 24, color: i === 0 ? ink(c) : quiet(c), weight: i === 0 ? 600 : 400, min: 18 })
  })
}

/** Two sides as two columns of copy divided by a column rule: a heavy rule and a serif heading over each (an orange bar on the left one), the points as rows on thin rules,
 *  each with a small square marker. */
function comparisonQcl(c: Ctx, s: C<'comparison'>) {
  masthead(c)
  const y0 = head(c, s.title, c.M, c.M + 6, inner(c) * 0.72) + 48
  const gap = 112
  const cw = (inner(c) - gap) / 2
  colRule(c, c.M + cw + gap / 2, y0, c.bottom - y0)
  const sides = [s.left, s.right]
  const hh = Math.min(110, Math.max(...sides.map((sd) => textNeed(c, 'heading', [para(sd.heading)], cw, 40))) + 10)
  const most = Math.max(s.left.bullets.length, s.right.bullets.length, 1)
  sides.forEach((sd, k) => {
    const x = c.M + k * (cw + gap)
    hRule(c, x, y0, cw, true)
    if (k === 0) shape(c, orange(c), x, y0, 120, 6, { animate: 'accent' })
    sub(c, sd.heading, x, y0 + 26, cw, hh, { size: 40 })
    const ly = y0 + 26 + hh + 24
    const rh = Math.min(180, (c.bottom - ly) / most)
    sd.bullets.forEach((b, i) => {
      const y = ly + i * rh
      if (i) hRule(c, x, y, cw)
      shape(c, k === 0 ? orange(c) : ink(c), x, y + 34, 16, 16, { animate: false })
      body(c, [para(b)], x + 44, y + 18, cw - 44, rh - 26, { size: 24, color: ink(c), min: 18 })
    })
  })
}

/** The headline figure: the number huge in orange serif in the left columns, what it is under it, the context as short columns along the foot (divided by column rules,
 *  under a heavy rule); the press photo in the right columns. */
function bigNumberQcl(c: Ctx, s: C<'big-number'>) {
  masthead(c)
  const top = c.M + 6
  const has = !!c.photo
  const pw = has ? Math.round(inner(c) * 0.36) : 0
  if (has) { pressPhoto(c, c.W - c.M - pw, top, pw, c.bottom - top); colRule(c, c.W - c.M - pw - 48, top, c.bottom - top) }
  const x = c.M, w = inner(c) - (has ? pw + 96 : 0)
  const y0 = s.title ? head(c, s.title, x, top, w, { size: 52 }) + 6 : top
  const n = s.context.length
  const gap = 56
  const ccw = n ? (w - gap * (n - 1)) / n : w
  const ctxH = n ? Math.min(230, Math.max(...s.context.map((t) => textNeed(c, 'body', [para(t)], ccw, 20))) + 40) : 0
  const labelH = Math.min(120, textNeed(c, 'body', [para(s.label)], w, 24) + 10)
  const vh = Math.max(160, c.bottom - (n ? ctxH + 40 : 0) - labelH - 24 - y0)
  figure(c, s.value, x, y0, w, vh, 250, { color: orange(c), min: 90 })
  body(c, [para(s.label)], x, y0 + vh + 12, w, labelH, { size: 24, color: ink(c), min: 20 })
  if (!n) return
  const ty = c.bottom - ctxH
  hRule(c, x, ty, w, true)
  s.context.forEach((t, i) => {
    const cx = x + i * (ccw + gap)
    if (i) colRule(c, cx - gap / 2, ty + 24, ctxH - 24)
    body(c, [para(t)], cx, ty + 24, ccw, ctxH - 24, { size: 20, color: ink(c), min: 16 })
  })
}

/** Priorities as an article in three or four columns: the intro as the standfirst under the headline, then a heavy rule and the columns divided by column rules, each
 *  with a serif numeral (the first in orange), its heading in serif and its copy. */
function pillarsQcl(c: Ctx, s: C<'pillars'>) {
  masthead(c)
  let y = head(c, s.title, c.M, c.M + 6, inner(c) * 0.72)
  if (s.intro) {
    const ip = [para(s.intro)]
    const ih = Math.min(120, textNeed(c, 'body', ip, inner(c) * 0.76, 22) + 8)
    body(c, ip, c.M, y + 14, inner(c) * 0.76, ih, { size: 22, min: 18 })
    y += 14 + ih
  }
  const n = s.pillars.length
  const gap = 80
  const cw = (inner(c) - gap * (n - 1)) / n
  const hh = Math.min(130, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw, 40))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw, 23))) + 12
  const block = 30 + 130 + hh + 18 + dh
  const room = c.bottom - (y + 44)
  const T = Math.round(y + 44 + Math.max(0, room - block) * 0.45)
  hRule(c, c.M, T, inner(c), true)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    if (i) colRule(c, x - gap / 2, T + 30, c.bottom - T - 30)
    figure(c, n2(i), x, T + 30, cw, 120, 110, { valign: 'top', min: 40, ...(i === 0 ? { color: orange(c) } : {}) })
    sub(c, p.heading, x, T + 160, cw, hh, { size: 40 })
    body(c, [para(p.detail)], x, T + 160 + hh + 18, cw, c.bottom - (T + 160 + hh + 18), { size: 23 })
  })
}

/** The dates along a heavy rule: each step's label in serif above the line with a square marker on it (the first in orange), its note under the line in a column, the
 *  columns divided by column rules. */
function timelineQcl(c: Ctx, s: C<'timeline'>) {
  masthead(c)
  const n = s.steps.length
  const kicker = `${s.steps[0]!.label} → ${s.steps[n - 1]!.label}`
  const y0 = head(c, s.title, c.M, c.M + 6, inner(c) * 0.72, { kicker: kicker.length <= 50 ? kicker : undefined })
  const gap = 64
  const cw = (inner(c) - gap * (n - 1)) / n
  const lh = Math.min(120, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw, 44))) + 8)
  const dh = Math.min(340, Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw, 23))) + 12)
  const block = lh + 30 + 6 + 40 + dh
  const room = c.bottom - (y0 + 40)
  const T = Math.round(y0 + 40 + Math.max(0, room - block) * 0.42)
  const ay = T + lh + 30
  shape(c, ink(c), c.M, ay, inner(c), 6, { animate: 'accent' })
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    sub(c, st.label, x, T, cw, lh, { size: 44, valign: 'bottom' })
    shape(c, i === 0 ? orange(c) : ink(c), x, ay - 11, 28, 28, { animate: 'card' })
    if (i) colRule(c, x - gap / 2, ay + 40, c.bottom - ay - 40)
    body(c, [para(st.detail)], x, ay + 46, cw, c.bottom - ay - 46, { size: 23 })
  })
}

/** A pull quote: the press photo down the left columns, then a big orange opening mark, the words large in serif between a heavy rule and a thin one, the speaker's
 *  name and role under it. */
function quoteQcl(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the surface as its ground; this design keeps the white paper of every other slide (a locked full-bleed ground under everything)
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
  masthead(c)
  const top = c.M + 6
  const has = !!c.photo
  const pw = has ? Math.round(inner(c) * 0.34) : 0
  if (has) { pressPhoto(c, c.M, top, pw, c.bottom - top); colRule(c, c.M + pw + 48, top, c.bottom - top) }
  const x = has ? c.M + pw + 104 : c.M + inner(c) * 0.1, w = c.W - c.M - x - (has ? 0 : inner(c) * 0.1)
  figure(c, '“', x - 4, top - 6, 160, 150, 200, { color: orange(c), valign: 'top', min: 120 })
  const ah = s.attribution ? 120 : 0
  const qy = top + 150
  hRule(c, x, qy, w, true)
  text(c, 'title', [para(s.quote)], x, qy + 36, w, c.bottom - qy - 36 - ah - 30, 66, { weight: 400, tracking: 0, lineHeight: 1.16, valign: 'top', min: 30, color: ink(c) })
  if (!s.attribution) return
  const y = c.bottom - ah
  hRule(c, x, y, w)
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  if (m) {
    body(c, [para(m[1]!.trim())], x, y + 22, w, 44, { size: 22, color: ink(c), weight: 700, min: 18 })
    caps(c, m[2]!.trim(), x, y + 72, w, 40)
  } else body(c, [para(s.attribution)], x, y + 22, w, 80, { size: 22, color: ink(c), weight: 700, min: 18 })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'qcl-inside': { draw: agendaQcl, fits: wide } },
    metrics: { 'qcl-scoreboard': { draw: metricsQcl, fits: wide } },
    chart: { 'qcl-chartfirst': { draw: chartQcl, fits: wide } },
    table: { 'qcl-ledger': { draw: tableQcl, fits: wide } },
    'split-image-text': { 'qcl-feature': { draw: splitQcl, fits: wide } },
    comparison: { 'qcl-sides': { draw: comparisonQcl, fits: wide } },
    'big-number': { 'qcl-headline': { draw: bigNumberQcl, own: true, fits: wide } },
    pillars: { 'qcl-columns': { draw: pillarsQcl, fits: wide } },
    timeline: { 'qcl-dateline': { draw: timelineQcl, fits: wide } },
    quote: { 'qcl-pullquote': { draw: quoteQcl, own: true, fits: wide } },
  },
  covers: { 'qcl-front': { draw: coverQcl, fits: wide } },
}
