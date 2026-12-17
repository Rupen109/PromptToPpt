import { deepen, fitTable, ground, hexToHsl, hslToHex, initialsOf, inner, isDarkBg, isPie, mix, n2, pal, para, parts, picture, r0, readableOn, reading, seriesStats, shape, solid, splitAttribution, text, textNeed, textWidth, timeLike, wide, type C, type Ctx, type Cover, type Para, type Pt, type R5Set } from './kit'

/**
 * Round 14, Team (festivals and celebrations, 2026-12-18): the compositions of one template, none shared with any other.
 *  · YEAR END (dark)  yre-*  a year-end celebration (Christmas, New Year, an annual party or an awards night) on pine green. The signature is the PARTY: bunting (triangle
 *    flags on a drooping cord) in the top right corner of every slide and across the covers, confetti in four tones, baubles hanging from a bead garland for the figures,
 *    ticket stubs for the programme, swallowtail banners on a cord for the year's moments, gift boxes with bows for the steps, award rosettes for the people, a gift tag for
 *    the chart's figure and firework bursts round the photos. Gold and cranberry with cream and mint (made from the design's two colours), a geometric sans.
 * Every word and figure comes from the slide's own content. Everything is a plain PowerPoint shape (polygons, ellipses, rounded rectangles), a picture, a native chart or table.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */

// ─────────────────────────── colours ───────────────────────────

const ink = (c: Ctx) => pal(c).textPrimary
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const cardF = (c: Ctx) => (isDarkBg(c) ? mix(ground(c), mix('#FFFFFF', P(c), 0.2), 0.08) : mix('#FFFFFF', P(c), 0.06))
const quiet = (c: Ctx) => deepen(mix(ink(c), ground(c), 0.28), 4.6, cardF(c))
/** gold, cranberry, cream and mint: made from the design's primary and accent */
function tones(c: Ctx): string[] {
  const [hp] = hexToHsl(P(c)), [ha] = hexToHsl(A(c))
  const dark = isDarkBg(c)
  return [P(c), A(c), dark ? mix('#FFFFFF', P(c), 0.16) : hslToHex(hp, 0.35, 0.42), hslToHex(ha + 190, 0.5, dark ? 0.62 : 0.36)]
}
const tone = (c: Ctx, i: number) => tones(c)[((i % 4) + 4) % 4]!
const fillOf = (c: Ctx, i: number) => solid(tone(c, i))
const onFill = (c: Ctx, f: string) => readableOn(f, [isDarkBg(c) ? ground(c) : ink(c), '#0B0F1A', '#FFFFFF'], 4.5)
const toneInk = (c: Ctx, i: number, need = 3, on?: string) => deepen(tone(c, i), need, on ?? cardF(c))
const goldInk = (c: Ctx, need = 4.5, on?: string) => deepen(P(c), need, on ?? ground(c))

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** a pseudo-random sequence (the same every time a slide is drawn) */
function rnd(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

/** Bunting: a cord drooping from (x0, y0) to (x1, y1) by `sag`, triangle flags hanging from it in the four tones, each tilted with the cord. */
function bunting(c: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number, o: { fw?: number; step?: number; shift?: number } = {}) {
  const fw = o.fw ?? 46, fh = fw * 1.25, step = o.step ?? fw * 1.45, sh = o.shift ?? 0
  const at = (t: number): [number, number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)]
  // the cord: short bars along the curve
  const k = 24
  for (let i = 0; i < k; i++) {
    const [ax, ay] = at(i / k), [bx, by] = at((i + 1) / k)
    const len = Math.hypot(bx - ax, by - ay)
    shape(c, mix(P(c), ground(c), 0.3), r0((ax + bx) / 2 - len / 2 - 1), r0((ay + by) / 2 - 2), r0(len + 2), 4, { rotation: r0((Math.atan2(by - ay, bx - ax) * 180) / Math.PI), decorative: true })
  }
  const len = Math.hypot(x1 - x0, y1 - y0) + sag
  const n = Math.max(2, Math.floor(len / step))
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const [x, y] = at(t), [xa, ya] = at(t + 0.01)
    const rot = (Math.atan2(ya - y, xa - x) * 180) / Math.PI
    shape(c, tone(c, i + sh), r0(x - fw / 2), r0(y - 2), r0(fw), r0(fh), { shape: 'polygon', points: [[0, 0], [1, 0], [0.5, 1]], rotation: r0(rot), decorative: true })
  }
}
/** Confetti: little squares, dots and streamers in the four tones, scattered in a box. */
function confetti(c: Ctx, x: number, y: number, w: number, h: number, count: number, seed: number, o: { opacity?: number } = {}) {
  const r = rnd(seed)
  for (let i = 0; i < count; i++) {
    const px = x + r() * w, py = y + r() * h, kind = r(), col = tone(c, Math.floor(r() * 4)), rot = r0(r() * 180)
    const op = o.opacity ?? 0.95
    if (kind < 0.4) shape(c, col, r0(px), r0(py), 14, 14, { rotation: rot, opacity: op, decorative: true })
    else if (kind < 0.7) shape(c, col, r0(px), r0(py), 12, 12, { shape: 'ellipse', opacity: op, decorative: true })
    else shape(c, col, r0(px), r0(py), 30, 7, { radius: 3, rotation: rot, opacity: op, decorative: true })
  }
}
/** The corner of every content slide: bunting across the top right and a few pieces of confetti round it. */
function party(c: Ctx, o: { confettiAt?: 'top' | 'none' } = {}) {
  const d = r0(c.W * 0.5)
  shape(c, P(c), r0(c.W * 0.62), r0(-d * 0.6), d, d, { shape: 'ellipse', opacity: isDarkBg(c) ? 0.05 : 0.06, decorative: true, z: -95 })
  bunting(c, c.W * 0.68, -14, c.W + 30, 8, 70, { fw: 40 })
  if (o.confettiAt !== 'none') confetti(c, c.W * 0.7, 120, c.W * 0.28, 70, 9, 7)
}
/** the heading mark: three pieces of confetti in a row (a tilted square, a dot, a streamer) */
function mark(c: Ctx, x: number, y: number) {
  shape(c, tone(c, 0), x, y + 4, 16, 16, { rotation: 45, decorative: true })
  shape(c, tone(c, 1), x + 34, y + 5, 14, 14, { shape: 'ellipse', decorative: true })
  shape(c, tone(c, 3), x + 64, y + 8, 40, 8, { radius: 4, rotation: -12, decorative: true })
}

