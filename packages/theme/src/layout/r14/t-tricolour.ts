import { deepen, fitTable, ground, hexToHsl, hslToHex, initialsOf, inner, isDarkBg, isPie, mix, n2, pal, para, parts, picture, r0, readableOn, reading, seriesStats, shape, solid, splitAttribution, text, textNeed, textWidth, timeLike, wide, type C, type Ctx, type Cover, type Para, type Pt, type R5Set } from './kit'

/**
 * Round 14, Team (festivals and celebrations, 2026-12-18): the compositions of one template, none shared with any other.
 *  · TRICOLOUR (light)  trc-*  a national day programme (Republic Day, Independence Day or any national day) for a school or an office. The signature is the FLAG RIBBON:
 *    three wavy bands (the design's primary, a pale middle band and the accent) that sweep across the covers, run under the timeline and edge the pictures; a navy WHEEL
 *    (a plain ring with 24 spokes and a hub) that marks every heading, stamps the figures and watermarks the slides; and a three-band stripe along the top of every content
 *    slide. Saffron and green on warm white with navy ink (made from the design's two colours, so another country's or a brand's colours carry through), a clean sans.
 * Every word and figure comes from the slide's own content. Everything is a plain PowerPoint shape (polygons, rings, rounded rectangles), a picture, a native chart or table.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */

// ─────────────────────────── colours ───────────────────────────

const ink = (c: Ctx) => pal(c).textPrimary
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
/** the wheel's navy: deep on a light ground, a light periwinkle on a dark one */
const navy = (c: Ctx) => (isDarkBg(c) ? hslToHex(222, 0.75, 0.78) : deepen(hslToHex(224, 0.7, 0.3), 8, ground(c)))
const cardF = (c: Ctx) => (isDarkBg(c) ? mix(ground(c), '#FFFFFF', 0.07) : '#FFFFFF')
const line = (c: Ctx) => mix(cardF(c), navy(c), 0.14)
const quiet = (c: Ctx) => deepen(mix(ink(c), ground(c), 0.3), 4.6, cardF(c))
/** the pale middle band of the flag: white on a dark ground, a faint navy tint on a light one (so it shows) */
const pale = (c: Ctx) => (isDarkBg(c) ? '#F7F5EF' : mix(ground(c), navy(c), 0.07))
/** the flag's bands: the primary made vivid, the pale middle, the accent made deep */
function band(c: Ctx, k: number): string {
  if (k === 1) return pale(c)
  const [h, s] = hexToHsl(k === 0 ? P(c) : A(c))
  return hslToHex(h, Math.max(0.6, s), k === 0 ? 0.55 : 0.36)
}
/** saffron, navy and green, taking turns */
const tri = (c: Ctx, i: number) => [P(c), navy(c), A(c)][((i % 3) + 3) % 3]!
const triInk = (c: Ctx, i: number, need = 4.5, on?: string) => deepen(tri(c, i), need, on ?? cardF(c))
const onFill = (c: Ctx, f: string) => readableOn(f, ['#FFFFFF', '#0B0F1A', ink(c)], 4.5)

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** One band of the flag ribbon: a strip `bh` tall whose top and bottom edges follow the same wave (fractions of its box). */
function waveBand(c: Ctx, x: number, y: number, w: number, bh: number, amp: number, fill: string, o: { phase?: number; waves?: number; z?: number; opacity?: number } = {}) {
  const k = 28, ph = o.phase ?? 0, wv = o.waves ?? 1.2
  const H = bh + 2 * amp
  const top: Pt[] = [], bot: Pt[] = []
  for (let i = 0; i <= k; i++) {
    const f = i / k, dy = amp + amp * Math.sin(2 * Math.PI * wv * f + ph)
    top.push([f, r0((dy / H) * 1000) / 1000])
    bot.push([f, r0(((dy + bh) / H) * 1000) / 1000])
  }
  shape(c, fill, r0(x), r0(y - amp), r0(w), r0(H), { shape: 'polygon', points: [...top, ...bot.reverse()], decorative: true, ...(o.z !== undefined ? { z: o.z } : {}), ...(o.opacity !== undefined ? { opacity: o.opacity } : {}) })
}
/** The flag ribbon: three bands one under the other, the same wave running through all three. */
function ribbon(c: Ctx, x: number, y: number, w: number, bh: number, amp: number, o: { phase?: number; waves?: number; opacity?: number } = {}) {
  for (let k = 0; k < 3; k++) waveBand(c, x, y + k * bh, w, bh + 1, amp, band(c, k), o)
}

