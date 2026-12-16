import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, inner, mix, n2, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 9, Sales (docs/TEMPLATE_REDESIGN_PLAN.md "Round 9"): the compositions of one template, none shared with any other.
 *  · REVENUE ENGINE (dark)  rve-*  an annual sales strategy on charcoal: a faint blueprint grid on every slide, graphite blocks and bars, exactly ONE neon-lime highlight per
 *    slide (the last bar, the key figure, the first point), black-and-white pictures that fade into the dark, and engineering marks (dimension lines, ticks, two-digit indexes).
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** the one highlight colour: the design's accent when it really shows on the ground, else its other colours, else the ink */
const lime = (c: Ctx) => [pal(c).accent, pal(c).secondary, pal(c).primary].find((x) => contrastRatio(x, c.bodyBg) >= 3) ?? ink(c)
/** the graphite of the blocks and bars: the design's primary when it is a dark block on the ground, else a step of ink into the ground */
const block = (c: Ctx) => (isDarkBg(c) && contrastRatio(pal(c).primary, c.bodyBg) < 2.6 && contrastRatio(pal(c).primary, c.bodyBg) > 1.15 ? pal(c).primary : mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.12 : 0.07))
/** a graphite a little lighter, for bars that must read as data */
const bar = (c: Ctx) => mix(block(c), ink(c), isDarkBg(c) ? 0.16 : 0.1)
/** the quiet grey of supporting text: readable on the ground and on the graphite blocks */
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, isDarkBg(c) ? 0.36 : 0.32)
/** the thin rules and ticks */
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.8)
/** the lime as a fill that holds text: nudged (only when needed) until dark or white text on it reads at 4.5:1 */
const limeFill = (c: Ctx) => solid(lime(c))
/** text that sits on the lime fill */
const onLime = (c: Ctx) => { const f = limeFill(c); return [isDarkBg(c) ? mix(c.bodyBg, '#000000', 0.2) : '#0B0F1A', '#0B0F1A', '#FFFFFF'].find((x) => contrastRatio(x, f) >= 4.5) ?? (contrastRatio('#0B0F1A', f) >= contrastRatio('#FFFFFF', f) ? '#0B0F1A' : '#FFFFFF') }

// ─────────────────────────── the signature ───────────────────────────

/** The blueprint grid behind everything: a faint line every 80 px, every fourth one a little stronger, and small crosshairs where two strong lines meet near the corners. Locked decoration. */
function grid(c: Ctx) {
  const step = Math.round(Math.max(c.W, c.H) / 24)
  const faint = mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.045 : 0.05), strong = mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.085 : 0.09)
  const dz = () => -80 + c.els.filter((e) => e.decorative).length
  for (let x = step, i = 1; x < c.W; x += step, i++) shape(c, i % 4 === 0 ? strong : faint, x, 0, 1, c.H, { decorative: true, z: dz() })
  for (let y = step, i = 1; y < c.H; y += step, i++) shape(c, i % 4 === 0 ? strong : faint, 0, y, c.W, 1, { decorative: true, z: dz() })
  const cross = mix(c.bodyBg, ink(c), 0.3)
  for (const [x, y] of [[step * 4, step * 4], [c.W - step * 4, c.H - step * 4]] as const) {
    shape(c, cross, x - 9, y, 19, 1, { decorative: true, z: dz() })
    shape(c, cross, x, y - 9, 1, 19, { decorative: true, z: dz() })
  }
}

/** a soft lime glow round a box (stacked see-through rounded boxes, PowerPoint-safe) */
function glow(c: Ctx, x: number, y: number, w: number, h: number, r = 6) {
  ;([[26, 0.05], [16, 0.08], [8, 0.13]] as const).forEach(([d, o]) => shape(c, lime(c), x - d, y - d, w + 2 * d, h + 2 * d, { radius: r + d, opacity: o, decorative: true }))
}

/** An engineering dimension line: a hairline with end ticks, its reading in small spaced capitals above (or below) it. */
function dim(c: Ctx, x: number, y: number, w: number, label?: string, o: { below?: boolean; color?: string; align?: 'left' | 'center' } = {}) {
  const col = rule(c)
  shape(c, col, x, y, w, 2, { animate: false })
  shape(c, col, x, y - 9, 2, 20, { animate: false })
  shape(c, col, x + w - 2, y - 9, 2, 20, { animate: false })
  if (label) text(c, 'caption', [para(label)], x, o.below ? y + 14 : y - 46, w, 36, 16, { color: o.color ?? quiet(c), uppercase: true, tracking: 2, weight: 600, min: 14, animate: false, align: o.align ?? 'center', valign: o.below ? 'top' : 'bottom' })
}

