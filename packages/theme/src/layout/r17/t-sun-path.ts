import { at, clamp, deepen, focusFigure, inner, isPie, labelled, mix, nativeChart, nativeTable, need, onBg, oneLine, pal, parts, pictureOr, poly, reading, sector, seg, shape, solid, speaker, splitPicture, stack, sum, tx, wide, type C, type Ctx, type Cover, type Pt, type R5Set } from './kit'

/**
 * Round 17, Sales & Proposals: SUN PATH (dark)  spn-*  a home energy proposal that follows the sun across the day.
 *  · the signature: the SUN on its PATH. A dotted arc runs from one horizon to the other and a flat yellow sun stands on it, low in the morning, high at the figures that matter, setting
 *    at the close. Its rays point at the customer's own words; its disc holds the key figure; dates sit along the arc from sunrise to sunset.
 *  · the second material is the PANEL: deep blue cells ruled with thin pale lines, tilted in a row for the steps and flat for the figures. Panel blue, sun yellow, a pale sky. No glow.
 * Decorations carry no words. All need a wide canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
const sun = (c: Ctx) => solid(pal(c).accent)
const sky = (c: Ctx) => pal(c).primary
const soft = (c: Ctx) => deepen(mix(ink(c), c.bodyBg, 0.2), 5.2, cell(c))
/** the panel's cell and its ruled lines */
const cell = (c: Ctx) => mix(c.bodyBg, '#000000', 0.32)
const rib = (c: Ctx) => mix(c.bodyBg, sky(c), 0.34)
const day = (c: Ctx) => solid(mix(sky(c), '#FFFFFF', 0.45))

const disc = (c: Ctx, cx: number, cy: number, r: number, fill: string, o: { decorative?: boolean } = {}) => shape(c, fill, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: o.decorative !== false, ...(o.decorative === false ? { animate: 'card' as const } : {}) })
/** the sun's path: a flat arc of dots between two points on the horizon, `rise` high; returns the point at t (0 to 1) */
function path(c: Ctx, x0: number, x1: number, y: number, rise: number, o: { dots?: number; r?: number; /** dots left of this are not drawn (words stand there) */ from?: number } = {}): (t: number) => Pt {
  const pt = (t: number): Pt => [x0 + (x1 - x0) * t, y - rise * Math.sin(Math.PI * t)]
  const n = o.dots ?? 40, r = o.r ?? 3.5
  for (let i = 0; i <= n; i++) { const [px, py] = pt(i / n); if (px >= (o.from ?? -1e4)) shape(c, rib(c), px - r, py - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true }) }
  return pt
}
/** a flat solar panel: cells ruled with thin lines in a pale frame */
function panel(c: Ctx, x: number, y: number, w: number, h: number, o: { fill?: string; line?: string; cols?: number; rows?: number } = {}) {
  const f = o.fill ?? cell(c), l = o.line ?? mix(f, sky(c), 0.09)
  shape(c, f, x, y, w, h, { radius: 6, animate: 'card' })
  const cols = o.cols ?? Math.max(2, Math.round(w / 130)), rows = o.rows ?? Math.max(2, Math.round(h / 130))
  for (let i = 1; i < cols; i++) shape(c, l, x + (w * i) / cols - 1, y + 5, 2, h - 10, { decorative: true })
  for (let i = 1; i < rows; i++) shape(c, l, x + 5, y + (h * i) / rows - 1, w - 10, 2, { decorative: true })
  shape(c, 'none', x, y, w, h, { radius: 6, stroke: o.line ? o.line : rib(c), strokeWidth: 4, decorative: true })
}
/** where the sun stands over a slide type: t along the small arc beside every title */
function head(c: Ctx, title: string, t: number, o: { w?: number; x?: number; size?: number; arc?: boolean } = {}): number {
  if (o.arc !== false) {
    const x0 = c.W - c.M - 210, pt = path(c, x0, c.W - c.M, c.M + 74, 76, { dots: 16, r: 2.5 }), [sx, sy] = pt(t)
    shape(c, rib(c), x0 - 16, c.M + 82, 242, 3, { decorative: true })
    disc(c, sx, sy, 17, sun(c))
  }
  const w = o.w ?? inner(c) - 280, size = o.size ?? 60, x = o.x ?? c.M
  const h = Math.min(size * 2.4, need(c, 'title', title, w, size))
  tx(c, 'title', title, x, c.M - 18, w, h, size, { lineHeight: 1.1, min: 38, tracking: -1 })
  return Math.max(c.M - 18 + h, o.arc === false ? 0 : c.M + 86)
}