const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { uppercase: true, tracking: 2, weight: 700, min: 14, animate: false, color: o.color ?? goldInk(c), align: o.align ?? 'left', valign: o.valign ?? 'top' })
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string; min?: number } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 28, { weight: 700, uppercase: false, tracking: 0, min: o.min ?? 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 22, { min: o.min ?? 16, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a small note (caption role: deck-wide sizing keeps it apart from the body text) */
const note = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'caption', ps, x, y, w, h, o.size ?? 18, { min: o.min ?? 14, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', uppercase: false, tracking: 0, ...(o.weight ? { weight: o.weight } : {}) })
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 28, { min: 20, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 400, valign: o.valign ?? 'top' })

function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 60
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6
  const h = r0(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, y, w, h, size, { weight: 800, lineHeight: 1.06, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: -1 })
  mark(c, x, y + h + 14)
  return y + h + 14 + 26
}
const card = (c: Ctx, x: number, y: number, w: number, h: number, o: { fill?: string; radius?: number } = {}) =>
  shape(c, o.fill ?? cardF(c), r0(x), r0(y), r0(w), r0(h), { radius: o.radius ?? 20, animate: 'card' })
const oneLine = (c: Ctx, t: string, w: number, max: number) => Math.max(28, Math.min(max, Math.floor((max * w * 0.92) / Math.max(1, textWidth(t, max, { font: c.theme.fonts.heading, weight: 800 })))))

/** A firework burst: short rays round a centre with a dot at each tip, in the tones taking turns (rays start at `r1`, end at `r2`). */
function burst(c: Ctx, cx: number, cy: number, r1: number, r2: number, n = 16, o: { sh?: number } = {}) {
  for (let k = 0; k < n; k++) {
    const a = (2 * Math.PI * k) / n, col = tone(c, k + (o.sh ?? 0))
    const len = r2 - r1, mx = cx + Math.cos(a) * (r1 + len / 2), my = cy + Math.sin(a) * (r1 + len / 2)
    shape(c, col, r0(mx - len / 2), r0(my - 3), r0(len), 6, { radius: 3, rotation: r0((a * 180) / Math.PI), decorative: true })
    const dd = 12
    shape(c, col, r0(cx + Math.cos(a) * (r2 + 14) - dd / 2), r0(cy + Math.sin(a) * (r2 + 14) - dd / 2), dd, dd, { shape: 'ellipse', decorative: true })
  }
}
/** the photo in a gold frame tilted a little (without one, a burst over a card) */
function snapshot(c: Ctx, ph: Ctx['photo'] | { src?: string; alt: string; prompt?: string; attribution?: unknown }, x: number, y: number, w: number, h: number, rot: number, o: { content?: boolean } = {}) {
  const b = 16
  shape(c, P(c), r0(x - b), r0(y - b), r0(w + 2 * b), r0(h + 2 * b), { rotation: rot, decorative: true })
  if (o.content) { c.els.push({ type: 'image', id: c.id(), x: r0(x), y: r0(y), width: r0(w), height: r0(h), rotation: rot, locked: false, zIndex: c.z++, opacity: 1, fit: 'cover', ...(ph as object), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never); return }
  if (ph && 'src' in ph && ph.src) { picture(c, ph as NonNullable<Ctx['photo']>, r0(x), r0(y), r0(w), r0(h), { rotation: rot }); return }
  shape(c, cardF(c), r0(x), r0(y), r0(w), r0(h), { rotation: rot, decorative: true })
  burst(c, x + w / 2, y + h / 2, Math.min(w, h) * 0.12, Math.min(w, h) * 0.3, 16)
}
/** a round photo ringed by a firework burst (without one, a bigger burst on a card) */
function burstPhoto(c: Ctx, cx: number, cy: number, R: number) {
  burst(c, cx, cy, R + 26, R + 70, 20)
  if (c.photo) { picture(c, c.photo, r0(cx - R), r0(cy - R), r0(2 * R), r0(2 * R), { clip: 'circle' }); return }
  shape(c, cardF(c), r0(cx - R), r0(cy - R), r0(2 * R), r0(2 * R), { shape: 'ellipse', decorative: true })
  burst(c, cx, cy, R * 0.2, R * 0.55, 14, { sh: 1 })
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: two swags of bunting across the top, confetti falling, the photo in a tilted gold frame at the right; the title very large at the left. */
function coverTitle(c: Ctx, s: Cover) {
  bunting(c, -30, -10, c.W / 2 + 10, 10, 90, { fw: 52 })
  bunting(c, c.W / 2 - 10, 10, c.W + 30, -10, 90, { fw: 52, shift: 2 })
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const kicker = rest.length >= 2 && rest[0]!.length <= 40 ? rest[0] : undefined
  const sentence = rest.filter((p) => p !== kicker).join(' · ')
  const pw = 640, ph = 600, px = c.W - c.M - pw - 10, py = 250
  snapshot(c, c.photo, px, py, pw, ph, 3)
  confetti(c, px - 160, 170, 150, 700, 12, 3)
  confetti(c, 30, c.H - 120, c.W * 0.45, 90, 10, 11)
  const x = c.M, w = px - 200 - c.M
  const tSize = 104
  const tH = r0(Math.min(360, Math.max(130, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.05 + 10)))
  const sH = sentence ? r0(Math.min(150, textNeed(c, 'subtitle', [para(sentence)], w, 28) + 16)) : 0
  const room = c.H - 140 - 220
  const block = (kicker ? 62 : 0) + tH + (sH ? 30 + sH : 0) + (org ? 70 : 0)
  let y = r0(220 + Math.max(0, (room - block) * 0.45))
  if (kicker) { caps(c, kicker, x, y, w, 40, { size: 22 }); y += 62 }
  text(c, 'title', [para(s.title)], x, y, w, tH, tSize, { weight: 800, lineHeight: 1.02, min: 56, valign: 'top', color: ink(c), uppercase: false, tracking: -2 })
  y += tH
  if (sentence) { lead(c, sentence, x, y + 30, w, sH, { size: 28, color: quiet(c) }); y += 30 + sH }
  if (org) { mark(c, x, y + 40); sub(c, org, x + 130, y + 30, w - 130, 44, { size: 24, valign: 'middle', color: goldInk(c) }) }
}

/** Section: bunting across the top, a great firework burst at the right; the section name very large at the left. */
function coverSection(c: Ctx, s: Cover) {
  bunting(c, -30, -10, c.W + 30, -10, 110, { fw: 50 })
  burst(c, r0(c.W * 0.76), r0(c.H * 0.56), 90, 300, 24)
  burst(c, r0(c.W * 0.76), r0(c.H * 0.56), 20, 70, 12, { sh: 2 })
  const x = c.M, w = r0(c.W * 0.5) - c.M
  const size = 96
  const tH = r0(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const sH = s.subtitle ? r0(Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 28) + 14)) : 0
  const y = r0((c.H - tH - (sH ? 70 + sH : 0)) / 2 + 40)
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.04, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  mark(c, x, y + tH + 18)
  if (s.subtitle) lead(c, s.subtitle, x, y + tH + 66, w, sH, { size: 28, color: quiet(c) })
}

/** Closing: bunting across the top, the photo in a circle ringed by a firework burst at the left; the closing words large at the right, contact lines after confetti squares. */
function coverClosing(c: Ctx, s: Cover) {
  bunting(c, -30, -10, c.W + 30, -10, 100, { fw: 50, shift: 1 })
  const R = 270, cx = c.M + R + 80, cy = r0(c.H / 2 + 40)
  burstPhoto(c, cx, cy, R)
  const x = cx + R + 170, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const size = 96
  const tH = r0(Math.min(340, Math.max(124, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 10)))
  const rows = ps.map((p) => Math.min(100, textNeed(c, 'body', [para(p)], w - 44, 24) + 14))
  const total = tH + 66 + rows.reduce((a, b) => a + b + 14, 0)
  let y = Math.max(200, r0((c.H - total) / 2 + 50))
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { weight: 800, lineHeight: 1.03, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1.5 })
  mark(c, x, y + tH + 16)
  y += tH + 66
  ps.forEach((p, i) => {
    const m = p.match(/^([^:]{2,30}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]}: `, bold: true, color: goldInk(c) }, { text: m[2]! }] : [{ text: p }]
    shape(c, tone(c, i), x + 2, y + 12, 16, 16, { rotation: 45, decorative: true })
    text(c, 'body', [{ runs }], x + 40, y, w - 40, rows[i]!, 24, { min: 16, animate: false, color: ink(c) })
    y += rows[i]! + 14
  })
}

function coverYre(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The programme as tickets: each item a card with a coloured stub holding its number, cut off by notches and a perforation; two columns past four items. */
function agendaYre(c: Ctx, s: C<'agenda'>) {
  party(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 36
  const n = s.items.length
  const cols = n <= 4 ? 1 : 2
  const rows = Math.ceil(n / cols)
  const gx = 48, gy = 24
  const cw = (inner(c) - gx * (cols - 1)) / cols
  const rh = Math.min(cols === 1 ? 140 : 160, (c.bottom - y0 - gy * (rows - 1)) / rows)
  const yb = r0(y0 + Math.max(0, (c.bottom - y0 - rows * rh - gy * (rows - 1)) * 0.3))
  const sw = 120
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const x = c.M + col * (cw + gx), y = yb + row * (rh + gy)
    card(c, x, y, cw, rh, { radius: 16 })
    const f = fillOf(c, i)
    shape(c, f, r0(x), r0(y), sw, r0(rh), { radius: 16, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x, y, sw, rh, 40, { weight: 800, align: 'center', valign: 'middle', color: onFill(c, f), min: 22, animate: false, uppercase: false, tracking: -1 })
    // the notches and the perforation
    for (const ny of [y - 13, y + rh - 13]) shape(c, ground(c), r0(x + sw - 13), r0(ny), 26, 26, { shape: 'ellipse', decorative: true })
    for (let py = y + 22; py < y + rh - 22; py += 18) shape(c, ground(c), r0(x + sw - 3), r0(py), 6, 8, { radius: 3, decorative: true })
    const tx = x + sw + 34, tw = cw - sw - 60
    if (it.detail && rh >= 96) {
      sub(c, it.label, tx, y + 8, tw, rh * 0.54 - 8, { size: 30, valign: 'bottom', min: 18 })
      body(c, [para(it.detail)], tx, y + rh * 0.54 + 4, tw, rh * 0.46 - 12, { size: 22, min: 15 })
    } else sub(c, it.label, tx, y, tw, rh, { size: 30, valign: 'middle', min: 18 })
  })
}

/** Figures as baubles hanging from a bead garland at different lengths: the value on each ball, the name and note under it. */
function metricsYre(c: Ctx, s: C<'metrics'>) {
  party(c, { confettiAt: 'none' })
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 20
  const n = s.metrics.length
  const cw = inner(c) / n
  const d = r0(Math.min(290, cw - 70))
  const drops = [30, 90, 50, 110]
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 40, 28))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(150, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 56, 22) : 0))) + 10) : 0
  const maxDrop = Math.max(...drops.slice(0, n))
  const room = c.bottom - y0 - (d + 30 + lh + (dh ? 8 + dh : 0))
  const scale = Math.max(0.2, Math.min(1, room / (maxDrop + 40)))
  const cord = y0 + 10
  // the bead garland
  for (let x = c.M - 40; x <= c.W - c.M + 40; x += 22) { const t = (x - c.M) / inner(c); shape(c, tone(c, 0), r0(x - 5), r0(cord + 26 * 4 * t * (1 - t) - 5), 10, 10, { shape: 'ellipse', decorative: true }) }
  s.metrics.forEach((m, i) => {
    const cx = c.M + cw * i + cw / 2
    const t = (cx - c.M) / inner(c), cy0 = cord + 26 * 4 * t * (1 - t)
    const top = r0(cy0 + 10 + drops[i % 4]! * scale)
    shape(c, mix(P(c), ground(c), 0.2), r0(cx - 2), r0(cy0), 4, top - r0(cy0), { decorative: true })
    shape(c, P(c), r0(cx - 26), top, 52, 30, { radius: 6, decorative: true })
    const by = top + 24
    const f = fillOf(c, i)
    shape(c, f, r0(cx - d / 2), by, d, d, { shape: 'ellipse', animate: 'card' })
    shape(c, '#FFFFFF', r0(cx - d * 0.3), r0(by + d * 0.12), r0(d * 0.16), r0(d * 0.1), { shape: 'ellipse', opacity: 0.3, rotation: -30, decorative: true })
    text(c, 'metric', [para(m.value)], cx - d * 0.4, by + d * 0.25, d * 0.8, d * 0.5, oneLine(c, m.value, d * 0.8, 76), { weight: 800, align: 'center', valign: 'middle', min: 28, tracking: -1, color: onFill(c, f) })
    const ly = by + d + 30
    sub(c, m.label, cx - cw / 2 + 20, ly, cw - 40, lh, { size: 28, align: 'center' })
    if (m.detail) body(c, [para(m.detail)], cx - cw / 2 + 28, ly + lh + 8, cw - 56, Math.min(dh, c.bottom - ly - lh - 8), { size: 22, align: 'center', min: 14 })
  })
}

/** The chart on a card at the left; at the right a gift tag on a string holding the leading figure, then the takeaway. */
function chartYre(c: Ctx, s: C<'chart'>) {
  party(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 36
  const cw = r0(inner(c) * 0.62)
  const face = cardF(c)
  card(c, c.M, y0, cw, c.bottom - y0)
  const v = s.series[0]?.values ?? []
  const single = s.chartType === 'bar' && s.series.length === 1
  const at = isPie(s) || !timeLike(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const n = isPie(s) ? s.labels.length : s.series.length
  const colors = single ? [mix(tone(c, 3), face, 0.45), P(c)] : Array.from({ length: n }, (_, i) => tone(c, i))
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 30, y: y0 + 26, width: cw - 60, height: c.bottom - y0 - 52, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(single && at >= 0 ? { highlight: [s.labels[at]!] } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 70, pw = c.W - c.M - px
  let y = y0 + 20
  if (at >= 0 && v[at] !== undefined) {
    const cap = [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    const st = seriesStats(s)
    const change = timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1 ? `${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% · ${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : ''
    const th = 230 + (change ? 44 : 0)
    const f = solid(P(c)), on = onFill(c, f)
    shape(c, mix(P(c), ground(c), 0.3), r0(px - 40), r0(y + th / 2 - 2), 60, 4, { rotation: -20, decorative: true })
    shape(c, f, px, y, pw, th, { shape: 'polygon', points: [[0.1, 0], [1, 0], [1, 1], [0.1, 1], [0, 0.5]], animate: 'card' })
    shape(c, ground(c), r0(px + pw * 0.06 - 12), r0(y + th / 2 - 12), 24, 24, { shape: 'ellipse', decorative: true })
    const ix = px + pw * 0.14, iw = pw * 0.82
    let iy = y + 30
    if (cap) { caps(c, cap, ix, iy, iw, 32, { color: on }); iy += 40 }
    const val = reading(s, v[at]!)
    text(c, 'metric', [para(val)], ix, iy, iw, 110, oneLine(c, val, iw, 88), { weight: 800, valign: 'middle', min: 30, tracking: -2, color: on })
    iy += 114
    if (change) note(c, [para(change)], ix, iy, iw, 40, { size: 20, color: on, weight: 600, min: 15, valign: 'middle' })
    y += th + 44
  }
  body(c, [para(s.takeaway)], px, y, pw, c.bottom - y, { size: 26, color: ink(c), min: 16 })
}

/** The year's moments as swallowtail banners hanging from one cord, the label on each banner, the line under it. */
function timelineYre(c: Ctx, s: C<'timeline'>) {
  party(c, { confettiAt: 'none' })
  const h0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 40
  const n = s.steps.length
  const cw = inner(c) / n
  const bw = cw - 26
  const lh = Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], bw - 30, 32))) + 10
  const bh = r0(Math.max(190, lh + 80))
  const dNeed = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], bw - 12, 27))) + 10
  const cord = r0(h0 + 6 + Math.max(0, (c.bottom - h0 - (40 + bh + 30 + dNeed + 60)) * 0.35))
  shape(c, mix(P(c), ground(c), 0.3), c.M - 40, cord, inner(c) + 80, 5, { radius: 2, decorative: true })
  const dTop = cord + 24 + bh + 30
  s.steps.forEach((st, i) => {
    const x = c.M + cw * i + 13
    shape(c, P(c), r0(x + bw / 2 - 10), cord - 6, 20, 20, { shape: 'ellipse', decorative: true })
    const f = fillOf(c, i)
    shape(c, f, r0(x), cord + 16, r0(bw), bh, { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0.5, 0.78], [0, 1]], animate: 'card' })
    sub(c, st.label, x + 15, cord + 28, bw - 30, bh * 0.68 - 16, { size: 32, align: 'center', valign: 'middle', color: onFill(c, f), min: 18 })
    body(c, [para(st.detail)], x + 6, dTop, bw - 12, c.bottom - 50 - dTop, { size: 27, align: 'center', color: ink(c), min: 14 })
  })
  confetti(c, c.M, c.bottom - 40, inner(c), 30, 12, 21, { opacity: 0.7 })
}