/** small spaced capitals (the kicker over a heading, an index, a column name) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { color: o.color ?? quiet(c), uppercase: true, tracking: 3, weight: 700, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** The heading of every content slide: large, bold and tight, sentence case, with an optional kicker over it. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) { caps(c, o.kicker, x, top, w, 30); top += 44 }
  const size = o.size ?? 60
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.2, textNeed(c, 'title', ps, w, size) * 1.04 + 4)))
  text(c, 'title', ps, x, top, w, h, size, { weight: 700, tracking: -1, lineHeight: 1.06, min: 40, valign: 'top' })
  return top + h
}
/** a sub-heading in bold */
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 26, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.color ? { color: o.color } : {}) })
/** quiet body text */
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 20, { min: o.min ?? 18, animate: o.byParagraph ? undefined : false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
const hair = (c: Ctx, x: number, y: number, w: number) => shape(c, rule(c), x, y, w, 2, { animate: false })
/** a title with its last word in lime (the cover's "revenue **engine**") */
function limeTail(c: Ctx, t: string): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, color: lime(c) }] }
}
/** the parts of a subtitle written with separators ("Sales strategy FY2027 · Kestrel Logistics") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)

/** a figure written in words ("₹78 Cr", "+₹22 Cr", "4,800", "−3%"): its value and sign; null when there is none */
function figureOf(t: string): { v: number; signed: boolean; text: string } | null {
  const m = t.match(/(?<![A-Za-z\d.,])([+−–-])?\s?([₹$€£])?\s?(\d+(?:,\d{2,3})*(?:\.\d+)?)(?:\s?(?:Cr|cr|crore|lakh|L|M|K|k|bn|B|%|×|x)(?![A-Za-z]))?/)
  if (!m) return null
  const v = Number.parseFloat(m[3]!.replace(/,/g, ''))
  if (!Number.isFinite(v)) return null
  const neg = m[1] === '−' || m[1] === '–' || m[1] === '-'
  return { v: neg ? -v : v, signed: !!m[1], text: m[0].trim() }
}
/** the figure a cover shows beside its bars: a money amount, a multiple or a share written in the title or subtitle */
function coverFigure(t: string): string | null {
  const m = t.match(/[₹$€£]\s?\d[\d,.]*\s?(?:Cr|cr|M|bn|B|K|L)?\b|[×x]\s?\d+(?:\.\d+)?\b|\d+(?:\.\d+)?\s?[×x](?=\s|$)|\d+(?:\.\d+)?%/)
  return m ? m[0].trim() : null
}

/**
 * The black-and-white picture that fades into the dark: the slide's photo (or the split slide's own picture) on one side, in grayscale with a dark wash, fading to the
 * ground at its inner edge. `side` is where the picture sits.
 */
