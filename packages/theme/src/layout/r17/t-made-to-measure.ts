import type { SlideElement } from '@prompttoppt/validation'
import { clamp, deepen, focusFigure, inner, isPie, labelled, mix, nativeChart, nativeTable, need, onBg, oneLine, pal, parts, pictureOr, poly, reading, seg, shape, shares, solid, speaker, splitPicture, stack, sum, tx, wide, type C, type Ctx, type Cover, type Pt, type R5Set } from './kit'

/**
 * Round 17, Marketing: MADE TO MEASURE (light)  mtm-*  a buyer persona and customer journey, told in a tailor's workroom.
 *  · the signature: the TAPE MEASURE. Figures stand on it, a person's habits are read off it, each step of a funnel is a shorter length of it.
 *  · the cloth: wool panels and swatches cut with pinking shears (a zigzag edge, also on every picture), held by a running STITCH and by four-hole buttons.
 * Cream cloth, mulberry wool, tape yellow. Flat, no shadows, no paper textures. Decorations carry no words. All need a wide canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
const wool = (c: Ctx) => solid(pal(c).primary)
const tapeFill = (c: Ctx) => solid(pal(c).accent)
const soft = (c: Ctx) => deepen(mix(ink(c), c.bodyBg, 0.22), 5.4, linen(c))
const linen = (c: Ctx) => mix(c.bodyBg, wool(c), 0.1)
const rose = (c: Ctx) => mix(c.bodyBg, wool(c), 0.26)

/** a running stitch from a to b: one dashed line, so a seam is one object to move or recolour */
function stitch(c: Ctx, a: Pt, b: Pt, color: string, o: { th?: number } = {}) {
  const th = o.th ?? 5, L = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (L < 12) return
  dashed(shape(c, color, (a[0] + b[0]) / 2 - L / 2, (a[1] + b[1]) / 2 - th / 2, L, th, { shape: 'line', rotation: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, decorative: true }))
}
const dashed = (el: SlideElement) => { if (el.type === 'shape') el.strokeDash = 'dash' }
/** a hem: the same stitch all round, inside the edge of a patch */
const hem = (c: Ctx, x: number, y: number, w: number, h: number, color: string, th = 4) => dashed(shape(c, 'none', x, y, w, h, { stroke: color, strokeWidth: th, decorative: true }))
/** a length of tape: yellow, a dark end, fine marks along its edge and a longer one every fifth */
function tape(c: Ctx, x: number, y: number, w: number, h: number, o: { vertical?: boolean; end?: boolean; every?: number; fill?: string } = {}) {
  const f = o.fill ?? tapeFill(c), mark = onBg(c, f), L = o.vertical ? h : w, T = o.vertical ? w : h, step = o.every ?? 24
  shape(c, f, x, y, w, h, { decorative: true })
  const put = (t: number, s: number): Pt => (o.vertical ? [x + s, y + t] : [x + t, y + s])
  const from = o.end === false ? step / 2 : 34, n = Math.floor((L - from - 6) / step)
  for (let i = 0; i <= n; i += 14) {
    const pts: Pt[] = [], m = Math.min(14, n - i + 1)
    for (let j = 0; j < m; j++) { const t = from + (i + j) * step, d = T * ((i + j) % 5 ? 0.2 : 0.4); pts.push(put(t, 0), put(t, d), put(t + 3, d), put(t + 3, 0)) }
    poly(c, pts, mark, { decorative: true })
  }
  if (o.end !== false) { const e = 16; shape(c, mix(mark, f, 0.15), x, y, o.vertical ? w : e, o.vertical ? e : h, { decorative: true }) }
}
/** a four-hole button */
function button(c: Ctx, cx: number, cy: number, r: number, fill: string) {
  const dark = mix(fill, '#000000', 0.24), disc = (x: number, y: number, k: number, f: string) => shape(c, f, x - k, y - k, 2 * k, 2 * k, { shape: 'ellipse', decorative: true })
  disc(cx, cy, r, dark); disc(cx, cy, r * 0.86, fill)
  if (r < 14) return
  for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) disc(cx + i * r * 0.24, cy + j * r * 0.24, r * 0.12, dark)
}
/** the zigzag of pinking shears along one side of a box; the teeth point away from it */
function pinked(c: Ctx, x: number, y: number, w: number, h: number, fill: string, side: 'left' | 'right' | 'top' | 'bottom', o: { tooth?: number; card?: boolean } = {}) {
  const along = side === 'left' || side === 'right' ? h : w, n = clamp(Math.round(along / (o.tooth ?? 36)), 3, 29), d = (along / n) * 0.5
  const z: Pt[] = Array.from({ length: 2 * n + 1 }, (_, i) => { const t = (along * i) / (2 * n), k = i % 2 ? d : 0; return side === 'bottom' ? [x + t, y + h + k] : side === 'top' ? [x + t, y - k] : side === 'right' ? [x + w + k, y + t] : [x - k, y + t] })
  const far: Pt[] = side === 'bottom' ? [[x + w, y], [x, y]] : side === 'top' ? [[x + w, y + h], [x, y + h]] : side === 'right' ? [[x, y + h], [x, y]] : [[x + w, y + h], [x + w, y]]
  poly(c, [...z, ...far], fill, o.card ? { animate: 'card' } : { decorative: true })
}
/** a woven label: a small band of wool stitched down at both ends; holds a few of the slide's own words */
function label(c: Ctx, t: string, x: number, y: number, max: number, h: number, size: number) {
  const f = wool(c), w = Math.min(max, [...t].length * size * 0.66 + 100)
  shape(c, f, x, y, w, h)
  for (const lx of [x + 16, x + w - 16]) stitch(c, [lx, y + 8], [lx, y + h - 8], tapeFill(c), { th: 4 })
  tx(c, 'caption', t, x + 34, y, w - 68, h, size, { color: onBg(c, f), on: f, weight: 600, align: 'center', valign: 'middle', min: 15, animate: false })
}
/** the title with its seam: a running stitch across the slide, fastened with a button */
function head(c: Ctx, title: string, o: { x?: number; w?: number; size?: number; seam?: boolean } = {}): number {
  const x = o.x ?? c.M, w = o.w ?? inner(c), size = o.size ?? 64
  const h = Math.min(size * 2.4, need(c, 'title', title, w, size))
  tx(c, 'title', title, x, c.M - 26, w, h, size, { lineHeight: 1.08, min: 38, tracking: -1 })
  const y = c.M - 26 + h + 22
  if (o.seam !== false) { stitch(c, [x, y], [x + w - 56, y], wool(c)); button(c, x + w - 21, y, 21, wool(c)) }
  return y + 20
}