/** The people as award rosettes: initials in a solid disc inside a sunburst, two ribbon tails under it, the name, the award in tone capitals and the reason. */
function teamYre(c: Ctx, s: C<'team'>) {
  party(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 40
  const n = s.people.length
  const cw = inner(c) / n
  const d = r0(Math.min(170, cw - 110))
  const R = d / 2 + 30
  const nameH = Math.min(84, Math.max(...s.people.map((p) => textNeed(c, 'heading', [para(p.name)], cw - 30, 28))) + 8)
  const roleH = Math.min(70, Math.max(...s.people.map((p) => textNeed(c, 'caption', [para(p.role.toUpperCase())], cw - 30, 18))) + 8)
  const bioH = s.people.some((p) => p.bio) ? Math.min(170, Math.max(...s.people.map((p) => (p.bio ? textNeed(c, 'body', [para(p.bio)], cw - 40, 22) : 0))) + 10) : 0
  const block = 2 * R + 50 + nameH + 4 + roleH + (bioH ? 10 + bioH : 0)
  const top = r0(y0 + Math.max(0, (c.bottom - y0 - block) * 0.4))
  const star: Pt[] = Array.from({ length: 32 }, (_, k) => { const a = (Math.PI * k) / 16 - Math.PI / 2, r = k % 2 ? 0.43 : 0.5; return [r0((0.5 + r * Math.cos(a)) * 1000) / 1000, r0((0.5 + r * Math.sin(a)) * 1000) / 1000] as Pt })
  s.people.forEach((p, i) => {
    const cx = c.M + cw * i + cw / 2, cy = top + R
    const tail = mix(tone(c, i), ground(c), 0.3)
    for (const [dx, rot] of [[-R * 0.42, 14], [R * 0.1, -14]] as const) shape(c, tail, r0(cx + dx), r0(cy + R * 0.4), r0(R * 0.34), r0(R * 1.05), { shape: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0.5, 0.82], [0, 1]], rotation: rot, decorative: true })
    shape(c, tone(c, i), r0(cx - R), r0(cy - R), r0(2 * R), r0(2 * R), { shape: 'polygon', points: star, decorative: true })
    const f = solid(mix(tone(c, i), ground(c), 0.25))
    shape(c, f, r0(cx - d / 2), r0(cy - d / 2), d, d, { shape: 'ellipse', stroke: tone(c, i), strokeWidth: 4, animate: 'card' })
    text(c, 'metric', [para(initialsOf(p.name))], cx - d * 0.4, cy - d * 0.3, d * 0.8, d * 0.6, r0(d * 0.32), { weight: 800, align: 'center', valign: 'middle', color: onFill(c, f), min: 20, animate: false, tracking: 0 })
    let y = cy + R + 50
    sub(c, p.name, cx - cw / 2 + 15, y, cw - 30, nameH, { size: 28, align: 'center' })
    y += nameH + 4
    caps(c, p.role, cx - cw / 2 + 15, y, cw - 30, roleH, { align: 'center', color: toneInk(c, i, 4.5, ground(c)) })
    y += roleH + 10
    if (p.bio) body(c, [para(p.bio)], cx - cw / 2 + 20, y, cw - 40, c.bottom - y, { size: 22, align: 'center', min: 14 })
  })
}