function bwPhoto(c: Ctx, x: number, w: number, side: 'left' | 'right', src?: { kind: 'photo' } | { kind: 'split'; s: C<'split-image-text'> }) {
  const g = c.bodyBg.slice(0, 7)
  if (!src || src.kind === 'photo') {
    if (!c.photo) return false
    picture(c, c.photo, x, 0, w, c.H, { kb: false, radius: 0 })
  } else {
    const s = src.s
    c.els.push({ type: 'image', id: c.id(), x, y: 0, width: w, height: c.H, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'none', prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  }
  const el = c.els[c.els.length - 1] as { type: string; overlay?: unknown; filter?: unknown }
  if (el.type === 'image') {
    el.filter = { grayscale: 1, contrast: 1.12, brightness: isDarkBg(c) ? 0.9 : 1 }
    el.overlay = side === 'right' ? { from: `${g}FF`, to: `${g}26`, angle: 90, opacity: 1 } : { from: `${g}26`, to: `${g}FF`, angle: 90, opacity: 1 }
  }
  // the faded edge meets the ground with no seam
  shape(c, c.bodyBg, side === 'right' ? x - 4 : x + w - 4, 0, 8, c.H, { decorative: true })
  return true
}

/** the cover's row of graphite bars rising to one glowing lime bar (decoration: no figures are invented) */
function engineBars(c: Ctx, x: number, baseY: number, w: number, h: number, n = 5) {
  const gap = Math.round(w * 0.05)
  const bw = (w - gap * (n - 1)) / n
  for (let i = 0; i < n; i++) {
    const bh = Math.round(h * (0.3 + (0.7 * i) / (n - 1)) * (i === n - 1 ? 1 : 0.92))
    const bx = Math.round(x + i * (bw + gap)), by = baseY - bh
    if (i === n - 1) glow(c, bx, by, bw, bh, 6)
    shape(c, i === n - 1 ? lime(c) : block(c), bx, by, bw, bh, { radius: 6, animate: i === n - 1 ? 'accent' : 'card', decorative: true })
  }
  return { right: x + w }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: a lime spaced-caps kicker, the name huge over two lines with its last word in lime, a quiet line under it, the engine bars rising to one lime bar with the deck's figure beside them; the black-and-white picture on the right third. */
function coverTitle(c: Ctx, s: Cover) {
  grid(c)
  const pw = c.photo ? Math.round(c.W * 0.38) : 0
  bwPhoto(c, c.W - pw, pw, 'right')
  const x = c.M, w = c.W - pw - c.M - (pw ? 40 : c.M)
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 44 ? ps[0]! : ''
  const line = ps.length >= 2 ? ps[1]! : ps[0] ?? ''
  const foot = ps.length >= 3 ? ps.slice(2) : []
  if (kicker) caps(c, kicker, x, c.M + 6, w, 34, { color: lime(c), size: 18 })
  const ty = c.M + 62
  const th = 330
  text(c, 'title', [limeTail(c, s.title)], x, ty, w, th, 124, { weight: 700, tracking: -2, lineHeight: 1.02, valign: 'top', min: 56 })
  if (line) body(c, [para(line)], x, ty + th + 20, w * 0.92, 80, { size: 24, color: quiet(c), min: 20 })
  // the engine: graphite bars rising to one lime bar, the figure beside it
  const baseY = c.bottom - (foot.length ? 96 : 20)
  const barsW = Math.min(440, w * 0.5)
  const bh = Math.max(140, Math.min(230, baseY - (ty + th + 130)))
  const { right } = engineBars(c, x, baseY, barsW, bh)
  const fig = coverFigure(`${s.subtitle ?? ''} ${s.title}`)
  if (fig) text(c, 'metric', [para(fig)], right + 44, baseY - 120, w - barsW - 44, 110, 76, { weight: 700, color: lime(c), valign: 'bottom', min: 40, tracking: -1 })
  if (foot.length) {
    const [first, ...rest] = foot
    text(c, 'caption', [{ runs: [{ text: first!, bold: true, color: ink(c) }, ...(rest.length ? [{ text: ` · ${rest.join(' · ')}`, color: quiet(c) }] : [])] }], x, c.bottom - 44, w, 44, 20, { min: 16, valign: 'bottom', animate: false })
  }
}

/** Section: the section name large with its last word in lime, its line under it, a dimension line across; the picture on the right third, or a short row of graphite bars when there is none. */
function coverSection(c: Ctx, s: Cover) {
  grid(c)
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  const has = bwPhoto(c, c.W - pw, pw, 'right')
  const x = c.M, w = c.W - (has ? pw : 0) - c.M - (has ? 60 : c.M)
  const size = 96
  const th = Math.round(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 4)))
  const sh = s.subtitle ? Math.min(150, textNeed(c, 'body', [para(s.subtitle)], w * 0.86, 24) + 12) : 0
  const y = Math.round((c.H - th - (sh ? 40 + sh : 0)) / 2)
  dim(c, x, y - 40, Math.min(w, 520))
  text(c, 'title', [limeTail(c, s.title)], x, y, w, th, size, { weight: 700, tracking: -2, lineHeight: 1.04, valign: 'bottom', min: 48 })
  if (s.subtitle) body(c, [para(s.subtitle)], x, y + th + 40, w * 0.86, sh, { size: 24 })
  if (!has) {
    const bw = 34, gap = 14
    for (let i = 0; i < 4; i++) { const h = 60 + i * 40; shape(c, block(c), c.W - c.M - (4 - i) * (bw + gap) + gap, c.bottom - h, bw, h, { radius: 4, decorative: true }) }
  }
}

/** Closing: the closing words very large with the last word in lime, the contact lines as columns along the foot (a quiet label over each when it has one); the picture on the right third. */
function coverClosing(c: Ctx, s: Cover) {
  grid(c)
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  const has = bwPhoto(c, c.W - pw, pw, 'right')
  const x = c.M, w = c.W - (has ? pw : 0) - c.M - (has ? 60 : c.M)
  const ps = parts(s.subtitle).slice(0, 4)
  const fh = ps.length ? 130 : 0
  dim(c, x, c.M + 20, Math.min(w, 520))
  text(c, 'title', [limeTail(c, s.title)], x, c.M + 90, w, c.bottom - c.M - 90 - fh - 60, 140, { weight: 700, tracking: -2, lineHeight: 1.02, valign: 'middle', min: 56 })
  if (!ps.length) return
  const n = ps.length
  const gap = 40
  const cw = (w - gap * (n - 1)) / n
  const y = c.bottom - fh
  hair(c, x, y - 24, w)
  ps.forEach((p, i) => {
    const cx = x + i * (cw + gap)
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    if (m) {
      caps(c, m[1]!, cx, y, cw, 30)
      body(c, [para(m[2]!)], cx, y + 40, cw, fh - 40, { size: 20, color: ink(c), weight: 500 })
    } else body(c, [para(p)], cx, y, cw, fh, { size: 20, color: ink(c), weight: 500 })
  })
}

function coverRve(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a column of graphite bars that grow longer item by item, a two-digit index in each, the last one lime (where the deck is going). The heading at the left. */
function agendaRve(c: Ctx, s: C<'agenda'>) {
  grid(c)
  const lw = inner(c) * 0.32
  head(c, s.title, c.M, c.M + 10, lw, { size: 64, maxH: 300 })
  const n = s.items.length
  const bx = c.M + inner(c) * 0.38, bwMax = c.W - c.M - bx
  const gap = n > 6 ? 12 : 18
  const top = c.M + 10
  const rh = Math.min(128, (c.bottom - top - gap * (n - 1)) / n)
  const y0 = Math.round(top + (c.bottom - top - (rh * n + gap * (n - 1))) * 0.5)
  s.items.forEach((it, i) => {
    const last = i === n - 1
    const bw = Math.round(bwMax * (0.66 + (0.34 * i) / Math.max(1, n - 1)))
    const y = y0 + i * (rh + gap)
    if (last) glow(c, bx, y, bw, rh, 6)
    shape(c, last ? limeFill(c) : block(c), bx, y, bw, rh, { radius: 6, animate: 'card' })
    const ink2 = last ? onLime(c) : undefined
    caps(c, n2(i), bx + 26, y, 60, rh, { valign: 'middle', size: 18, ...(last ? { color: onLime(c) } : {}) })
    const tx = bx + 96, tw = bw - 96 - 28
    const showDetail = !!it.detail && rh >= 92
    if (showDetail) {
      const lh = Math.round(rh * 0.5)
      sub(c, it.label, tx, y + 6, tw, lh - 6, { size: 26, valign: 'bottom', ...(ink2 ? { color: ink2 } : {}) })
      body(c, [para(it.detail!)], tx, y + lh + 2, tw, rh - lh - 10, { size: 18, min: 16, ...(last ? { color: onLime(c) } : {}) })
    } else sub(c, it.label, tx, y, tw, rh, { size: 26, valign: 'middle', ...(ink2 ? { color: ink2 } : {}) })
  })
}

/** Figures on graphite blocks in a row along the foot: an index and a hairline at the top of each, the value very large (the first one in lime), its name and note under it. */
function metricsRve(c: Ctx, s: C<'metrics'>) {
  grid(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.7)
  const n = s.metrics.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 36
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 2 * pad, 24))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(150, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 2 * pad, 18) : 0))) + 10) : 0
  const minH = pad + 30 + 30 + 130 + 20 + lh + (dh ? 12 + dh : 0) + pad
  const ch = Math.min(c.bottom - y0 - 70, Math.max(minH, Math.round((c.bottom - y0 - 70) * 0.82)))
  const top = Math.round(y0 + 70 + Math.max(0, (c.bottom - y0 - 70 - ch) * 0.45))
  dim(c, c.M, top - 30, inner(c))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, block(c), x, top, cw, ch, { radius: 6, animate: 'card' })
    caps(c, n2(i), x + pad, top + pad - 6, 80, 30)
    shape(c, rule(c), x + pad + 52, top + pad + 8, cw - 2 * pad - 52, 2, { animate: false })
    const vy = top + pad + 40
    text(c, 'metric', [para(m.value)], x + pad, vy, cw - 2 * pad, 130, 96, { weight: 700, tracking: -2, valign: 'middle', min: 40, ...(i === 0 ? { color: lime(c) } : {}) })
    // the name and the note sit at the foot of the block, over a hairline
    const ly = top + ch - pad - (dh ? dh + 12 : 0) - lh
    shape(c, rule(c), x + pad, ly - 22, cw - 2 * pad, 2, { animate: false })
    sub(c, m.label, x + pad, ly, cw - 2 * pad, lh, { size: 24 })
    if (m.detail) body(c, [para(m.detail)], x + pad, ly + lh + 12, cw - 2 * pad, dh, { size: 18, min: 16 })
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** a chart figure with its unit: the chart's own, else a short unit written in brackets at the end of its title ("(₹ Cr)" gives "₹120 Cr") */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(x)} ${u}`
}
/** The chart on the left in graphite, its one lime mark (the last bar, the first line, the largest slice); at the right a graphite panel with the latest figure, the takeaway and the change, under a dimension line. */
function chartRve(c: Ctx, s: C<'chart'>) {
  grid(c)
  const range = !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : undefined
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72, { kicker: range }) + 40
  const cw = Math.round(inner(c) * 0.63)
  const single = s.chartType === 'bar' && s.series.length === 1
  const v = s.series[0]?.values ?? []
  let colors: string[]
  let highlight: string[] | undefined
  if (single) { colors = [bar(c), lime(c)]; const at = Math.min(v.length, s.labels.length) - 1; highlight = at >= 0 ? [s.labels[at]!] : undefined }
  else if (isPie(s)) { const big = v.indexOf(Math.max(...v)); colors = s.labels.map((_, i) => (i === big ? lime(c) : mix(bar(c), ink(c), [0, 0.22, 0.4, 0.1, 0.3, 0.5][i % 6]!))) }
  else colors = s.series.map((_, i) => (i === 0 ? lime(c) : mix(bar(c), ink(c), [0, 0.3, 0.5, 0.15][(i - 1) % 4]!)))
  const n = isPie(s) ? s.labels.length : s.series.length
  c.els.push({ type: 'chart', id: c.id(), x: c.M, y: y0, width: cw, height: c.bottom - y0, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the panel: the reading of the chart
  const px = c.M + cw + 48, pw = c.W - c.M - px
  shape(c, block(c), px, y0, pw, c.bottom - y0, { radius: 6, animate: 'card' })
  const pad = 40, ix = px + pad, iw = pw - 2 * pad
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const has = at >= 0 && v[at] !== undefined
  let y = y0 + pad
  if (has) {
    const cap = isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    caps(c, cap, ix, y, iw, 30)
    text(c, 'metric', [para(reading(s, v[at]!))], ix, y + 36, iw, 110, 88, { weight: 700, tracking: -2, valign: 'middle', min: 40 })
    y += 36 + 110 + 26
    hair(c, ix, y, iw)
    y += 30
  }
  const st = seriesStats(s)
  const change = timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1 ? `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% since ${s.labels[0]}` : ''
  const ch = change ? 60 : 0
  body(c, [para(s.takeaway)], ix, y, iw, y0 + (c.bottom - y0) - pad - ch - y, { size: 22, color: ink(c), weight: 500, min: 18 })
  if (change) caps(c, change, ix, c.bottom - pad - 30, iw, 30)
}

/** the largest text size (up to `max`) at which the table's rows fit in `room` (layout/table-fit.ts) */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 38) {
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.5 : 1.25) : 1))
  const t = fitTable(c, s.header, s.rows, width, room, { max, min: 20, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** the one cell in lime: the last column of a "Total" row, else the largest figure of the last column */
function limeCell(s: C<'table'>): { row: number; column: number } | null {
  if (s.header.length < 2) return null
  const numeric = (i: number) => s.rows.filter((r) => figureOf(r[i] ?? '')).length >= Math.max(2, s.rows.length - 1)
  const cols = s.header.map((_, i) => i).filter((i) => i > 0 && numeric(i))
  if (!cols.length) return null
  const col = cols.find((i) => /target|goal|plan|forecast|total/i.test(s.header[i] ?? '')) ?? cols[cols.length - 1]!
  const total = s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  if (total >= 0 && figureOf(s.rows[total]![col] ?? '')) return { row: total, column: col }
  const vals = s.rows.map((r) => figureOf(r[col] ?? '')?.v ?? Number.NaN)
  if (vals.filter(Number.isFinite).length < 2) return null
  const best = vals.reduce((bi, x, i) => (Number.isFinite(x) && (bi < 0 || x > vals[bi]!) ? i : bi), -1)
  return best >= 0 ? { row: best, column: col } : null
}
/** A spec sheet: a graphite header band, open rows on hairlines, one cell in lime; the column count and row count as an engineering mark. */
function tableRve(c: Ctx, s: C<'table'>) {
  grid(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.74) + 56
  const room = c.bottom - y0
  const f = tableFit(c, s, room, inner(c))
  const y = y0 + Math.round(Math.max(0, room - f.h) * 0.3)
  const hl = limeCell(s)
  dim(c, c.M, y - 26, inner(c))
  c.els.push({ type: 'table', id: c.id(), x: c.M, y, width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths, headerFill: block(c), headerColor: mix(ink(c), block(c), 0.12), rowFill: 'none', altRowFill: 'none', textColor: ink(c), borderColor: rule(c), ...(hl ? { highlights: [{ ...hl, fill: limeFill(c) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The pipeline as left-aligned graphite bars that shorten stage by stage (to scale when every stage has a figure), the last stage in lime; each stage's name at the left, its figure at the bar's end and the conversion between stages as engineering marks. */
function funnelRve(c: Ctx, s: C<'funnel'>) {
  grid(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72) + 50
  const n = s.stages.length
  const vals = s.stages.map((st) => (st.value ? figureOf(st.value)?.v : undefined))
  const scaled = vals.every((x) => x !== undefined && x > 0)
  const max = scaled ? Math.max(...(vals as number[])) : 1
  const lw = inner(c) * 0.3
  const bx = c.M + lw + 40, bwMax = c.W - c.M - bx - 200
  const gap = 22
  const rh = Math.min(150, (c.bottom - y0 - gap * (n - 1)) / n)
  s.stages.forEach((st, i) => {
    const last = i === n - 1
    const y = y0 + i * (rh + gap)
    const share = scaled ? Math.max(0.1, (vals[i] as number) / max) : 1 - (0.6 * i) / Math.max(1, n - 1)
    const bw = Math.round(bwMax * share)
    if (last) glow(c, bx, y + 8, bw, rh - 16, 6)
    shape(c, last ? limeFill(c) : block(c), bx, y + 8, bw, rh - 16, { radius: 6, animate: 'card' })
    if (st.detail) {
      const lh = Math.round(rh * 0.42)
      sub(c, st.label, c.M, y, lw, lh, { size: 26, valign: 'bottom' })
      body(c, [para(st.detail)], c.M, y + lh + 4, lw, rh - lh - 4, { size: 18, min: 16 })
    } else sub(c, st.label, c.M, y, lw, rh, { size: 26, valign: 'middle' })
    if (st.value) text(c, 'metric', [para(st.value)], bx + bw + 24, y, 200 + bwMax - bw - 24, rh, 44, { weight: 700, tracking: -1, valign: 'middle', min: 26, animate: false })
    // conversion from the stage before, inside the bar's start
    if (i > 0 && scaled && bw > 150) {
      const conv = Math.round(((vals[i] as number) / (vals[i - 1] as number)) * 100)
      caps(c, `${conv}%`, bx + 22, y + 8, 120, rh - 16, { valign: 'middle', ...(last ? { color: onLime(c) } : {}) })
    }
  })
  shape(c, rule(c), bx - 14, y0, 2, rh * n + gap * (n - 1), { animate: false })
}

/** The quarters along an engineering ruler with fine ticks: each step's mark on the line (the last one lime), its index and name above, its note on a graphite block below. */
function timelineRve(c: Ctx, s: C<'timeline'>) {
  grid(c)
  const n = s.steps.length
  const kicker = `${s.steps[0]!.label} → ${s.steps[n - 1]!.label}`
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72, { kicker: kicker.length <= 60 ? kicker : undefined })
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const labH = 92
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 56, 20))) + 60
  const cardH = Math.max(200, Math.min(c.bottom - (y0 + 60 + labH + 44), need + 20))
  const ly = Math.max(y0 + 60 + labH, Math.round(c.bottom - cardH - 44 - (c.bottom - y0 - 60 - labH - 44 - cardH) * 0.35))
  // the ruler: the line, a fine tick every 48 px and a taller one at each step
  shape(c, rule(c), c.M, ly, inner(c), 2, { animate: 'accent' })
  for (let x = c.M; x <= c.W - c.M; x += 48) shape(c, rule(c), x, ly - 6, 1, 12, { decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const last = i === n - 1
    if (last) glow(c, x, ly - 11, 24, 24, 4)
    shape(c, last ? lime(c) : bar(c), x, ly - 11, 24, 24, { radius: 3, animate: 'card' })
    caps(c, n2(i), x, ly - labH - 22, 80, 28)
    sub(c, st.label, x, ly - labH + 10, cw, labH - 30, { size: 28, valign: 'bottom' })
    const by = ly + 44
    shape(c, block(c), x, by, cw, cardH, { radius: 6, animate: 'card' })
    body(c, [para(st.detail)], x + 28, by + 26, cw - 56, cardH - 52, { size: 20, color: mix(ink(c), block(c), 0.12) })
  })
}

/** The four lists on graphite blocks in a two-by-two grid: a small letter chip and the list's name in spaced capitals over each (the first chip in lime), its points under it. */
function swotRve(c: Ctx, s: C<'swot'>) {
  grid(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72) + 40
  const names = [s.labels?.strengths ?? 'Strengths', s.labels?.weaknesses ?? 'Weaknesses', s.labels?.opportunities ?? 'Opportunities', s.labels?.threats ?? 'Threats']
  const lists = [s.strengths, s.weaknesses, s.opportunities, s.threats]
  const gap = 20
  const w = (inner(c) - gap) / 2, h = (c.bottom - y0 - gap) / 2
  lists.forEach((items, i) => {
    const x = c.M + (i % 2) * (w + gap), y = y0 + Math.floor(i / 2) * (h + gap)
    shape(c, block(c), x, y, w, h, { radius: 6, animate: 'card' })
    const first = i === 0
    shape(c, first ? limeFill(c) : bar(c), x + 32, y + 28, 44, 44, { radius: 4 })
    text(c, 'heading', [para((names[i]!.trim()[0] ?? '').toUpperCase())], x + 32, y + 28, 44, 44, 24, { weight: 700, align: 'center', valign: 'middle', min: 18, animate: false, uppercase: false, tracking: 0, color: first ? onLime(c) : ink(c) })
    caps(c, names[i]!, x + 96, y + 28, w - 128, 44, { valign: 'middle', size: 18, color: ink(c) })
    body(c, items.map((t) => para(t, items.length > 1 ? 'bullet' : undefined)), x + 32, y + 94, w - 64, h - 94 - 24, { size: 22, byParagraph: true, color: mix(ink(c), block(c), 0.1) })
  })
}

/** The sales motions as graphite columns that rise left to right like the cover's bars, bottom-aligned on one baseline: an index, the motion, its line; the tallest one's top edge in lime. The intro beside the heading. */
function pillarsRve(c: Ctx, s: C<'pillars'>) {
  grid(c)
  const tw = inner(c) * (s.intro ? 0.5 : 0.72)
  const y0 = head(c, s.title, c.M, c.M + 10, tw)
  if (s.intro) body(c, [para(s.intro)], c.M + inner(c) * 0.58, c.M + 16, inner(c) * 0.42, 200, { size: 20 })
  const n = s.pillars.length
  const gap = 24
  const cw = (inner(c) - gap * (n - 1)) / n
  const top = Math.max(y0 + 60, c.M + 230)
  const full = c.bottom - top
  const pad = 36
  const hh = Math.min(110, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 28))) + 8)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const h = Math.round(full * (0.8 + (0.2 * i) / Math.max(1, n - 1)))
    const y = c.bottom - h
    const last = i === n - 1
    shape(c, block(c), x, y, cw, h, { radius: 6, animate: 'card' })
    if (last) shape(c, lime(c), x, y, cw, 8, { radius: 3, animate: 'accent' })
    text(c, 'metric', [para(n2(i))], x + pad, y + pad - 8, 140, 70, 56, { weight: 700, align: 'left', valign: 'top', min: 30, animate: false, color: mix(ink(c), block(c), 0.55) })
    sub(c, p.heading, x + pad, y + pad + 80, cw - 2 * pad, hh, { size: 28 })
    body(c, [para(p.detail)], x + pad, y + pad + 80 + hh + 14, cw - 2 * pad, h - (pad + 80 + hh + 14) - pad, { size: 20, color: mix(ink(c), block(c), 0.14) })
  })
}

