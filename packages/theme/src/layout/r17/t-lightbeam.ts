import { clamp, deepen, focusFigure, inner, isPie, labelled, mix, nativeChart, nativeTable, need, onBg, oneLine, pal, parts, pictureOr, poly, reading, sector, shape, solid, speaker, splitPicture, stack, sum, tx, wide, type C, type Ctx, type Cover, type Pt, type R5Set } from './kit'

/**
 * Round 17, Marketing: LIGHTBEAM (dark)  lbm-*  an AI search visibility report: what the assistants find, and what stays dark.
 *  · the signature: one BEAM from one lamp. Flat wedges of warm light open from a point, and what is found stands inside them in dark words: the title out of the lighthouse, four figures
 *    under four lamps, a list lit row by row, a plan that widens slice by slice, a page split by the edge of the light.
 *  · slate night, warm light, one signal red for the brand's own line and marks. No glow, no gradient, no blur: light is a shape. Pictures are cut along the same slant.
 * Decorations carry no words. All need a wide canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
const light = (c: Ctx) => solid(pal(c).primary)
const red = (c: Ctx) => deepen(pal(c).accent, 3.2, c.bodyBg)
/** light at a distance: k = 1 at the lamp, 0 in the dark */
const lit = (c: Ctx, k: number) => (k >= 1 ? light(c) : solid(mix(c.bodyBg, light(c), k)))
const soft = (c: Ctx) => deepen(mix(ink(c), c.bodyBg, 0.24), 5.4, c.bodyBg)
const lamp = (c: Ctx, x: number, y: number, r = 13, fill = red(c)) => shape(c, fill, x - r, y - r, 2 * r, 2 * r, { shape: 'ellipse', decorative: true })

/** the title over its own thin beam: a lamp at the left margin, a wedge that opens to the slide's edge */
function head(c: Ctx, title: string, o: { x?: number; w?: number; to?: number; size?: number; beam?: boolean } = {}): number {
  const x = o.x ?? c.M, w = o.w ?? inner(c), size = o.size ?? 62, h = Math.min(size * 2.4, need(c, 'title', title, w, size))
  tx(c, 'title', title, x, c.M - 28, w, h, size, { lineHeight: 1.1, min: 38, tracking: -1.5 })
  const y = c.M - 28 + h + 26, to = o.to ?? c.W
  if (o.beam !== false) { poly(c, [[x + 8, y], [to, y - 9], [to, y + 9]], lit(c, 0.34), { decorative: true }); lamp(c, x + 8, y, 8) }
  return y + 14
}