/** One figure very large in gold, the photo in a circle ringed by a firework burst at the right, the context lines after confetti squares. */
function bigNumberYre(c: Ctx, s: C<'big-number'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  bunting(c, c.W * 0.5, -14, c.W + 30, -14, 60, { fw: 40 })
  const R = 240, cx = c.W - c.M - R - 70, cy = r0(c.H / 2 + 30)
  burstPhoto(c, cx, cy, R)
  const x = c.M, w = r0(cx - R - 100 - 60 - c.M)
  const y0 = s.title ? head(c, s.title, x, c.M, w, { size: 52, maxH: 140 }) + 10 : c.M
  const rows = s.context.map((t) => Math.min(110, textNeed(c, 'body', [para(t)], w - 44, 23) + 12))
  const listH = rows.reduce((a, b) => a + b + 12, 0)
  const labelH = Math.min(124, textNeed(c, 'subtitle', [para(s.label)], w, 30) + 12)
  const vh = Math.max(160, c.bottom - listH - (rows.length ? 30 : 0) - labelH - 14 - y0)
  text(c, 'metric', [para(s.value)], x, y0, w, vh, oneLine(c, s.value, w, 220), { weight: 800, valign: 'bottom', min: 80, color: goldInk(c, 3), tracking: -5, lineHeight: 1 })
  lead(c, s.label, x, y0 + vh + 14, w, labelH, { size: 30 })
  let y = c.bottom - listH + 12
  s.context.forEach((t, i) => {
    shape(c, tone(c, i + 1), x + 2, y + 10, 16, 16, { rotation: 45, decorative: true })
    body(c, [para(t)], x + 44, y, w - 44, rows[i]!, { size: 23, color: ink(c), min: 15 })
    y += rows[i]! + 12
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 9

/** The steps as gift boxes in a row: a box in its tone with a ribbon and a bow, the number in tone figures under it, then the step's name and line. */
function processYre(c: Ctx, s: C<'process'>) {
  party(c)
  const h0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 40
  const n = s.steps.length
  const cw = inner(c) / n
  const b = r0(Math.min(200, cw * 0.5))
  const lh = Math.min(96, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 40, 32))) + 8)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 48, 26))) + 10
  const block = b * 0.3 + b + 24 + 50 + lh + 10 + dh
  const y0 = r0(h0 + Math.max(0, (c.bottom - h0 - block) * 0.4))
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2
    const by = y0 + b * 0.3
    const f = tone(c, i), rib = i % 2 ? tone(c, 0) : tone(c, 2)
    shape(c, f, r0(cx - b / 2), r0(by + b * 0.22), b, r0(b * 0.78), { radius: 6, animate: 'card' })
    shape(c, mix(f, '#FFFFFF', 0.12), r0(cx - b / 2 - 10), r0(by), b + 20, r0(b * 0.26), { radius: 6, decorative: true })
    shape(c, rib, r0(cx - b * 0.08), r0(by), r0(b * 0.16), b, { decorative: true })
    for (const rot of [-35, 35]) shape(c, rib, r0(cx + (rot < 0 ? -b * 0.36 : b * 0.04)), r0(by - b * 0.26), r0(b * 0.32), r0(b * 0.22), { shape: 'ellipse', rotation: rot, decorative: true })
    shape(c, rib, r0(cx - b * 0.08), r0(by - b * 0.12), r0(b * 0.16), r0(b * 0.16), { shape: 'ellipse', decorative: true })
    let y = by + b + 24
    caps(c, n2(i), cx - cw / 2 + 20, y, cw - 40, 36, { align: 'center', size: 24, color: toneInk(c, i, 4.5, ground(c)) })
    y += 50
    sub(c, st.label, cx - cw / 2 + 20, y, cw - 40, lh, { size: 32, align: 'center' })
    body(c, [para(st.detail)], cx - cw / 2 + 24, y + lh + 10, cw - 48, c.bottom - (y + lh + 10), { size: 26, align: 'center' })
  })
}