/** The wheel: a navy ring with 24 spokes and a hub (12 bars through the centre). Locked decoration. */
function wheel(c: Ctx, cx: number, cy: number, d: number, o: { color?: string; opacity?: number } = {}) {
  const col = o.color ?? navy(c), op = o.opacity ?? 1
  const sw = Math.max(2, r0(d / 26))
  shape(c, 'none', r0(cx - d / 2), r0(cy - d / 2), r0(d), r0(d), { shape: 'ellipse', stroke: col, strokeWidth: sw, opacity: op, decorative: true })
  const sp = Math.max(1, r0(d / 60))
  for (let k = 0; k < 12; k++) shape(c, col, r0(cx - d / 2 + sw), r0(cy - sp / 2), r0(d - 2 * sw), sp, { rotation: k * 15, opacity: op, decorative: true })
  const hd = Math.max(4, r0(d * 0.16))
  shape(c, col, r0(cx - hd / 2), r0(cy - hd / 2), hd, hd, { shape: 'ellipse', opacity: op, decorative: true })
}

/** The frame of every content slide: the three-band stripe along the top, a faint great wheel in the top right corner. */
function frame(c: Ctx, o: { watermark?: boolean } = {}) {
  for (let k = 0; k < 3; k++) shape(c, band(c, k), 0, k * 10, c.W, 10, { decorative: true, z: -90 })
  if (o.watermark !== false) wheel(c, c.W - 150, 170, 380, { opacity: isDarkBg(c) ? 0.1 : 0.07 })
}

/** the heading mark: a saffron bar, a small wheel, a green bar */
function mark(c: Ctx, x: number, y: number) {
  shape(c, P(c), x, y + 11, 56, 6, { radius: 3, decorative: true })
  wheel(c, x + 56 + 22, y + 14, 28)
  shape(c, A(c), x + 56 + 44, y + 11, 56, 6, { radius: 3, decorative: true })
}

