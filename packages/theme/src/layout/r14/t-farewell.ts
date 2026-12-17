import { deepen, fitTable, ground, hexToHsl, hslToHex, initialsOf, inner, isDarkBg, isPie, mix, n2, pal, para, parts, r0, readableOn, reading, seriesStats, shape, solid, splitAttribution, text, textNeed, textWidth, timeLike, wide, type C, type Ctx, type Cover, type Para, type Pt, type R5Set } from './kit'

/**
 * Round 14, Team (festivals and celebrations, 2026-12-18): the compositions of one template, none shared with any other.
 *  · FAREWELL (light)  fwl-*  a farewell, retirement or birthday tribute in soft pastels. The signature is PAPER-CUT: every shape is a piece of cut paper with a soft
 *    shadow under it (a darker copy a few pixels down); scalloped "doily" circles frame the photos and hold the figures, paper hearts carry the numbers, notes in four
 *    pastels hold the programme and the memories, layered paper hills run along the foot of the covers, photo-album corners hold the chart and the table, and a heart
 *    with a short rule marks every heading. Rose and lavender with mint and butter (made from the design's two colours), a soft serif heading face.
 * Every word and figure comes from the slide's own content. Everything is a plain PowerPoint shape (polygons, ellipses, rectangles), a picture, a native chart or table.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */

// ─────────────────────────── colours ───────────────────────────

const ink = (c: Ctx) => pal(c).textPrimary
const P = (c: Ctx) => pal(c).primary
const A = (c: Ctx) => pal(c).accent
const paper = (c: Ctx) => (isDarkBg(c) ? mix(ground(c), '#FFFFFF', 0.08) : '#FFFFFF')
const quiet = (c: Ctx) => deepen(mix(ink(c), ground(c), 0.3), 4.6, paper(c))
/** rose, lavender, mint and butter as pastel paper (deep, quiet papers on a dark ground) */
function tones(c: Ctx): string[] {
  const [hp] = hexToHsl(P(c)), [ha] = hexToHsl(A(c))
  const L = isDarkBg(c) ? 0.32 : 0.86
  // every paper may carry words, so each is a fill dark or white text reads on at 4.5:1
  return [hslToHex(hp, 0.7, L), hslToHex(ha, 0.6, L + (isDarkBg(c) ? 0 : 0.02)), hslToHex(hp + 150, 0.45, L), hslToHex(48, 0.85, L)].map(solid)
}
const tone = (c: Ctx, i: number) => tones(c)[((i % 4) + 4) % 4]!
/** the shadow under a piece of paper */
const shade = (c: Ctx, f: string) => mix(f, isDarkBg(c) ? '#000000' : ink(c), 0.4)
/** the strong ink of a tone (the rose, lavender… made deep enough to read) */
const toneInk = (c: Ctx, i: number, need = 4.5, on?: string) => deepen(hslToHex(hexToHsl(tone(c, i))[0], 0.6, isDarkBg(c) ? 0.75 : 0.42), need, on ?? paper(c))
const rose = (c: Ctx, need = 4.5, on?: string) => deepen(P(c), need, on ?? ground(c))
const onFill = (c: Ctx, f: string) => readableOn(f, [ink(c), '#0B0F1A', '#FFFFFF'], 4.5)

// ═══════════════════════════ THE SIGNATURE ═══════════════════════════

/** a heart (fractions of its box), point down */
const HEART: Pt[] = (() => {
  const raw: Pt[] = []
  for (let k = 0; k < 36; k++) { const t = (2 * Math.PI * k) / 36; raw.push([16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]) }
  const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  return raw.map(([x, y]) => [r0(((x - x0) / (x1 - x0)) * 1000) / 1000, r0(((y - y0) / (y1 - y0)) * 1000) / 1000] as Pt)
})()

/** a piece of paper: its shadow a few pixels down and right, then the paper itself */
function sheet(c: Ctx, f: string, x: number, y: number, w: number, h: number, o: { shape?: 'rect' | 'ellipse' | 'polygon'; points?: Pt[]; radius?: number; rotation?: number; content?: boolean; off?: number } = {}) {
  const off = o.off ?? 8
  const base = { ...(o.shape ? { shape: o.shape } : {}), ...(o.points ? { points: o.points } : {}), radius: o.radius ?? 0, rotation: o.rotation ?? 0 }
  shape(c, shade(c, f), r0(x + off * 0.6), r0(y + off), r0(w), r0(h), { ...base, opacity: 0.22, decorative: true })
  return shape(c, f, r0(x), r0(y), r0(w), r0(h), { ...base, ...(o.content ? { animate: 'card' as const } : { decorative: true }) })
}
/** a paper heart */
const heart = (c: Ctx, f: string, x: number, y: number, w: number, o: { content?: boolean; off?: number; rotation?: number } = {}) => sheet(c, f, x, y, w, w * 0.9, { shape: 'polygon', points: HEART, ...o })