/** The table on a card with a gold header band and soft banding, a strip of confetti above it. */
function tableYre(c: Ctx, s: C<'table'>) {
  party(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.62) + 40
  const room = c.bottom - y0 - 56
  const t = fitTable(c, s.header, s.rows, inner(c) - 64, room, { max: 36, min: 18, weights: s.header.map((_, i) => (i === 0 ? 0.8 : 1)) })
  const face = cardF(c)
  card(c, c.M, y0, inner(c), t.h + 56)
  const hf = solid(P(c))
  c.els.push({ type: 'table', id: c.id(), x: c.M + 32, y: y0 + 28, width: inner(c) - 64, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onFill(c, hf), rowFill: 'none', altRowFill: mix(face, isDarkBg(c) ? '#FFFFFF' : P(c), 0.05), textColor: ink(c), borderColor: mix(face, ink(c), 0.16), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The picture tilted in a gold frame at the right with confetti round it; the heading, the first point as a lead and the others after confetti squares at the left. */
function splitYre(c: Ctx, s: C<'split-image-text'>) {
  party(c, { confettiAt: 'none' })
  const pw = 720, ph = 560, px = c.W - c.M - pw - 20, py = 240
  snapshot(c, { alt: s.imageAlt, prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}) }, px, py, pw, ph, -3, { content: true })
  confetti(c, px - 60, py + ph + 40, pw + 80, 100, 12, 5)
  const tx = c.M, tw = px - 120 - c.M
  const y0 = head(c, s.title, tx, c.M, tw) + 40
  const [first, ...more] = s.bullets
  if (!first) return
  const room = c.bottom - y0
  const lh = Math.min(more.length ? room * 0.36 : room, textNeed(c, 'subtitle', [para(first)], tw, 32) + 14)
  lead(c, first, tx, y0, tw, lh, { size: 32, weight: 600 })
  if (!more.length) return
  let y = y0 + lh + 30
  const gap = 22
  const needs = more.map((t) => textNeed(c, 'body', [para(t)], tw - 48, 25) + 8)
  const avail = c.bottom - y - gap * (more.length - 1)
  const total = needs.reduce((a, b) => a + b, 0)
  const scale = total > avail ? avail / total : 1
  more.forEach((t, i) => {
    const h = Math.max(34, Math.floor(needs[i]! * scale))
    shape(c, tone(c, i + 1), tx + 2, y + 10, 16, 16, { rotation: 45, decorative: true })
    body(c, [para(t)], tx + 48, y, tw - 48, h, { size: 25, color: ink(c) })
    y += h + gap
  })
}

/** The ideas as cards, each crowned by a numbered disc inside a small firework burst, the heading and line under it. */
function pillarsYre(c: Ctx, s: C<'pillars'>) {
  party(c)
  const tw = inner(c) * 0.62
  let y = head(c, s.title, c.M, c.M, tw)
  if (s.intro) {
    const h = Math.min(120, textNeed(c, 'subtitle', [para(s.intro)], tw, 26) + 10)
    lead(c, s.intro, c.M, y + 18, tw, h, { size: 26, color: quiet(c) })
    y += 18 + h
  }
  const n = s.pillars.length
  const gap = 36
  const cw = (inner(c) - gap * (n - 1)) / n
  const d = 96, pad = 34
  const hh = Math.min(100, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 34))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 26))) + 12
  const minTop = r0(y + 130)
  const cardH = Math.min(c.bottom - minTop, Math.max(400, d / 2 + 70 + hh + 12 + dh + 40))
  const top = r0(minTop + (c.bottom - minTop - cardH) * 0.4)
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    card(c, x, top, cw, cardH)
    const cx = x + cw / 2, cy = top
    burst(c, cx, cy, d / 2 + 10, d / 2 + 34, 14, { sh: i })
    const f = fillOf(c, i)
    shape(c, f, r0(cx - d / 2), r0(cy - d / 2), d, d, { shape: 'ellipse', stroke: ground(c), strokeWidth: 6, animate: 'card' })
    text(c, 'metric', [para(n2(i))], cx - d / 2, cy - d / 2, d, d, 32, { weight: 800, align: 'center', valign: 'middle', color: onFill(c, f), min: 20, animate: false, uppercase: false, tracking: 0 })
    const ty = top + d / 2 + 70
    sub(c, p.heading, x + pad, ty, cw - 2 * pad, hh, { size: 34, align: 'center' })
    body(c, [para(p.detail)], x + pad, ty + hh + 12, cw - 2 * pad, top + cardH - 30 - (ty + hh + 12), { size: 26, align: 'center' })
  })
}