// ═══════ covers ═══════
function pinkedPicture(c: Ctx, x: number, w: number) {
  pictureOr(c, x, 0, w, c.H, { radius: 0.1 }, () => { shape(c, tapeFill(c), x, 0, w, c.H, { decorative: true }); tape(c, x + w * 0.36, 0, 150, c.H, { vertical: true, fill: mix(tapeFill(c), '#FFFFFF', 0.72) }) })
  pinked(c, x - 2, 0, 16, c.H, c.bodyBg, 'right')
}
function coverTitle(c: Ctx, s: Cover) {
  const px = Math.round(c.W * 0.58), w = px - c.M - 70
  pinkedPicture(c, px, c.W - px)
  const ps = parts(s.subtitle), [kicker, line, ...foot] = ps.length > 1 ? ps : [undefined, ps[0]]
  let y = c.M
  if (kicker) { label(c, kicker, c.M, y, w, 60, 27); y += 100 }
  const f = foot.join('  ·  '), fh = f ? Math.min(90, need(c, 'caption', f, w, 25)) : 0, lh = line ? Math.min(180, need(c, 'subtitle', line, w, 35)) : 0
  const by = c.H - c.M - fh
  if (f) tx(c, 'caption', f, c.M, by, w, fh, 25, { color: soft(c), min: 15, animate: false })
  const seam = by - 44 - lh - 40, th = seam - 40 - y
  tx(c, 'title', s.title, c.M, y, w, th, 128, { lineHeight: 1, tracking: -3, min: 48, valign: 'middle' })
  stitch(c, [c.M, seam], [c.M + w - 70, seam], wool(c), { th: 6 }); button(c, c.M + w - 28, seam, 28, tapeFill(c))
  if (line) tx(c, 'subtitle', line, c.M, seam + 40, w, lh, 35, { min: 18, weight: 400 })
}
function coverSection(c: Ctx, s: Cover) {
  const f = wool(c), h = Math.round(c.H * 0.68)
  if (c.photo) pictureOr(c, 0, h - 60, c.W, c.H - h + 60, { radius: 0.1 }, () => {})
  else tape(c, 0, h + 90, c.W, 150, { end: false, every: 34 })
  pinked(c, 0, 0, c.W, h, f, 'bottom', { tooth: 68 })
  stitch(c, [0, h - 40], [c.W, h - 40], tapeFill(c), { th: 6 })
  stack(c, [{ t: s.title, role: 'title', size: 120, o: { color: onBg(c, f), on: f, lineHeight: 1.02, tracking: -3, min: 48 } }, { t: s.subtitle, role: 'subtitle', size: 34, gap: 26, o: { color: onBg(c, f), on: f, min: 18, weight: 400 } }], c.M, c.M, inner(c) * 0.86, h - 90 - c.M, 'bottom')
}
function coverClosing(c: Ctx, s: Cover) {
  const px = Math.round(c.W * 0.56), w = px - c.M - 70, ps = parts(s.subtitle).slice(0, 4), rh = 92
  pinkedPicture(c, px, c.W - px)
  const top = c.H - c.M - ps.length * rh, seam = top - 56
  tx(c, 'title', s.title, c.M, c.M - 10, w, seam - 40 - c.M, 120, { lineHeight: 1.02, tracking: -3, min: 46, valign: 'middle' })
  stitch(c, [c.M, seam], [c.M + w, seam], wool(c), { th: 6 })
  ps.forEach((p, i) => {
    const m = labelled(p), y = top + i * rh
    button(c, c.M + 24, y + rh / 2, 24, i ? wool(c) : tapeFill(c))
    if (m) { tx(c, 'caption', m.label, c.M + 78, y, 210, rh, 25, { color: wool(c), weight: 700, valign: 'middle', min: 15, animate: false }); tx(c, 'body', m.value, c.M + 296, y, w - 296, rh, 30, { valign: 'middle', min: 16, animate: false }) }
    else tx(c, 'body', p, c.M + 78, y, w - 78, rh, 30, { valign: 'middle', min: 16, animate: false })
  })
}
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════ content ═══════
/** The person: their picture cut with pinking shears, a tape hung beside it and each fact read off the tape. */
function profile(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.43)
  splitPicture(c, s, 0, 0, pw, c.H, { radius: 0.1 })
  pinked(c, pw - 14, 0, 40, c.H, c.bodyBg, 'left')
  const tapeX = pw + 56, x = tapeX + 190, w = c.W - c.M - x
  tape(c, tapeX, 0, 78, c.H, { vertical: true, end: false })
  const y0 = head(c, s.title, { x, w, size: 78, seam: false }) + 6, by = c.H - 70, n = s.bullets.length, rh = (by - y0) / n
  s.bullets.forEach((b, i) => {
    const y = y0 + i * rh + rh / 2
    poly(c, [[tapeX + 44, y], [tapeX + 92, y - 22], [tapeX + 92, y + 22]], wool(c), { decorative: true })
    stitch(c, [tapeX + 96, y], [x - 24, y], wool(c))
    tx(c, 'body', b, x, y - rh / 2 + 6, w, rh - 12, 34, { valign: 'middle', min: 17, animate: false })
  })
}
/** The figures standing on a tape measure that runs off both sides of the slide. */
function measured(c: Ctx, s: C<'metrics'>) {
  head(c, s.title)
  const n = s.metrics.length, cw = inner(c) / n, w = cw - 44, ty = 520, th = 92
  tape(c, 0, ty, c.W, th, { end: false, every: 24 })
  const vs = Math.min(...s.metrics.map((m) => oneLine(m.value, w * 1.2, 176)))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * cw
    shape(c, wool(c), x, ty - 26, 6, th + 52, { decorative: true })
    tx(c, 'metric', m.value, x, ty - 48 - vs * 1.16, w, vs * 1.16, vs, { color: i ? ink(c) : wool(c), valign: 'bottom', lineHeight: 1, min: 40, tracking: -4 })
    stack(c, [{ t: m.label, role: 'heading', size: 38, o: { min: 21 } }, { t: m.detail, size: 29, gap: 12, o: { color: soft(c), min: 16 } }], x, ty + th + 50, w, c.H - 60 - ty - th - 50)
  })
}
/** Three ideas as three lengths of cloth, buttoned at the top and cut with pinking shears at the bottom. */
function swatches(c: Ctx, s: C<'pillars'>) {
  let y0 = head(c, s.title)
  if (s.intro) { const h = Math.min(100, need(c, 'body', s.intro, inner(c), 30)); tx(c, 'body', s.intro, c.M, y0 + 10, inner(c), h, 30, { color: soft(c), min: 17, animate: false }); y0 += h + 10 }
  y0 += 34
  const n = s.pillars.length, gap = 32, cw = (inner(c) - gap * (n - 1)) / n, h = c.H - 96 - y0, fills = [wool(c), tapeFill(c), rose(c), linen(c)]
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap), f = fills[i % 4]!, on = onBg(c, f), pad = 46, w = cw - 2 * pad
    pinked(c, x, y0, cw, h, f, 'bottom', { tooth: 40, card: true })
    stitch(c, [x + 24, y0 + 26], [x + cw - 24, y0 + 26], on, { th: 3 })
    button(c, x + pad + 34, y0 + 108, 34, i === 0 ? tapeFill(c) : i === 1 ? wool(c) : mix(wool(c), '#FFFFFF', 0.1))
    stack(c, [{ t: p.heading, role: 'heading', size: 46, o: { color: on, on: f, min: 24, lineHeight: 1.1 } }, { t: p.detail, size: 31, gap: 18, o: { color: on, on: f, min: 17 } }], x + pad, y0 + 186, w, h - 186 - 30)
  })
}
/** Two cloths sewn together: the seam between them is the subject, crossed by the thread. */
function seam(c: Ctx, s: C<'comparison'>) {
  const f1 = wool(c), f2 = rose(c), mid = c.W / 2, th = Math.min(150, need(c, 'title', s.title, inner(c), 64)), y0 = c.M - 26 + th + 40
  shape(c, f1, 0, y0, mid, c.H - y0, { animate: 'card' }); shape(c, f2, mid, y0, mid, c.H - y0, { animate: 'card' })
  tx(c, 'title', s.title, c.M, c.M - 26, inner(c), th, 64, { lineHeight: 1.08, min: 38, tracking: -1 })
  // the thread: crosses over the seam
  const n = Math.max(4, Math.round((c.H - y0) / 74)), st = (c.H - y0) / n
  for (let i = 0; i < n; i++) { const y = y0 + i * st + st * 0.18, k = st * 0.64; seg(c, [mid - 25, y], [mid + 25, y + k], tapeFill(c), 8); seg(c, [mid + 25, y], [mid - 25, y + k], tapeFill(c), 8) }
  ;[s.left, s.right].forEach((side, i) => {
    const x = i ? mid + 90 : c.M, w = mid - 90 - c.M, f = i ? f2 : f1, on = onBg(c, f)
    const hh = Math.min(130, need(c, 'heading', side.heading, w, 46))
    tx(c, 'heading', side.heading, x, y0 + 60, w, hh, 46, { color: on, on: f, min: 24 })
    const top = y0 + 60 + hh + 40, needs = side.bullets.map((b) => need(c, 'body', b, w - 52, 34) + 36), k = Math.min(1.35, (c.H - 60 - top) / sum(needs))
    let y = top
    side.bullets.forEach((b, j) => {
      const h = needs[j]! * k
      button(c, x + 13, y + 26, 13, i ? wool(c) : tapeFill(c))
      tx(c, 'body', b, x + 52, y, w - 52, h - 8, 34, { color: on, on: f, min: 16, animate: false })
      y += h
    })
  })
}
/** Four patches of a quilt, each with its own stitched hem; the one at the top right is the cloth we work in. */
function quilt(c: Ctx, s: C<'matrix'>) {
  const top = head(c, s.title) + 14, yl = s.yLabel ? 46 : 0, xl = s.xLabel ? 50 : 0, y0 = top + yl, by = c.H - 56 - xl, gap = 12
  if (s.yLabel) tx(c, 'caption', s.yLabel, c.M, top, inner(c) / 2, 40, 25, { color: wool(c), weight: 700, min: 15, valign: 'middle', animate: false })
  if (s.xLabel) tx(c, 'caption', s.xLabel, c.M + inner(c) / 2, by + 10, inner(c) / 2, 40, 25, { color: wool(c), weight: 700, min: 15, align: 'right', valign: 'middle', animate: false })
  const cw = (inner(c) - gap) / 2, ch = (by - y0 - gap) / 2, fills = [linen(c), wool(c), solid(mix(tapeFill(c), c.bodyBg, 0.55)), solid(rose(c))]
  s.quadrants.forEach((q, i) => {
    const x = c.M + (i % 2) * (cw + gap), y = y0 + Math.floor(i / 2) * (ch + gap), f = fills[i]!, on = onBg(c, f), t = i === 1 ? tapeFill(c) : mix(f, ink(c), 0.5), m = 16
    shape(c, f, x, y, cw, ch, { animate: 'card' })
    hem(c, x + m, y + m, cw - 2 * m, ch - 2 * m, t)
    const w = cw - 104
    stack(c, [{ t: q.heading, role: 'heading', size: 42, o: { color: on, on: f, min: 23 } }, ...q.bullets.map((b, j) => ({ t: b, size: 30, gap: j ? 8 : 14, o: { color: on, on: f, min: 16 } }))], x + 52, y + 38, w, ch - 76, 'middle')
  })
}
/** The chart with its key figure on a woven label. */
function chart(c: Ctx, s: C<'chart'>) {
  const y0 = head(c, s.title) + 34, by = c.H - 66, cw = Math.round(inner(c) * 0.66), focus = focusFigure(s)
  const v = s.series[0]?.values ?? [], big = v.indexOf(Math.max(...v)), tones = [tapeFill(c), mix(c.bodyBg, wool(c), 0.45), deepen(tapeFill(c), 3.2, c.bodyBg), mix(c.bodyBg, ink(c), 0.55), mix(c.bodyBg, wool(c), 0.24)]
  const colors = isPie(s) ? s.labels.map((_, i) => (i === big ? wool(c) : tones[(i > big ? i - 1 : i) % 5]!)) : s.chartType === 'bar' && s.series.length === 1 ? [mix(c.bodyBg, wool(c), 0.34), wool(c)] : s.series.map((_, i) => (i ? tones[(i - 1) % 5]! : wool(c)))
  nativeChart(c, s, c.M, y0, cw, by - y0, colors, { ...focus.mark, horizontal: true })
  const x = c.M + cw + 70, w = c.W - c.M - x, kf = focus.figure
  let y = y0
  if (kf) {
    const f = wool(c), on = onBg(c, f), h = 300, t = reading(s, kf.value)
    shape(c, f, x, y, w, h, { animate: 'card' })
    for (const lx of [x + 20, x + w - 20]) stitch(c, [lx, y + 14], [lx, y + h - 14], tapeFill(c), { th: 5 })
    tx(c, 'metric', t, x + 56, y + 40, w - 112, 140, oneLine(t, (w - 112) * 1.2, 136), { color: tapeFill(c), on: f, align: 'center', valign: 'middle', lineHeight: 1, min: 34, tracking: -3 })
    tx(c, 'body', kf.label, x + 56, y + 188, w - 112, 80, 29, { color: on, on: f, align: 'center', valign: 'middle', min: 16, weight: 600, animate: false })
    y += h + 40
  }
  tx(c, 'body', s.takeaway, x, y, w, by - y, 31, { min: 16, animate: false })
}
/** The journey as one thread that rises and falls through a button at every step. */
function thread(c: Ctx, s: C<'timeline'>) {
  const y0 = head(c, s.title), n = s.steps.length, cw = inner(c) / n, w = cw - 34, amp = 92, cy = y0 + 200
  const px = (i: number) => c.M + 40 + i * cw, pt = (t: number): Pt => [px(0) + t * cw, cy + amp * Math.cos(Math.PI * t)]
  const run = (a: number, b: number) => { const m = 8; for (let j = 0; j < m; j++) { const u = a + ((b - a) * j) / m, v = a + ((b - a) * (j + 0.62)) / m; seg(c, pt(u), pt(v), wool(c), 6) } }
  // from the slide's edge to the last button
  for (let i = 0; i < n - 1; i++) run(i + 0.14, i + 0.96)
  seg(c, [0, pt(0)[1]], [px(0) - 48, pt(0)[1]], wool(c), 6)
  s.steps.forEach((st, i) => {
    const [bx, by] = pt(i), last = i === n - 1, x = c.M + i * cw
    button(c, bx, by, last ? 44 : 36, last ? tapeFill(c) : wool(c))
    stack(c, [{ t: st.label, role: 'heading', size: 42, o: { min: 20, color: last ? wool(c) : ink(c), lineHeight: 1.1 } }, { t: st.detail, size: 32, gap: 12, o: { color: soft(c), min: 16 } }], x, cy + amp + 90, w, c.H - 60 - cy - amp - 90)
  })
}
/** The table on cloth: a wool header with a pinked edge. */
function table(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title) + 60, f = wool(c)
  const t = nativeTable(c, s, c.M, y0, inner(c), c.H - 60 - y0, { headerFill: f, headerColor: onBg(c, f), rowFill: mix(c.bodyBg, '#FFFFFF', 0.55), altRowFill: linen(c), textColor: ink(c), borderColor: mix(c.bodyBg, f, 0.24), max: 42, lift: 0, firstWeight: 0.72 })
  pinked(c, c.M, t.y - 3, inner(c), 6, f, 'top', { tooth: 60 })
}
/** Their own words on wool, hemmed with yellow thread, the speaker's picture sewn in at the right. */
function quote(c: Ctx, s: C<'quote'>) {
  const f = wool(c), on = onBg(c, f), pw = c.photo ? Math.round(c.W * 0.36) : 0
  shape(c, f, 0, 0, c.W, c.H, { decorative: true, z: -1 }); c.bodyBg = f
  if (pw) { pictureOr(c, c.W - pw, 0, pw, c.H, { radius: 0.1 }, () => {}); pinked(c, c.W - pw - 2, 0, 16, c.H, f, 'right') }
  const m = 48, r = c.W - pw - (pw ? 34 : m), o = { th: 5 }
  stitch(c, [m, m], [r, m], tapeFill(c), o); stitch(c, [m, c.H - m], [r, c.H - m], tapeFill(c), o); stitch(c, [m, m + 22], [m, c.H - m - 22], tapeFill(c), o)
  const sp = s.attribution ? speaker(s.attribution) : undefined, w = r - 70 - c.M - 20, x = c.M + 20
  stack(c, [{ t: s.quote, role: 'title', size: 78, o: { color: on, on: f, lineHeight: 1.14, min: 32, tracking: -1 } }, { t: sp?.name, role: 'heading', size: 36, gap: 50, o: { color: tapeFill(c), on: f, min: 20 } }, { t: sp?.rest || undefined, size: 27, gap: 4, o: { color: on, on: f, min: 16 } }], x, 110, w, c.H - 220, 'middle')
}
/** Each stage a length of tape, cut shorter as people leave; the words at the left of it. */
function lengths(c: Ctx, s: C<'funnel'>) {
  const y0 = head(c, s.title) + 40, n = s.stages.length, by = c.H - 60, rh = Math.min(210, (by - y0) / n), tw = Math.round(inner(c) * 0.36), x = c.M + tw + 40, W = c.W - x, sh = shares(s.stages.map((q) => q.value), 0.06)
  s.stages.forEach((q, i) => {
    const y = y0 + i * rh, h = Math.min(116, rh * 0.68), w = W * sh[i]!, last = i === n - 1
    stack(c, [{ t: q.label, role: 'heading', size: 38, o: { min: 21, color: last ? wool(c) : ink(c) } }, { t: q.detail, size: 27, gap: 6, o: { color: soft(c), min: 15 } }], c.M, y, tw, rh - 14, 'middle')
    const ty = y + (rh - 14 - h) / 2
    tape(c, x, ty, w, h, { every: 26, ...(last ? { fill: wool(c) } : {}) })
    if (q.value) {
      // on the tape when it is long enough, else beside its end
      const f = last ? wool(c) : tapeFill(c), size = Math.min(62, h * 0.52), room = [...q.value].length * size * 0.8 + 60, on = w > room + 20
      tx(c, 'metric', q.value, on ? x + 36 : x + w + 24, on ? ty + h * 0.42 : ty, Math.min(room, c.W - c.M - (on ? x + 36 : x + w + 24)), on ? h * 0.55 : h, size, { color: on ? onBg(c, f) : last ? f : ink(c), on: on ? f : c.bodyBg, valign: 'middle', lineHeight: 1, min: 26, tracking: -1 })
    }
  })
}
/** One figure under a length of cloth: the picture across the top, cut with shears, the number as large as it goes. */
function bigNumber(c: Ctx, s: C<'big-number'>) {
  const ph = Math.round(c.H * 0.3)
  pictureOr(c, 0, 0, c.W, ph, { radius: 0.1 }, () => shape(c, wool(c), 0, 0, c.W, ph, { decorative: true }))
  pinked(c, 0, ph - 12, c.W, 16, c.bodyBg, 'top', { tooth: 68 })
  const lw = Math.round(inner(c) * 0.52), x = c.M + lw + 90, w = c.W - c.M - x, y0 = ph + 56, by = c.H - 76
  const vs = oneLine(s.value, lw * 1.4, 330), lh = Math.min(150, need(c, 'heading', s.label, lw, 42))
  const vh = Math.min(vs * 1.1, by - y0 - lh - 24), vy = y0 + (by - y0 - vh - lh - 24) / 2
  tx(c, 'metric', s.value, c.M, vy, lw, vh, vs, { color: wool(c), lineHeight: 1, min: 70, tracking: -8, valign: 'middle' })
  tx(c, 'heading', s.label, c.M, vy + vh + 24, lw, lh, 42, { min: 22, animate: false })
  let y = y0
  if (s.title) { const h = Math.min(130, need(c, 'title', s.title, w, 48)); tx(c, 'title', s.title, x, y, w, h, 48, { lineHeight: 1.1, min: 28 }); y += h + 26 }
  const needs = s.context.map((t) => need(c, 'body', t, w, 34) + 60), k = Math.min(1.5, (by - y) / Math.max(1, sum(needs)))
  s.context.forEach((t, i) => { const h = needs[i]! * k; stitch(c, [x, y + 4], [x + w, y + 4], i ? rose(c) : wool(c), { th: 5 }); tx(c, 'body', t, x, y + 28, w, h - 32, 34, { min: 16, animate: false }); y += h })
}
/** From sewn to chalk: the first phase in full wool, the next basted, the last still a chalk line on the cloth. */
function pattern(c: Ctx, s: C<'roadmap'>) {
  const y0 = head(c, s.title) + 40, n = s.phases.length, gap = 26, cw = (inner(c) - gap * (n - 1)) / n, h = c.H - 76 - y0, p = 42, w = cw - 2 * p
  const hs = n > 3 ? 36 : 44, hh = Math.min(170, Math.max(...s.phases.map((q) => need(c, 'heading', q.heading, w, hs))))
  s.phases.forEach((q, i) => {
    const x = c.M + i * (cw + gap), f = i === 0 ? wool(c) : i < n - 1 ? rose(c) : c.bodyBg, on = onBg(c, f), t = i === 0 ? tapeFill(c) : wool(c), cut = 70
    // a pattern piece: one shoulder cut away
    poly(c, [[x, y0], [x + cw - cut, y0], [x + cw, y0 + cut], [x + cw, y0 + h], [x, y0 + h]], f, { animate: 'card' })
    const m = i === n - 1 ? 3 : 16, k = cut - m * 0.4
    dashed(poly(c, [[x + m, y0 + m], [x + cw - k - m, y0 + m], [x + cw - m, y0 + k + m], [x + cw - m, y0 + h - m], [x + m, y0 + h - m]], 'none', { stroke: t, strokeWidth: i === n - 1 ? 6 : 4, decorative: true }))
    tx(c, 'caption', q.label, x + p, y0 + 44, w - 40, 42, 28, { color: i === 0 ? tapeFill(c) : wool(c), on: f, weight: 700, valign: 'middle', min: 16, animate: false })
    tx(c, 'heading', q.heading, x + p, y0 + 104, w, hh, hs, { color: on, on: f, min: 23, lineHeight: 1.1 })
    let y = y0 + 104 + hh + 30
    const needs = q.bullets.map((b) => need(c, 'body', b, w, 30) + 26), kk = Math.min(1.2, (y0 + h - 34 - y) / sum(needs))
    q.bullets.forEach((b, j) => { const bh = needs[j]! * kk; tx(c, 'body', b, x + p, y, w, bh - 8, 30, { color: on, on: f, min: 16, animate: false }); y += bh })
  })
}

export const SET: R5Set = {
  variants: {
    'split-image-text': { 'mtm-profile': { draw: profile, fits: wide } },
    metrics: { 'mtm-tape': { draw: measured, fits: wide } },
    pillars: { 'mtm-swatches': { draw: swatches, fits: wide } },
    comparison: { 'mtm-seam': { draw: seam, fits: wide } },
    matrix: { 'mtm-quilt': { draw: quilt, fits: wide } },
    chart: { 'mtm-label': { draw: chart, fits: wide } },
    timeline: { 'mtm-thread': { draw: thread, fits: wide } },
    table: { 'mtm-cloth': { draw: table, fits: wide } },
    quote: { 'mtm-hem': { draw: quote, own: true, fits: wide } },
    funnel: { 'mtm-lengths': { draw: lengths, fits: wide } },
    'big-number': { 'mtm-bolt': { draw: bigNumber, own: true, fits: wide } },
    roadmap: { 'mtm-pattern': { draw: pattern, fits: wide } },
  },
  covers: { 'mtm-cover': { draw: cover, fits: wide } },
}