const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { uppercase: true, tracking: 2, weight: 700, min: 14, animate: false, color: o.color ?? triInk(c, 0, 4.5, ground(c)), align: o.align ?? 'left', valign: o.valign ?? 'top' })
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string; min?: number } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 28, { weight: 800, uppercase: false, tracking: 0, min: o.min ?? 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 22, { min: o.min ?? 16, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a small note (caption role: deck-wide sizing keeps it apart from the body text) */
const note = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'caption', ps, x, y, w, h, o.size ?? 18, { min: o.min ?? 14, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', uppercase: false, tracking: 0, ...(o.weight ? { weight: o.weight } : {}) })
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 28, { min: 20, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 500, valign: o.valign ?? 'top' })

/** The heading of every content slide: heavy sans in navy-black, then the mark. Returns the y under the mark. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 58
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6
  const h = r0(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, y, w, h, size, { weight: 800, lineHeight: 1.08, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: -0.5 })
  mark(c, x, y + h + 14)
  return y + h + 14 + 30
}

const card = (c: Ctx, x: number, y: number, w: number, h: number, o: { fill?: string; radius?: number } = {}) =>
  shape(c, o.fill ?? cardF(c), r0(x), r0(y), r0(w), r0(h), { radius: o.radius ?? 14, animate: 'card', stroke: line(c), strokeWidth: 2 })

const oneLine = (c: Ctx, t: string, w: number, max: number) => Math.max(28, Math.min(max, Math.floor((max * w * 0.92) / Math.max(1, textWidth(t, max, { font: c.theme.fonts.heading, weight: 800 })))))
const top0 = (c: Ctx) => c.M + 10

/** the photo (or, without one, a great wheel on a pale card) in a rounded rectangle */
function photoBox(c: Ctx, ph: Ctx['photo'], x: number, y: number, w: number, h: number) {
  if (ph) { picture(c, ph, r0(x), r0(y), r0(w), r0(h), { radius: 18 }); return }
  shape(c, pale(c), r0(x), r0(y), r0(w), r0(h), { radius: 18, decorative: true })
  wheel(c, x + w / 2, y + h / 2, Math.min(w, h) * 0.6)
}
/** a round photo inside three rings (primary, pale, accent); without one, the wheel */
function roundel(c: Ctx, cx: number, cy: number, R: number, ph: Ctx['photo']) {
  for (let k = 0; k < 3; k++) { const rr = R + (3 - k) * 16; shape(c, band(c, k), r0(cx - rr), r0(cy - rr), r0(2 * rr), r0(2 * rr), { shape: 'ellipse', decorative: true }) }
  if (ph) picture(c, ph, r0(cx - R), r0(cy - R), r0(2 * R), r0(2 * R), { clip: 'circle' })
  else { shape(c, cardF(c), r0(cx - R), r0(cy - R), r0(2 * R), r0(2 * R), { shape: 'ellipse', decorative: true }); wheel(c, cx, cy, R * 1.4) }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: the photo in a rounded frame at the right, the flag ribbon sweeping across the whole foot of the slide in front of it, a great wheel at the left edge; the title large at the left. */
function coverTitle(c: Ctx, s: Cover) {
  frame(c, { watermark: false })
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const kicker = rest.length >= 2 && rest[0]!.length <= 34 ? rest[0] : undefined
  const sentence = rest.filter((p) => p !== kicker).join(' · ')
  const pw = 700, px = c.W - c.M - pw, py = 90, ph = 650
  photoBox(c, c.photo, px, py, pw, ph)
  ribbon(c, -20, c.H - 250, c.W + 40, 54, 44, { phase: 0.6, waves: 1.1 })
  wheel(c, px - 40, py + 40, 120)
  const x = c.M, w = px - 120 - c.M
  const tSize = 104
  const tH = r0(Math.min(360, Math.max(130, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.05 + 10)))
  const sH = sentence ? r0(Math.min(140, textNeed(c, 'subtitle', [para(sentence)], w, 28) + 16)) : 0
  const room = c.H - 300 - 90
  const block = (kicker ? 64 : 0) + tH + (sH ? 30 + sH : 0) + (org ? 64 : 0)
  let y = r0(90 + Math.max(0, (room - block) * 0.4))
  if (kicker) { caps(c, kicker, x, y, w, 40, { size: 22 }); y += 64 }
  text(c, 'title', [para(s.title)], x, y, w, tH, tSize, { weight: 800, lineHeight: 1.03, min: 56, valign: 'top', color: ink(c), uppercase: false, tracking: -1.5 })
  y += tH
  if (sentence) { lead(c, sentence, x, y + 30, w, sH, { size: 28, color: quiet(c), weight: 400 }); y += 30 + sH }
  if (org) { mark(c, x, y + 30); sub(c, org, x + 180, y + 22, w - 180, 46, { size: 24, valign: 'middle', color: triInk(c, 1, 4.5, ground(c)) }) }
}

/** Section: a great wheel at the right, the ribbon across the foot; the section name very large at the left. */
function coverSection(c: Ctx, s: Cover) {
  frame(c, { watermark: false })
  wheel(c, r0(c.W * 0.76), r0(c.H * 0.42), 520)
  ribbon(c, -20, c.H - 210, c.W + 40, 44, 36, { phase: 2.2 })
  const x = c.M, w = r0(c.W * 0.5) - c.M
  const size = 96
  const tH = r0(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const sH = s.subtitle ? r0(Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 28) + 14)) : 0
  const y = r0((c.H - 260 - tH - (sH ? 70 + sH : 0)) / 2 + 20)
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.04, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1 })
  mark(c, x, y + tH + 18)
  if (s.subtitle) lead(c, s.subtitle, x, y + tH + 70, w, sH, { size: 28, color: quiet(c), weight: 400 })
}

