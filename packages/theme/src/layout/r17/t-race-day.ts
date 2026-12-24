import { clamp, deepen, inner, isPie, focusFigure, labelled, mix, n2, nativeChart, nativeTable, need, onBg, oneLine, pal, parts, pictureOr, poly, reading, sector, shape, solid, speaker, splitPicture, stack, sum, tx, wide, type C, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 17, Sales & Proposals: RACE DAY (light, free)  rcd-*  a sponsorship proposal set on a running track.
 *  · the signature: the TRACK. Red lanes with white lines bend round the pictures and the corner of every slide; reasons stand in lanes with their numbers painted at the start line,
 *    figures are runners' BIBS with a coloured band and four pin holes, packages are the steps of a podium, dates run down the home straight to a chequered line.
 *  · condensed capitals, track red and marshal yellow on white, plenty of air. Works for any event, team, club or festival that is looking for a sponsor.
 * Lane numbers count the slide's own items; no other word is drawn. All need a wide canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
const red = (c: Ctx) => solid(pal(c).primary)
const yellow = (c: Ctx) => solid(pal(c).accent)
const quiet = (c: Ctx) => deepen(mix(ink(c), c.bodyBg, 0.3), 4.9, mix(c.bodyBg, pal(c).primary, 0.07))
const paper = (c: Ctx) => mix(c.bodyBg, pal(c).primary, 0.07)
const lineOn = (c: Ctx) => onBg(c, red(c))

/** the bend of the track round a point: red lanes, white lines between them, whatever is inside left free */
function bend(c: Ctx, cx: number, cy: number, r0: number, lanes: number, lw: number) {
  const R = r0 + lanes * lw
  shape(c, red(c), cx - R, cy - R, 2 * R, 2 * R, { shape: 'ellipse', decorative: true })
  for (let i = lanes; i >= 1; i--) { const r = r0 + i * lw - 5; shape(c, 'none', cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: lineOn(c), strokeWidth: 4, decorative: true }) }
  shape(c, c.bodyBg, cx - r0, cy - r0, 2 * r0, 2 * r0, { shape: 'ellipse', decorative: true })
}
/** a chequered line, `cols` squares across and `rows` down */
function chequer(c: Ctx, x: number, y: number, cols: number, rows: number, u: number, bg?: string) {
  shape(c, bg ?? '#FFFFFF', x, y, cols * u, rows * u, { decorative: true })
  for (let r = 0; r < rows; r++) for (let k = r % 2; k < cols; k += 2) shape(c, ink(c), x + k * u, y + r * u, u, u, { decorative: true })
}
/** a runner's bib: a card with a coloured band and a pin hole in each corner */
function bib(c: Ctx, x: number, y: number, w: number, h: number, band: string, bandH = 62) {
  shape(c, mix(c.bodyBg, ink(c), 0.16), x + 8, y + 10, w, h, { radius: 14, decorative: true })
  shape(c, '#FFFFFF', x, y, w, h, { radius: 14, stroke: mix('#FFFFFF', ink(c), 0.22), strokeWidth: 2, animate: 'card' })
  shape(c, band, x, y, w, bandH, { radius: 14 }); shape(c, band, x, y + bandH / 2, w, bandH / 2)
  const hole = mix(c.bodyBg, ink(c), 0.55)
  for (const [px, py] of [[22, 22], [w - 40, 22], [22, h - 40], [w - 40, h - 40]] as const) shape(c, hole, x + px, y + py, 18, 18, { shape: 'ellipse', decorative: true })
}
/** the title in capitals; the corner of the track at the top right. Returns the y under it. */
function head(c: Ctx, title: string, o: { x?: number; w?: number; size?: number; corner?: boolean; color?: string; on?: string } = {}): number {
  if (o.corner !== false) {
    const R = 168
    sector(c, c.W, 0, 0, R, 90, 180, red(c), { decorative: true })
    for (const r of [R - 10, R - 46, R - 82]) sector(c, c.W, 0, r - 4, r, 90, 180, lineOn(c), { decorative: true })
    sector(c, c.W, 0, 0, R - 112, 90, 180, yellow(c), { decorative: true })
  }
  const x = o.x ?? c.M, w = o.w ?? inner(c) * 0.86, size = o.size ?? 72
  const h = Math.min(size * 2.3, need(c, 'title', title, w, size))
  tx(c, 'title', title, x, c.M - 22, w, h, size, { lineHeight: 1.06, min: 40, tracking: 0, ...(o.color ? { color: o.color } : {}), ...(o.on ? { on: o.on } : {}) })
  return c.M - 22 + h
}