/**
 * The growth math as a bridge: when every step carries a figure ("₹78 Cr", "+₹22 Cr"), the first is the base, the middle ones float up as increments and the last is the
 * total in lime, all to scale, with a dimension line reading the growth. Without figures the steps rise as stairs. The step's name and note under each bar.
 */
function processRve(c: Ctx, s: C<'process'>) {
  grid(c)
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.72)
  const n = s.steps.length
  const figs = s.steps.map((st) => figureOf(st.label) ?? figureOf(st.detail))
  const all = figs.every((f) => f !== null)
  let bridge = false
  if (all && n >= 3) {
    const v = figs.map((f) => f!.v)
    const mid = v.slice(1, -1).reduce((a, b) => a + b, 0)
    bridge = v[0]! > 0 && v[n - 1]! > 0 && Math.abs(v[0]! + mid - v[n - 1]!) <= Math.max(1, v[n - 1]! * 0.06)
  }
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const textH = 210
  const baseY = c.bottom - textH
  const chartTop = y0 + 160
  const H = baseY - chartTop
  const v = figs.map((f) => f?.v ?? 0)
  const total = bridge ? v[n - 1]! : 1
  let run = 0
  hair(c, c.M, baseY, inner(c))
  s.steps.forEach((st, i) => {
    const x = c.M + i * (cw + gap)
    const last = i === n - 1
    let top: number, h: number
    if (bridge) {
      if (i === 0 || last) { h = Math.round((v[i]! / total) * H); top = baseY - h; run = i === 0 ? v[0]! : run }
      else { const from = run; run += v[i]!; const yA = baseY - (from / total) * H, yB = baseY - (run / total) * H; top = Math.round(Math.min(yA, yB)); h = Math.max(6, Math.round(Math.abs(yA - yB))) }
    } else { h = Math.round(H * (0.32 + (0.68 * i) / Math.max(1, n - 1))); top = baseY - h }
    if (last) glow(c, x, top, cw, h, 6)
    shape(c, last ? lime(c) : i === 0 || !bridge ? block(c) : bar(c), x, top, cw, h, { radius: 6, animate: 'card' })
    // the dashed level line from this bar's top to the next bar (the bridge's connector)
    if (bridge && !last) { const ny = i === 0 ? top : top; for (let dx = x + cw + 4; dx < x + cw + gap - 4; dx += 10) shape(c, rule(c), dx, ny, 5, 2, { decorative: true }) }
    const reading = figs[i]?.text
    if (reading) text(c, 'metric', [para(reading)], x, top - 70, cw, 60, 40, { weight: 700, tracking: -1, align: 'center', valign: 'bottom', min: 24, animate: false })
    else caps(c, n2(i), x, top - 44, cw, 30, { align: 'center' })
    const name = figs[i] && figureOf(st.label) ? st.label.replace(figs[i]!.text, '').replace(/^[\s·:–—-]+|[\s·:–—-]+$/g, '') || st.label : st.label
    const note = figs[i] && !figureOf(st.label) ? st.detail.replace(figs[i]!.text, '').replace(/^[\s·:–—-]+/, '') : st.detail
    sub(c, name, x, baseY + 22, cw, 40, { size: 24 })
    body(c, [para(note)], x, baseY + 70, cw, textH - 70, { size: 18, min: 16 })
  })
  if (bridge) {
    const growth = Math.round((v[n - 1]! / v[0]! - 1) * 100)
    const x0 = c.M + cw / 2, x1 = c.M + (n - 1) * (cw + gap) + cw / 2
    dim(c, x0, y0 + 76, x1 - x0, `${growth >= 0 ? '+' : '−'}${Math.abs(growth)}%  ·  ×${(v[n - 1]! / v[0]!).toFixed(2).replace(/0$/, '')}`)
  }
}