// ═══════ covers ═══════
function coverTitle(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.4), ax = pw / 2, ay = Math.round(c.H * 0.455), f = light(c), on = onBg(c, f)
  pictureOr(c, 0, 0, pw, c.H, { radius: 0.1 }, () => { poly(c, [[ax - 34, ay + 30], [ax + 34, ay + 30], [ax + 74, c.H], [ax - 74, c.H]], lit(c, 0.16), { decorative: true }) })
  const up = 0.62, down = 0.6, X = c.W - ax
  poly(c, [[ax, ay], [ax + ay / up, 0], [c.W, 0], [c.W, Math.min(c.H, ay + X * down)], [Math.min(c.W, ax + (c.H - ay) / down), c.H]], f)
  lamp(c, ax, ay, 16)
  const ps = parts(s.subtitle), [kicker, line, ...foot] = ps.length > 1 ? ps : [undefined, ps[0]]
  const x = pw + 120, w = c.W - 80 - x, y0 = ay - (x - ax) * up + 34, y1 = Math.min(c.H - 70, ay + (x - ax) * down - 10)
  stack(c, [{ t: kicker, role: 'caption', size: 27, o: { color: on, on: f, weight: 700, min: 15 } }, { t: s.title, role: 'title', size: 104, gap: 18, o: { color: on, on: f, lineHeight: 1.02, tracking: -4, min: 44 } }, { t: line, role: 'subtitle', size: 34, gap: 28, o: { color: on, on: f, weight: 500, min: 18 } }, { t: foot.join('  ·  ') || undefined, role: 'caption', size: 24, gap: 22, o: { color: on, on: f, min: 15 } }], x, y0, w, y1 - y0, 'middle')
}
function coverSection(c: Ctx, s: Cover) {
  const f = light(c), on = onBg(c, f), ay = Math.round(c.H * 0.5), pw = c.photo ? Math.round(c.W * 0.34) : 0
  if (pw) pictureOr(c, c.W - pw, 0, pw, c.H, { radius: 0.1 }, () => {})
  // one beam from a lamp beyond the left edge
  const far = c.W - (pw ? pw - 120 : 0), k = 260 / (far + 260), open = (ay - 40) * k
  poly(c, [[0, ay - open], [far, 40], [far, c.H - 40], [0, ay + open]], f)
  const x = c.M + 200, w = c.W - x - (pw || c.M) - 20
  stack(c, [{ t: s.title, role: 'title', size: 100, o: { color: on, on: f, lineHeight: 1.04, tracking: -3, min: 42 } }, { t: s.subtitle, role: 'subtitle', size: 32, gap: 22, o: { color: on, on: f, min: 18, weight: 500 } }], x, ay - 180, w, 360, 'middle')
}
/** the far side of a picture cut along the slant of the beam, with the light running down the cut */
function slant(c: Ctx, side: 'left' | 'right', edge: number, d: number, ground: string, beam: string) {
  // `edge`: where the cut meets the top; it moves by `d` to the bottom
  const s = side === 'left' ? -1 : 1
  poly(c, [[edge + s * 170, -2], [edge, -2], [edge + d, c.H + 2], [edge + d + s * 170, c.H + 2]].map(([x, y]) => [clamp(x!, 0, c.W), clamp(y!, 0, c.H)] as Pt), ground, { decorative: true })
  poly(c, [[edge - 34, 0], [edge + 34, 0], [edge + d, c.H]], beam, { decorative: true })
}
function coverClosing(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.46), px = c.W - pw, w = px - c.M - 60, ps = parts(s.subtitle).slice(0, 4), rh = 88
  if (c.photo) { pictureOr(c, px, 0, pw, c.H, { radius: 0.1 }, () => {}); slant(c, 'left', px + 160, -100, c.bodyBg, light(c)) }
  else { poly(c, [[c.W, c.H * 0.5], [px + 160, 0], [px + 60, c.H]], light(c), { decorative: true }); lamp(c, c.W - 40, c.H * 0.5, 22) }
  const top = c.H - c.M - ps.length * rh + 16
  tx(c, 'title', s.title, c.M, c.M - 10, w, top - 70 - c.M, 116, { lineHeight: 1.02, tracking: -4, min: 46, valign: 'middle' })
  poly(c, [[c.M + 8, top - 40], [c.M + w, top - 49], [c.M + w, top - 31]], lit(c, 0.34), { decorative: true }); lamp(c, c.M + 8, top - 40, 9)
  ps.forEach((p, i) => {
    const m = labelled(p), y = top + i * rh
    if (m) { tx(c, 'caption', m.label, c.M, y, 230, rh, 25, { color: light(c), weight: 700, valign: 'middle', min: 15, animate: false }); tx(c, 'body', m.value, c.M + 240, y, w - 240, rh, 30, { valign: 'middle', min: 16, animate: false }) }
    else tx(c, 'body', p, c.M, y, w, rh, 30, { valign: 'middle', min: 16, animate: false })
  })
}
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════ content ═══════
/** One figure in the pool under one lamp, as large as the light allows. */
function bigNumber(c: Ctx, s: C<'big-number'>) {
  const f = light(c), on = onBg(c, f), cx = Math.round(c.W * 0.31), half = 560
  poly(c, [[cx - 46, 0], [cx + 46, 0], [cx + half, c.H], [cx - half, c.H]], f, { animate: 'card' })
  lamp(c, cx, 26, 20)
  const at = (y: number) => 46 + ((half - 46) * y) / c.H, vy = Math.round(c.H * 0.45), vw = 2 * at(vy) - 40, vs = oneLine(s.value, vw * 1.28, 300)
  const lw = 2 * at(vy + vs) - 90, lh = Math.min(170, need(c, 'heading', s.label, lw, 42))
  tx(c, 'metric', s.value, cx - vw / 2, vy, vw, vs * 1.12, vs, { align: 'center', valign: 'middle', color: on, on: f, lineHeight: 1, min: 64, tracking: -8 })
  tx(c, 'heading', s.label, cx - lw / 2, vy + vs * 1.12 + 16, lw, lh, 42, { align: 'center', color: on, on: f, min: 21, animate: false })
  const x = cx + half + 60, w = c.W - c.M - x, ph = c.photo ? 380 : 0, bottom = c.H - 70
  if (ph) pictureOr(c, Math.round(cx + at(ph) + 60), 0, Math.round(c.W - cx - at(ph) - 60), ph, { radius: 0.1, focus: { x: 0.7, y: 0.4 } }, () => {})
  let y = ph ? ph + 46 : c.M
  if (s.title) { const h = Math.min(130, need(c, 'title', s.title, w, 48)); tx(c, 'title', s.title, x, y, w, h, 48, { lineHeight: 1.1, min: 28 }); y += h + 26 }
  const needs = s.context.map((t) => need(c, 'body', t, w - 44, 32) + 34), k = Math.min(1.25, (bottom - y) / Math.max(1, sum(needs)))
  s.context.forEach((t, i) => { const h = needs[i]! * k; lamp(c, x + 9, y + 22, 9, i ? lit(c, 0.6) : red(c)); tx(c, 'body', t, x + 44, y, w - 44, h - 14, 32, { min: 16, animate: false, on: c.bodyBg }); y += h })
}
/** A list lit from one lamp: a wedge runs to each row and the light falls off from the first to the last. */
function rows(c: Ctx, s: C<'title-body'>) {
  const y0 = head(c, s.title, { beam: false }) + 24, n = s.bullets.length, by = c.H - 64, gap = 16, rh = Math.min(190, (by - y0 - gap * (n - 1)) / n), top = y0 + (by - y0 - rh * n - gap * (n - 1)) / 2
  const lx = 60, ly = top + (rh * n + gap * (n - 1)) / 2, x = 500
  const k = (i: number) => (i === 0 ? 1 : Math.max(0.12, 0.3 - (0.18 * (i - 1)) / Math.max(1, n - 2)))
  for (let i = n - 1; i >= 0; i--) { const y = top + i * (rh + gap); poly(c, [[lx, ly], [x, y], [x + 4, y], [x + 4, y + rh], [x, y + rh]], lit(c, k(i)), { decorative: true }); shape(c, lit(c, k(i)), x, y, c.W - x, rh) }
  lamp(c, lx, ly, 26)
  s.bullets.forEach((b, i) => { const f = lit(c, k(i)); tx(c, 'body', b, x + 30, top + i * (rh + gap) + 8, c.W - c.M - x - 30, rh - 16, n > 4 ? 29 : 35, { color: onBg(c, f), on: f, valign: 'middle', weight: i ? 500 : 700, min: 17, animate: false }) })
}
/** Four figures under four lamps; the words on the ground below each pool. */
function lamps(c: Ctx, s: C<'metrics'>) {
  const y0 = head(c, s.title, { beam: false }) + 40, n = s.metrics.length, gap = 30, cw = (inner(c) - gap * (n - 1)) / n, h = 460, tw = 70
  const vs = Math.min(...s.metrics.map((m) => oneLine(m.value, cw * 0.96, 150)))
  shape(c, lit(c, 0.34), 0, y0 - 3, c.W, 6, { decorative: true })
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap), cx = x + cw / 2, f = lit(c, i ? 0.24 : 1), on = i ? light(c) : onBg(c, f)
    poly(c, [[cx - tw / 2, y0], [cx + tw / 2, y0], [x + cw, y0 + h], [x, y0 + h]], f, { animate: 'card' })
    lamp(c, cx, y0 + 4, 17, i ? light(c) : red(c))
    const vy = y0 + h - vs * 1.2 - 40, vw = tw + (cw - tw) * ((vy + vs * 0.3 - y0) / h)
    tx(c, 'metric', m.value, cx - vw / 2, vy, vw, vs * 1.2, vs, { color: on, on: f, align: 'center', valign: 'middle', lineHeight: 1, min: 34, tracking: -4 })
    stack(c, [{ t: m.label, role: 'heading', size: 35, o: { min: 20, align: 'center' } }, { t: m.detail, size: 27, gap: 10, o: { color: soft(c), min: 16, align: 'center' } }], x, y0 + h + 34, cw, c.H - 56 - y0 - h - 34)
  })
}
/** The chart in the dark, its key figure in the light that opens from the last point. */
function chart(c: Ctx, s: C<'chart'>) {
  const y0 = head(c, s.title) + 40, by = c.H - 64, cw = Math.round(inner(c) * 0.63), kf = focusFigure(s), v = s.series[0]?.values ?? [], big = v.indexOf(Math.max(...v))
  const greys = [mix(c.bodyBg, ink(c), 0.62), mix(c.bodyBg, ink(c), 0.4), lit(c, 0.6), mix(c.bodyBg, ink(c), 0.26), lit(c, 0.35)]
  const colors = isPie(s) ? s.labels.map((_, i) => (i === big ? light(c) : [lit(c, 0.64), greys[0]!, lit(c, 0.8), mix(c.bodyBg, ink(c), 0.48), lit(c, 0.48)][(i > big ? i - 1 : i) % 5]!)) : s.chartType === 'bar' && s.series.length === 1 ? [greys[1]!, light(c)] : s.series.map((_, i) => (i ? greys[(i - 1) % 5]! : red(c)))
  nativeChart(c, s, c.M, y0, cw, by - y0, colors, kf.mark)
  const x = c.M + cw + 130, w = c.W - c.M - x, f = light(c), on = onBg(c, f)
  let y = y0
  if (kf.figure) {
    const h = 350, t = reading(s, kf.figure.value)
    poly(c, [[x - 100, y + h * 0.5], [x + 20, y], [c.W, y], [c.W, y + h], [x + 20, y + h]], f, { animate: 'card' })
    lamp(c, x - 100, y + h * 0.5, 15)
    tx(c, 'metric', t, x + 50, y + 44, w - 20, 170, oneLine(t, (w - 20) * 1.25, 160), { color: on, on: f, valign: 'middle', lineHeight: 1, min: 34, tracking: -5 })
    tx(c, 'body', kf.figure.label, x + 50, y + 224, w - 20, 84, 29, { color: on, on: f, valign: 'top', weight: 700, min: 16, animate: false })
    y += h + 44
  }
  tx(c, 'body', s.takeaway, x + 20, y, w - 20, by - y, 31, { min: 16, animate: false })
}
/** The table: a lit header over quiet rows. */
function table(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title) + 40, f = light(c)
  nativeTable(c, s, c.M, y0, inner(c), c.H - 60 - y0, { headerFill: f, headerColor: onBg(c, f), rowFill: mix(c.bodyBg, ink(c), 0.04), altRowFill: mix(c.bodyBg, ink(c), 0.1), textColor: ink(c), borderColor: mix(c.bodyBg, ink(c), 0.2), max: 42, lift: 0, firstWeight: 0.9 })
}
/** The edge of the light crosses the slide: one side is seen, the other is not. */
function edge(c: Ctx, s: C<'comparison'>) {
  const th = Math.min(150, need(c, 'title', s.title, inner(c), 62)), y0 = c.M - 28 + th + 44, f = light(c), a = c.W * 0.56, b = c.W * 0.45
  tx(c, 'title', s.title, c.M, c.M - 28, inner(c), th, 62, { lineHeight: 1.1, min: 38, tracking: -1.5 })
  const dark = mix(c.bodyBg, '#000000', 0.35)
  shape(c, dark, 0, y0, c.W, c.H - y0, { decorative: true })
  poly(c, [[0, y0], [a, y0], [b, c.H], [0, c.H]], f, { animate: 'card' })
  ;[s.left, s.right].forEach((side, i) => {
    const x = i ? a + 60 : c.M, w = i ? c.W - c.M - x : b - 40 - c.M, g = i ? dark : f, on = i ? ink(c) : onBg(c, f)
    const hh = Math.min(130, need(c, 'heading', side.heading, w, 46))
    tx(c, 'heading', side.heading, x, y0 + 56, w, hh, 46, { color: on, on: g, min: 24 })
    const top = y0 + 56 + hh + 36, needs = side.bullets.map((t) => need(c, 'body', t, w - 50, 33) + 34), k = Math.min(1.35, (c.H - 56 - top) / sum(needs))
    let y = top
    side.bullets.forEach((t, j) => {
      const h = needs[j]! * k
      if (i) shape(c, 'none', x, y + 14, 22, 22, { shape: 'ellipse', stroke: mix(dark, ink(c), 0.55), strokeWidth: 4, decorative: true })
      else lamp(c, x + 11, y + 25, 11, deepen(pal(c).accent, 3, f))
      tx(c, 'body', t, x + 50, y, w - 50, h - 8, 33, { color: on, on: g, min: 16, animate: false })
      y += h
    })
  })
}
/** The picture cut along the beam, the points beside it. */
function cut(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.46), x = pw + 70, w = c.W - c.M - x
  splitPicture(c, s, 0, 0, pw, c.H, { radius: 0.1 })
  slant(c, 'right', pw - 30, -110, c.bodyBg, light(c))
  const y0 = head(c, s.title, { x, w, beam: false }) + 30, by = c.H - 70, needs = s.bullets.map((b) => need(c, 'body', b, w - 60, 33) + 44), k = Math.min(1.4, (by - y0) / sum(needs))
  let y = y0
  s.bullets.forEach((b, i) => {
    const h = needs[i]! * k
    if (i) shape(c, mix(c.bodyBg, ink(c), 0.18), x, y, w, 2, { decorative: true })
    // a small beam in place of a bullet
    poly(c, [[x, y + h / 2], [x + 34, y + h / 2 - 13], [x + 34, y + h / 2 + 13]], i ? light(c) : red(c), { decorative: true })
    tx(c, 'body', b, x + 60, y + 6, w - 60, h - 12, 33, { valign: 'middle', min: 16, animate: false })
    y += h
  })
}
/** The lamp opens step by step: from one thin ray to the full circle. */
function opening(c: Ctx, s: C<'process'>) {
  const y0 = head(c, s.title) + 60, n = s.steps.length, cw = inner(c) / n, w = cw - 46, R = Math.min(150, w / 2), cy = y0 + R
  shape(c, lit(c, 0.34), c.M + R, cy - 2, inner(c) - cw, 4, { decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw, cx = x + R, last = i === n - 1, a = last ? 180 : 14 + (118 * i) / Math.max(1, n - 1)
    shape(c, mix(c.bodyBg, ink(c), 0.14), cx - R, cy - R, 2 * R, 2 * R, { shape: 'ellipse', decorative: true })
    if (last) shape(c, light(c), cx - R, cy - R, 2 * R, 2 * R, { shape: 'ellipse', decorative: true })
    else sector(c, cx, cy, 0, R, -a, a, light(c), { decorative: true })
    lamp(c, cx, cy, 17)
    stack(c, [{ t: st.label, role: 'heading', size: 40, o: { min: 21, color: last ? light(c) : ink(c), lineHeight: 1.1 } }, { t: st.detail, size: 30, gap: 12, o: { color: soft(c), min: 16 } }], x, cy + R + 46, w, c.H - 60 - cy - R - 46)
  })
}
/** What was done on the dark side, gathered to one point; the result in the light that comes out of it. */
function story(c: Ctx, s: C<'case-study'>) {
  const f = light(c), on = onBg(c, f), ax = Math.round(c.W * 0.5), bx = Math.round(c.W * 0.6), w = ax - c.M - 50
  poly(c, [[ax, c.H * 0.5], [bx, 0], [c.W, 0], [c.W, c.H], [bx, c.H]], f, { animate: 'card' })
  lamp(c, ax, c.H * 0.5, 20)
  let y = head(c, s.title, { w, beam: false }) + 6
  if (s.client) { tx(c, 'caption', s.client, c.M, y, w, 40, 25, { color: light(c), weight: 700, min: 15, animate: false }); y += 54 }
  const ch = Math.min(260, need(c, 'body', s.challenge, w, 31)); tx(c, 'body', s.challenge, c.M, y, w, ch, 31, { min: 16, animate: false }); y += ch + 36
  const needs = s.approach.map((b) => need(c, 'body', b, w - 50, 29) + 26), k = Math.min(1.25, (c.H - 64 - y) / sum(needs))
  s.approach.forEach((b, i) => { const h = needs[i]! * k; shape(c, mix(c.bodyBg, ink(c), 0.18), c.M, y, w, 2, { decorative: true }); lamp(c, c.M + 9, y + 32, 8, lit(c, 0.7)); tx(c, 'body', b, c.M + 50, y + 13, w - 50, h - 16, 29, { color: soft(c), min: 16, animate: false }); y += h })
  const x = bx + 60, W = c.W - c.M - x, vs = oneLine(s.headline.value, W * 1.25, 230)
  tx(c, 'metric', s.headline.value, x, c.M - 10, W, vs * 1.15, vs, { color: on, on: f, valign: 'middle', lineHeight: 1, min: 48, tracking: -7 })
  const lh = Math.min(130, need(c, 'heading', s.headline.label, W, 40)), ly = c.M - 10 + vs * 1.15 + 10
  tx(c, 'heading', s.headline.label, x, ly, W, lh, 40, { color: on, on: f, min: 21, animate: false })
  let ry = ly + lh + 50
  const rn = s.results.map((b) => need(c, 'body', b, W, 31) + 34), rk = Math.min(1.3, (c.H - 60 - ry) / sum(rn))
  s.results.forEach((b, i) => { const h = rn[i]! * rk; shape(c, on, x, ry, W, 2, { decorative: true }); tx(c, 'body', b, x, ry + 14, W, h - 18, 31, { color: on, on: f, min: 16, animate: false }); ry += h })
}
/** Their words in full light, the picture cut along the beam. */
function quote(c: Ctx, s: C<'quote'>) {
  const f = light(c), on = onBg(c, f), pw = c.photo ? Math.round(c.W * 0.42) : 0
  shape(c, f, 0, 0, c.W, c.H, { decorative: true, z: -1 }); const night = c.bodyBg; c.bodyBg = f
  if (pw) { pictureOr(c, 0, 0, pw, c.H, { radius: 0.1 }, () => {}); slant(c, 'right', pw - 30, -130, f, night) }
  const sp = s.attribution ? speaker(s.attribution) : undefined, x = pw ? pw + 90 : c.M + 60, w = c.W - c.M - x
  stack(c, [{ t: s.quote, role: 'title', size: 88, o: { color: on, on: f, lineHeight: 1.12, min: 32, tracking: -2 } }, { t: sp?.name, role: 'heading', size: 36, gap: 56, o: { color: on, on: f, min: 20 } }, { t: sp?.rest || undefined, size: 27, gap: 4, o: { color: on, on: f, min: 16 } }], x, 90, w, c.H - 180, 'middle')
}
/** The plan as one beam cut into phases: it starts at the lamp and lights more ground with each. */
function widening(c: Ctx, s: C<'roadmap'>) {
  const y0 = head(c, s.title, { beam: false }) + 20, n = s.phases.length, x0 = c.M, X = c.W - x0, gap = 14, H0 = 74, H1 = 250, cy = y0 + H1 / 2, cw = X / n
  const half = (x: number) => (H0 + ((H1 - H0) * (x - x0)) / X) / 2
  lamp(c, c.M - 40, cy, 20)
  const hs = n > 3 ? 34 : 42, colW = (a: number) => Math.min(cw - 56, c.W - c.M - a), hh = Math.min(150, Math.max(...s.phases.map((q, i) => need(c, 'heading', q.heading, colW(x0 + i * cw), hs))))
  s.phases.forEach((q, i) => {
    const a = x0 + i * cw, b = a + cw - (i < n - 1 ? gap : 0), f = lit(c, i === 0 ? 1 : 0.3 - (0.14 * (i - 1)) / Math.max(1, n - 2)), on = onBg(c, f), w = colW(a)
    poly(c, [[a, cy - half(a)], [b, cy - half(b)], [b, cy + half(b)], [a, cy + half(a)]], f, { animate: 'card' })
    tx(c, 'heading', q.label, a + 26, cy - 34, w - 30, 68, 36, { color: on, on: f, valign: 'middle', min: 18 })
    const top = y0 + H1 + 34
    tx(c, 'heading', q.heading, a, top, w, hh, hs, { min: 21, lineHeight: 1.1 })
    stack(c, q.bullets.map((t) => ({ t, size: 31, gap: 18, o: { color: soft(c), min: 16 } })), a, top + hh + 18, w, c.H - 60 - top - hh - 18)
  })
}

export const SET: R5Set = {
  variants: {
    'big-number': { 'lbm-pool': { draw: bigNumber, own: true, fits: wide } },
    'title-body': { 'lbm-rows': { draw: rows, fits: wide } },
    metrics: { 'lbm-lamps': { draw: lamps, fits: wide } },
    chart: { 'lbm-signal': { draw: chart, fits: wide } },
    table: { 'lbm-ledger': { draw: table, fits: wide } },
    comparison: { 'lbm-edge': { draw: edge, fits: wide } },
    'split-image-text': { 'lbm-cut': { draw: cut, fits: wide } },
    process: { 'lbm-opening': { draw: opening, fits: wide } },
    'case-study': { 'lbm-focus': { draw: story, fits: wide } },
    quote: { 'lbm-day': { draw: quote, own: true, fits: wide } },
    roadmap: { 'lbm-widening': { draw: widening, fits: wide } },
  },
  covers: { 'lbm-cover': { draw: cover, fits: wide } },
}
