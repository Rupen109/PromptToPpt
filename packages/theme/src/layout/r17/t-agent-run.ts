import { clamp, deepen, initialsOf, inner, isPie, focusFigure, labelled, mix, nativeChart, nativeTable, need, onBg, oneLine, pal, parts, pictureOr, reading, shape, shares, solid, speaker, stack, sum, tx, wide, type C, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 17, Pitch & Investors: AGENT RUN (dark)  agr-*  an AI company's pitch drawn as the trace of an agent at work.
 *  · the signature: SPANS. An agent's run is a waterfall of bars, each starting where the last one handed over; here the bars carry the story: steps, market, architecture and roadmap are
 *    all spans on one thread that runs down the left edge of every slide. Peach is always the span that matters.
 *  · a saturated cobalt ground, white type set large in a geometric grotesque, one white sheet per deck part for contrast. No glow, no gradient, no robot.
 * Every word is the slide's own content; decorations carry no words. All need a wide canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
const bg = (c: Ctx) => c.bodyBg
const peach = (c: Ctx) => solid(pal(c).accent)
const soft = (c: Ctx) => deepen(mix(ink(c), bg(c), 0.2), 5, bg(c))
/** spans that are not the point: a paler wash of the ground (t up = stronger) */
const span = (c: Ctx, t = 0.25) => mix(bg(c), ink(c), t)
const deep = (c: Ctx) => mix(bg(c), '#000000', 0.28)
const R = 8

/** the thread down the left edge, a knot where the slide starts, and the mark at the top right: four staggered spans, one lit */
function thread(c: Ctx, lit: number) {
  shape(c, span(c, 0.3), 46, 0, 3, c.H, { decorative: true })
  shape(c, peach(c), 36, c.M + 16, 23, 23, { shape: 'ellipse', decorative: true })
  const x = c.W - c.M - 150, w = [54, 66, 46, 58], off = [0, 34, 76, 92]
  for (let i = 0; i < 4; i++) shape(c, i === lit % 4 ? peach(c) : span(c, 0.35), x + off[i]!, c.M - 12 + i * 15, w[i]!, 8, { radius: 4, decorative: true })
}
function head(c: Ctx, title: string, o: { w?: number; size?: number; lit?: number } = {}): number {
  thread(c, o.lit ?? 0)
  const w = o.w ?? inner(c) * 0.82, size = o.size ?? 64
  const h = Math.min(size * 2.35, need(c, 'title', title, w, size))
  tx(c, 'title', title, c.M, c.M - 14, w, h, size, { lineHeight: 1.06, min: 38, tracking: -1.5 })
  return c.M - 14 + h
}
/** a right-angled hand-over from the end of one span down to the next */
function handover(c: Ctx, x: number, y0: number, y1: number, color?: string) {
  if (y1 - y0 > 2) shape(c, color ?? span(c, 0.45), x - 1.5, y0, 3, y1 - y0, { decorative: true })
}

// ═══════ covers ═══════
/** a run drawn across the slide: spans that start where the last one handed over */
function waterfall(c: Ctx, x: number, y: number, w: number, h: number, hot = 6) {
  const S: [number, number][] = [[0, 0.2], [0.14, 0.16], [0.22, 0.24], [0.38, 0.12], [0.44, 0.3], [0.62, 0.1], [0.66, 0.34]]
  const rh = h / S.length, th = Math.min(34, rh * 0.62)
  S.forEach(([a, l], i) => {
    const bx = x + a * w, by = y + i * rh
    if (i) handover(c, bx + 6, by - rh + th, by + 2)
    shape(c, i === hot ? peach(c) : i % 3 === 0 ? span(c, 0.62) : span(c, 0.3), bx, by, l * w, th, { radius: R, decorative: true })
  })
}
function coverTitle(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle)
  const [kicker, line, ...foot] = ps.length > 1 ? ps : [undefined, ps[0]]
  const pw = Math.round(c.W * 0.34), px = c.W - pw, ph = Math.round(c.H * 0.6)
  pictureOr(c, px, 0, pw, ph, { radius: 0.1 }, () => shape(c, deep(c), px, 0, pw, ph, { decorative: true }))
  shape(c, span(c, 0.3), 46, 0, 3, c.H, { decorative: true })
  shape(c, peach(c), 32, c.M + 2, 31, 31, { shape: 'ellipse', decorative: true })
  const w = px - c.M - 90
  if (kicker) tx(c, 'caption', kicker, c.M, c.M - 6, w, 46, 22, { color: pal(c).accent, weight: 600, valign: 'middle', min: 16, animate: false })
  const top = c.M + 66, wy = Math.round(c.H * 0.655)
  tx(c, 'title', s.title, c.M, top, w, wy - top - 40, 148, { lineHeight: 0.98, tracking: -4, min: 54, valign: 'top', weight: 700 })
  waterfall(c, c.M, wy, c.W - c.M - 60, c.H - wy - 70)
  // the words under the run: in the room the early spans leave at the lower left
  const bw = Math.round((c.W - c.M - 60) * 0.33)
  const y0 = wy + (c.H - wy - 70) * 0.5
  stack(c, [{ t: line, size: 25, o: { color: ink(c), min: 17, weight: 500, on: bg(c) } }, { t: foot.join('  ·  '), role: 'caption', size: 20, gap: 14, o: { color: soft(c), min: 15, on: bg(c) } }], c.M, y0, bw, c.H - 50 - y0, 'bottom')
}
function coverSection(c: Ctx, s: Cover) {
  const y = Math.round(c.H * 0.6)
  shape(c, span(c, 0.3), 46, 0, 3, c.H, { decorative: true })
  if (c.photo) pictureOr(c, Math.round(c.W * 0.7), 0, c.W - Math.round(c.W * 0.7), y - 40, { radius: 0.1 }, () => {})
  tx(c, 'title', s.title, c.M, c.M, c.W * (c.photo ? 0.56 : 0.8), y - c.M - 60, 118, { valign: 'bottom', lineHeight: 1, tracking: -3, min: 50, weight: 700 })
  shape(c, peach(c), c.M, y, Math.round(c.W * 0.42), 44, { radius: R, decorative: true })
  shape(c, span(c, 0.3), c.M + Math.round(c.W * 0.42), y + 64, Math.round(c.W * 0.3), 30, { radius: R, decorative: true })
  shape(c, span(c, 0.5), c.M + Math.round(c.W * 0.72), y + 114, c.W, 30, { radius: R, decorative: true })
  handover(c, c.M + Math.round(c.W * 0.42) + 6, y + 44, y + 66); handover(c, c.M + Math.round(c.W * 0.72) + 6, y + 94, y + 116)
  if (s.subtitle) tx(c, 'subtitle', s.subtitle, c.M, y + 90, c.W * 0.4, c.H - y - 90 - 80, 28, { color: soft(c), min: 19, animate: false, weight: 500 })
}
function coverClosing(c: Ctx, s: Cover) {
  shape(c, span(c, 0.3), 46, 0, 3, c.H, { decorative: true })
  const ps = parts(s.subtitle).slice(0, 4)
  const ph = Math.round(c.H * 0.5), pw = Math.round(c.W * 0.36)
  if (c.photo) pictureOr(c, c.W - pw, c.H - ph, pw, ph, { radius: 0.1 }, () => {})
  tx(c, 'title', s.title, c.M, c.M - 10, inner(c) * 0.86, c.H * 0.42, 156, { lineHeight: 0.98, tracking: -4, min: 56, weight: 700 })
  const y0 = Math.round(c.H * 0.56), rh = Math.min(92, (c.H - 70 - y0) / Math.max(1, ps.length))
  const w = (c.photo ? c.W - pw : c.W - c.M) - c.M - 80
  shape(c, peach(c), 32, y0 + 18, 31, 31, { shape: 'ellipse', decorative: true })
  ps.forEach((p, i) => {
    const m = labelled(p), y = y0 + i * rh, off = 0
    if (m) { tx(c, 'caption', m.label, c.M + off, y, 190, rh, 22, { color: pal(c).accent, weight: 600, valign: 'middle', min: 15, animate: false }); tx(c, 'body', m.value, c.M + off + 200, y, w - off - 200, rh, 30, { valign: 'middle', min: 17, animate: false }) }
    else tx(c, 'body', p, c.M + off, y, w - off, rh, 26, { valign: 'middle', min: 17, animate: false })
  })
}
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════ content ═══════
/** One point per span: the bars step to the right, each handing over to the next, its sentence beside it. */
function points(c: Ctx, s: C<'title-body'>) {
  const y0 = head(c, s.title) + 60, n = s.bullets.length, rh = Math.min(170, (c.bottom - y0) / n)
  const zone = Math.round(inner(c) * 0.36), bw = zone / (n * 0.62 + 0.38), step = bw * 0.62
  const x = c.M + zone + 60, w = c.W - c.M - x
  s.bullets.forEach((b, i) => {
    const y = y0 + i * rh, bx = c.M + i * step, th = Math.min(44, rh * 0.45)
    if (i) handover(c, bx + 6, y - rh / 2 + th / 2, y + rh / 2 - th / 2 + 4)
    shape(c, i === n - 1 ? peach(c) : span(c, 0.28 + 0.07 * i), bx, y + rh / 2 - th / 2, bw, th, { radius: R, animate: 'card' })
    tx(c, 'body', b, x, y + 6, w, rh - 12, n > 4 ? 24 : 28, { valign: 'middle', min: 17, animate: false })
  })
}
/** The old way as a scatter of broken spans over its points; the new way as one unbroken peach span on a white sheet. */
function comparison(c: Ctx, s: C<'comparison'>) {
  const y = head(c, s.title, { lit: 1 }) + 60, h = c.bottom + 30 - y, gap = 40, w = (inner(c) - gap) / 2
  const sheet = ink(c), dark = deepen(bg(c), 7, sheet)
  shape(c, deep(c), c.M, y, w, h, { radius: 14, animate: 'card' })
  shape(c, sheet, c.M + w + gap, y, w, h, { radius: 14, animate: 'card' })
  const frag = [0.11, 0.05, 0.16, 0.07, 0.09, 0.13, 0.05], iw = w - 100
  let fx = c.M + 50
  frag.forEach((f, i) => { shape(c, span(c, 0.45), fx, y + 48 + (i % 3) * 17, f * iw, 13, { radius: 6, decorative: true }); fx += f * iw + iw * 0.056 })
  shape(c, peach(c), c.M + w + gap + 50, y + 50, iw, 44, { radius: R, decorative: true })
  ;[s.left, s.right].forEach((side, i) => {
    const bx = c.M + i * (w + gap) + 50, on = i ? sheet : deep(c), col = i ? dark : ink(c)
    const hh = Math.min(110, need(c, 'heading', side.heading, iw, 42))
    tx(c, 'heading', side.heading, bx, y + 122, iw, hh, 42, { color: col, on, min: 24 })
    let by = y + 122 + hh + 22
    const needs = side.bullets.map((b) => need(c, 'body', b, iw - 40, 31) + 30), f = Math.min(1.25, (y + h - 36 - by) / sum(needs))
    side.bullets.forEach((b, j) => {
      const bh = needs[j]! * f
      shape(c, i ? dark : span(c, 0.55), bx, by + 25, i ? 22 : 10, 8, { radius: 4, decorative: true })
      tx(c, 'body', b, bx + 40, by, iw - 40, bh - 6, 31, { color: i ? dark : soft(c), on, min: 16, animate: false })
      by += bh
    })
  })
}
/** The run itself: each step a span lower and further right than the last, its words hanging under it; the last span is peach. */
function process(c: Ctx, s: C<'process'>) {
  const y0 = head(c, s.title, { lit: 2 }) + 64, n = s.steps.length, cw = inner(c) / n, th = 84
  const tw = cw - 34
  const words = Math.max(...s.steps.map((st) => need(c, 'heading', st.label, tw, 38) + need(c, 'body', st.detail, tw, 28) + 14))
  const drop = clamp((c.bottom - y0 - th - 30 - words) / Math.max(1, n - 1), 10, th + 40)
  s.steps.forEach((st, i) => {
    const x = c.M + i * cw, y = y0 + i * drop, last = i === n - 1
    if (i) handover(c, x + 8, y - drop + th * 0.5, y + 4, span(c, 0.45))
    shape(c, last ? peach(c) : span(c, 0.24 + i * 0.09), x, y, cw + (last ? 0 : 8), th, { radius: R, animate: 'card' })
    stack(c, [{ t: st.label, role: 'heading', size: 38, o: { min: 21, on: bg(c), color: last ? pal(c).accent : ink(c) } }, { t: st.detail, size: 28, gap: 12, o: { min: 16, color: soft(c), on: bg(c) } }], x + 4, y + th + 28, tw, c.bottom + 20 - (y + th + 28))
  })
}
/** The stack as nested spans: every layer a long bar with its name at the start and its parts set into it; the layers narrow towards the person's hands. */
function architecture(c: Ctx, s: C<'architecture'>) {
  const y0 = head(c, s.title, { lit: 3 }) + 56, n = s.layers.length
  const nh = s.note ? Math.min(90, need(c, 'body', s.note, inner(c), 22)) : 0
  const gap = 24, lh = Math.min(190, (c.bottom + 16 - y0 - (nh ? nh + 24 : 0) - gap * (n - 1)) / n)
  s.layers.forEach((l, i) => {
    const off = i * 60, x = c.M + off, w = inner(c) - off, y = y0 + i * (lh + gap)
    const hot = i === 0, fill = hot ? peach(c) : span(c, 0.08 + 0.05 * i), on = onBg(c, fill)
    if (i) handover(c, x + 10, y - gap, y + 6)
    shape(c, fill, x, y, w, lh, { radius: 12, animate: 'card' })
    const nw = 330
    tx(c, 'heading', l.name, x + 36, y + 12, nw - 50, lh - 24, 32, { valign: 'middle', color: on, on: fill, min: 20 })
    const k = l.items.length, cg = 16, cx = x + nw, cw = (w - nw - 30 - cg * (k - 1)) / k, ch = Math.min(lh - 40, 100)
    l.items.forEach((t, j) => {
      const cf = hot ? mix(fill, '#FFFFFF', 0.45) : mix(bg(c), '#000000', 0.2)
      shape(c, cf, cx + j * (cw + cg), y + (lh - ch) / 2, cw, ch, { radius: 8 })
      tx(c, 'body', t, cx + j * (cw + cg) + 12, y + (lh - ch) / 2, cw - 24, ch, 22, { align: 'center', valign: 'middle', color: onBg(c, cf), on: cf, min: 15, animate: false, weight: 500 })
    })
  })
  if (s.note) tx(c, 'body', s.note, c.M, c.bottom + 16 - nh, inner(c), nh, 22, { color: soft(c), min: 16, animate: false })
}
/** Figures without boxes: enormous, in a two by two field (or one row), each hung on its own piece of thread. */
function metrics(c: Ctx, s: C<'metrics'>) {
  const y0 = head(c, s.title, { lit: 1 }) + 66, n = s.metrics.length
  const cols = n === 4 ? 2 : n, rows = Math.ceil(n / cols), gx = 70, gy = 50
  const cw = (inner(c) - gx * (cols - 1)) / cols, rh = (c.bottom + 10 - y0 - gy * (rows - 1)) / rows
  s.metrics.forEach((m, i) => {
    const x = c.M + (i % cols) * (cw + gx), y = y0 + Math.floor(i / cols) * (rh + gy), hot = i === 0
    const col = hot ? pal(c).accent : ink(c)
    shape(c, hot ? peach(c) : span(c, 0.4), x, y, cw, 10, { radius: 5, decorative: true, animate: 'accent' })
    if (rows === 2) {
      const vw = Math.round(cw * 0.54), vs = oneLine(m.value, vw, 172)
      tx(c, 'metric', m.value, x, y + 26, vw, rh - 26, vs, { valign: 'top', color: col, min: 40, lineHeight: 1.05, tracking: -4, weight: 700 })
      stack(c, [{ t: m.label, role: 'heading', size: 34, o: { min: 20, weight: 600 } }, { t: m.detail, size: 27, gap: 10, o: { color: soft(c), min: 16 } }], x + vw + 20, y + 46, cw - vw - 20, rh - 50)
    } else {
      const vs = oneLine(m.value, cw, 190)
      tx(c, 'metric', m.value, x, y + 60, cw, vs * 1.2, vs, { color: col, min: 40, lineHeight: 1.05, tracking: -4, weight: 700, valign: 'top' })
      stack(c, [{ t: m.label, role: 'heading', size: 34, o: { min: 21, weight: 600 } }, { t: m.detail, size: 26, gap: 14, o: { color: soft(c), min: 17 } }], x, y + 80 + vs * 1.2, cw, rh - 80 - vs * 1.2)
    }
  })
}
/** The key figure in the title line, the chart across the whole slide on a darker field, the takeaway on a peach span at its foot. */
function chart(c: Ctx, s: C<'chart'>) {
  const kf = focusFigure(s).figure, kw = kf ? 440 : 0
  const y0 = Math.max(head(c, s.title, { w: inner(c) - kw - 200, lit: 2 }), c.M + 130) + 40
  if (kf) {
    const t = reading(s, kf.value), x = c.W - c.M - kw - 190
    tx(c, 'metric', t, x, c.M - 20, kw, 104, oneLine(t, kw, 92), { align: 'right', color: pal(c).accent, valign: 'middle', min: 34, lineHeight: 1, tracking: -2, weight: 700 })
    tx(c, 'caption', kf.label, x, c.M + 84, kw, 40, 20, { align: 'right', color: soft(c), min: 15, animate: false })
  }
  const th = clamp(need(c, 'body', s.takeaway, inner(c) - 90, 25) + 34, 84, 150), field = deep(c)
  const h = c.bottom + 30 - y0 - th
  shape(c, field, c.M, y0, inner(c), h, { radius: 14, animate: 'card' })
  const tones = [span(c, 0.55), span(c, 0.35), mix(pal(c).accent, bg(c), 0.45), span(c, 0.75), span(c, 0.22)]
  const v = s.series[0]?.values ?? [], big = v.indexOf(Math.max(...v))
  const colors = isPie(s) ? s.labels.map((_, i) => (i === big ? peach(c) : tones[i % 5]!)) : s.chartType === 'bar' && s.series.length === 1 ? [span(c, 0.5), peach(c)] : s.series.map((_, i) => (i ? tones[(i - 1) % 5]! : peach(c)))
  nativeChart(c, s, c.M + 40, y0 + 30, inner(c) - 80, h - 50, colors, focusFigure(s).mark)
  const f = peach(c)
  shape(c, f, c.M, y0 + h, inner(c), th, { radius: 14 })
  tx(c, 'body', s.takeaway, c.M + 45, y0 + h, inner(c) - 90, th, 25, { valign: 'middle', color: onBg(c, f), on: f, min: 16, weight: 500, animate: false })
}
/** The table on a white sheet: cobalt words, the first row of figures (you) on peach. */
function table(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title, { lit: 3 }) + 56, sheet = ink(c), word = deepen(mix(bg(c), '#000000', 0.45), 9, sheet)
  const line = mix(sheet, bg(c), 0.18)
  const t = nativeTable(c, s, c.M + 24, y0 + 24, inner(c) - 48, c.bottom + 10 - y0 - 48, { headerFill: mix(sheet, bg(c), 0.1), headerColor: word, rowFill: sheet, altRowFill: sheet, textColor: word, borderColor: line, max: 44, lift: 0, highlights: s.header.map((_, i) => ({ row: 0, column: i, fill: peach(c) })) })
  shape(c, sheet, c.M, y0, inner(c), t.h + 48, { radius: 14, z: -2 })
}
/** The market as spans that all start together and end earlier: each as long as its figure, its value set inside or beside it. */
function funnel(c: Ctx, s: C<'funnel'>) {
  const y0 = head(c, s.title) + 60, n = s.stages.length, rh = (c.bottom + 10 - y0) / n, sh = shares(s.stages.map((x) => x.value), 0.045)
  s.stages.forEach((st, i) => {
    const y = y0 + i * rh, last = i === n - 1, th = Math.min(96, rh * 0.42), w = inner(c) * sh[i]!
    const f = last ? peach(c) : span(c, 0.26 + 0.1 * i)
    shape(c, f, c.M, y, w, th, { radius: R, animate: 'card' })
    const vw = 420
    if (st.value) {
      const inside = w > vw + 60
      tx(c, 'metric', st.value, inside ? c.M + 28 : c.M + w + 28, y, vw, th, oneLine(st.value, vw, Math.min(62, th * 0.72)), { valign: 'middle', color: inside ? onBg(c, f) : last ? pal(c).accent : ink(c), on: inside ? f : bg(c), min: 26, lineHeight: 1, tracking: -1, weight: 700 })
    }
    const ty = y + th + 12, lw = Math.round(inner(c) * 0.3)
    tx(c, 'heading', st.label, c.M, ty, lw, rh - th - 26, 33, { min: 19, weight: 600, on: bg(c) })
    if (st.detail) tx(c, 'body', st.detail, c.M + lw + 30, ty, inner(c) - lw - 30, rh - th - 26, 28, { color: soft(c), min: 16, animate: false, on: bg(c) })
  })
}
/** The price list as columns of different height standing on one line: the featured plan is the peach one and the tallest. */
function pricing(c: Ctx, s: C<'pricing'>) {
  const y0 = head(c, s.title, { lit: 1 }) + 50, n = s.tiers.length, gap = 26, cw = (inner(c) - gap * (n - 1)) / n
  const nh = s.note ? Math.min(80, need(c, 'body', s.note, inner(c), 21)) : 0, foot = c.bottom + 20 - (nh ? nh + 22 : 0)
  s.tiers.forEach((t, i) => {
    const x = c.M + i * (cw + gap), hot = !!t.featured, y = y0 + (hot ? 0 : 46), h = foot - y
    const f = hot ? peach(c) : deep(c), on = hot ? onBg(c, f) : ink(c), p = 36, w = cw - 2 * p
    shape(c, f, x, y, cw, h, { radius: 14, animate: 'card' })
    tx(c, 'heading', t.name, x + p, y + 28, w, 50, 28, { color: on, on: f, min: 18, valign: 'middle', weight: 600 })
    const vs = oneLine(t.price, w, 84)
    tx(c, 'metric', t.price, x + p, y + 84, w, 96, vs, { color: on, on: f, min: 30, valign: 'middle', lineHeight: 1, tracking: -2, weight: 700 })
    if (t.period) tx(c, 'caption', t.period, x + p, y + 182, w, 36, 20, { color: on, on: f, min: 15, animate: false })
    let fy = y + 246
    const needs = t.features.map((q) => need(c, 'body', q, w - 40, 27) + 20), k = Math.min(1.2, (y + h - 24 - fy) / sum(needs))
    t.features.forEach((q, j) => {
      const bh = needs[j]! * k
      shape(c, hot ? on : span(c, 0.55), x + p, fy + 20, 20, 7, { radius: 3, decorative: true })
      tx(c, 'body', q, x + p + 38, fy, w - 38, bh - 4, 27, { color: on, on: f, min: 15, animate: false })
      fy += bh
    })
  })
  if (s.note) tx(c, 'body', s.note, c.M, c.bottom + 20 - nh, inner(c), nh, 21, { color: soft(c), min: 15, animate: false })
}
/** The plan as a schedule of spans: one bar per phase, each starting where the last ends and a little lower, its work listed beneath. */
function roadmap(c: Ctx, s: C<'roadmap'>) {
  const y0 = head(c, s.title, { lit: 3 }) + 60, n = s.phases.length, cw = inner(c) / n, th = 100, drop = clamp((c.bottom - y0 - 520) / Math.max(1, n - 1), 20, 110)
  s.phases.forEach((p, i) => {
    const x = c.M + i * cw, y = y0 + i * drop, f = i === 0 ? peach(c) : span(c, 0.4 - i * 0.05), on = onBg(c, f)
    if (i) handover(c, x + 8, y - drop + th * 0.6, y + 6)
    shape(c, f, x, y, cw + (i === n - 1 ? 0 : 10), th, { radius: R, animate: 'card' })
    tx(c, 'caption', p.label, x + 24, y, cw - 40, th, 28, { color: on, on: f, weight: 700, valign: 'middle', min: 16, animate: false })
    const w = cw - 44
    stack(c, [{ t: p.heading, role: 'heading', size: 40, o: { min: 20, on: bg(c), color: i ? ink(c) : pal(c).accent } }, ...p.bullets.map((b, j) => ({ t: b, size: 29, gap: j ? 14 : 22, o: { color: soft(c), min: 16, on: bg(c) } }))], x + 6, y + th + 30, w, c.bottom + 20 - (y + th + 30))
  })
}
/** The team on one thread: large initials in rings strung on a line, the names and what each has done under them. */
function team(c: Ctx, s: C<'team'>) {
  const y0 = head(c, s.title, { lit: 2 }) + 80, n = s.people.length, two = n > 4
  const cols = two ? 3 : n, rows = Math.ceil(n / cols), cw = inner(c) / cols, rh = (c.bottom + 10 - y0) / rows, d = two ? 116 : 250
  for (let r = 0; r < rows; r++) shape(c, span(c, 0.35), 47, y0 + r * rh + d / 2 - 1.5, c.W, 3, { decorative: true })
  s.people.forEach((p, i) => {
    const x = c.M + (i % cols) * cw, y = y0 + Math.floor(i / cols) * rh, f = i === 0 ? peach(c) : mix(bg(c), ink(c), 0.9 - 0.14 * (i % 4)), w = cw - 44
    shape(c, f, x, y, d, d, { shape: 'ellipse', animate: 'card' })
    tx(c, 'heading', initialsOf(p.name), x, y, d, d, Math.round(d * 0.32), { align: 'center', valign: 'middle', color: onBg(c, f), on: f, min: 20, weight: 700, animate: false })
    if (two) {
      stack(c, [{ t: p.name, role: 'heading', size: 27, o: { min: 19, on: bg(c) } }, { t: p.role, role: 'caption', size: 20, gap: 4, o: { color: pal(c).accent, min: 15, on: bg(c) } }], x, y + d + 16, w, 96)
      if (p.bio) tx(c, 'body', p.bio, x, y + d + 118, w, rh - d - 130, 20, { color: soft(c), min: 15, animate: false })
    } else stack(c, [{ t: p.name, role: 'heading', size: 42, o: { min: 22, on: bg(c) } }, { t: p.role, role: 'caption', size: 25, gap: 6, o: { color: pal(c).accent, min: 16, weight: 600, on: bg(c) } }, { t: p.bio, size: 29, gap: 18, o: { color: soft(c), min: 16, on: bg(c) } }], x, y + d + 36, w, rh - d - 36)
  })
}
/** The customer's words large across the slide, a peach span under the first line of the speaker, the picture tall at the right edge. */
function quote(c: Ctx, s: C<'quote'>) {
  if (c.bodyBg !== pal(c).background) { shape(c, pal(c).background, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = pal(c).background }
  thread(c, 0)
  const pw = c.photo ? Math.round(c.W * 0.33) : 0
  if (pw) pictureOr(c, c.W - pw, 0, pw, c.H, { radius: 0.1 }, () => {})
  const w = c.W - pw - c.M - (pw ? 90 : c.M + 160), sp = s.attribution ? speaker(s.attribution) : undefined
  shape(c, peach(c), c.M, c.M + 8, 150, 34, { radius: R, decorative: true })
  shape(c, span(c, 0.35), c.M + 150, c.M + 54, 100, 22, { radius: 6, decorative: true })
  handover(c, c.M + 154, c.M + 40, c.M + 58)
  const fh = sp ? 130 : 0, top = c.M + 120
  tx(c, 'title', s.quote, c.M, top, w, c.bottom + 20 - fh - top - 20, 68, { lineHeight: 1.14, min: 30, valign: 'middle', weight: 500, uppercase: false, tracking: -1 })
  if (sp) stack(c, [{ t: sp.name, role: 'heading', size: 30, o: { color: pal(c).accent, min: 20 } }, { t: sp.rest || undefined, size: 22, gap: 4, o: { color: soft(c), min: 16 } }], c.M, c.bottom + 20 - fh + 16, w, fh - 16)
}
/** The ask: the figure as wide as the slide allows on a peach span that runs off the right edge; where the money goes as spans under it. */
function bigNumber(c: Ctx, s: C<'big-number'>) {
  const f = peach(c), n = s.context.length
  const y0 = s.title ? head(c, s.title, { w: inner(c) * 0.5 }) + 44 : (thread(c, 0), c.M + 40)
  const pw = c.photo ? Math.round(c.W * 0.34) : 0
  const bandH = clamp(c.bottom - y0 - (n ? 300 : 60), 220, 400), on = onBg(c, f)
  if (pw) pictureOr(c, c.W - pw, 0, pw, y0 + bandH, { radius: 0.1 }, () => {})
  const bw = c.W - pw - c.M
  shape(c, f, c.M, y0, bw, bandH, { radius: pw ? 0 : R, animate: 'card' })
  const vw = bw - 80, lh = Math.min(96, need(c, 'heading', s.label, vw, 30))
  tx(c, 'metric', s.value, c.M + 40, y0 + 14, vw, bandH - lh - 34, oneLine(s.value, vw, Math.round((bandH - lh - 34) * 0.92)), { color: on, on: f, lineHeight: 1, valign: 'middle', min: 60, tracking: -6, weight: 700 })
  tx(c, 'heading', s.label, c.M + 40, y0 + bandH - lh - 20, vw, lh, 30, { color: on, on: f, min: 19, animate: false, weight: 600 })
  if (!n) return
  const y1 = y0 + bandH + 50, cw = inner(c) / n
  s.context.forEach((t, i) => {
    const x = c.M + i * cw, y = y1 + i * 22
    shape(c, span(c, 0.5 - i * 0.1), x, y, cw + (i === n - 1 ? 0 : 8), 26, { radius: 7, decorative: true })
    if (i) handover(c, x + 6, y - 6, y + 4)
    tx(c, 'body', t, x + 4, y + 46, cw - 44, c.bottom + 30 - y - 46, 32, { min: 17, animate: false, on: bg(c) })
  })
}

export const SET: R5Set = {
  variants: {
    'title-body': { 'agr-spans': { draw: points, fits: wide } },
    comparison: { 'agr-broken': { draw: comparison, fits: wide } },
    process: { 'agr-run': { draw: process, fits: wide } },
    architecture: { 'agr-stack': { draw: architecture, fits: wide } },
    metrics: { 'agr-figures': { draw: metrics, fits: wide } },
    chart: { 'agr-field': { draw: chart, fits: wide } },
    table: { 'agr-sheet': { draw: table, fits: wide } },
    funnel: { 'agr-market': { draw: funnel, fits: wide } },
    pricing: { 'agr-plans': { draw: pricing, fits: wide } },
    roadmap: { 'agr-schedule': { draw: roadmap, fits: wide } },
    team: { 'agr-thread': { draw: team, fits: wide } },
    quote: { 'agr-voice': { draw: quote, own: true, fits: wide } },
    'big-number': { 'agr-ask': { draw: bigNumber, own: true, fits: wide } },
  },
  covers: { 'agr-cover': { draw: cover, fits: wide } },
}