/** One figure very large in lime, what it is under it, the context as indexed lines on hairlines; the black-and-white picture on the right third when the slide has one. */
function bigNumberRve(c: Ctx, s: C<'big-number'>) {
  grid(c)
  const pw = c.photo ? Math.round(c.W * 0.34) : 0
  const has = bwPhoto(c, c.W - pw, pw, 'right')
  const x = c.M, w = c.W - (has ? pw + 60 : c.M) - c.M
  const y0 = s.title ? head(c, s.title, x, c.M + 10, w * 0.9, { size: 52 }) + 10 : c.M
  const n = s.context.length
  const rowH = 86
  const ctxH = n ? n * rowH : 0
  const labelH = Math.min(110, textNeed(c, 'body', [para(s.label)], w * 0.9, 24) + 10)
  const vh = c.bottom - ctxH - (n ? 30 : 0) - labelH - 20 - y0
  text(c, 'metric', [para(s.value)], x, y0, w, vh, 240, { weight: 700, tracking: -4, valign: 'bottom', min: 80, color: lime(c), lineHeight: 1 })
  body(c, [para(s.label)], x, y0 + vh + 10, w * 0.9, labelH, { size: 24, color: ink(c), weight: 500, min: 20 })
  if (!n) return
  const top = c.bottom - ctxH
  s.context.forEach((t, i) => {
    const y = top + i * rowH
    hair(c, x, y, w)
    caps(c, n2(i), x, y + 12, 60, rowH - 16, { valign: 'middle' })
    body(c, [para(t)], x + 72, y + 8, w - 72, rowH - 12, { size: 20, color: ink(c), valign: 'middle', min: 16 })
  })
}