// ═══════ covers ═══════
function coverTitle(c: Ctx, s: Cover) {
  const cx = Math.round(c.W * 0.765), cy = Math.round(c.H * 0.52), r0 = 400
  bend(c, cx, cy, r0, 5, 44)
  if (c.photo) pictureOr(c, cx - r0 + 14, cy - r0 + 14, 2 * r0 - 28, 2 * r0 - 28, { clip: 'circle' }, () => {})
  else shape(c, yellow(c), cx - r0 + 14, cy - r0 + 14, 2 * r0 - 28, 2 * r0 - 28, { shape: 'ellipse', decorative: true })
  chequer(c, cx - r0 - 5 * 44, cy + 30, 10, 2, 22)
  const ps = parts(s.subtitle), [kicker, line, ...foot] = ps.length > 1 ? ps : [undefined, ps[0]]
  const x = c.M, w = cx - r0 - 5 * 44 - c.M - 50
  let y = c.M
  if (kicker) {
    const kw = Math.min(w, kicker.length * 14 + 80)
    shape(c, yellow(c), x, y, kw, 58, { radius: 6 })
    tx(c, 'caption', kicker, x + 24, y, kw - 48, 58, 22, { on: yellow(c), color: onBg(c, yellow(c)), weight: 700, valign: 'middle', min: 14, animate: false })
    y += 94
  }
  const ft = foot.join('  ·  '), fh = ft ? need(c, 'caption', ft, w, 21) : 0, lh = line ? Math.min(230, need(c, 'body', line, w, 27)) : 0
  const room = c.H - 90 - fh - lh - 70 - y
  const th = Math.min(room, need(c, 'title', s.title, w, 128))
  tx(c, 'title', s.title, x, y, w, th, 128, { lineHeight: 1.02, min: 50 })
  if (line) tx(c, 'body', line, x, y + th + 30, w, lh, 27, { color: quiet(c), min: 18, animate: false })
  if (ft) tx(c, 'caption', ft, x, c.H - 80 - fh, w, fh, 21, { weight: 700, min: 15, animate: false })
}
/** Section: the start line from above: the whole slide is track, the name between two lanes */
function coverSection(c: Ctx, s: Cover) {
  const f = red(c), on = lineOn(c)
  shape(c, f, 0, 0, c.W, c.H, { decorative: true })
  const n = 5, lh = c.H / n
  for (let i = 1; i < n; i++) if (i !== 2) shape(c, on, 0, i * lh - 3, c.W, 6, { decorative: true, opacity: i === 1 || i === 4 ? 1 : 1 })
  const pw = c.photo ? Math.round(c.W * 0.32) : 0
  chequer(c, c.W - pw - 90, 0, 2, Math.ceil(c.H / 45), 45)
  if (pw) pictureOr(c, c.W - pw, 0, pw, c.H, { radius: 0.1 }, () => {})
  const w = c.W - pw - 90 - c.M - 60
  tx(c, 'title', s.title, c.M, lh + 24, w, 2 * lh - 48, 130, { color: on, on: f, valign: 'middle', lineHeight: 1.04, min: 48 })
  if (s.subtitle) tx(c, 'subtitle', s.subtitle, c.M, 3 * lh + 20, w, lh - 40, 28, { color: on, on: f, valign: 'middle', min: 18, animate: false })
}
function coverClosing(c: Ctx, s: Cover) {
  const cx = Math.round(c.W * 0.2), cy = Math.round(c.H * 0.5), r0 = 380
  bend(c, cx, cy, r0, 5, 44)
  if (c.photo) pictureOr(c, cx - r0 + 14, cy - r0 + 14, 2 * r0 - 28, 2 * r0 - 28, { clip: 'circle' }, () => {})
  else shape(c, yellow(c), cx - r0 + 14, cy - r0 + 14, 2 * r0 - 28, 2 * r0 - 28, { shape: 'ellipse', decorative: true })
  chequer(c, cx + r0, cy + 60, 10, 2, 22)
  const x = cx + r0 + 5 * 44 + 80, w = c.W - c.M - x, ps = parts(s.subtitle).slice(0, 4), rh = 88
  const y0 = c.H - 84 - ps.length * rh
  tx(c, 'title', s.title, x, c.M, w, y0 - c.M - 40, 136, { lineHeight: 1.02, min: 50, valign: 'middle' })
  ps.forEach((p, i) => {
    const y = y0 + i * rh, m = labelled(p)
    shape(c, i ? mix(c.bodyBg, ink(c), 0.2) : red(c), x, y, w, i ? 2 : 8, { decorative: true })
    if (m) { tx(c, 'caption', m.label, x, y + 10, 180, rh - 12, 20, { color: red(c), weight: 700, valign: 'middle', min: 15, animate: false }); tx(c, 'body', m.value, x + 190, y + 10, w - 190, rh - 12, 25, { valign: 'middle', min: 16, animate: false }) }
    else tx(c, 'body', p, x, y + 10, w, rh - 12, 25, { valign: 'middle', min: 16, animate: false })
  })
}
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════ content ═══════
/** Points as lanes running across the slide: the number painted at the start, a white line between lanes. */
function lanes(c: Ctx, s: C<'title-body'>) {
  const y0 = head(c, s.title) + 50, n = s.bullets.length, h = Math.min(c.H - 60 - y0, n * 190), lh = h / n, f = red(c), on = lineOn(c)
  shape(c, f, c.M, y0, c.W - c.M, h, { decorative: false })
  s.bullets.forEach((b, i) => {
    const y = y0 + i * lh
    if (i) shape(c, on, c.M, y - 2, c.W - c.M, 5, { decorative: true })
    tx(c, 'metric', String(i + 1), c.M + 30, y + 6, 110, lh - 12, Math.min(110, lh * 0.72), { color: on, on: f, align: 'center', valign: 'middle', min: 30, lineHeight: 1, animate: false })
    tx(c, 'body', b, c.M + 200, y + 8, inner(c) - 200, lh - 16, n > 4 ? 25 : 30, { color: on, on: f, valign: 'middle', min: 17, animate: false, weight: 500 })
  })
  shape(c, on, c.M + 160, y0, 6, h, { decorative: true })
}
/** The picture in the inside of the bend; the points under a short start line, each beside a small flag. */
function split(c: Ctx, s: C<'split-image-text'>) {
  const r0 = 430, cx = c.W - 436, cy = c.H - 436
  bend(c, cx, cy, r0, 4, 46)
  splitPicture(c, s, cx - r0 + 14, cy - r0 + 14, 2 * r0 - 28, 2 * r0 - 28, { clip: 'circle' })
  const w = cx - r0 - 4 * 46 - c.M - 40
  const y0 = head(c, s.title, { w: Math.max(w + 60, 800), corner: false, size: 70 }) + 44
  const needs = s.bullets.map((b) => need(c, 'body', b, w - 70, 27) + 30), f = Math.min(1.25, (c.H - 80 - y0) / sum(needs))
  let y = y0
  s.bullets.forEach((b, i) => {
    const h = needs[i]! * f, fy = y + h / 2 - 22
    shape(c, ink(c), c.M + 4, fy, 5, 46, { decorative: true })
    poly(c, [[c.M + 9, fy], [c.M + 44, fy + 13], [c.M + 9, fy + 26]], i === 0 ? red(c) : yellow(c), { decorative: true })
    tx(c, 'body', b, c.M + 70, y + 4, w - 70, h - 8, 27, { valign: 'middle', min: 16, animate: false, weight: i === 0 ? 700 : 400, on: c.bodyBg })
    y += h
  })
}
/** Every figure pinned on its own bib. */
function bibs(c: Ctx, s: C<'metrics'>) {
  const y0 = head(c, s.title) + 60, n = s.metrics.length, gap = 34, cw = (inner(c) - gap * (n - 1)) / n, p = 40, w = cw - 2 * p
  const vs = Math.min(...s.metrics.map((m) => oneLine(m.value, w * 1.45, 180)))
  const lh = Math.max(...s.metrics.map((m) => need(c, 'heading', m.label, w, 38)))
  const dh = Math.max(0, ...s.metrics.map((m) => (m.detail ? need(c, 'body', m.detail, w, 28) : 0)))
  const h = Math.min(c.H - 90 - y0, Math.max(600, 62 + 30 + vs * 1.15 + 20 + lh + 14 + dh + 70)), y = y0 + (c.H - 90 - y0 - h) * 0.35
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (cw + gap)
    bib(c, x, y, cw, h, i === 0 ? yellow(c) : red(c))
    tx(c, 'metric', m.value, x + p, y + 86, w, vs * 1.2, vs, { align: 'center', valign: 'middle', min: 36, lineHeight: 1, on: '#FFFFFF', color: ink(c) })
    stack(c, [{ t: m.label, role: 'heading', size: 38, o: { align: 'center', min: 20, on: '#FFFFFF', color: red(c) } }, { t: m.detail, size: 28, gap: 14, o: { align: 'center', min: 16, on: '#FFFFFF', color: quiet(c) } }], x + p, y + 110 + vs * 1.2, w, h - 110 - vs * 1.2 - 54)
  })
}
/** The reasons stand on the start line: the whole slide is track, one lane each, its number painted large at the foot. */
function startLine(c: Ctx, s: C<'pillars'>) {
  const f = red(c), on = lineOn(c), n = s.pillars.length
  shape(c, f, 0, 0, c.W, c.H, { decorative: true })
  const tw = inner(c) * (s.intro ? 0.52 : 0.9)
  const y1 = head(c, s.title, { corner: false, color: on, on: f, w: tw })
  let y0 = y1
  if (s.intro) { const ih = Math.min(170, need(c, 'body', s.intro, inner(c) * 0.42, 24)); tx(c, 'body', s.intro, c.M + inner(c) * 0.58, c.M - 8, inner(c) * 0.42, ih, 24, { color: on, on: f, min: 16, animate: false }); y0 = Math.max(y1, c.M + ih) }
  const top = y0 + 50, cw = c.W / n
  shape(c, on, 0, top, c.W, 12, { decorative: true })
  s.pillars.forEach((p, i) => {
    const x = i * cw, px = i === 0 ? c.M : x + 50, w = x + cw - px - 50
    if (i) shape(c, on, x - 4, top, 8, c.H - top, { decorative: true })
    const nh = 250
    stack(c, [{ t: p.heading, role: 'heading', size: 42, o: { color: on, on: f, min: 24 } }, { t: p.detail, size: 29, gap: 18, o: { color: on, on: f, min: 17 } }], px, top + 54, w, c.H - top - 54 - nh)
    tx(c, 'metric', String(i + 1), px, c.H - nh + 6, w, nh - 40, 230, { color: on, on: f, lineHeight: 0.95, valign: 'bottom', min: 90, animate: false })
  })
}
/** The chart over a strip of track; the key figure on a bib pinned beside it, the takeaway under it. */
function chart(c: Ctx, s: C<'chart'>) {
  const y0 = head(c, s.title) + 44, cw = Math.round(inner(c) * 0.62), by = c.H - 90
  const v = s.series[0]?.values ?? [], big = v.indexOf(Math.max(...v)), soft = mix(c.bodyBg, pal(c).primary, 0.42)
  const ramp = [yellow(c), soft, ink(c), mix(c.bodyBg, ink(c), 0.45), mix(c.bodyBg, pal(c).primary, 0.68), mix(c.bodyBg, ink(c), 0.25)]
  const colors = isPie(s) ? s.labels.map((_, i) => (i === big ? red(c) : ramp[(i > big ? i - 1 : i) % 6]!)) : s.chartType === 'bar' && s.series.length === 1 ? [soft, red(c)] : s.series.map((_, i) => (i ? ramp[(i - 1) % 6]! : red(c)))
  nativeChart(c, s, c.M, y0, cw, by - y0 - 40, colors, focusFigure(s).mark)
  shape(c, red(c), 0, by - 22, c.M + cw, 60, { decorative: true })
  for (const d of [-6, 14]) shape(c, lineOn(c), 0, by + d, c.M + cw, 4, { decorative: true })
  chequer(c, c.M + cw, by - 22, 2, 4, 15)
  const x = c.M + cw + 80, w = c.W - c.M - x, kf = focusFigure(s).figure
  let y = y0 + 10
  if (kf) {
    const t = reading(s, kf.value), vs = oneLine(t, (w - 80) * 1.3, 150), h = 62 + vs * 1.15 + 100
    bib(c, x, y, w, h, yellow(c))
    tx(c, 'metric', t, x + 40, y + 74, w - 80, vs * 1.15, vs, { align: 'center', valign: 'middle', lineHeight: 1, min: 40, on: '#FFFFFF', color: ink(c) })
    tx(c, 'caption', kf.label, x + 60, y + 78 + vs * 1.15, w - 120, 56, 22, { align: 'center', valign: 'middle', weight: 700, on: '#FFFFFF', color: red(c), min: 14, animate: false })
    y += h + 44
  }
  tx(c, 'body', s.takeaway, x, y, w, by + 38 - y, 28, { min: 17, animate: false })
}
/** The packages on a podium: the featured one on the highest step, the others lower; prices large on the step, what is included above. */
function podium(c: Ctx, s: C<'pricing'>) {
  const y0 = head(c, s.title) + 40, n = s.tiers.length, gap = 22, cw = (inner(c) - gap * (n - 1)) / n
  const nh = s.note ? Math.min(70, need(c, 'body', s.note, inner(c), 21)) : 0, foot = c.H - 64 - (nh ? nh + 20 : 0)
  s.tiers.forEach((t, i) => {
    const hot = !!t.featured, x = c.M + i * (cw + gap), y = y0 + (hot ? 0 : 54), f = hot ? red(c) : paper(c), on = hot ? lineOn(c) : ink(c), p = 34, w = cw - 2 * p, h = foot - y
    shape(c, f, x, y, cw, h, { radius: 6, animate: 'card' })
    shape(c, hot ? yellow(c) : red(c), x, y, cw, 14, { decorative: true })
    tx(c, 'heading', t.name, x + p, y + 38, w, 58, 34, { color: on, on: f, valign: 'middle', min: 20 })
    const vs = oneLine(t.price, w, 100)
    tx(c, 'metric', t.price, x + p, y + 100, w, 112, vs, { color: hot ? yellow(c) : red(c), on: f, valign: 'middle', lineHeight: 1, min: 32 })
    if (t.period) tx(c, 'caption', t.period, x + p, y + 214, w, 38, 21, { color: on, on: f, min: 15, animate: false })
    let fy = y + 276
    const needs = t.features.map((q) => need(c, 'body', q, w - 40, 26) + 20), k = Math.min(1.15, (y + h - 20 - fy) / sum(needs))
    t.features.forEach((q, j) => {
      const bh = needs[j]! * k
      poly(c, [[x + p, fy + 11], [x + p + 20, fy + 20], [x + p, fy + 29]], hot ? yellow(c) : red(c), { decorative: true })
      tx(c, 'body', q, x + p + 36, fy, w - 36, bh - 6, 26, { color: on, on: f, min: 15, animate: false })
      fy += bh
    })
  })
  if (s.note) tx(c, 'body', s.note, c.M, c.H - 60 - nh, inner(c), nh, 21, { color: quiet(c), min: 15, animate: false })
}
/** The table under a strip of track, its first column in bold capitals' red, thin lines between rows. */
function table(c: Ctx, s: C<'table'>) {
  const y0 = head(c, s.title) + 56, f = red(c)
  const t = nativeTable(c, s, c.M, y0 + 26, inner(c), c.H - 70 - y0 - 26, { headerFill: f, headerColor: onBg(c, f), altRowFill: paper(c), textColor: ink(c), borderColor: mix(c.bodyBg, ink(c), 0.16), max: 42, lift: 0 })
  shape(c, f, c.M, t.y - 26, inner(c), 27, { decorative: true })
  for (const d of [-22, -9]) shape(c, lineOn(c), c.M, t.y + d, inner(c), 4, { decorative: true })
}
/** One partner's race: the headline figure on a bib at the left, the story in three stretches of one lane beside it. */
function caseStudy(c: Ctx, s: C<'case-study'>) {
  const y0 = head(c, s.title) + 50, bw = Math.round(inner(c) * 0.33), h = c.H - 90 - y0
  bib(c, c.M, y0, bw, h, yellow(c), 78)
  if (s.client) tx(c, 'heading', s.client, c.M + 56, y0 + 4, bw - 112, 72, 28, { align: 'center', valign: 'middle', on: yellow(c), color: onBg(c, yellow(c)), min: 17, animate: false })
  const vs = oneLine(s.headline.value, bw - 80, 190), lh = need(c, 'heading', s.headline.label, bw - 90, 34)
  const vy = y0 + 78 + Math.max(20, (h - 78 - vs * 1.15 - lh - 60) / 2)
  tx(c, 'metric', s.headline.value, c.M + 40, vy, bw - 80, vs * 1.15, vs, { align: 'center', valign: 'middle', lineHeight: 1, on: '#FFFFFF', color: red(c), min: 40 })
  tx(c, 'heading', s.headline.label, c.M + 45, vy + vs * 1.15 + 14, bw - 90, Math.min(lh, y0 + h - 56 - vy - vs * 1.15 - 14), 34, { align: 'center', on: '#FFFFFF', color: ink(c), min: 18, animate: false })
  const x = c.M + bw + 70, w = c.W - c.M - x
  const chH = Math.min(h * 0.32, need(c, 'body', s.challenge, w, 28) + 10)
  tx(c, 'body', s.challenge, x, y0, w, chH, 28, { min: 17, animate: false, weight: 500 })
  const ly = y0 + chH + 26
  shape(c, red(c), x, ly, c.W - x, 46, { decorative: true }); shape(c, lineOn(c), x, ly + 21, c.W - x, 4, { decorative: true })
  chequer(c, x + w / 2 + 6, ly, 2, 2, 23)
  const col = (list: string[], bx: number, bw2: number, strongRow: boolean) => {
    const top = ly + 76, needs = list.map((b) => need(c, 'body', b, bw2 - 40, 26) + 22), f = Math.min(1.15, (y0 + h - top) / sum(needs))
    let y = top
    list.forEach((b, i) => {
      const bh = needs[i]! * f
      if (strongRow) poly(c, [[bx, y + 11], [bx + 20, y + 20], [bx, y + 29]], red(c), { decorative: true })
      else shape(c, mix(c.bodyBg, ink(c), 0.4), bx, y + 18, 18, 5, { decorative: true })
      tx(c, 'body', b, bx + 38, y, bw2 - 40, bh - 6, 26, { min: 15, animate: false, weight: strongRow ? 700 : 400, color: strongRow ? ink(c) : quiet(c) })
      y += bh
    })
  }
  col(s.approach, x, w / 2 - 34, false); col(s.results, x + w / 2 + 6, w / 2 - 6, true)
}
/** The words over a wide band of track, the picture round in its bend at the right. */
function quote(c: Ctx, s: C<'quote'>) {
  if (c.bodyBg !== pal(c).background) { shape(c, pal(c).background, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = pal(c).background }
  const sp = s.attribution ? speaker(s.attribution) : undefined, r0 = 330, cx = c.photo ? c.W - 380 : c.W + 200, cy = c.H / 2
  bend(c, cx, cy, r0, 3, 44)
  if (c.photo) pictureOr(c, cx - r0 + 14, cy - r0 + 14, 2 * r0 - 28, 2 * r0 - 28, { clip: 'circle' }, () => {})
  const w = cx - r0 - 3 * 44 - c.M - 80, fh = sp ? 140 : 0
  shape(c, yellow(c), c.M, c.M, 120, 26, { decorative: true }); chequer(c, c.M + 120, c.M, 4, 2, 13)
  tx(c, 'title', s.quote, c.M, c.M + 60, w, c.H - c.M - 60 - fh - 100, 84, { uppercase: false, lineHeight: 1.2, min: 32, valign: 'middle', weight: 500 })
  if (sp) stack(c, [{ t: sp.name, role: 'heading', size: 34, o: { color: red(c), min: 20 } }, { t: sp.rest || undefined, size: 23, gap: 4, o: { color: quiet(c), min: 16 } }], c.M, c.H - 90 - fh + 14, w, fh - 14)
}
/** The figure painted across a full-width track, white on red; the picture above the far lanes, what it means in lanes below. */
function bigNumber(c: Ctx, s: C<'big-number'>) {
  const pw = c.photo ? Math.round(c.W * 0.4) : 0
  const y0 = s.title ? head(c, s.title, { corner: !pw, w: inner(c) - pw - (pw ? 20 : 60), size: 64 }) + 34 : c.M
  const n = s.context.length, bh = clamp(c.H - y0 - (n ? 270 : 90), 260, 470), f = red(c), on = lineOn(c)
  if (pw) pictureOr(c, c.W - pw, 0, pw, y0 + bh, { radius: 0.1 }, () => {})
  const bw = c.W - pw
  shape(c, f, 0, y0, bw, bh, { animate: 'card' })
  for (const d of [18, bh - 24]) shape(c, on, 0, y0 + d, bw, 6, { decorative: true })
  if (pw) chequer(c, bw - 30, y0, 2, Math.floor(bh / 30), 30, '#FFFFFF')
  const w = bw - c.M - 90, lh = Math.min(120, need(c, 'heading', s.label, w, 34))
  const vh = bh - 80 - lh
  tx(c, 'metric', s.value, c.M, y0 + 32, w, vh, oneLine(s.value, w * 1.15, vh * 0.98), { color: on, on: f, lineHeight: 1, valign: 'middle', min: 60 })
  tx(c, 'heading', s.label, c.M, y0 + bh - lh - 40, w, lh, 34, { color: on, on: f, min: 19, animate: false })
  if (!n) return
  const cw = inner(c) / n, y1 = y0 + bh + 36
  s.context.forEach((t, i) => {
    const x = c.M + i * cw
    shape(c, i === 0 ? red(c) : mix(c.bodyBg, ink(c), 0.25), x, y1, 8, c.H - 70 - y1, { decorative: true })
    tx(c, 'body', t, x + 32, y1, cw - 64, c.H - 70 - y1, 28, { valign: 'middle', min: 16, animate: false })
  })
}
/** The steps as a lap: numbered lanes that start further forward each time (the staggered start), all ending at the chequered line. */
function lap(c: Ctx, s: C<'process'>) {
  const y0 = head(c, s.title) + 50, n = s.steps.length, lh = Math.min(170, (c.H - 80 - y0) / n), f = red(c), on = lineOn(c)
  const end = c.W - c.M - 60
  s.steps.forEach((st, i) => {
    const x = c.M + i * 74, y = y0 + i * lh, h = lh - 12
    shape(c, i === n - 1 ? f : mix(c.bodyBg, pal(c).primary, 0.1 + 0.035 * i), x, y, end - x, h, { animate: 'card' })
    const lf = i === n - 1 ? f : mix(c.bodyBg, pal(c).primary, 0.1 + 0.035 * i), word = i === n - 1 ? on : ink(c)
    shape(c, i === n - 1 ? yellow(c) : f, x, y, 96, h)
    tx(c, 'metric', n2(i).replace(/^0/, ''), x, y, 96, h, Math.min(72, h * 0.66), { align: 'center', valign: 'middle', color: i === n - 1 ? onBg(c, yellow(c)) : on, on: i === n - 1 ? yellow(c) : f, lineHeight: 1, min: 26, animate: false })
    const lw = 290
    tx(c, 'heading', st.label, x + 126, y + 6, lw, h - 12, 34, { valign: 'middle', color: word, on: lf, min: 19 })
    tx(c, 'body', st.detail, x + 126 + lw + 24, y + 6, end - x - 126 - lw - 50, h - 12, 26, { valign: 'middle', color: word, on: lf, min: 16, animate: false })
  })
  chequer(c, end, y0, 2, Math.floor((n * lh - 12) / 30), 30, '#FFFFFF')
}
/** The home straight: dates as markers along one strip of track that ends in a chequered line, the words above and below in turn. */
function straight(c: Ctx, s: C<'timeline'>) {
  const y0 = head(c, s.title) + 30, n = s.steps.length, by = c.H - 76
  const mid = Math.round((y0 + by) / 2), th = 96, f = red(c), on = lineOn(c)
  shape(c, f, 0, mid - th / 2, c.W, th, { decorative: true })
  for (const d of [-th / 2 + 8, -2, th / 2 - 12]) shape(c, on, 0, mid + d, c.W, 4, { decorative: true })
  chequer(c, c.W - 72, mid - th / 2, 3, 4, 24)
  const span = (inner(c) - 90) / n
  s.steps.forEach((st, i) => {
    const up = i % 2 === 0, last = i === n - 1, x = c.M + i * span, w = Math.min(span * 1.75, c.W - c.M - x), room = mid - th / 2 - 44 - y0
    shape(c, last ? yellow(c) : on, x, mid - 26, 52, 52, { shape: 'ellipse', stroke: ink(c), strokeWidth: 5, decorative: true })
    shape(c, ink(c), x + 24, up ? mid - th / 2 - 40 : mid + 26, 4, up ? th / 2 + 14 : th / 2 + 14, { decorative: true })
    const blocks = [{ t: st.label, role: 'heading' as const, size: 38, o: { color: red(c), min: 21, on: c.bodyBg } }, { t: st.detail, size: 27, gap: 8, o: { min: 16, on: c.bodyBg } }]
    if (up) stack(c, blocks, x, y0, w - 30, room, 'bottom')
    else stack(c, blocks, x, mid + th / 2 + 44, w - 30, by - (mid + th / 2 + 44))
  })
}

export const SET: R5Set = {
  variants: {
    'title-body': { 'rcd-lanes': { draw: lanes, fits: wide } },
    'split-image-text': { 'rcd-infield': { draw: split, fits: wide } },
    metrics: { 'rcd-bibs': { draw: bibs, fits: wide } },
    pillars: { 'rcd-start-line': { draw: startLine, own: true, fits: wide } },
    chart: { 'rcd-chart': { draw: chart, fits: wide } },
    pricing: { 'rcd-podium': { draw: podium, fits: wide } },
    table: { 'rcd-benefits': { draw: table, fits: wide } },
    'case-study': { 'rcd-partner': { draw: caseStudy, fits: wide } },
    quote: { 'rcd-voice': { draw: quote, own: true, fits: wide } },
    'big-number': { 'rcd-painted': { draw: bigNumber, own: true, fits: wide } },
    process: { 'rcd-lap': { draw: lap, fits: wide } },
    timeline: { 'rcd-straight': { draw: straight, fits: wide } },
  },
  covers: { 'rcd-cover': { draw: cover, fits: wide } },
}