/** Closing: the photo in a circle inside three rings at the left, the ribbon running behind it; the closing words large at the right, contact lines after small wheels. */
function coverClosing(c: Ctx, s: Cover) {
  frame(c, { watermark: false })
  ribbon(c, -20, r0(c.H / 2) - 66, c.W * 0.5, 44, 30, { phase: 1 })
  const R = 290, cx = c.M + R + 60, cy = r0(c.H / 2)
  roundel(c, cx, cy, R, c.photo)
  const x = cx + R + 160, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const size = 100
  const tH = r0(Math.min(340, Math.max(124, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 10)))
  const rows = ps.map((p) => Math.min(100, textNeed(c, 'body', [para(p)], w - 50, 24) + 14))
  const total = tH + 70 + rows.reduce((a, b) => a + b + 14, 0)
  let y = Math.max(c.M, r0((c.H - total) / 2))
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.03, min: 50, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  mark(c, x, y + tH + 16)
  y += tH + 70
  ps.forEach((p, i) => {
    const m = p.match(/^([^:]{2,30}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]}: `, bold: true, color: triInk(c, i, 4.5, ground(c)) }, { text: m[2]! }] : [{ text: p }]
    wheel(c, x + 13, y + 18, 26)
    text(c, 'body', [{ runs }], x + 44, y, w - 44, rows[i]!, 24, { min: 16, animate: false, color: ink(c) })
    y += rows[i]! + 14
  })
}

function coverTrc(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The programme as a printed order of events: numbered square chips in saffron, navy and green down a thin navy rule, each item's name and line beside its chip. */
function agendaTrc(c: Ctx, s: C<'agenda'>) {
  frame(c)
  const y0 = head(c, s.title, c.M, top0(c), inner(c) * 0.62) + 34
  const n = s.items.length
  const cols = n <= 4 ? 1 : 2
  const rows = Math.ceil(n / cols)
  const gx = 80
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const rh = Math.min(150, (c.bottom - y0) / rows)
  const d = Math.min(76, rh - 26)
  for (let col = 0; col < cols; col++) {
    const cnt = Math.min(rows, n - col * rows)
    const x = c.M + col * (cw + gx)
    if (cnt > 1) shape(c, line(c), r0(x + d / 2 - 2), r0(y0 + rh / 2), 4, r0((cnt - 1) * rh), { decorative: true })
  }
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const x = c.M + col * (cw + gx), y = y0 + row * rh
    const f = solid(tri(c, i))
    shape(c, f, r0(x), r0(y + rh / 2 - d / 2), r0(d), r0(d), { radius: 12, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x, y + rh / 2 - d / 2, d, d, 28, { weight: 800, align: 'center', valign: 'middle', color: onFill(c, f), min: 18, animate: false, uppercase: false, tracking: 0 })
    const tx = x + d + 30, tw = cw - d - 30
    if (it.detail && rh >= 96) {
      sub(c, it.label, tx, y + 6, tw, rh * 0.52 - 6, { size: 28, valign: 'bottom', min: 18 })
      body(c, [para(it.detail)], tx, y + rh * 0.52 + 4, tw, rh * 0.48 - 12, { size: 22, min: 15 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 28, valign: 'middle', min: 18 })
  })
}

/** The years on the flag ribbon: the ribbon runs across the slide, a wheel on it at each step, the label large above in the tones taking turns, the line in a card below. */
function timelineTrc(c: Ctx, s: C<'timeline'>) {
  frame(c)
  const h0 = head(c, s.title, c.M, top0(c), inner(c) * 0.62) + 30
  const n = s.steps.length
  const cw = inner(c) / n
  const lh = Math.min(110, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 24, 40))) + 8)
  const need0 = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 64, 26))) + 64
  const y0 = r0(h0 + Math.max(0, (c.bottom - h0 - (lh + 40 + 104 + Math.max(240, need0))) * 0.35))
  const ry = y0 + lh + 40
  ribbon(c, -20, ry, c.W + 40, 16, 14, { phase: 0.3, waves: 1.5 })
  const cy = ry + 24 + 80
  const pad = 22
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 20 - 2 * pad, 26))) + 2 * pad + 20
  const ch = Math.min(c.bottom - cy, Math.max(240, need))
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2
    sub(c, st.label, cx - cw / 2 + 12, y0 + 20, cw - 24, lh, { size: 40, align: 'center', valign: 'bottom', color: triInk(c, i, 3, ground(c)), min: 22 })
    shape(c, cardF(c), r0(cx - 32), r0(ry - 8), 64, 64, { shape: 'ellipse', stroke: line(c), strokeWidth: 2, decorative: true })
    wheel(c, cx, ry + 24, 48)
    shape(c, line(c), r0(cx - 2), r0(ry + 56), 4, r0(cy - ry - 56), { decorative: true })
    const x = cx - cw / 2 + 10, w = cw - 20
    card(c, x, cy, w, ch)
    shape(c, solid(tri(c, i)), r0(x), r0(cy), r0(w), 8, { radius: 4, decorative: true })
    body(c, [para(st.detail)], x + pad, cy + pad + 6, w - 2 * pad, ch - 2 * pad - 6, { size: 26, color: ink(c), min: 14 })
  })
}

/** The ideas as tall cards, each with a heavy number in its tone, the heading, the line, and a short three-band stripe at its foot. */
function pillarsTrc(c: Ctx, s: C<'pillars'>) {
  frame(c)
  const tw = inner(c) * 0.62
  let y = head(c, s.title, c.M, top0(c), tw)
  if (s.intro) {
    const h = Math.min(120, textNeed(c, 'subtitle', [para(s.intro)], tw, 26) + 10)
    lead(c, s.intro, c.M, y + 16, tw, h, { size: 26, color: quiet(c), weight: 400 })
    y += 16 + h
  }
  const n = s.pillars.length
  const gap = 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 34
  const hhMax = Math.min(110, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 34))) + 8)
  const dMax = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 26))) + 12
  const room = c.bottom - y - 40
  const h = Math.min(room, Math.max(380, 122 + hhMax + 12 + dMax + 70))
  const top = r0(y + 40 + (room - h) * 0.4)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    card(c, x, top, cw, h)
    text(c, 'metric', [para(n2(i))], x + pad, top + 26, cw - 2 * pad, 84, 72, { weight: 800, min: 40, valign: 'top', color: triInk(c, i, 3, cardF(c)), tracking: -1 })
    const hh = hhMax
    sub(c, p.heading, x + pad, top + 122, cw - 2 * pad, hh, { size: 34 })
    body(c, [para(p.detail)], x + pad, top + 122 + hh + 12, cw - 2 * pad, h - 122 - hh - 12 - 60, { size: 26 })
    for (let k = 0; k < 3; k++) shape(c, k === 1 ? navy(c) : band(c, k), r0(x + pad + k * 34), r0(top + h - 40), 28, 8, { radius: 4, decorative: true })
  })
}

/** The table with a navy header band under a three-band stripe, fine rules, a pale band on every other row. */
function tableTrc(c: Ctx, s: C<'table'>) {
  frame(c)
  const y0 = head(c, s.title, c.M, top0(c), inner(c) * 0.62) + 40
  const room = c.bottom - y0 - 30
  const t = fitTable(c, s.header, s.rows, inner(c), room, { max: 36, min: 18, weights: s.header.map((_, i) => (i === 0 ? 0.8 : 1)) })
  for (let k = 0; k < 3; k++) shape(c, band(c, k), c.M, y0 + k * 8, inner(c), 8, { decorative: true })
  const hf = solid(navy(c))
  c.els.push({ type: 'table', id: c.id(), x: c.M, y: y0 + 30, width: inner(c), height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onFill(c, hf), rowFill: cardF(c), altRowFill: mix(cardF(c), navy(c), 0.05), textColor: ink(c), borderColor: line(c), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The steps as a march past: chevrons in a row in the tones taking turns, each holding its number, the step's name and line under its chevron. */
function processTrc(c: Ctx, s: C<'process'>) {
  frame(c)
  const h0 = head(c, s.title, c.M, top0(c), inner(c) * 0.62) + 50
  const n = s.steps.length
  const cw = inner(c) / n
  const chH = 120
  const lh = Math.min(96, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 36, 30))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 40, 26))) + 10
  const y0 = r0(h0 + Math.max(0, (c.bottom - h0 - (chH + 36 + lh + 24 + dh)) * 0.35))
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw
    const f = i % 3 === 1 ? solid(navy(c)) : solid(tri(c, i))
    shape(c, f, r0(x), r0(y0), r0(cw + 18), chH, { shape: 'chevron', animate: 'card' })
    text(c, 'metric', [para(n2(i))], x + 40, y0, cw - 60, chH, 44, { weight: 800, align: 'center', valign: 'middle', color: onFill(c, f), min: 24, animate: false, uppercase: false, tracking: 0 })
    const ty = y0 + chH + 36
    sub(c, st.label, x + 16, ty, cw - 32, lh, { size: 30, color: triInk(c, i % 3 === 1 ? 1 : i, 4.5, ground(c)) })
    shape(c, line(c), r0(x + 16), r0(ty + lh + 6), 60, 4, { decorative: true })
    body(c, [para(st.detail)], x + 16, ty + lh + 24, cw - 40, c.bottom - (ty + lh + 24), { size: 26, color: ink(c) })
  })
}

/** Figures stamped on wheels: a faint great wheel behind each figure's white disc, the value heavy in its tone, the name and note under it. */
function metricsTrc(c: Ctx, s: C<'metrics'>) {
  frame(c, { watermark: false })
  const y0 = head(c, s.title, c.M, top0(c), inner(c) * 0.62)
  const n = s.metrics.length
  const cw = inner(c) / n
  const d = r0(Math.min(320, cw - 70))
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 40, 28))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(150, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 56, 22) : 0))) + 10) : 0
  const block = d + 34 + lh + (dh ? 8 + dh : 0)
  const top = r0(y0 + 40 + Math.max(0, (c.bottom - y0 - 40 - block) * 0.5))
  const cy = top + d / 2
  s.metrics.forEach((m, i) => {
    const cx = c.M + cw * i + cw / 2
    wheel(c, cx, cy, d, { color: tri(c, i), opacity: 0.35 })
    const hd = r0(d * 0.66)
    shape(c, cardF(c), r0(cx - hd / 2), r0(cy - hd / 2), hd, hd, { shape: 'ellipse', stroke: line(c), strokeWidth: 2, animate: 'card' })
    text(c, 'metric', [para(m.value)], cx - hd * 0.45, cy - hd * 0.3, hd * 0.9, hd * 0.6, oneLine(c, m.value, hd * 0.9, 72), { weight: 800, align: 'center', valign: 'middle', min: 28, tracking: -1, color: triInk(c, i, 3, cardF(c)) })
    const ly = top + d + 34
    sub(c, m.label, cx - cw / 2 + 20, ly, cw - 40, lh, { size: 28, align: 'center' })
    if (m.detail) body(c, [para(m.detail)], cx - cw / 2 + 28, ly + lh + 8, cw - 56, dh, { size: 22, align: 'center', min: 14 })
  })
}

/** The chart on a framed card at the left; at the right the leading figure very large in navy over a three-band rule, then the takeaway. */
function chartTrc(c: Ctx, s: C<'chart'>) {
  frame(c, { watermark: false })
  const y0 = head(c, s.title, c.M, top0(c), inner(c) * 0.62) + 36
  const cw = r0(inner(c) * 0.64)
  card(c, c.M, y0, cw, c.bottom - y0)
  const v = s.series[0]?.values ?? []
  const single = (s.chartType === 'bar' || s.chartType === 'line') && s.series.length === 1
  const at = isPie(s) || !timeLike(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const n = isPie(s) ? s.labels.length : s.series.length
  const colors = single && s.chartType === 'bar' ? [mix(navy(c), cardF(c), 0.55), P(c)] : Array.from({ length: n }, (_, i) => [P(c), navy(c), A(c), mix(P(c), A(c), 0.5)][i % 4]!)
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 30, y: y0 + 26, width: cw - 60, height: c.bottom - y0 - 52, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(single && s.chartType === 'bar' && at >= 0 ? { highlight: [s.labels[at]!] } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 70, pw = c.W - c.M - px
  let y = y0 + 10
  if (at >= 0 && v[at] !== undefined) {
    const cap = [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    if (cap) { caps(c, cap, px, y, pw, 34, { color: triInk(c, 0, 4.5, ground(c)) }); y += 42 }
    const val = reading(s, v[at]!)
    text(c, 'metric', [para(val)], px, y, pw, 120, oneLine(c, val, pw, 96), { weight: 800, valign: 'middle', min: 32, tracking: -2, color: navy(c) })
    y += 130
    for (let k = 0; k < 3; k++) shape(c, k === 1 ? navy(c) : band(c, k), px + k * 70, y, 60, 8, { radius: 4, decorative: true })
    y += 30
    const st = seriesStats(s)
    if (timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1) { note(c, [para(`${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% · ${s.labels[0]} → ${s.labels[s.labels.length - 1]}`)], px, y, pw, 40, { size: 21, weight: 600, color: ink(c), min: 15 }); y += 50 }
    y += 10
  }
  body(c, [para(s.takeaway)], px, y, pw, c.bottom - y, { size: 27, color: ink(c), min: 16 })
}

/** The picture in a rounded frame at the right, the ribbon sweeping out from under it; the heading, the first point as a lead and the others after small wheels at the left. */
function splitTrc(c: Ctx, s: C<'split-image-text'>) {
  frame(c, { watermark: false })
  const pw = 760, px = c.W - c.M - pw + 20, py = 90, ph = c.H - py - 170
  c.els.push({ type: 'image', id: c.id(), x: px, y: py, width: pw, height: ph, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', radius: 18, prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  ribbon(c, px - 200, c.H - 150, c.W - px + 220, 26, 22, { phase: 1.6, waves: 0.9 })
  const tx = c.M, tw = px - 110 - c.M
  const y0 = head(c, s.title, tx, top0(c), tw) + 36
  const [first, ...more] = s.bullets
  if (!first) return
  const room = c.bottom - y0
  const lh = Math.min(more.length ? room * 0.36 : room, textNeed(c, 'subtitle', [para(first)], tw, 30) + 14)
  lead(c, first, tx, y0, tw, lh, { size: 30, weight: 600 })
  if (!more.length) return
  let y = y0 + lh + 30
  const gap = 22
  const needs = more.map((t) => textNeed(c, 'body', [para(t)], tw - 50, 25) + 8)
  const avail = c.bottom - y - gap * (more.length - 1)
  const total = needs.reduce((a, b) => a + b, 0)
  const scale = total > avail ? avail / total : 1
  more.forEach((t, i) => {
    const h = Math.max(34, Math.floor(needs[i]! * scale))
    wheel(c, tx + 13, y + 19, 26, { color: tri(c, i) })
    body(c, [para(t)], tx + 50, y, tw - 50, h, { size: 25, color: ink(c) })
    y += h + gap
  })
}

/** One figure very large in navy with a great faint wheel behind it; the photo in a circle inside three rings at the right; the context lines after small wheels. */
function bigNumberTrc(c: Ctx, s: C<'big-number'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  frame(c, { watermark: false })
  const R = 250, cx = c.W - c.M - R - 50, cy = r0(c.H / 2 + 10)
  roundel(c, cx, cy, R, c.photo)
  const x = c.M, w = r0(cx - R - 48 - 90 - c.M)
  const y0 = s.title ? head(c, s.title, x, top0(c), w, { size: 50, maxH: 130 }) + 10 : top0(c)
  const rows = s.context.map((t) => Math.min(110, textNeed(c, 'body', [para(t)], w - 48, 22) + 12))
  const listH = rows.reduce((a, b) => a + b + 10, 0)
  const labelH = Math.min(124, textNeed(c, 'subtitle', [para(s.label)], w, 30) + 12)
  const vh = Math.max(160, c.bottom - listH - (rows.length ? 30 : 0) - labelH - 14 - y0)
  wheel(c, x + 170, y0 + vh / 2, Math.min(340, vh), { opacity: 0.08 })
  text(c, 'metric', [para(s.value)], x, y0, w, vh, oneLine(c, s.value, w, 220), { weight: 800, valign: 'bottom', min: 80, color: navy(c), tracking: -4, lineHeight: 1 })
  lead(c, s.label, x, y0 + vh + 14, w, labelH, { size: 30 })
  let y = c.bottom - listH + 10
  s.context.forEach((t, i) => {
    wheel(c, x + 13, y + 18, 26, { color: tri(c, i) })
    body(c, [para(t)], x + 48, y, w - 48, rows[i]!, { size: 22, color: ink(c), min: 15 })
    y += rows[i]! + 10
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 9

/** The guests as cards: initials on a navy disc inside three rings, the name, the role in tone capitals, the line, each card under a three-band stripe. */
function teamTrc(c: Ctx, s: C<'team'>) {
  frame(c)
  let y0 = head(c, s.title, c.M, top0(c), inner(c) * 0.62) + 40
  const n = s.people.length
  const gap = n > 4 ? 20 : 32
  const cw = (inner(c) - gap * (n - 1)) / n
  const d = r0(Math.min(150, cw - 90))
  const nameMax = Math.min(84, Math.max(...s.people.map((p) => textNeed(c, 'heading', [para(p.name)], cw - 32, 28))) + 8)
  const roleMax = Math.min(70, Math.max(...s.people.map((p) => textNeed(c, 'caption', [para(p.role.toUpperCase())], cw - 32, 16))) + 8)
  const bioMax = Math.max(0, ...s.people.map((p) => (p.bio ? textNeed(c, 'body', [para(p.bio)], cw - 40, 23) + 10 : 0)))
  const h = Math.min(c.bottom - y0 - 10, Math.max(420, 50 + d + 50 + nameMax + 4 + roleMax + 10 + bioMax + 30))
  const yy0 = y0
  y0 = r0(yy0 + (c.bottom - yy0 - h) * 0.35)
  s.people.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    card(c, x, y0, cw, h)
    for (let k = 0; k < 3; k++) shape(c, band(c, k), r0(x), r0(y0 + k * 7), r0(cw), 7, { decorative: true })
    const cx = x + cw / 2, cy = y0 + 50 + d / 2
    for (let k = 0; k < 3; k++) { const rr = d / 2 + (3 - k) * 9; shape(c, band(c, k), r0(cx - rr), r0(cy - rr), r0(2 * rr), r0(2 * rr), { shape: 'ellipse', decorative: true }) }
    const f = solid(navy(c))
    shape(c, f, r0(cx - d / 2), r0(cy - d / 2), d, d, { shape: 'ellipse', animate: 'card' })
    text(c, 'metric', [para(initialsOf(p.name))], cx - d * 0.4, cy - d * 0.3, d * 0.8, d * 0.6, r0(d * 0.32), { weight: 800, align: 'center', valign: 'middle', color: onFill(c, f), min: 20, animate: false, tracking: 0 })
    let y = cy + d / 2 + 50
    const nameH = nameMax
    sub(c, p.name, x + 16, y, cw - 32, nameH, { size: 28, align: 'center' })
    y += nameH + 4
    const roleH = roleMax
    caps(c, p.role, x + 16, y, cw - 32, roleH, { align: 'center', size: 16, color: triInk(c, i % 2 ? 2 : 0, 4.5, cardF(c)) })
    y += roleH + 10
    if (p.bio) body(c, [para(p.bio)], x + 20, y, cw - 40, y0 + h - y - 20, { size: 23, align: 'center', min: 14 })
  })
}

/** The words large at the right under two heavy drawn quotation bars, the speaker after the mark; the photo in a tall rounded frame at the left with the ribbon crossing its foot. */
function quoteTrc(c: Ctx, s: C<'quote'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  frame(c, { watermark: false })
  const pw = 560, px = c.M, py = 90, ph = c.H - 90 - 120
  photoBox(c, c.photo, px, py, pw, ph)
  ribbon(c, -20, c.H - 150, pw + c.M + 120, 24, 18, { phase: 0.4, waves: 0.8 })
  const x = px + pw + 130, w = c.W - c.M - x
  const aH = s.attribution ? 110 : 0
  const qNeed = Math.min(600, textNeed(c, 'quote', [para(s.quote)], w, 46) * 1.08 + 10)
  const markH = 110
  const top = Math.max(c.M, r0((c.H - (markH + qNeed + 40 + aH)) / 2))
  for (const [dx, col] of [[0, P(c)], [44, A(c)]] as const) shape(c, col, x + dx, top + 20, 30, 70, { shape: 'polygon', points: [[0.2, 0], [1, 0], [0.75, 1], [0, 1]], decorative: true })
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 46, { weight: 600, lineHeight: 1.2, min: 28, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const [name, role] = splitAttribution(s.attribution)
  const ay = qy + qh + 36
  mark(c, x, ay)
  sub(c, name, x + 180, ay - 6, w - 180, 42, { size: 28, valign: 'middle', color: navy(c) })
  if (role) caps(c, role, x, ay + 50, w, 34, { color: quiet(c) })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

export const SET: R5Set = {
  variants: {
    agenda: { 'trc-order': { draw: agendaTrc, fits: wide } },
    timeline: { 'trc-ribbon': { draw: timelineTrc, fits: wide } },
    pillars: { 'trc-pledges': { draw: pillarsTrc, fits: wide } },
    table: { 'trc-register': { draw: tableTrc, fits: wide } },
    process: { 'trc-march': { draw: processTrc, fits: wide } },
    metrics: { 'trc-stamps': { draw: metricsTrc, fits: wide } },
    chart: { 'trc-leader': { draw: chartTrc, fits: wide } },
    'split-image-text': { 'trc-sweep': { draw: splitTrc, fits: wide } },
    'big-number': { 'trc-wheel': { draw: bigNumberTrc, own: true, fits: bigFits } },
    team: { 'trc-guests': { draw: teamTrc, fits: wide } },
    quote: { 'trc-address': { draw: quoteTrc, own: true, fits: quoteFits } },
  },
  covers: { 'trc-cover': { draw: coverTrc, fits: wide } },
}
