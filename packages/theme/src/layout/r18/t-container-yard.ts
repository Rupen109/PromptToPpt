import { chartInks, dot, figure, heading, ink, inkOf, inner, isPie, keyFigure, labelled, markCell, mix, nativeChart, nativeTable, onBg, oneLine, pal, para, parts, quietOn, reading, rows, shape, slidePicture, small, solid, splitPicture, stack, text, textNeed, titleText, wide, words, type Block, type C, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 18, Business & Strategy (dark, 2026-12-24): CONTAINER YARD  cyd-*  a supply chain strategy stacked out of shipping containers.
 *  · every block is a container: a flat steel colour, corrugation at one end, two locking rods; the words sit on the flat part. Containers stack (agenda), hang from a crane (cover,
 *    big number), ride a train (process), stand on shelves (network) and climb (roadmap).
 *  · condensed capitals like the lettering on a container's side; graphite ground, signal yellow, rust red, sea teal and primer cream.
 * Every word and figure comes from the slide's own content. All need a wide (16:9) canvas; elsewhere the slide type's default is used.
 */
/** yellow, rust, teal, cream: from the design's two colours and its ink */
const steel = (c: Ctx): string[] => [pal(c).primary, pal(c).accent, mix(pal(c).primary, '#0C9C97', 0.88), mix(ink(c), '#D8C9A6', 0.45)].map(solid)
const quiet = (c: Ctx) => quietOn(c, panel(c), 0.26)
const panel = (c: Ctx) => mix(c.bodyBg, ink(c), 0.08)
const rule = (c: Ctx) => mix(c.bodyBg, ink(c), 0.24)
const RIB = 26
/** A container: the flat body, `ribs` corrugations from its right end (or all along it), two locking rods. Returns the colour words on it take. */
function crate(c: Ctx, fill: string, x: number, y: number, w: number, h: number, o: { ribs?: number | 'all'; rods?: boolean; ground?: boolean } = {}): string {
  const on = onBg(c, fill), dark = mix(fill, '#000000', 0.2)
  shape(c, fill, x, y, w, h, { radius: 4, ...(o.ground === false ? { decorative: true } : { animate: 'card' as const }) })
  const n = o.ribs === 'all' ? Math.floor((w - 20) / RIB) : (o.ribs ?? 3)
  for (let i = 0; i < n; i++) shape(c, dark, x + w - 22 - i * RIB, y + 12, 8, h - 24, { radius: 2, decorative: true })
  if (o.rods) for (const k of [0, 1]) shape(c, dark, x + 16 + k * 18, y + 8, 5, h - 16, { radius: 2, decorative: true })
  shape(c, dark, x, y + h - 6, w, 6, { decorative: true })
  return on
}
/** the crane: two cables from the top edge to a spreader bar over the load */
function cables(c: Ctx, x: number, y: number, w: number, from = 0) {
  const steelC = c.bodyBg
  for (const f of [0.22, 0.78]) shape(c, steelC, x + w * f - 2, from, 4, y - from, { decorative: true })
  shape(c, steelC, x + w * 0.12, y - 16, w * 0.76, 16, { decorative: true })
}
const head = (c: Ctx, t: string, w = inner(c), size = 72) => titleText(c, t, c.M, c.M - 20, w, { size, uppercase: true, lineHeight: 1.05, tracking: 0, weight: 700 })
const upper = { uppercase: true, weight: 600 } as const

// ═══ COVERS ═══
/** a yard row along the foot of the slide: containers of uneven length, the second row shorter so the pile steps up to the right */
function yard(c: Ctx, x0: number, rowsOf: number[][], h: number) {
  const s = steel(c)
  rowsOf.forEach((row, r) => {
    let x = r ? c.W - row.reduce((a, b) => a + b + 8, 0) : x0
    row.forEach((w, i) => { crate(c, s[(i * 3 + r * 2 + (r ? 1 : 0)) % 4]!, x, c.H - (r + 1) * (h + 8), w, h, { ribs: 'all', ground: false }); x += w + 8 })
  })
}
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout, st = steel(c), ps = parts(s.subtitle)
  if (kind === 'thank-you') {
    const pw = 800
    if (!slidePicture(c, 0, 0, pw, c.H)) yard(c, 0, [[300, 250, 250]], 200)
    const x = pw + 90, w = c.W - c.M - x, rh = 104, fh = ps.length * (rh + 10)
    text(c, 'title', [para(s.title)], x, c.M, w, c.bottom + 20 - c.M - fh - 40, 124, { weight: 700, uppercase: true, lineHeight: 1.04, valign: 'middle', min: 48, color: ink(c), tracking: 0 })
    ps.forEach((p, i) => {
      const y = c.bottom + 20 - fh + i * (rh + 10), m = labelled(p), on = crate(c, st[i % 4]!, x + (i % 2 ? 120 : 0), y, w - (i % 2 ? 120 : 0), rh)
      const ix = x + 34 + (i % 2 ? 120 : 0), iw = w - 150 - (i % 2 ? 120 : 0)
      if (m) stack(c, [{ t: m.label, role: 'caption', size: 16, o: { ...upper, tracking: 1 } }, { t: m.value, size: 22, gap: 0, o: { weight: 700 } }], ix, y + 6, iw, rh - 16, { color: on, valign: 'middle' })
      else words(c, p, ix, y, iw, rh - 6, { size: 22, weight: 700, color: on, valign: 'middle' })
    })
    return
  }
  if (kind === 'section-divider') {
    yard(c, 0, [[420, 360, 520, 300, 312], [420, 300], [300]], 170)
    stack(c, [{ t: s.title, role: 'title', size: 130, o: { weight: 700, uppercase: true, lineHeight: 1.04 } }, { t: s.subtitle, role: 'subtitle', size: 30, gap: 22, o: { color: quiet(c), weight: 400 } }], c.M, c.M, c.W * 0.62 - c.M, 540)
    return
  }
  const px = 860, ph = 730
  if (!slidePicture(c, px, 0, c.W - px, ph)) shape(c, panel(c), px, 0, c.W - px, ph, { decorative: true })
  const [line, ...foot] = ps
  // the load: the line of organisation and date on a container coming down from the crane, half over the picture
  if (foot.length) {
    const w = 620, x = c.W - c.M - w, y = 470, h = 150
    cables(c, x, y, w)
    const on = crate(c, st[0]!, x, y, w, h, { ribs: 4 })
    words(c, foot.join(' · '), x + 36, y, w - 170, h - 6, { size: 23, weight: 700, color: on, valign: 'middle' })
  }
  yard(c, 0, [[300, 420, 250, 380, 290, 240], [330, 270, 360]], 156)
  stack(c, [{ t: s.title, role: 'title', size: 128, o: { weight: 700, uppercase: true, lineHeight: 1.03 } }, { t: line, role: 'subtitle', size: 28, gap: 26, o: { color: quiet(c), weight: 400 } }], c.M, c.M - 10, px - c.M - 70, ph - c.M - 20)
}