// ═══════ covers ═══════
function coverTitle(c: Ctx, s: Cover) {
  const hz = Math.round(c.H * 0.6), R = 250, sx = Math.round(c.W * 0.755)
  path(c, sx - 620, sx + 620, hz + 10, 480, { dots: 60, r: 4, from: sx - R - 90 })
  sector(c, sx, hz, 0, R, 180, 360, sun(c), { decorative: true })
  // the light over the horizon: three thin bands of the sun's own shape
  for (const k of [40, 80]) sector(c, sx, hz, R + k - 5, R + k, 180, 360, mix(c.bodyBg, sun(c), 0.6 - k * 0.004), { decorative: true })
  pictureOr(c, 0, hz, c.W, c.H - hz, { radius: 0.1 }, () => {
    for (let i = 0; i < 6; i++) panel(c, c.W * 0.03 + i * c.W * 0.16, hz + 50, c.W * 0.145, c.H - hz - 100)
  })
  shape(c, ink(c), 0, hz - 3, c.W, 6, { decorative: true })
  const ps = parts(s.subtitle), [kicker, line, ...foot] = ps.length > 1 ? ps : [undefined, ps[0]]
  const w = sx - R - 80 - c.M - 40
  let y = c.M - 14
  if (kicker) { tx(c, 'caption', kicker, c.M, y, w, 48, 27, { color: sun(c), weight: 700, valign: 'middle', min: 15, animate: false }); y += 58 }
  const lt = [line, foot.join('  ·  ')].filter(Boolean) as string[]
  const lh = lt.map((t, i) => Math.min(150, need(c, i ? 'caption' : 'body', t, w, i ? 23 : 32)))
  const room = hz - 34 - sum(lh) - 14 * lh.length - 24 - y, th = Math.min(room, need(c, 'title', s.title, w, 100))
  tx(c, 'title', s.title, c.M, y, w, th, 100, { lineHeight: 1.04, tracking: -3, min: 46, on: c.bodyBg })
  let ly = y + th + 24
  lt.forEach((t, i) => { tx(c, i ? 'caption' : 'body', t, c.M, ly, w, lh[i]!, i ? 23 : 32, { color: i ? soft(c) : ink(c), min: 15, animate: false, on: c.bodyBg }); ly += lh[i]! + 14 })
}
function coverSection(c: Ctx, s: Cover) {
  const hz = Math.round(c.H * 0.7), R = 330, sx = Math.round(c.W * 0.78)
  path(c, sx - 700, sx + 700, hz, 640, { dots: 64, r: 4, from: sx - R - 40 })
  sector(c, sx, hz, 0, R, 180, 360, sun(c), { decorative: true })
  if (c.photo) pictureOr(c, 0, hz, c.W, c.H - hz, { radius: 0.1 }, () => {})
  else shape(c, cell(c), 0, hz, c.W, c.H - hz, { decorative: true })
  shape(c, ink(c), 0, hz - 3, c.W, 6, { decorative: true })
  const w = sx - R - c.M - 50
  stack(c, [{ t: s.title, role: 'title', size: 104, o: { lineHeight: 1.05, tracking: -3, min: 44, on: c.bodyBg } }, { t: s.subtitle, role: 'subtitle', size: 28, gap: 24, o: { color: soft(c), min: 18, on: c.bodyBg } }], c.M, c.M, w, hz - c.M - 50, 'bottom')
}
function coverClosing(c: Ctx, s: Cover) {
  const R = 380, sx = Math.round(c.W * 0.24), sy = c.H + 40
  for (const k of [60, 120]) sector(c, sx, sy, R + k - 5, R + k, 180, 360, mix(c.bodyBg, sun(c), 0.5 - k * 0.002), { decorative: true })
  disc(c, sx, sy, R, sun(c))
  const pw = Math.round(c.W * 0.36)
  if (c.photo) pictureOr(c, c.W - pw, 0, pw, c.H, { radius: 0.1 }, () => {})
  const x = c.M, W = (c.photo ? c.W - pw : c.W) - c.M - 80
  tx(c, 'title', s.title, x, c.M - 10, W, c.H * 0.36, 112, { lineHeight: 1.04, tracking: -3, min: 48, on: c.bodyBg })
  const ps = parts(s.subtitle).slice(0, 4), rh = 74, x1 = sx + R + 130 > c.W - pw - 420 ? c.M : sx + R + 130
  const y0 = Math.min(Math.round(c.H * 0.36) + c.M + 20, c.H - R - 70 - ps.length * rh)
  ps.forEach((p, i) => {
    const m = labelled(p), y = y0 + i * rh
    disc(c, x1 + 9, y + rh / 2, 9, sun(c))
    if (m) { tx(c, 'caption', m.label, x1 + 40, y, 210, rh, 22, { color: sun(c), weight: 700, valign: 'middle', min: 15, animate: false, on: c.bodyBg }); tx(c, 'body', m.value, x1 + 260, y, x + W - x1 - 260, rh, 26, { valign: 'middle', min: 16, animate: false, on: c.bodyBg }) }
    else tx(c, 'body', p, x1 + 40, y, x + W - x1 - 40, rh, 26, { valign: 'middle', min: 16, animate: false, on: c.bodyBg })
  })
}
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════ content ═══════
/** What was said: half a sun on the left edge, one ray to each point. */
function rays(c: Ctx, s: C<'title-body'>) {
  const y0 = head(c, s.title, 0.12) + 46, n = s.bullets.length, by = c.H - 70, rh = Math.min(200, (by - y0) / n), top = y0 + (by - y0 - rh * n) / 2
  const cy = (y0 + by) / 2, R = 230, x = c.M + 480, w = c.W - c.M - x
  s.bullets.forEach((b, i) => {
    const y = top + i * rh + rh / 2, a = Math.atan2(y - cy, x - 60)
    seg(c, [Math.cos(a) * (R + 34), cy + Math.sin(a) * (R + 34)], [x - 60, y], i === 0 ? sun(c) : mix(c.bodyBg, sun(c), 0.6), i === 0 ? 8 : 5)
    disc(c, x - 44, y, 11, sun(c))
    tx(c, 'body', b, x, y - rh / 2 + 8, w, rh - 16, n > 4 ? 26 : 31, { valign: 'middle', min: 17, animate: false, weight: i === 0 ? 600 : 400, on: c.bodyBg })
    if (i) shape(c, rib(c), x, y - rh / 2, w, 2, { decorative: true })
  })
  sector(c, 0, cy, 0, R, -90, 90, sun(c), { decorative: true })
}
/** The picture as a tall frame at the left with the sun rising over its shoulder; the points beside it, each a little higher in the day. */
function split(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.44)
  disc(c, pw, Math.round(c.H * 0.36), 190, sun(c))
  splitPicture(c, s, 0, 0, pw, c.H, { radius: 0.1 })
  const x = pw + 250, w = c.W - c.M - x
  const y0 = head(c, s.title, 0.25, { x, w, arc: false, size: 60 }) + 50
  const tx0 = x, W = w, top = y0
  const needs = s.bullets.map((b) => need(c, 'body', b, W - 60, 31) + 40), f = Math.min(1.45, (c.H - 70 - top) / sum(needs))
  let y = top
  s.bullets.forEach((b, i) => {
    const h = needs[i]! * f
    if (i) shape(c, rib(c), tx0, y, W, 2, { decorative: true })
    sector(c, tx0 + 18, y + h / 2 + 8, 0, 18, 180, 360, sun(c), { decorative: true })
    tx(c, 'body', b, tx0 + 60, y + 4, W - 60, h - 8, 31, { valign: 'middle', min: 16, animate: false, on: c.bodyBg })
    y += h
  })
}
/** The figures on the panels of one array: tall panels in a row, the first lit by the sun. */
function array(c: Ctx, s: C<'metrics'>) {
  const y0 = head(c, s.title, 0.5) + 56, n = s.metrics.length, gap = 16, cw = (inner(c) - gap * (n - 1)) / n, by = c.H - 80
  const h = Math.min(680, by - y0), y = y0 + (by - y0 - h) * 0.4, p = 38, w = cw - 2 * p
  const vs = Math.min(...s.metrics.map((m) => oneLine(m.value, w * 1.12, 150)))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap), hot = i === 0, f = hot ? sun(c) : cell(c), on = hot ? onBg(c, f) : ink(c)
    panel(c, x, y, cw, h, { cols: 3, rows: 5, ...(hot ? { fill: f, line: mix(f, '#000000', 0.07) } : {}) })
    tx(c, 'metric', m.value, x + p, y + h * 0.1, w, vs * 1.25, vs, { color: hot ? on : sun(c), on: f, valign: 'middle', min: 34, lineHeight: 1, tracking: -2 })
    stack(c, [{ t: m.label, role: 'heading', size: 36, o: { color: on, on: f, min: 20 } }, { t: m.detail, size: 27, gap: 14, o: { color: hot ? on : soft(c), on: f, min: 16 } }], x + p, y + h * 0.1 + vs * 1.25 + 40, w, h - h * 0.1 - vs * 1.25 - 40 - 40)
  })
}
/** The chart over the horizon; the sun at the right holds the key figure, the takeaway under it. */
function chart(c: Ctx, s: C<'chart'>) {
  const y0 = head(c, s.title, 0.62) + 40, by = c.H - 70, cw = Math.round(inner(c) * 0.7)
  const v = s.series[0]?.values ?? [], big = v.indexOf(Math.max(...v)), focus = focusFigure(s, { season: true })
  const tones = [sky(c), mix(c.bodyBg, sky(c), 0.5), mix(sun(c), c.bodyBg, 0.45), mix(c.bodyBg, ink(c), 0.75), mix(c.bodyBg, sky(c), 0.3)]
  const colors = isPie(s) ? s.labels.map((_, i) => (i === big ? sun(c) : tones[(i > big ? i - 1 : i) % 5]!)) : s.chartType === 'bar' && s.series.length === 1 ? [mix(c.bodyBg, sky(c), 0.6), sun(c)] : s.series.map((_, i) => (i ? tones[(i - 1) % 5]! : sun(c)))
  nativeChart(c, s, c.M, y0, cw, by - y0, colors, focus.mark)
  const x = c.M + cw + 60, w = c.W - c.M - x, kf = focus.figure
  let y = y0 + 20
  if (kf) {
    const R = Math.min(w / 2, 190), cx = x + w / 2, cy = y + R, t = reading(s, kf.value)
    disc(c, cx, cy, R, sun(c), { decorative: false })
    const on = onBg(c, sun(c)), iw = R * 1.62
    tx(c, 'metric', t, cx - iw / 2, cy - 70, iw, 96, oneLine(t, iw * 1.15, 84), { align: 'center', valign: 'middle', color: on, on: sun(c), min: 28, lineHeight: 1, tracking: -1 })
    tx(c, 'caption', kf.label, cx - iw / 2 + 20, cy + 30, iw - 40, 60, 21, { align: 'center', valign: 'middle', color: on, on: sun(c), weight: 700, min: 14, animate: false })
    y = cy + R + 40
  }
  tx(c, 'body', s.takeaway, x, y, w, by - y, 26, { min: 16, animate: false, on: c.bodyBg })
}
/** Night and day: the first side dark under a thin moon, the second in full daylight under the sun. */
function nightDay(c: Ctx, s: C<'comparison'>) {
  const night = mix(c.bodyBg, '#000000', 0.5), light = day(c), half = Math.round(c.W * 0.46)
  const th = Math.min(150, need(c, 'title', s.title, inner(c), 60)), y0 = c.M - 18 + th + 40
  shape(c, night, 0, y0, half, c.H - y0, { animate: 'card' }); shape(c, light, half, y0, c.W - half, c.H - y0, { animate: 'card' })
  tx(c, 'title', s.title, c.M, c.M - 18, inner(c), th, 60, { lineHeight: 1.1, min: 38, tracking: -1 })
  const mx = half - 130, my = y0 + 120
  disc(c, mx, my, 56, mix(night, ink(c), 0.75)); disc(c, mx + 26, my - 16, 52, night)
  sector(c, c.W, y0, 0, 210, 90, 180, sun(c), { decorative: true })
  ;[s.left, s.right].forEach((side, i) => {
    const x = i ? half + 80 : c.M, w = (i ? c.W - half - 80 - c.M : half - c.M - 60), f = i ? light : night, on = i ? deepen(c.bodyBg, 7, light) : ink(c)
    const hw = w - 170, hh = Math.min(130, need(c, 'heading', side.heading, hw, 40))
    tx(c, 'heading', side.heading, x, y0 + 60, hw, hh, 40, { color: on, on: f, min: 23 })
    const top = Math.max(y0 + 60 + hh + 34, y0 + 220), needs = side.bullets.map((b) => need(c, 'body', b, w - 56, 33) + 34), k = Math.min(1.3, (c.H - 56 - top) / sum(needs))
    let y = top
    side.bullets.forEach((b, j) => {
      const bh = needs[j]! * k
      if (i) sector(c, x + 16, y + 34, 0, 16, 180, 360, deepen(sun(c), 1.6, light), { decorative: true })
      else shape(c, mix(night, ink(c), 0.5), x, y + 24, 30, 4, { decorative: true })
      tx(c, 'body', b, x + 56, y, w - 56, bh - 8, 33, { color: on, on: f, min: 16, animate: false })
      y += bh
    })
  })
}
/** The saving as the sun itself: a disc as tall as the slide holding the figure, half over the picture; what it is made of beside it. */
function bigNumber(c: Ctx, s: C<'big-number'>) {
  const pw = c.photo ? Math.round(c.W * 0.32) : 0, R = 390, cx = pw ? pw + 190 : R + 40, cy = c.H / 2 + 20
  if (pw) pictureOr(c, 0, 0, pw, c.H, { radius: 0.1 }, () => {})
  const f = sun(c), on = onBg(c, f), iw = R * 1.56
  disc(c, cx, cy, R, f, { decorative: false })
  const vs = oneLine(s.value, iw * 1.2, 210), lh = Math.min(170, need(c, 'heading', s.label, iw * 0.82, 30))
  tx(c, 'metric', s.value, cx - iw / 2, cy - vs * 0.9, iw, vs * 1.15, vs, { align: 'center', valign: 'middle', color: on, on: f, lineHeight: 1, min: 56, tracking: -5 })
  tx(c, 'heading', s.label, cx - iw * 0.41, cy + vs * 0.3, iw * 0.82, lh, 30, { align: 'center', color: on, on: f, min: 18, animate: false })
  const x = cx + R + 90, w = c.W - c.M - x
  const y0 = s.title ? head(c, s.title, 0.5, { x, w, arc: false, size: 56 }) + 50 : c.M + 60
  const needs = s.context.map((t) => need(c, 'body', t, w, 30) + 56), k = Math.min(1.3, (c.H - 90 - y0) / Math.max(1, sum(needs)))
  let y = y0
  s.context.forEach((t, i) => {
    const h = needs[i]! * k
    shape(c, i ? rib(c) : f, x, y, i ? w : 120, i ? 2 : 8, { decorative: true })
    tx(c, 'body', t, x, y + 24, w, h - 30, 30, { min: 16, animate: false, on: c.bodyBg })
    y += h
  })
}
/** The steps as a row of tilted panels, one of them lit, joined by a cable; the words under each. */
function tilted(c: Ctx, s: C<'process'>) {
  const y0 = head(c, s.title, 0.38) + 76, n = s.steps.length, cw = inner(c) / n, w = cw - 50, ph = 290, sk = Math.min(70, w * 0.2)
  const cable = y0 + ph + 34
  shape(c, sun(c), c.M + w / 2, cable, inner(c) - cw, 5, { decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw, pwid = w, hot = i === n - 1, f = hot ? sun(c) : cell(c), l = hot ? mix(f, '#000000', 0.16) : rib(c)
    const q = (u: number, v: number): Pt => [x + sk * (1 - v) + (pwid - sk) * u, y0 + ph * v]
    poly(c, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)], f, { animate: 'card' })
    for (let k = 0; k <= 4; k++) seg(c, q(k / 4, 0), q(k / 4, 1), l, k % 4 ? 2 : 5)
    for (let k = 0; k <= 3; k++) seg(c, q(0, k / 3), q(1, k / 3), l, k % 3 ? 2 : 5)
    seg(c, [x + pwid / 2, y0 + ph], [x + pwid / 2, cable + 2], sun(c), 5)
    disc(c, x + pwid / 2, cable + 2, 12, sun(c))
    stack(c, [{ t: st.label, role: 'heading', size: 40, o: { min: 21, on: c.bodyBg, color: hot ? sun(c) : ink(c) } }, { t: st.detail, size: 31, gap: 12, o: { color: soft(c), min: 16, on: c.bodyBg } }], x, cable + 46, w, c.H - 60 - cable - 46)
  })
}
/** Ways to pay as three doors of light: the featured one in sun yellow and full height, the others panels. */
function pricing(c: Ctx, s: C<'pricing'>) {
  const y0 = head(c, s.title, 0.7) + 50, n = s.tiers.length, gap = 20, nh = s.note ? Math.min(80, need(c, 'body', s.note, inner(c), 22)) : 0, foot = c.H - 60 - (nh ? nh + 20 : 0)
  const wide1 = 1.22, unit = (inner(c) - gap * (n - 1)) / s.tiers.reduce((a, t) => a + (t.featured ? wide1 : 1), 0)
  let x = c.M
  s.tiers.forEach((t) => {
    const hot = !!t.featured, cw = unit * (hot ? wide1 : 1), f = hot ? sun(c) : cell(c), on = hot ? onBg(c, f) : ink(c), p = 38, w = cw - 2 * p, h = foot - y0
    shape(c, f, x, y0, cw, h, { radius: 10, animate: 'card' })
    if (!hot) shape(c, 'none', x, y0, cw, h, { radius: 10, stroke: rib(c), strokeWidth: 3, decorative: true })
    tx(c, 'heading', t.name, x + p, y0 + 32, w, 52, 31, { color: on, on: f, min: 18, valign: 'middle' })
    const vs = oneLine(t.price, w * 1.1, hot ? 104 : 84)
    tx(c, 'metric', t.price, x + p, y0 + 92, w, 116, vs, { color: hot ? on : sun(c), on: f, valign: 'middle', lineHeight: 1, min: 30, tracking: -2 })
    if (t.period) tx(c, 'caption', t.period, x + p, y0 + 212, w, 40, 22, { color: on, on: f, min: 14, animate: false })
    shape(c, hot ? on : rib(c), x + p, y0 + 272, w, 3, { decorative: true })
    let fy = y0 + 296
    const needs = t.features.map((q) => need(c, 'body', q, w, 26) + 18), k = Math.min(1.2, (y0 + h - 24 - fy) / sum(needs))
    t.features.forEach((q, j) => { const bh = needs[j]! * k; tx(c, 'body', q, x + p, fy, w, bh - 6, 26, { color: on, on: f, min: 15, animate: false }); fy += bh })
    x += cw + gap
  })
  if (s.note) tx(c, 'body', s.note, c.M, c.H - 56 - nh, inner(c), nh, 22, { color: soft(c), min: 15, animate: false, on: c.bodyBg })
}
/** The specification as a daylight sheet: pale sky, dark blue words, a sun-yellow line under the header. */
function table(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title, 0.8) + 50, light = day(c), word = deepen(c.bodyBg, 8, light)
  const t = nativeTable(c, s, c.M, y0, inner(c), c.H - 70 - y0, { headerFill: light, headerColor: word, rowFill: mix(light, '#FFFFFF', 0.6), altRowFill: mix(light, '#FFFFFF', 0.4), textColor: word, borderColor: mix(light, word, 0.2), max: 42, lift: 0, firstWeight: 0.72 })
  shape(c, sun(c), c.M, t.y - 12, inner(c), 13, { decorative: true })
}
/** A sun in three stages, rising a little higher over each idea; the last one full. */
function stages(c: Ctx, s: C<'pillars'>) {
  const ih = s.intro ? Math.min(100, need(c, 'body', s.intro, inner(c) - 300, 25)) : 0
  const y1 = head(c, s.title, 0.3)
  if (s.intro) tx(c, 'body', s.intro, c.M, y1 + 12, inner(c) - 300, ih, 25, { color: soft(c), min: 16, animate: false, on: c.bodyBg })
  const n = s.pillars.length, gap = 60, cw = (inner(c) - gap * (n - 1)) / n, hz = y1 + ih + 330, R = 118
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap), cx = x + R + 4, k = n > 1 ? i / (n - 1) : 1
    // how far the sun has risen: from a third of it over the horizon to all of it
    const lift = R * (-0.35 + 1.5 * k)
    if (lift >= R) disc(c, cx, hz - lift, R, sun(c))
    else { const a = (Math.asin(clamp(lift / R, -1, 1)) * 180) / Math.PI, m = 24, a0 = 180 - a, a1 = 360 + a; poly(c, Array.from({ length: m + 1 }, (_, j) => at(cx, hz - lift, R, a0 + ((a1 - a0) * j) / m)), sun(c), { decorative: true }) }
    shape(c, ink(c), x, hz, cw, 5, { decorative: true })
    stack(c, [{ t: p.heading, role: 'heading', size: 40, o: { min: 23, on: c.bodyBg } }, { t: p.detail, size: 29, gap: 14, o: { color: soft(c), min: 17, on: c.bodyBg } }], x, hz + 40, cw, c.H - 60 - hz - 40)
  })
}
/** The customer's words in daylight beside their picture; the sun sits on the picture's edge. */
function quote(c: Ctx, s: C<'quote'>) {
  const light = day(c), word = deepen(c.bodyBg, 8, light), pw = c.photo ? Math.round(c.W * 0.38) : 0
  shape(c, light, 0, 0, c.W, c.H, { decorative: true, z: -1 }); c.bodyBg = light
  if (pw) pictureOr(c, c.W - pw, 0, pw, c.H, { radius: 0.1 }, () => {})
  const sp = s.attribution ? speaker(s.attribution) : undefined, w = c.W - pw - 2 * c.M, fh = sp ? 130 : 0
  sector(c, c.M + 90, c.M + 100, 0, 90, 180, 360, sun(c), { decorative: true }); shape(c, word, c.M, c.M + 100, 180, 5, { decorative: true })
  tx(c, 'title', s.quote, c.M, c.M + 140, w, c.H - c.M - 140 - fh - 100, 66, { color: word, on: light, lineHeight: 1.18, min: 30, valign: 'middle', weight: 600, tracking: -1 })
  if (sp) stack(c, [{ t: sp.name, role: 'heading', size: 32, o: { color: word, on: light, min: 20 } }, { t: sp.rest || undefined, size: 24, gap: 4, o: { color: word, on: light, min: 16 } }], c.M, c.H - 90 - fh + 14, w, fh - 14)
}
/** Sunrise to sunset: the steps stand on one great arc, the sun on the last, the words inside it and below the horizon in turn. */
function arcline(c: Ctx, s: C<'timeline'>) {
  const y0 = head(c, s.title, 0.9, { arc: false, w: inner(c) }), n = s.steps.length, cw = inner(c) / n
  const lh = Math.max(...s.steps.map((st) => need(c, 'heading', st.label, cw - 36, 34))), dh = Math.max(...s.steps.map((st) => need(c, 'body', st.detail, cw - 36, 27)))
  const hz = clamp(c.H - 60 - lh - dh - 60, y0 + 190, c.H - 330), rise = hz - y0 - 80
  const x0 = c.M + 20, x1 = c.W - c.M - cw + 60
  const pt = path(c, x0 - 180, x1 + 180, hz, rise, { dots: 60, r: 4 })
  shape(c, rib(c), 0, hz - 2, c.W, 4, { decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw, px = x + 20, t = (px - (x0 - 180)) / (x1 + 180 - (x0 - 180)), [sx, sy] = pt(clamp(t, 0, 1)), last = i === n - 1
    shape(c, last ? sun(c) : rib(c), sx - 1.5, sy, 3, hz - sy, { decorative: true })
    if (last) disc(c, sx, sy, 44, sun(c)); else { disc(c, sx, sy, 17, c.bodyBg); shape(c, 'none', sx - 17, sy - 17, 34, 34, { shape: 'ellipse', stroke: sun(c), strokeWidth: 6, decorative: true }) }
    stack(c, [{ t: st.label, role: 'heading', size: 34, o: { color: last ? sun(c) : ink(c), min: 20, on: c.bodyBg } }, { t: st.detail, size: 27, gap: 10, o: { color: soft(c), min: 16, on: c.bodyBg } }], x, hz + 34, cw - 36, c.H - 50 - hz - 34)
  })
}

export const SET: R5Set = {
  variants: {
    'title-body': { 'spn-rays': { draw: rays, fits: wide } },
    'split-image-text': { 'spn-morning': { draw: split, fits: wide } },
    metrics: { 'spn-array': { draw: array, fits: wide } },
    chart: { 'spn-horizon': { draw: chart, fits: wide } },
    comparison: { 'spn-night-day': { draw: nightDay, fits: wide } },
    'big-number': { 'spn-sun': { draw: bigNumber, own: true, fits: wide } },
    process: { 'spn-panels': { draw: tilted, fits: wide } },
    pricing: { 'spn-pay': { draw: pricing, fits: wide } },
    table: { 'spn-daylight': { draw: table, fits: wide } },
    pillars: { 'spn-stages': { draw: stages, fits: wide } },
    quote: { 'spn-voice': { draw: quote, own: true, fits: wide } },
    timeline: { 'spn-arc': { draw: arcline, fits: wide } },
  },
  covers: { 'spn-cover': { draw: cover, fits: wide } },
}