/** The words large on the right, a lime opening mark over them, the speaker under a hairline; the black-and-white picture on the left fading into the dark. */
function quoteRve(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the lighter surface as its ground; this design keeps the charcoal of every other slide (a locked full-bleed ground under everything)
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
  grid(c)
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  const has = bwPhoto(c, 0, pw, 'left')
  const x = has ? pw + 90 : c.M + inner(c) * 0.1, w = c.W - c.M - x - (has ? 0 : inner(c) * 0.1)
  text(c, 'metric', [para('“')], x - 6, c.M - 10, 160, 170, 220, { weight: 700, color: lime(c), valign: 'top', min: 120, animate: false, lineHeight: 1 })
  const ah = s.attribution ? 110 : 0
  text(c, 'title', [para(s.quote)], x, c.M + 160, w, c.bottom - c.M - 160 - ah - 30, 54, { weight: 600, tracking: -1, lineHeight: 1.16, valign: 'top', min: 30 })
  if (!s.attribution) return
  const y = c.bottom - ah
  dim(c, x, y, Math.min(320, w))
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  if (m) {
    sub(c, m[1]!.trim(), x, y + 26, w, 40, { size: 26 })
    caps(c, m[2]!.trim(), x, y + 72, w, 34)
  } else sub(c, s.attribution, x, y + 26, w, 70, { size: 26 })
}