/** The words large at the right after a small firework burst, the speaker in gold; the photo tilted in a gold frame at the left with confetti under it. */
function quoteYre(c: Ctx, s: C<'quote'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  bunting(c, -30, -14, c.W * 0.5, -14, 60, { fw: 40, shift: 1 })
  const pw = 560, ph = 680, px = c.M + 30, py = 220
  snapshot(c, c.photo, px, py, pw, ph, -3)
  const x = px + pw + 150, w = c.W - c.M - x
  const aH = s.attribution ? 100 : 0
  const qNeed = Math.min(600, textNeed(c, 'quote', [para(s.quote)], w, 46) * 1.08 + 10)
  const markH = 130
  const top = Math.max(c.M, r0((c.H - (markH + qNeed + 40 + aH)) / 2))
  burst(c, x + 50, top + 50, 14, 40, 12)
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 46, { weight: 600, lineHeight: 1.2, min: 28, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const [name, role] = splitAttribution(s.attribution)
  const ay = qy + qh + 34
  mark(c, x, ay)
  sub(c, name, x + 130, ay - 10, w - 130, 42, { size: 28, valign: 'middle', color: goldInk(c) })
  if (role) caps(c, role, x, ay + 44, w, 34, { color: quiet(c) })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

export const SET: R5Set = {
  variants: {
    agenda: { 'yre-tickets': { draw: agendaYre, fits: wide } },
    metrics: { 'yre-baubles': { draw: metricsYre, fits: wide } },
    chart: { 'yre-gift-tag': { draw: chartYre, fits: wide } },
    timeline: { 'yre-banners': { draw: timelineYre, fits: wide } },
    team: { 'yre-rosettes': { draw: teamYre, fits: wide } },
    'big-number': { 'yre-fireworks': { draw: bigNumberYre, own: true, fits: bigFits } },
    process: { 'yre-gifts': { draw: processYre, fits: wide } },
    table: { 'yre-menu': { draw: tableYre, fits: wide } },
    'split-image-text': { 'yre-snapshot': { draw: splitYre, fits: wide } },
    pillars: { 'yre-resolutions': { draw: pillarsYre, fits: wide } },
    quote: { 'yre-cheers': { draw: quoteYre, own: true, fits: quoteFits } },
  },
  covers: { 'yre-cover': { draw: coverYre, fits: wide } },
}