/** A doily: a paper circle with a scalloped edge and a ring of pin-pricks, with its shadow. The centre disc (radius R) is a real shape when `content`. */
function doily(c: Ctx, cx: number, cy: number, R: number, f: string, o: { content?: boolean; pricks?: boolean } = {}) {
  const N = Math.max(14, Math.round(R / 14)), rs = R * Math.sin(Math.PI / N) * 1.25
  shape(c, shade(c, f), r0(cx - R - rs * 0.8 + 5), r0(cy - R - rs * 0.8 + 9), r0(2 * (R + rs * 0.8)), r0(2 * (R + rs * 0.8)), { shape: 'ellipse', opacity: 0.22, decorative: true })
  for (let k = 0; k < N; k++) { const a = (2 * Math.PI * k) / N; shape(c, f, r0(cx + R * Math.cos(a) - rs), r0(cy + R * Math.sin(a) - rs), r0(2 * rs), r0(2 * rs), { shape: 'ellipse', decorative: true }) }
  shape(c, f, r0(cx - R), r0(cy - R), r0(2 * R), r0(2 * R), { shape: 'ellipse', ...(o.content ? { animate: 'card' as const } : { decorative: true }) })
  if (o.pricks !== false) {
    const M = Math.round(N * 1.5), pr = R * 0.88, pd = Math.max(5, r0(R / 34))
    for (let k = 0; k < M; k++) { const a = (2 * Math.PI * k) / M; shape(c, ground(c), r0(cx + pr * Math.cos(a) - pd / 2), r0(cy + pr * Math.sin(a) - pd / 2), pd, pd, { shape: 'ellipse', opacity: 0.85, decorative: true }) }
  }
}
/** the slide's photo in a doily frame (without one, two layered hearts on the doily) */
function doilyPhoto(c: Ctx, cx: number, cy: number, R: number, f: string) {
  doily(c, cx, cy, R + 34, f, { pricks: false })
  if (c.photo) {
    c.els.push({ type: 'image', id: c.id(), x: r0(cx - R), y: r0(cy - R), width: r0(2 * R), height: r0(2 * R), rotation: 0, locked: false, zIndex: c.z++, opacity: 1, src: c.photo.src, alt: c.photo.alt, fit: 'cover', clip: 'circle', ...(c.photo.attribution ? { attribution: c.photo.attribution } : {}), animation: { type: 'kenburns', delay: 0, duration: 24000 } } as never)
    return
  }
  shape(c, paper(c), r0(cx - R), r0(cy - R), r0(2 * R), r0(2 * R), { shape: 'ellipse', decorative: true })
  heart(c, tone(c, 0), cx - R * 0.55, cy - R * 0.45, R * 0.8)
  heart(c, tone(c, 1), cx - R * 0.05, cy - R * 0.2, R * 0.6)
}
/** layered paper hills along the foot of the slide (three pastel layers, each with its shadow) */
function hills(c: Ctx, x: number, w: number, top: number, o: { shift?: number } = {}) {
  const sh = o.shift ?? 0
  for (let k = 0; k < 3; k++) {
    const y = top + k * 46, h = c.H - y + 10, ph = sh + k * 1.7
    const pts: Pt[] = [[0, 1]]
    for (let i = 0; i <= 24; i++) { const f = i / 24; pts.push([f, r0((0.5 - 0.5 * Math.sin(2 * Math.PI * (1.1 * f) + ph)) * (60 / h) * 1000) / 1000]) }
    pts.push([1, 1])
    sheet(c, tone(c, k + sh), x, y, w, h, { shape: 'polygon', points: pts, off: 10 })
  }
}
/** The paper corner of every content slide: a lavender doily and a rose one overlapping in the top right, two small hearts. */
function corner(c: Ctx) {
  doily(c, c.W + 30, -40, 230, tone(c, 1), { pricks: true })
  doily(c, c.W - 150, -70, 140, tone(c, 0), { pricks: false })
  heart(c, tone(c, 3), c.W - 330, 150, 46, { rotation: -14 })
  heart(c, tone(c, 2), c.W - 260, 214, 30, { rotation: 10 })
}
/** photo-album corners: four small paper triangles holding a card */
function albumCorners(c: Ctx, x: number, y: number, w: number, h: number, f: string) {
  const s = 54
  const tris: [number, number, Pt[]][] = [[x - 8, y - 8, [[0, 0], [1, 0], [0, 1]]], [x + w - s + 8, y - 8, [[0, 0], [1, 0], [1, 1]]], [x - 8, y + h - s + 8, [[0, 0], [1, 1], [0, 1]]], [x + w - s + 8, y + h - s + 8, [[1, 0], [1, 1], [0, 1]]]]
  for (const [tx, ty, pts] of tris) shape(c, f, r0(tx), r0(ty), s, s, { shape: 'polygon', points: pts, decorative: true })
}
/** the heading mark: a rose paper heart and a short lavender rule */
function mark(c: Ctx, x: number, y: number) {
  heart(c, mix(P(c), ground(c), 0.15), x, y, 26, { off: 3 })
  shape(c, mix(A(c), ground(c), 0.25), x + 40, y + 10, 80, 5, { radius: 3, decorative: true })
}