/** The heading and the points as indexed rows on hairlines at the left (the first index in lime, the first point in ink, the rest quieter); the black-and-white picture on the right fading into the dark. */
function splitRve(c: Ctx, s: C<'split-image-text'>) {
  grid(c)
  const pw = Math.round(c.W * 0.38)
  bwPhoto(c, c.W - pw, pw, 'right', { kind: 'split', s })
  const x = c.M, w = c.W - pw - c.M - 60
  const y0 = head(c, s.title, x, c.M + 10, w) + 50
  const n = s.bullets.length
  const gap = 14
  const rh = Math.min(150, (c.bottom - y0 - gap * (n - 1)) / Math.max(1, n))
  s.bullets.forEach((b, i) => {
    const y = y0 + i * (rh + gap)
    const first = i === 0
    shape(c, first ? limeFill(c) : block(c), x, y + 4, 52, 52, { radius: 4, animate: 'card' })
    text(c, 'heading', [para(n2(i))], x, y + 4, 52, 52, 20, { weight: 700, align: 'center', valign: 'middle', min: 16, animate: false, uppercase: false, tracking: 0, color: first ? onLime(c) : ink(c) })
    body(c, [para(b)], x + 80, y, w - 80, rh - 14, { size: first ? 24 : 22, color: first ? ink(c) : mix(ink(c), c.bodyBg, 0.16), weight: first ? 600 : 400, min: 18, valign: 'top' })
    if (i < n - 1) hair(c, x + 80, y + rh + gap / 2 - 1, w - 80)
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'rve-index': { draw: agendaRve, fits: wide } },
    metrics: { 'rve-gauges': { draw: metricsRve, fits: wide } },
    chart: { 'rve-dyno': { draw: chartRve, fits: wide } },
    process: { 'rve-bridge': { draw: processRve, fits: wide } },
    pillars: { 'rve-motions': { draw: pillarsRve, fits: wide } },
    table: { 'rve-spec': { draw: tableRve, fits: wide } },
    funnel: { 'rve-pipeline': { draw: funnelRve, fits: wide } },
    timeline: { 'rve-ruler': { draw: timelineRve, fits: wide } },
    swot: { 'rve-quad': { draw: swotRve, fits: wide } },
    'big-number': { 'rve-target': { draw: bigNumberRve, own: true, fits: wide } },
    quote: { 'rve-voice': { draw: quoteRve, own: true, fits: wide } },
    'split-image-text': { 'rve-brief': { draw: splitRve, fits: wide } },
  },
  covers: { 'rve-cover': { draw: coverRve, fits: wide } },
}