// ═══ CONTENT ═══
/** the contents as a stack: long containers in two columns, the number in the ribbed end's place, the item stencilled on its side */
function agenda(c: Ctx, s: C<'agenda'>) {
  const y0 = head(c, s.title) + 50, n = s.items.length, per = Math.ceil(n / 2), g = 10, rh = Math.min(210, (c.bottom + 30 - y0 - g * (per - 1)) / per), cw = (inner(c) - g) / 2
  const st = steel(c)
  s.items.forEach((it, i) => {
    const col = Math.floor(i / per), r = i % per, x = c.M + col * (cw + g), y = c.bottom + 30 - (per - r) * (rh + g) + g
    const on = crate(c, st[(r + col * 2) % 4]!, x, y, cw, rh)
    figure(c, String(i + 1), x + 30, y, 90, rh - 6, { size: 96, color: on, weight: 700, animate: false })
    stack(c, [{ t: it.label, role: 'heading', size: 32, o: upper }, { t: it.detail, size: 21, gap: 2 }], x + 140, y + 10, cw - 140 - 130, rh - 26, { color: on, valign: 'middle' })
  })
}
/** the points beside a pile of container ends: one colour per point, each end as tall as its row */
function body(c: Ctx, s: C<'title-body'>) {
  const lw = 560
  titleText(c, s.title, c.M, c.M - 20, lw, { size: 84, uppercase: true, lineHeight: 1.05, weight: 700, maxH: 560 })
  const n = s.bullets.length, x = c.M + lw + 60, bx = x + 170, w = c.W - c.M - bx, g = 10, h = c.bottom + 30 - c.M + 10 - g * (n - 1), st = steel(c), size = n > 4 ? 23 : 28
  const need = s.bullets.map((b) => textNeed(c, 'body', [para(b)], w * 0.97, size) + 46), tot = need.reduce((a, b) => a + b, 0)
  let y = c.M - 10
  s.bullets.forEach((b, i) => {
    const rh = need[i]! * Math.min(1, h / tot) + Math.max(0, h - tot) / n
    crate(c, st[i % 4]!, x, y, 124, rh, { ribs: 0, rods: true, ground: false })
    for (const k of [0, 1]) shape(c, mix(st[i % 4]!, '#000000', 0.2), x + 86 + k * 18, y + 8, 5, rh - 16, { decorative: true })
    words(c, b, bx, y, w, rh, { size, valign: 'middle', weight: i ? 400 : 700 })
    if (i < n - 1) shape(c, rule(c), bx, y + rh + g / 2 - 1, w, 2, { decorative: true })
    y += rh + g
  })
}
/** the figures on containers stacked two high at the left and one tall at the right */
function metrics(c: Ctx, s: C<'metrics'>) {
  const y0 = head(c, s.title) + 50, H = c.bottom + 30 - y0, g = 10, st = steel(c), n = s.metrics.length
  const lw = Math.round(inner(c) * (n === 2 ? 0.5 : 0.46)), rw = inner(c) - lw - g
  s.metrics.forEach((m, i) => {
    const first = i === 0, k = n - 1, rh = (H - g * (k - 1)) / k
    const x = first ? c.M : c.M + lw + g, y = first ? y0 : y0 + (i - 1) * (rh + g), w = first ? lw : rw, h = first ? H : rh
    const on = crate(c, st[i % 4]!, x, y, w, h, { ribs: first ? 5 : 3 })
    if (first) {
      figure(c, m.value, x + 44, y + 40, w - 230, h * 0.46, { size: oneLine(m.value, w - 230, 250), color: on, weight: 700 })
      stack(c, [{ t: m.label, role: 'heading', size: 40, o: upper }, { t: m.detail, size: 25, gap: 8 }], x + 44, y + h * 0.46 + 50, w - 230, h * 0.54 - 90, { color: on })
    } else {
      const vw = Math.round(w * 0.36)
      figure(c, m.value, x + 36, y, vw - 40, h - 6, { size: oneLine(m.value, vw - 40, 110), color: on, weight: 700 })
      stack(c, [{ t: m.label, role: 'heading', size: 28, o: upper }, { t: m.detail, size: 20, gap: 2 }], x + vw + 10, y + 8, w - vw - 130, h - 22, { color: on, valign: 'middle' })
    }
  })
}
/** the network as warehouse racking: a shelf per layer, its parts standing on it as crates, the layer's name on the upright */
function architecture(c: Ctx, s: C<'architecture'>) {
  const y0 = head(c, s.title) + 40, n = s.layers.length, nh = s.note ? 70 : 0, H = c.bottom + 30 - nh - y0, rh = H / n, st = steel(c), lw = 330, x = c.M + lw + 30, w = c.W - c.M - x
  const bar = mix(c.bodyBg, ink(c), 0.42)
  s.layers.forEach((l, i) => {
    const y = y0 + i * rh, fl = y + rh - 14, m = l.items.length, g = 14, cw = (w - 40 - g * (m - 1)) / m, ch = rh - 44
    shape(c, bar, c.M, fl, inner(c), 10, { decorative: true })
    heading(c, l.name, c.M, y + 30, lw, ch, { size: 32, ...upper, valign: 'bottom' })
    l.items.forEach((it, k) => {
      const cx = x + 20 + k * (cw + g), on = crate(c, st[(i + 0) % 4]!, cx, y + 30, cw, ch, { ribs: 0 })
      words(c, it, cx + 18, y + 30, cw - 36, ch - 8, { size: 23, weight: 700, color: on, valign: 'middle', align: 'center' })
    })
  })
  for (const px of [x - 14, c.W - c.M - 12]) shape(c, bar, px, y0 + 10, 12, H - 14, { decorative: true })
  if (s.note) words(c, s.note, c.M, c.bottom + 30 - nh + 18, inner(c), nh - 14, { size: 21, color: quiet(c) })
}
/** the route as a freight train: a container on a wagon per step, coupled along one rail; what happens at each step under its wagon */
function process(c: Ctx, s: C<'process'>) {
  const n = s.steps.length, y0 = head(c, s.title), g = 30, cw = (inner(c) - g * (n - 1)) / n, st = steel(c), ch = 230, y = Math.max(y0 + 80, 330), rail = y + ch + 62
  const metal = mix(c.bodyBg, ink(c), 0.5)
  shape(c, metal, 0, rail, c.W, 6, { decorative: true })
  for (let i = 0; i < 24; i++) shape(c, rule(c), i * 82 + 16, rail + 6, 40, 8, { decorative: true })
  shape(c, metal, 0, y + ch + 14, c.W, 6, { decorative: true })
  s.steps.forEach((p, i) => {
    const x = c.M + i * (cw + g), on = crate(c, st[i % 4]!, x, y, cw, ch, { ribs: n > 4 ? 1 : 2 })
    shape(c, metal, x + 6, y + ch, cw - 12, 24, { decorative: true })
    for (const f of [0.16, 0.3, 0.7, 0.84]) dot(c, c.bodyBg, x + cw * f, rail - 18, 19, { stroke: metal, strokeWidth: 7 })
    small(c, String(i + 1), x + 26, y + 16, 60, 40, { size: 24, weight: 700, color: on })
    heading(c, p.label, x + 26, y + 58, cw - 26 - (n > 4 ? 50 : 84), ch - 76, { size: 32, ...upper, color: on, valign: 'bottom' })
    words(c, p.detail, x + 4, rail + 50, cw - 14, c.bottom + 30 - rail - 50, { size: 24, color: ink(c) })
  })
}
/** the picture seen through a container's open doors: a door leaf swung out on each side */
function split(c: Ctx, s: C<'split-image-text'>) {
  const st = steel(c), px = 150, pw = 740, py = 110, ph = c.H - 220, fill = st[1]!, dark = mix(fill, '#000000', 0.2)
  shape(c, dark, px - 14, py - 14, pw + 28, ph + 28, { decorative: true })
  splitPicture(c, s, px, py, pw, ph)
  // (the leaves are in perspective: their outer edge is taller)
  const leaf = (x: number, w: number, left: boolean) => {
    shape(c, fill, x, py - 64, w, ph + 128, { shape: 'polygon', points: left ? [[0, 0], [1, 0.045], [1, 0.955], [0, 1]] : [[0, 0.045], [1, 0], [1, 1], [0, 0.955]], decorative: true })
    for (const f of [0.3, 0.62]) shape(c, dark, x + w * f - 4, py - 34, 8, ph + 68, { decorative: true })
  }
  leaf(0, px - 14, true); leaf(px + pw + 14, 130, false)
  const x = px + pw + 14 + 130 + 80, w = c.W - c.M - x
  const y1 = titleText(c, s.title, x, c.M, w, { size: 68, uppercase: true, lineHeight: 1.05, weight: 700, maxH: 300 }) + 46
  const n = s.bullets.length, rs = rows(n, (i) => textNeed(c, 'body', [para(s.bullets[i]!)], (w - 46) * 0.97, 26) + 12, y1, c.bottom + 10 - y1, { gap: 26, maxGap: 54 })
  s.bullets.forEach((b, i) => { shape(c, st[i % 4]!, x, rs[i]!.y + 9, 18, 32, { radius: 2, decorative: true }); words(c, b, x + 46, rs[i]!.y, w - 46, rs[i]!.h, { size: 26 }) })
}
/** the chart across the slide; under it one long container with the figure and what it means */
function chart(c: Ctx, s: C<'chart'>) {
  const st = steel(c), y0 = head(c, s.title, inner(c), 64) + 26, bh = 176, by = c.bottom + 30 - bh, kf = keyFigure(s)
  const n = isPie(s) ? s.labels.length : s.series.length
  nativeChart(c, s, c.M, y0, inner(c), by - 26 - y0, chartInks(c, n, s.chartType === 'bar' && s.series.length === 1 ? [mix(c.bodyBg, st[3]!, 0.55), st[0]!] : [st[0]!, inkOf(st[1]!, c.bodyBg, 3), st[2]!, st[3]!]), { highlightLast: true })
  const on = crate(c, st[0]!, c.M, by, inner(c), bh, { ribs: 5 })
  let x = c.M + 40
  if (kf) {
    const vw = 400
    figure(c, reading(s, kf.value), x, by + 8, vw, 104, { size: oneLine(reading(s, kf.value), vw, 92), color: on, weight: 700 })
    small(c, kf.label, x, by + 114, vw, 40, { size: 20, weight: 700, color: on })
    x += vw + 40
  }
  words(c, s.takeaway, x, by, c.W - c.M - 190 - x, bh - 6, { size: 25, weight: 700, color: on, valign: 'middle' })
}
/** the manifest: a plain ruled table under a rust header, the total marked in yellow */
function table(c: Ctx, s: C<'table'>) {
  const st = steel(c), y0 = head(c, s.title) + 50, mk = markCell(s)
  for (let i = 0; i < 6; i++) shape(c, st[i % 4]!, c.M + i * (inner(c) / 6), y0 - 18, inner(c) / 6 - 8, 12, { decorative: true })
  nativeTable(c, s, c.M, y0 + 10, inner(c), c.bottom + 20 - y0 - 10, { headerFill: panel(c), headerColor: ink(c), altRowFill: mix(c.bodyBg, ink(c), 0.04), textColor: ink(c), borderColor: rule(c), firstWeight: 1.7, lift: 0, ...(mk ? { highlights: [{ ...mk, fill: mix(c.bodyBg, st[0]!, 0.3) }] } : {}) })
}
/** two great containers side by side: today's bare frame, tomorrow's in full colour */
function comparison(c: Ctx, s: C<'comparison'>) {
  const st = steel(c), y0 = head(c, s.title) + 50, g = 30, cw = (inner(c) - g) / 2, h = c.bottom + 30 - y0
  ;[s.left, s.right].forEach((side, i) => {
    const x = c.M + i * (cw + g), fill = i ? st[0]! : panel(c)
    let on = ink(c)
    if (i) on = crate(c, fill, x, y0, cw, h, { ribs: 3 })
    else { shape(c, fill, x, y0, cw, h, { radius: 4, stroke: rule(c), strokeWidth: 6, animate: 'card' }); for (const k of [0, 1, 2]) shape(c, rule(c), x + cw - 30 - k * RIB, y0 + 16, 8, h - 32, { decorative: true }) }
    const n = side.bullets.length, w = cw - 180, size = n > 4 ? 21 : 27
    heading(c, side.heading, x + 44, y0 + 30, w, 84, { size: 42, ...upper, color: on, valign: 'middle' })
    const rs = rows(n, (k) => textNeed(c, 'body', [para(side.bullets[k]!)], (w - 40) * 0.97, size) + 10, y0 + 140, h - 176, { gap: 14, maxGap: 62 })
    side.bullets.forEach((b, k) => { shape(c, on, x + 44, rs[k]!.y + 19, 20, 5, { decorative: true }); words(c, b, x + 84, rs[k]!.y, w - 40, rs[k]!.h, { size, color: on }) })
  })
}
/** the figure on a container hanging from the crane over the picture; its reasons in a row on the ground below */
function big(c: Ctx, s: C<'big-number'>) {
  const st = steel(c), ph = 690
  if (!slidePicture(c, 0, 0, c.W, ph, { overlay: { from: '#0000004D', to: '#0000004D', angle: 90, opacity: 0.4 } })) shape(c, panel(c), 0, 0, c.W, ph, { decorative: true })
  const w = 1180, x = c.M, y = 150, h = 430
  cables(c, x, y, w)
  const on = crate(c, st[0]!, x, y, w, h, { ribs: 6 }), iw = w - 250
  if (s.title) heading(c, s.title, x + 48, y + 28, iw, 56, { size: 32, ...upper, color: on, valign: 'middle' })
  figure(c, s.value, x + 48, y + (s.title ? 86 : 40), iw, 210, { size: oneLine(s.value, iw, 240), color: on, weight: 700 })
  words(c, s.label, x + 48, y + h - 124, iw, 100, { size: 27, weight: 700, color: on, valign: 'middle' })
  const n = s.context.length, g = 50, cw = (inner(c) - g * (n - 1)) / Math.max(1, n)
  s.context.forEach((t, i) => { const cx = c.M + i * (cw + g); shape(c, st[(i + 1) % 4]!, cx, ph + 54, 84, 20, { radius: 3, decorative: true }); words(c, t, cx, ph + 96, cw, c.bottom + 30 - ph - 96, { size: 25 }) })
}
/** the plan as a pile that climbs: each phase stands one container higher than the last, what it holds written under its lid */
function roadmap(c: Ctx, s: C<'roadmap'>) {
  const st = steel(c), n = s.phases.length, y0 = head(c, s.title, n > 4 ? inner(c) : 1180) + 20, g = 14, cw = (inner(c) - g * (n - 1)) / n, base = c.H, ch = 150
  const need = Math.max(...s.phases.map((p) => p.bullets.reduce((a, b) => a + textNeed(c, 'body', [para(b)], (cw - 30) * 0.95, 22) + 16, 0))) + 40
  const top = Math.max(y0 + 10, 250), room = base - 40 - top - ch - need, rise = Math.max(0, Math.min(110, room / Math.max(1, n - 1)))
  s.phases.forEach((p, i) => {
    const x = c.M + i * (cw + g), y = base - 40 - need - ch - i * rise, on = crate(c, st[i % 4]!, x, y, cw, ch, { ribs: n > 4 ? 0 : 2 }), iw = cw - 26 - (n > 4 ? 20 : 86)
    shape(c, panel(c), x, y + ch + 4, cw, base - y - ch - 4, { decorative: true })
    stack(c, [{ t: p.label, role: 'caption', size: 20, o: { weight: 700 } }, { t: p.heading, role: 'heading', size: 30, gap: 0, o: upper }], x + 26, y + 10, iw, ch - 26, { color: on, valign: 'middle' })
    stack(c, p.bullets.map((b, k): Block => ({ t: b, size: 22, gap: k ? 10 : 0 })), x + 18, y + ch + 28, cw - 32, need - 10)
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'cyd-stack': { draw: agenda, fits: wide } },
    'title-body': { 'cyd-ends': { draw: body, fits: wide } },
    metrics: { 'cyd-load': { draw: metrics, fits: wide } },
    architecture: { 'cyd-racking': { draw: architecture, fits: wide } },
    process: { 'cyd-train': { draw: process, fits: wide } },
    'split-image-text': { 'cyd-doors': { draw: split, fits: wide } },
    chart: { 'cyd-long': { draw: chart, fits: wide } },
    table: { 'cyd-manifest': { draw: table, fits: wide } },
    comparison: { 'cyd-pair': { draw: comparison, fits: wide } },
    'big-number': { 'cyd-crane': { draw: big, own: true, fits: wide } },
    roadmap: { 'cyd-climb': { draw: roadmap, fits: wide } },
  },
  covers: { 'cyd-cover': { draw: cover, fits: wide } },
}