const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 18, { uppercase: true, tracking: 2, weight: 700, min: 14, animate: false, color: o.color ?? rose(c), align: o.align ?? 'left', valign: o.valign ?? 'top' })
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string; min?: number } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 28, { weight: 600, uppercase: false, tracking: 0, min: o.min ?? 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', color: o.color ?? ink(c) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 22, { min: o.min ?? 16, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.weight ? { weight: o.weight } : {}) })
/** a small note (caption role: deck-wide sizing keeps it apart from the body text) */
const note = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; weight?: number; min?: number } = {}) =>
  text(c, 'caption', ps, x, y, w, h, o.size ?? 18, { min: o.min ?? 14, animate: false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', uppercase: false, tracking: 0, ...(o.weight ? { weight: o.weight } : {}) })
const lead = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; weight?: number; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'subtitle', [para(t)], x, y, w, h, o.size ?? 28, { min: 20, animate: false, color: o.color ?? ink(c), weight: o.weight ?? 400, valign: o.valign ?? 'top' })

function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 62
  const need = textNeed(c, 'title', [para(title)], w, size) * 1.06 + 6
  const h = r0(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.22, need)))
  text(c, 'title', [para(title)], x, y, w, h, size, { weight: 600, lineHeight: 1.08, min: 36, valign: 'top', color: ink(c), uppercase: false, tracking: -0.5 })
  mark(c, x, y + h + 14)
  return y + h + 14 + 30
}
const oneLine = (c: Ctx, t: string, w: number, max: number) => Math.max(28, Math.min(max, Math.floor((max * w * 0.92) / Math.max(1, textWidth(t, max, { font: c.theme.fonts.heading, weight: 700 })))))

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: layered paper hills along the foot, the photo in a big doily at the right, paper hearts drifting; the title large in the serif at the left. */
function coverTitle(c: Ctx, s: Cover) {
  hills(c, -20, c.W + 40, c.H - 190)
  const R = 300, cx = c.W - c.M - R - 40, cy = 430
  doilyPhoto(c, cx, cy, R, tone(c, 1))
  heart(c, tone(c, 0), cx - R - 110, cy - R + 10, 90, { rotation: -12 })
  heart(c, tone(c, 3), cx + R - 10, cy + R - 40, 70, { rotation: 14 })
  const ps = parts(s.subtitle)
  const org = ps.length >= 2 ? ps[ps.length - 1] : undefined
  const rest = ps.length >= 2 ? ps.slice(0, -1) : ps
  const kicker = rest.length >= 2 && rest[0]!.length <= 46 ? rest[0] : undefined
  const sentence = rest.filter((p) => p !== kicker).join(' · ')
  const x = c.M, w = cx - R - 190 - c.M
  const tSize = 112
  const tH = r0(Math.min(380, Math.max(140, textNeed(c, 'title', [para(s.title)], w, tSize) * 1.05 + 10)))
  const sH = sentence ? r0(Math.min(140, textNeed(c, 'subtitle', [para(sentence)], w, 28) + 16)) : 0
  const room = c.H - 230 - c.M
  const block = (kicker ? 66 : 0) + tH + (sH ? 30 + sH : 0) + (org ? 66 : 0)
  let y = r0(c.M + Math.max(0, (room - block) * 0.45))
  if (kicker) { caps(c, kicker, x, y, w, 44, { size: 20 }); y += 66 }
  text(c, 'title', [para(s.title)], x, y, w, tH, tSize, { weight: 600, lineHeight: 1.02, min: 56, valign: 'top', color: ink(c), uppercase: false, tracking: -1 })
  y += tH
  if (sentence) { lead(c, sentence, x, y + 30, w, sH, { size: 28, color: quiet(c) }); y += 30 + sH }
  if (org) { mark(c, x, y + 38); sub(c, org, x + 140, y + 26, w - 140, 48, { size: 24, valign: 'middle', color: rose(c) }) }
}

/** Section: hills along the foot, a big doily with hearts at the right; the section name large at the left. */
function coverSection(c: Ctx, s: Cover) {
  hills(c, -20, c.W + 40, c.H - 170, { shift: 1 })
  doily(c, r0(c.W * 0.76), r0(c.H * 0.42), 300, tone(c, 1))
  heart(c, tone(c, 0), r0(c.W * 0.76) - 110, r0(c.H * 0.42) - 90, 220)
  const x = c.M, w = r0(c.W * 0.5) - c.M
  const size = 96
  const tH = r0(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 8)))
  const sH = s.subtitle ? r0(Math.min(150, textNeed(c, 'subtitle', [para(s.subtitle)], w, 28) + 14)) : 0
  const y = r0((c.H - 200 - tH - (sH ? 70 + sH : 0)) / 2 + 20)
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { weight: 600, lineHeight: 1.04, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1 })
  mark(c, x, y + tH + 18)
  if (s.subtitle) lead(c, s.subtitle, x, y + tH + 70, w, sH, { size: 28, color: quiet(c) })
}

/** Closing: the photo in a doily at the left over the hills; the closing words large at the right, each contact line after a small paper heart. */
function coverClosing(c: Ctx, s: Cover) {
  hills(c, -20, c.W + 40, c.H - 150, { shift: 2 })
  const R = 270, cx = c.M + R + 60, cy = 470
  doilyPhoto(c, cx, cy, R, tone(c, 0))
  heart(c, tone(c, 1), cx + R - 30, cy - R - 20, 80, { rotation: 12 })
  const x = cx + R + 150, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const size = 96
  const tH = r0(Math.min(340, Math.max(124, textNeed(c, 'title', [para(s.title)], w, size) * 1.05 + 10)))
  const rows = ps.map((p) => Math.min(100, textNeed(c, 'body', [para(p)], w - 50, 24) + 14))
  const total = tH + 70 + rows.reduce((a, b) => a + b + 14, 0)
  let y = Math.max(c.M, r0((c.H - 170 - total) / 2 + 10))
  text(c, 'title', [para(s.title)], x, y, w, tH, size, { weight: 600, lineHeight: 1.03, min: 48, valign: 'bottom', color: ink(c), uppercase: false, tracking: -1 })
  mark(c, x, y + tH + 16)
  y += tH + 70
  ps.forEach((p, i) => {
    const m = p.match(/^([^:]{2,30}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]}: `, bold: true, color: toneInk(c, i, 4.5, ground(c)) }, { text: m[2]! }] : [{ text: p }]
    heart(c, tone(c, i), x, y + 6, 26, { off: 3 })
    text(c, 'body', [{ runs }], x + 46, y, w - 46, rows[i]!, 24, { min: 16, animate: false, color: ink(c) })
    y += rows[i]! + 14
  })
}

function coverFwl(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The programme as pastel paper notes in a row (two rows past four), each with its number large in its tone, the item's name and line. */
function agendaFwl(c: Ctx, s: C<'agenda'>) {
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.6) + 40
  const n = s.items.length
  const rowsN = n <= 4 ? 1 : 2
  const cols = Math.ceil(n / rowsN)
  const gap = 36
  const cw = (inner(c) - gap * (cols - 1)) / cols
  const pad = 30
  const lhs = s.items.map((it) => textNeed(c, 'heading', [para(it.label)], cw - 2 * pad, 34) + 8)
  const dhs = s.items.map((it) => (it.detail ? textNeed(c, 'body', [para(it.detail)], cw - 2 * pad, 26) + 8 : 0))
  const need = 100 + Math.max(...lhs) + 10 + Math.max(...dhs) + pad
  const room = (c.bottom - y0 - gap * (rowsN - 1)) / rowsN
  const h = Math.min(room, Math.max(rowsN === 1 ? 420 : 250, need))
  const yb = r0(y0 + Math.max(0, (c.bottom - y0 - rowsN * h - gap * (rowsN - 1)) * 0.35))
  s.items.forEach((it, i) => {
    const row = Math.floor(i / cols), col = i % cols
    const x = c.M + col * (cw + gap), y = yb + row * (h + gap)
    const f = tone(c, i)
    sheet(c, f, x, y, cw, h, { content: true, radius: 6, off: 10 })
    text(c, 'metric', [para(n2(i))], x + pad, y + 18, cw - 2 * pad, 80, 60, { weight: 700, min: 34, valign: 'top', color: toneInk(c, i, 3, f), tracking: -1 })
    const lh = Math.min(lhs[i]!, h * 0.4)
    sub(c, it.label, x + pad, y + 106, cw - 2 * pad, lh, { size: 34, color: onFill(c, f), min: 18 })
    if (it.detail) body(c, [para(it.detail)], x + pad, y + 106 + lh + 10, cw - 2 * pad, h - 106 - lh - 10 - pad + 10, { size: 26, color: deepen(mix(onFill(c, f), f, 0.25), 4.6, f), min: 14 })
  })
}

/** The journey along a dotted paper path: each step's label on a doily badge, badges rising and falling with the path, the line on a white paper note under each. */
function timelineFwl(c: Ctx, s: C<'timeline'>) {
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.6) + 30
  const n = s.steps.length
  const cw = inner(c) / n
  const R = r0(Math.min(80, cw * 0.28))
  const wave = 36
  const cyOf = (i: number) => y0 + 30 + R + (i % 2 ? wave : 0)
  for (let i = 0; i < n - 1; i++) {
    const ax = c.M + cw * i + cw / 2, bx = ax + cw, ay = cyOf(i), by = cyOf(i + 1)
    const len = Math.hypot(bx - ax, by - ay)
    for (let t = R + 30; t <= len - R - 30; t += 24) shape(c, mix(A(c), ground(c), 0.45), r0(ax + ((bx - ax) * t) / len - 5), r0(ay + ((by - ay) * t) / len - 5), 10, 10, { shape: 'ellipse', decorative: true })
  }
  const pad = 22
  const cardTop = y0 + 30 + 2 * R + wave + 50
  const need = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 24 - 2 * pad, 27))) + 2 * pad
  const ch = Math.min(c.bottom - cardTop, Math.max(200, need))
  s.steps.forEach((st, i) => {
    const cx = c.M + cw * i + cw / 2, cy = cyOf(i)
    const f = tone(c, i)
    doily(c, cx, cy, R, f, { content: true, pricks: false })
    text(c, 'heading', [para(st.label)], cx - R * 0.86, cy - R * 0.6, R * 1.72, R * 1.2, 30, { weight: 700, align: 'center', valign: 'middle', color: onFill(c, f), min: 16, animate: false, uppercase: false, tracking: 0 })
    const x = cx - cw / 2 + 12, w = cw - 24
    sheet(c, paper(c), x, cardTop, w, ch, { content: true, radius: 4, off: 8, rotation: i % 2 ? 1 : -1 })
    body(c, [para(st.detail)], x + pad, cardTop + pad, w - 2 * pad, ch - 2 * pad, { size: 27, color: ink(c), min: 14 })
  })
}

/** Figures on doilies: each value large in its deep tone on a pastel doily, the name and note under it. */
function metricsFwl(c: Ctx, s: C<'metrics'>) {
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.6)
  const n = s.metrics.length
  const cw = inner(c) / n
  const R = r0(Math.min(140, cw / 2 - 60))
  const lh = Math.min(96, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], cw - 40, 30))) + 8)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(150, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'body', [para(m.detail)], cw - 56, 23) : 0))) + 10) : 0
  const block = 2 * R + 60 + lh + (dh ? 8 + dh : 0)
  const top = r0(y0 + 50 + Math.max(0, (c.bottom - y0 - 50 - block) * 0.45))
  s.metrics.forEach((m, i) => {
    const cx = c.M + cw * i + cw / 2, cy = top + R + 20
    const f = tone(c, i)
    doily(c, cx, cy, R, f, { content: true })
    text(c, 'metric', [para(m.value)], cx - R * 0.76, cy - R * 0.45, R * 1.52, R * 0.9, oneLine(c, m.value, R * 1.52, 84), { weight: 700, align: 'center', valign: 'middle', min: 28, tracking: -1, color: toneInk(c, i, 3, f) })
    const ly = cy + R + 50
    sub(c, m.label, cx - cw / 2 + 20, ly, cw - 40, lh, { size: 30, align: 'center' })
    if (m.detail) body(c, [para(m.detail)], cx - cw / 2 + 28, ly + lh + 8, cw - 56, dh, { size: 23, align: 'center', min: 14 })
  })
}

/** The chart on a white paper card held by photo-album corners; at the right the leading figure on a doily and the takeaway under it. */
function chartFwl(c: Ctx, s: C<'chart'>) {
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.6) + 40
  const cw = r0(inner(c) * 0.62)
  const face = paper(c)
  sheet(c, face, c.M, y0, cw, c.bottom - y0, { content: true, off: 10 })
  albumCorners(c, c.M, y0, cw, c.bottom - y0, mix(P(c), ground(c), 0.2))
  const v = s.series[0]?.values ?? []
  const single = (s.chartType === 'bar' || s.chartType === 'line' || s.chartType === 'area') && s.series.length === 1
  const at = isPie(s) || !timeLike(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const n = isPie(s) ? s.labels.length : s.series.length
  const deep = (i: number) => deepen(hslToHex(hexToHsl(tone(c, i))[0], 0.55, 0.55), 3, face)
  const colors = single && s.chartType === 'bar' ? [tone(c, 1), deep(0)] : Array.from({ length: n }, (_, i) => deep(i))
  c.els.push({ type: 'chart', id: c.id(), x: c.M + 40, y: y0 + 34, width: cw - 80, height: c.bottom - y0 - 68, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? 'bottom' : 'none', ...(single && s.chartType === 'bar' && at >= 0 ? { highlight: [s.labels[at]!] } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  const px = c.M + cw + 80, pw = c.W - c.M - px
  let y = y0
  if (at >= 0 && v[at] !== undefined) {
    const R = r0(Math.min(150, pw / 2 - 30)), cx = px + pw / 2, cy = y + R + 20
    const f = tone(c, 0)
    doily(c, cx, cy, R, f, { content: true })
    const cap = [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ')
    if (cap) caps(c, cap, cx - R * 0.7, cy - R * 0.56, R * 1.4, 30, { align: 'center', color: toneInk(c, 0, 4.5, f) })
    const val = reading(s, v[at]!)
    text(c, 'metric', [para(val)], cx - R * 0.78, cy - R * 0.32, R * 1.56, R * 0.6, oneLine(c, val, R * 1.56, 70), { weight: 700, align: 'center', valign: 'middle', min: 26, tracking: -1, color: toneInk(c, 0, 3, f) })
    const st = seriesStats(s)
    if (timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1) note(c, [para(`${st.change > 0 ? '+' : '−'}${Math.round(Math.abs(st.change))}% · ${s.labels[0]} → ${s.labels[s.labels.length - 1]}`)], cx - R * 0.7, cy + R * 0.3, R * 1.4, 40, { size: 18, align: 'center', color: onFill(c, f), weight: 600, min: 14, valign: 'middle' })
    y = cy + R + 60
  }
  body(c, [para(s.takeaway)], px, y, pw, c.bottom - y, { size: 26, color: ink(c), min: 16 })
}

/** A memory wall: the picture in a white paper frame tilted at the left; the first point as a lead and the others on pastel paper notes in two columns at the right. */
function splitFwl(c: Ctx, s: C<'split-image-text'>) {
  corner(c)
  const fw = 700, fh = 720, fx = c.M, fy = 220
  sheet(c, paper(c), fx - 20, fy - 20, fw + 40, fh + 40, { rotation: -2, off: 12 })
  c.els.push({ type: 'image', id: c.id(), x: fx, y: fy, width: fw, height: fh - 60, rotation: -2, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  heart(c, tone(c, 0), fx + fw - 50, fy + fh - 40, 80, { rotation: 12 })
  const tx = fx + fw + 110, tw = c.W - c.M - tx
  const y0 = head(c, s.title, c.M, c.M, c.W - 2 * c.M - 520) + 10
  const [first, ...more] = s.bullets
  if (!first) return
  const top = Math.max(y0, fy - 20)
  const lh = Math.min(200, textNeed(c, 'subtitle', [para(first)], tw, 30) + 14)
  lead(c, first, tx, top, tw, lh, { size: 30, weight: 500 })
  if (!more.length) return
  const cols = more.length >= 3 ? 2 : 1
  const rows = Math.ceil(more.length / cols)
  const gap = 30
  const nw = (tw - gap * (cols - 1)) / cols
  const ny0 = top + lh + 36
  const nh = Math.min(300, (c.bottom - ny0 - gap * (rows - 1)) / rows)
  more.forEach((t, i) => {
    const col = i % cols, row = Math.floor(i / cols)
    const x = tx + col * (nw + gap), y = ny0 + row * (nh + gap)
    const f = tone(c, i + 1)
    sheet(c, f, x, y, nw, nh, { content: true, off: 8, radius: 4 })
    heart(c, mix(f, ink(c), 0.2), x + nw - 46, y + 16, 28, { off: 0 })
    body(c, [para(t)], x + 26, y + 22, nw - 80, nh - 40, { size: 24, color: onFill(c, f), min: 14 })
  })
}

/** The lessons on paper hearts: a big pastel heart each holding its number, the heading and the line under it, no cards. */
function pillarsFwl(c: Ctx, s: C<'pillars'>) {
  corner(c)
  const tw = inner(c) * 0.6
  let y = head(c, s.title, c.M, c.M, tw)
  if (s.intro) {
    const h = Math.min(120, textNeed(c, 'subtitle', [para(s.intro)], tw, 26) + 10)
    lead(c, s.intro, c.M, y + 18, tw, h, { size: 26, color: quiet(c) })
    y += 18 + h
  }
  const n = s.pillars.length
  const cw = inner(c) / n
  const hw = r0(Math.min(190, cw * 0.5))
  const hh = Math.min(100, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 50, 32))) + 8)
  const dh = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 60, 25))) + 10
  const block = hw * 0.9 + 36 + hh + 10 + dh
  const top = r0(y + 50 + Math.max(0, (c.bottom - y - 50 - block) * 0.4))
  s.pillars.forEach((p, i) => {
    const cx = c.M + cw * i + cw / 2
    const f = tone(c, i)
    heart(c, f, cx - hw / 2, top, hw, { content: true, off: 10, rotation: i % 2 ? 6 : -6 })
    text(c, 'metric', [para(n2(i))], cx - hw * 0.3, top + hw * 0.12, hw * 0.6, hw * 0.45, 56, { weight: 700, align: 'center', valign: 'middle', min: 28, color: toneInk(c, i, 3, f), tracking: -1 })
    const ty = top + hw * 0.9 + 36
    sub(c, p.heading, cx - cw / 2 + 25, ty, cw - 50, hh, { size: 32, align: 'center' })
    body(c, [para(p.detail)], cx - cw / 2 + 30, ty + hh + 10, cw - 60, c.bottom - (ty + hh + 10), { size: 25, align: 'center' })
  })
}

/** Wishes as greeting cards: a pastel card each with the person's initials on a small doily, the wish in the middle, the name and role at the foot. */
function teamFwl(c: Ctx, s: C<'team'>) {
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.6) + 50
  const n = s.people.length
  const gap = n > 4 ? 22 : 34
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 26
  const R = r0(Math.min(56, cw * 0.2))
  const bioMax = Math.max(0, ...s.people.map((p) => (p.bio ? textNeed(c, 'body', [para(p.bio)], cw - 2 * pad, 24) + 10 : 0)))
  const nameMax = Math.min(84, Math.max(...s.people.map((p) => textNeed(c, 'heading', [para(p.name)], cw - 2 * pad, 26))) + 8)
  const roleMax = Math.min(70, Math.max(...s.people.map((p) => textNeed(c, 'caption', [para(p.role.toUpperCase())], cw - 2 * pad, 16))) + 8)
  const h = Math.min(c.bottom - y0 - 10, Math.max(420, 2 * R + 60 + bioMax + 30 + nameMax + roleMax + pad))
  const top = r0(y0 + (c.bottom - y0 - h) * 0.35)
  s.people.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    const f = tone(c, i)
    sheet(c, f, x, top, cw, h, { content: true, off: 10, radius: 6, rotation: i % 2 ? 1 : -1 })
    const cx = x + cw / 2, cy = top + 36 + R
    doily(c, cx, cy, R, paper(c), { content: true, pricks: false })
    text(c, 'heading', [para(initialsOf(p.name))], cx - R, cy - R * 0.7, 2 * R, R * 1.4, 30, { weight: 700, align: 'center', valign: 'middle', color: toneInk(c, i, 4.5, paper(c)), min: 18, animate: false, uppercase: false, tracking: 0 })
    const footH = nameMax + roleMax
    const by = cy + R + 30
    if (p.bio) body(c, [para(p.bio)], x + pad, by, cw - 2 * pad, top + h - pad - footH - 14 - by, { size: 24, color: onFill(c, f), align: 'center', min: 14 })
    const fy = top + h - pad - footH
    sub(c, p.name, x + pad, fy, cw - 2 * pad, nameMax, { size: 26, align: 'center', color: onFill(c, f) })
    caps(c, p.role, x + pad, fy + nameMax, cw - 2 * pad, roleMax, { align: 'center', size: 16, color: toneInk(c, i, 4.5, f) })
  })
}

/** One figure very large in rose, what it is under it, the context lines after small hearts; the photo in a doily at the right. */
function bigNumberFwl(c: Ctx, s: C<'big-number'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  const R = 250, cx = c.W - c.M - R - 50, cy = r0(c.H / 2 + 20)
  doilyPhoto(c, cx, cy, R, tone(c, 3))
  heart(c, tone(c, 0), cx - R - 60, cy + R - 90, 100, { rotation: -10 })
  const x = c.M, w = r0(cx - R - 34 - 120 - c.M)
  const y0 = s.title ? head(c, s.title, x, c.M, w, { size: 52, maxH: 140 }) + 10 : c.M
  const rows = s.context.map((t) => Math.min(110, textNeed(c, 'body', [para(t)], w - 46, 23) + 12))
  const listH = rows.reduce((a, b) => a + b + 10, 0)
  const labelH = Math.min(124, textNeed(c, 'subtitle', [para(s.label)], w, 30) + 12)
  const vh = Math.max(160, c.bottom - listH - (rows.length ? 30 : 0) - labelH - 14 - y0)
  text(c, 'metric', [para(s.value)], x, y0, w, vh, oneLine(c, s.value, w, 220), { weight: 700, valign: 'bottom', min: 80, color: rose(c, 3), tracking: -3, lineHeight: 1 })
  lead(c, s.label, x, y0 + vh + 14, w, labelH, { size: 30 })
  let y = c.bottom - listH + 10
  s.context.forEach((t, i) => {
    heart(c, tone(c, i + 1), x, y + 6, 26, { off: 3 })
    body(c, [para(t)], x + 46, y, w - 46, rows[i]!, { size: 23, color: ink(c), min: 15 })
    y += rows[i]! + 10
  })
}
const bigFits = (c: Ctx, s: C<'big-number'>) => wide(c) && s.value.length <= 9

/** The table on a white paper card held by photo-album corners, a rose header band and soft banding. */
function tableFwl(c: Ctx, s: C<'table'>) {
  corner(c)
  const y0 = head(c, s.title, c.M, c.M, inner(c) * 0.6) + 46
  const room = c.bottom - y0 - 70
  const t = fitTable(c, s.header, s.rows, inner(c) - 80, room, { max: 36, min: 18, weights: s.header.map((_, i) => (i === 0 ? 1.2 : 1)) })
  const face = paper(c)
  sheet(c, face, c.M, y0, inner(c), t.h + 70, { content: true, off: 10 })
  albumCorners(c, c.M, y0, inner(c), t.h + 70, mix(P(c), ground(c), 0.2))
  const hf = solid(mix(P(c), ground(c), 0.1))
  c.els.push({ type: 'table', id: c.id(), x: c.M + 40, y: y0 + 35, width: inner(c) - 80, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: hf, headerColor: onFill(c, hf), rowFill: face, altRowFill: mix(face, tone(c, 0), 0.35), textColor: ink(c), borderColor: mix(face, ink(c), 0.12), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The words large at the right after a big paper heart, the speaker in rose; the photo in a doily at the left. */
function quoteFwl(c: Ctx, s: C<'quote'>) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  const R = 280, cx = c.M + R + 50, cy = r0(c.H / 2)
  doilyPhoto(c, cx, cy, R, tone(c, 1))
  const x = cx + R + 170, w = c.W - c.M - x
  const aH = s.attribution ? 100 : 0
  const qNeed = Math.min(600, textNeed(c, 'quote', [para(s.quote)], w, 48) * 1.08 + 10)
  const markH = 120
  const top = Math.max(c.M - 10, r0((c.H - (markH + qNeed + 40 + aH)) / 2))
  heart(c, tone(c, 0), x, top, 90, { rotation: -8 })
  const qy = top + markH
  const qh = Math.min(qNeed, c.bottom - qy - aH)
  text(c, 'quote', [para(s.quote)], x, qy, w, qh, 48, { weight: 500, lineHeight: 1.22, min: 28, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const [name, role] = splitAttribution(s.attribution)
  const ay = qy + qh + 34
  mark(c, x, ay)
  sub(c, name, x + 140, ay - 10, w - 140, 44, { size: 28, valign: 'middle', color: rose(c) })
  if (role) caps(c, role, x, ay + 46, w, 34, { color: quiet(c) })
}
const quoteFits = (c: Ctx, s: C<'quote'>) => wide(c) && s.quote.length <= 240

export const SET: R5Set = {
  variants: {
    agenda: { 'fwl-notes': { draw: agendaFwl, fits: wide } },
    timeline: { 'fwl-path': { draw: timelineFwl, fits: wide } },
    metrics: { 'fwl-doilies': { draw: metricsFwl, fits: wide } },
    chart: { 'fwl-scrapbook': { draw: chartFwl, fits: wide } },
    'split-image-text': { 'fwl-memory-wall': { draw: splitFwl, fits: wide } },
    pillars: { 'fwl-hearts': { draw: pillarsFwl, fits: wide } },
    team: { 'fwl-wishes': { draw: teamFwl, fits: wide } },
    'big-number': { 'fwl-keepsake': { draw: bigNumberFwl, own: true, fits: bigFits } },
    table: { 'fwl-album': { draw: tableFwl, fits: wide } },
    quote: { 'fwl-doily-quote': { draw: quoteFwl, own: true, fits: quoteFits } },
  },
  covers: { 'fwl-cover': { draw: coverFwl, fits: wide } },
}
