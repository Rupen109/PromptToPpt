import { clamp, deepen, hug, initialsOf, inner, isPie, focusFigure, labelled, mix, nativeChart, nativeTable, need, onBg, oneLine, pal, parts, pictureOr, reading, sector, seg, shape, solid, splitPicture, stack, stackNeed, tx, wide, type C, type Ctx, type Cover, type R5Set } from './kit'

/**
 * Round 17, Pitch & Investors: FLOOR PLAN (light, free)  fpl-*  a property investment pitch drawn as an architect's plan.
 *  · the signature: every slide is a PLAN. Ideas are rooms between thick ink walls, joined by doorways with their quarter-circle door swings, windows as double lines, and dimension lines
 *    with ticks measuring the figures. A small scale bar stands over every title.
 *  · steps are rooms you walk through, milestones are buildings that gain storeys, the ask is measured wall to wall. Editorial serif, brick and pool blue on drawing-paper white.
 * Every word and figure is the slide's own; the drawing carries no words. All need a wide canvas; elsewhere the slide type's default is used.
 */
const ink = (c: Ctx) => pal(c).textPrimary
const quiet = (c: Ctx) => deepen(mix(ink(c), c.bodyBg, 0.28), 4.8, c.bodyBg)
const brick = (c: Ctx) => pal(c).primary
const pool = (c: Ctx) => pal(c).accent
const wash = (c: Ctx, hex: string, t = 0.13) => mix(c.bodyBg, hex, t)
const T = 12 // a wall's thickness

// ── the drawing ──
const wallH = (c: Ctx, x: number, y: number, w: number, t = T) => shape(c, ink(c), x - t / 2, y - t / 2, w + t, t, { decorative: true })
const wallV = (c: Ctx, x: number, y: number, h: number, t = T) => shape(c, ink(c), x - t / 2, y - t / 2, t, h + t, { decorative: true })
/** a doorway in a wall running across (`h`) or down (`v`): the gap, the open leaf and the line of its swing */
function door(c: Ctx, dir: 'h' | 'v', x: number, y: number, s: number, swing: 1 | -1, o: { floor?: string; flip?: boolean } = {}) {
  const g = o.floor ?? c.bodyBg
  if (dir === 'h') {
    shape(c, g, x, y - T / 2 - 1, s, T + 2, { decorative: true })
    const hx = o.flip ? x + s : x
    shape(c, ink(c), hx - 2.5, swing > 0 ? y : y - s, 5, s, { decorative: true })
    const wallward = o.flip ? 180 : 0, leaf = swing > 0 ? 90 : -90
    const a1 = o.flip && swing < 0 ? 270 : leaf
    sector(c, hx, y, s - 3, s, Math.min(wallward, a1), Math.max(wallward, a1), mix(ink(c), c.bodyBg, 0.35), { decorative: true })
  } else {
    shape(c, g, x - T / 2 - 1, y, T + 2, s, { decorative: true })
    const hy = o.flip ? y + s : y
    shape(c, ink(c), swing > 0 ? x : x - s, hy - 2.5, s, 5, { decorative: true })
    const a = swing > 0 ? (o.flip ? [-90, 0] : [0, 90]) : o.flip ? [180, 270] : [90, 180]
    sector(c, x, hy, s - 3, s, a[0]!, a[1]!, mix(ink(c), c.bodyBg, 0.35), { decorative: true })
  }
}
/** a window in a wall: the wall opened, two thin lines across it */
function pane(c: Ctx, dir: 'h' | 'v', x: number, y: number, s: number) {
  if (dir === 'h') { shape(c, c.bodyBg, x, y - T / 2 - 1, s, T + 2, { decorative: true }); for (const d of [-T / 2, T / 2 - 3]) shape(c, ink(c), x, y + d, s, 3, { decorative: true }) }
  else { shape(c, c.bodyBg, x - T / 2 - 1, y, T + 2, s, { decorative: true }); for (const d of [-T / 2, T / 2 - 3]) shape(c, ink(c), x + d, y, 3, s, { decorative: true }) }
}
/** a dimension line: thin, with a slanted tick at each end */
function measure(c: Ctx, x: number, y: number, w: number, color?: string) {
  const col = color ?? brick(c)
  shape(c, col, x, y - 1, w, 3, { decorative: true })
  for (const ex of [x, x + w]) { shape(c, col, ex - 1, y - 14, 2, 28, { decorative: true }); seg(c, [ex - 9, y + 9], [ex + 9, y - 9], col, 4) }
}
/** the room's four walls */
function room(c: Ctx, x: number, y: number, w: number, h: number, floor?: string) {
  if (floor) shape(c, floor, x, y, w, h, { animate: 'card' })
  wallH(c, x, y, w); wallH(c, x, y + h, w); wallV(c, x, y, h); wallV(c, x + w, y, h)
}
/** the scale bar over a title, then the title; returns the y under it */
function head(c: Ctx, title: string, o: { x?: number; w?: number; size?: number; y?: number } = {}): number {
  const x = o.x ?? c.M, w = o.w ?? inner(c) * 0.92, y = o.y ?? c.M - 20, size = o.size ?? 62
  const u = 34
  for (let i = 0; i < 4; i++) shape(c, i % 2 ? c.bodyBg : i ? ink(c) : brick(c), x + i * u, y, u, 11, { decorative: true, stroke: ink(c), strokeWidth: 2 })
  const h = Math.min(size * 2.35, need(c, 'title', title, w, size))
  tx(c, 'title', title, x, y + 32, w, h, size, { lineHeight: 1.06, min: 38 })
  return y + 32 + h
}
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; on?: string; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  tx(c, 'caption', t, x, y, w, h, 19, { weight: 700, tracking: 0.5, min: 15, animate: false, color: o.color ?? brick(c), align: o.align, valign: o.valign ?? 'middle', ...(o.on ? { on: o.on } : {}) })

// ═══════ covers ═══════
/** a whole apartment in plan: the picture is its living room */
function apartment(c: Ctx, x: number, y: number, w: number, h: number, mirror = false) {
  const vx = mirror ? x + Math.round(w * 0.3) : x + Math.round(w * 0.7), hy = y + Math.round(h * 0.66)
  const [lx, lw, sx, sw] = mirror ? [vx, x + w - vx, x, vx - x] : [x, vx - x, vx, x + w - vx]
  shape(c, wash(c, pool(c), 0.24), sx, y, sw, Math.round(h * 0.36), { decorative: true })
  shape(c, wash(c, brick(c), 0.16), sx, y + Math.round(h * 0.36), sw, hy - y - Math.round(h * 0.36), { decorative: true })
  // the bathroom's tiles
  for (let i = 1; i < 6; i++) shape(c, mix(c.bodyBg, pool(c), 0.42), sx, y + Math.round((h * 0.36 * i) / 6), sw, 2, { decorative: true })
  for (let i = 1; i < 5; i++) shape(c, mix(c.bodyBg, pool(c), 0.42), sx + Math.round((sw * i) / 5), y, 2, Math.round(h * 0.36), { decorative: true })
  pictureOr(c, lx, y, lw, hy - y, { radius: 0.1 }, () => shape(c, wash(c, brick(c), 0.3), lx, y, lw, hy - y, { decorative: true }))
  room(c, x, y, w, h)
  wallH(c, x, hy, w); wallV(c, vx, y, hy - y); wallH(c, sx, y + Math.round(h * 0.36), sw)
  const mid = x + Math.round(w * 0.46)
  wallV(c, mid, hy, y + h - hy)
  door(c, 'h', x + 60, hy, 104, 1)
  door(c, 'h', mid + 70, hy, 104, 1, { flip: true })
  door(c, 'v', mid, y + h - 150, 96, -1)
  door(c, 'h', x + w - 190, y + h, 110, -1)
  pane(c, 'h', x + 80, y + h, Math.round(w * 0.2))
  pane(c, 'h', lx + Math.round(lw * 0.25), y, Math.round(lw * 0.5))
  pane(c, 'v', mirror ? x : x + w, y + Math.round(h * 0.44), Math.round(h * 0.14))
  // a stair in the last room
  const stx = mid + Math.round((x + w - mid) * 0.52), sty = hy + 34
  for (let i = 0; i < 7; i++) shape(c, mix(ink(c), c.bodyBg, 0.3), stx + i * 24, sty, 3, 92, { decorative: true })
}
function coverTitle(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle)
  const px = Math.round(c.W * 0.5), pw = c.W - px - 90, py = 130, ph = c.H - 130 - 96
  apartment(c, px, py, pw, ph)
  measure(c, px, 74, pw)
  const w = px - c.M - 90, x = c.M
  const u = 46
  for (let i = 0; i < 5; i++) shape(c, i % 2 ? c.bodyBg : i ? ink(c) : brick(c), x + i * u, 124, u, 14, { decorative: true, stroke: ink(c), strokeWidth: 2 })
  const kicker = ps.length > 1 ? ps[0] : undefined, line = ps.length > 1 ? ps[1] : ps[0], foot = ps.slice(2).join('  ·  ')
  if (kicker) label(c, kicker, x, 158, w, 44)
  const fh = foot ? need(c, 'caption', foot, w, 21) : 0
  const lh = line ? Math.min(190, need(c, 'body', line, w, 27)) : 0
  const bottom = c.H - 96
  const room2 = bottom - fh - 40 - lh - 40 - 226
  const th = Math.min(room2, need(c, 'title', s.title, w, 104))
  tx(c, 'title', s.title, x, 226, w, th, 104, { lineHeight: 1.0, min: 50 })
  if (line) tx(c, 'body', line, x, 226 + th + 34, w, lh, 27, { color: quiet(c), min: 20, animate: false })
  if (foot) { shape(c, ink(c), x, bottom - fh - 20, w, 3, { decorative: true }); tx(c, 'caption', foot, x, bottom - fh, w, fh, 21, { min: 16, animate: false }) }
}
/** Section: one empty room across the slide, its door open, the section's name inside */
function coverSection(c: Ctx, s: Cover) {
  const x = c.M, y = 190, w = inner(c), h = 700
  shape(c, wash(c, brick(c), 0.1), x, y, w, h, { decorative: true })
  const pw = c.photo ? Math.round(w * 0.34) : 0
  if (pw) pictureOr(c, x + w - pw, y, pw, h, { radius: 0.1 }, () => {})
  room(c, x, y, w, h)
  if (pw) wallV(c, x + w - pw, y, h)
  door(c, 'h', x + 90, y + h, 150, -1, { floor: c.bodyBg })
  pane(c, 'h', x + 420, y, 420)
  measure(c, x, 116, w)
  const tw = w - pw - 180
  stack(c, [{ t: s.title, role: 'title', size: 100, o: { lineHeight: 1.02, min: 46 } }, { t: s.subtitle, role: 'subtitle', size: 28, gap: 26, o: { color: quiet(c), min: 20 } }], x + 90, y + 80, tw, h - 280, 'top')
}
function coverClosing(c: Ctx, s: Cover) {
  const pw = Math.round(c.W * 0.42)
  apartment(c, 90, 130, pw, c.H - 226, true)
  measure(c, 90, 74, pw)
  const x = 90 + pw + 110, w = c.W - c.M - x
  const ps = parts(s.subtitle).slice(0, 4)
  const rh = 92, y0 = c.H - 96 - ps.length * rh
  tx(c, 'title', s.title, x, 120, w, y0 - 170, 124, { valign: ps.length ? 'middle' : 'middle', lineHeight: 1, min: 52 })
  ps.forEach((p, i) => {
    const y = y0 + i * rh, m = labelled(p)
    shape(c, ink(c), x, y, w, i ? 2 : T, { decorative: true })
    if (m) { label(c, m.label, x, y + 14, 210, rh - 16); tx(c, 'body', m.value, x + 226, y + 14, w - 226, rh - 16, 22, { valign: 'middle', min: 16, animate: false }) }
    else tx(c, 'body', p, x, y + 14, w, rh - 16, 22, { valign: 'middle', min: 16, animate: false })
  })
}
function cover(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════ content ═══════
/** The summary as one apartment: the first point has the big room, the others the rooms beside it, doors between. */
function brief(c: Ctx, s: C<'title-body'>) {
  const y = head(c, s.title) + 56, x = c.M, w = inner(c), h = c.bottom - y
  const n = s.bullets.length
  const lw = Math.round(w * 0.4), rx = x + lw, rw = w - lw
  const rest = s.bullets.slice(1)
  const cols = rest.length > 3 ? 2 : 1, rows = Math.ceil(rest.length / cols)
  shape(c, wash(c, brick(c), 0.12), x, y, lw, h, { animate: 'card' })
  room(c, x, y, w, h); wallV(c, rx, y, h)
  tx(c, 'heading', s.bullets[0]!, x + 48, y + 46, lw - 96, h - 210, 40, { lineHeight: 1.2, min: 24, uppercase: false })
  door(c, 'h', x + 60, y + h, 110, -1)
  pane(c, 'v', x, y + 90, Math.min(200, h * 0.4))
  const rh = h / rows, cw = rw / cols
  rest.forEach((b, i) => {
    const row = Math.floor(i / cols), col = i % cols
    const solo = cols === 2 && i === rest.length - 1 && col === 0
    const bx = rx + col * cw, by = y + row * rh, bw = solo ? rw : cw
    if (row && !col) wallH(c, rx, by, rw)
    if (col) wallV(c, bx, by, rh)
    tx(c, 'body', b, bx + 48, by + 30, bw - 96 - (cols === 1 ? 100 : 0), rh - 60, n > 4 ? 22 : 28, { valign: 'middle', min: 17, animate: false })
    if (cols === 1) door(c, 'v', rx + rw, by + rh / 2 - 45, 90, -1)
  })
}
/** A corridor along the foot, one room per idea off it, a door from each; the intro is written in the corridor. */
function pillars(c: Ctx, s: C<'pillars'>) {
  const y = head(c, s.title) + 56, x = c.M, w = inner(c), H = c.bottom - y
  const ch = s.intro ? 148 : 0, h = H - ch
  const n = s.pillars.length, cw = w / n
  shape(c, wash(c, pool(c), 0.2), x, y, cw, h, { animate: 'card' })
  if (ch) shape(c, wash(c, brick(c), 0.09), x, y + h, w, ch, { decorative: true })
  room(c, x, y, w, H)
  if (ch) wallH(c, x, y + h, w)
  s.pillars.forEach((p, i) => {
    const bx = x + i * cw
    if (i) wallV(c, bx, y, h)
    const pad = 44
    stack(c, [{ t: p.heading, role: 'heading', size: 42, o: { lineHeight: 1.1, min: 24 } }, { t: p.detail, size: 27, gap: 20, o: { color: quiet(c), min: 17 } }], bx + pad, y + 54, cw - 2 * pad, h - 54 - 150)
    door(c, 'h', bx + pad + 4, y + h, 104, -1)
    if (i < n) pane(c, 'h', bx + cw * 0.3, y, cw * 0.4)
  })
  if (s.intro) tx(c, 'body', s.intro, x + 48, y + h + 14, w - 96, ch - 28, 23, { valign: 'middle', min: 17, animate: false })
}
/** The picture as the view from a window (its frame and mullions drawn), the points as measured lines beside it. */
function split(c: Ctx, s: C<'split-image-text'>) {
  const pw = Math.round(c.W * 0.45), py = 120, ph = c.H - 216, px = c.W - c.M - pw
  splitPicture(c, s, px, py, pw, ph, { radius: 0.1 })
  room(c, px, py, pw, ph)
  measure(c, px, 66, pw)
  const w = px - c.M - 90
  const y0 = head(c, s.title, { w }) + 40, n = s.bullets.length
  const needs = s.bullets.map((b) => need(c, 'body', b, w - 70, 25) + 34)
  const f = Math.min(1.25, (c.bottom - y0) / needs.reduce((a, b) => a + b, 0))
  let y = y0
  s.bullets.forEach((b, i) => {
    const h = needs[i]! * f
    shape(c, i ? mix(ink(c), c.bodyBg, 0.6) : ink(c), c.M, y, w, i ? 2 : 6, { decorative: true })
    seg(c, [c.M + 6, y + h / 2 + 13], [c.M + 32, y + h / 2 - 13], brick(c), 5)
    tx(c, 'body', b, c.M + 62, y + 6, w - 62, h - 10, 25, { valign: 'middle', min: 17, animate: false, weight: i === 0 ? 600 : 400 })
    y += h
  })
  void n
}
/** The figures as an apartment: the first has the big room; a dimension line measures every figure's room. */
function metrics(c: Ctx, s: C<'metrics'>) {
  const y = head(c, s.title) + 88, x = c.M, w = inner(c), h = c.bottom - y
  const n = s.metrics.length
  const lw = n === 2 ? w / 2 : Math.round(w * 0.42)
  const boxes: [number, number, number, number][] = [[x, y, lw, h]]
  if (n === 2) boxes.push([x + lw, y, w - lw, h])
  if (n === 3) boxes.push([x + lw, y, w - lw, h / 2], [x + lw, y + h / 2, w - lw, h / 2])
  if (n === 4) boxes.push([x + lw, y, w - lw, h / 2], [x + lw, y + h / 2, (w - lw) / 2, h / 2], [x + lw + (w - lw) / 2, y + h / 2, (w - lw) / 2, h / 2])
  const fill = solid(brick(c))
  shape(c, fill, x, y, lw, h, { animate: 'card' })
  if (n > 2) shape(c, wash(c, pool(c), 0.2), boxes[1]![0], boxes[1]![1], boxes[1]![2], boxes[1]![3], { animate: 'card' })
  room(c, x, y, w, h); wallV(c, x + lw, y, h)
  if (n > 2) wallH(c, x + lw, y + h / 2, w - lw)
  if (n === 4) wallV(c, boxes[3]![0], y + h / 2, h / 2)
  measure(c, x, y - 34, lw); measure(c, x + lw, y - 34, w - lw, quiet(c))
  s.metrics.forEach((m, i) => {
    const [bx, by, bw, bh] = boxes[i]!, big = i === 0, p = big ? 56 : 44
    const iw = bw - 2 * p, on = big ? onBg(c, fill) : ink(c)
    const vs = oneLine(m.value, iw, big ? 190 : 92), vh = Math.round(vs * 1.12)
    if (big) {
      tx(c, 'metric', m.value, bx + p, by + 50, iw, vh, vs, { min: 40, color: on, lineHeight: 1, valign: 'middle' })
      measure(c, bx + p, by + 50 + vh + 24, iw, on)
      stack(c, [{ t: m.label, role: 'heading', size: 40, o: { color: on, min: 22 } }, { t: m.detail, size: 27, gap: 12, o: { color: on, min: 17 } }], bx + p, by + 50 + vh + 62, iw, bh - vh - 62 - 50 - 40)
    } else if (bw > w * 0.45) {
      const vw = Math.min(iw * 0.46, 420)
      tx(c, 'metric', m.value, bx + p, by + 24, vw, bh - 48, oneLine(m.value, vw, 100), { min: 36, color: deepen(brick(c), 4.6, i === 1 ? wash(c, pool(c), 0.2) : c.bodyBg), valign: 'middle', lineHeight: 1 })
      stack(c, [{ t: m.label, role: 'heading', size: 32, o: { min: 20 } }, { t: m.detail, size: 24, gap: 8, o: { color: quiet(c), min: 16 } }], bx + p + vw + 34, by + 24, iw - vw - 34, bh - 48, 'middle')
    } else stack(c, [{ t: m.value, role: 'metric', size: Math.min(78, vs), o: { min: 32, color: brick(c), lineHeight: 1, animate: 'metric' } }, { t: m.label, role: 'heading', size: 28, gap: 10, o: { min: 19 } }, { t: m.detail, size: 22, gap: 6, o: { color: quiet(c), min: 15 } }], bx + p, by + 22, iw, bh - 44, 'middle')
  })
}
/** The chart stands on the plan's floor line in a room open at the right; the key figure is measured wall to wall beside it. */
function chart(c: Ctx, s: C<'chart'>) {
  const y = head(c, s.title) + 52, x = c.M, w = inner(c), h = c.bottom - y
  const cw = Math.round(w * 0.66)
  const v = s.series[0]?.values ?? [], big = v.indexOf(Math.max(...v))
  const soft = mix(c.bodyBg, brick(c), 0.38)
  const ramp = [pool(c), mix(c.bodyBg, brick(c), 0.62), mix(c.bodyBg, ink(c), 0.55), mix(c.bodyBg, pool(c), 0.5), soft, mix(c.bodyBg, ink(c), 0.3)]
  const colors = isPie(s) ? s.labels.map((_, i) => (i === big ? brick(c) : ramp[(i > big ? i - 1 : i) % ramp.length]!)) : s.chartType === 'bar' && s.series.length === 1 ? [soft, brick(c)] : [brick(c), pool(c), ...ramp.slice(2)].slice(0, Math.max(1, s.series.length))
  room(c, x, y, w, h); wallV(c, x + cw, y, h)
  nativeChart(c, s, x + 34, y + 30, cw - 68, h - 54, colors, focusFigure(s).mark)
  door(c, 'v', x + cw, y + h - 150, 110, 1)
  const px = x + cw + 50, pw = w - cw - 100
  const kf = focusFigure(s).figure
  let py = y + 46
  if (kf) {
    const t = reading(s, kf.value), vs = oneLine(t, pw, 104)
    label(c, kf.label, px, py, pw, 40, { color: quiet(c) })
    tx(c, 'metric', t, px, py + 44, pw, Math.round(vs * 1.15), vs, { min: 34, color: brick(c), valign: 'middle', lineHeight: 1 })
    py += 44 + Math.round(vs * 1.15) + 26
    measure(c, px, py, pw)
    py += 36
  }
  tx(c, 'body', s.takeaway, px, py, pw, y + h - 170 - py, 26, { min: 16, animate: false })
}
/** The room schedule: a table ruled like a drawing's title block, under a wall. */
function table(c: Ctx, s: C<'table'>) {
  const y = head(c, s.title) + 60, w = inner(c)
  const last = (s.rows.at(-1)?.[0] ?? '').match(/^(total|overall|all|net|blended|profit)\b/i) ? s.rows.length - 1 : -1
  const t = nativeTable(c, s, c.M, y, w, c.bottom - y, { headerFill: mix(c.bodyBg, ink(c), 0.09), headerColor: ink(c), altRowFill: 'none', textColor: ink(c), borderColor: mix(c.bodyBg, ink(c), 0.28), max: 40, lift: 0, ...(last >= 0 ? { highlights: s.header.map((_, i) => ({ row: last, column: i, fill: wash(c, brick(c), 0.2) })) } : {}) })
  wallH(c, c.M, t.y - 4, w); wallH(c, c.M, t.y + t.h + 4, w)
}
/** Before and after as two rooms with one doorway between them; the second is the finished one. */
function comparison(c: Ctx, s: C<'comparison'>) {
  const y = head(c, s.title) + 56, x = c.M, w = inner(c), h = c.bottom - y
  const lw = Math.round(w * 0.46), fill = solid(brick(c))
  const hatch = mix(c.bodyBg, ink(c), 0.07)
  shape(c, hatch, x, y, lw, h, { animate: 'card' })
  shape(c, wash(c, pool(c), 0.17), x + lw, y, w - lw, h, { animate: 'card' })
  room(c, x, y, w, h); wallV(c, x + lw, y, h)
  door(c, 'v', x + lw, y + h - 150, 112, 1, { floor: hatch })
  pane(c, 'v', x + w, y + 120, 240)
  ;[s.left, s.right].forEach((side, i) => {
    const bx = i ? x + lw + 56 : x + 50, bw = i ? w - lw - 112 : lw - 100
    const hh = Math.min(110, need(c, 'heading', side.heading, bw, 38))
    tx(c, 'heading', side.heading, bx, y + 42, bw, hh, 38, { min: 24, color: i ? fill : ink(c) })
    let by = y + 42 + hh + 24
    const roomH = y + h - 40 - by
    const needs = side.bullets.map((b) => need(c, 'body', b, bw - 44, 28) + 26)
    const f = Math.min(1.15, roomH / needs.reduce((a, b) => a + b, 0))
    side.bullets.forEach((b, j) => {
      const bh = needs[j]! * f
      if (i) shape(c, fill, bx, by + 19, 16, 16, { decorative: true })
      else shape(c, 'none', bx + 1, by + 20, 14, 14, { decorative: true, stroke: quiet(c), strokeWidth: 3 })
      tx(c, 'body', b, bx + 44, by, bw - 44 - (i && j === side.bullets.length - 1 && needs.length > 3 ? 60 : 0), bh - 6, 28, { min: 16, animate: false, color: i ? ink(c) : quiet(c) })
      by += bh
    })
  })
}
/** The plan as rooms you walk through: doorways in line, a dotted path through them, the last room in brick. */
function process(c: Ctx, s: C<'process'>) {
  const y = head(c, s.title) + 60, x = c.M, w = inner(c), n = s.steps.length, cw = w / n
  const pad = 34
  const lh = Math.max(...s.steps.map((st) => need(c, 'heading', st.label, cw - 2 * pad, 36)))
  const dh = Math.max(...s.steps.map((st) => need(c, 'body', st.detail, cw - 2 * pad, 25)))
  const gap = 170
  const { h, lift } = hug(c.bottom - y, 44 + lh + gap + dh + 110)
  const top = y + lift, fill = solid(brick(c)), on = onBg(c, fill)
  shape(c, fill, x + (n - 1) * cw, top, cw, h, { animate: 'card' })
  room(c, x, top, w, h)
  const path = top + 44 + Math.min(lh, h * 0.3) + gap / 2
  for (let i = 0; i <= n; i++) {
    if (i && i < n) wallV(c, x + i * cw, top, h)
    if (i < n) shape(c, i === n - 1 && i ? fill : c.bodyBg, x + i * cw - T / 2 - 1, path - 48, T + 2, 96, { decorative: true })
  }
  const col = (px: number) => (px > x + (n - 1) * cw ? on : brick(c))
  for (let px = x - 40; px < x + w - 70; px += 30) shape(c, col(px), px, path - 3, 16, 6, { radius: 3, decorative: true })
  shape(c, on, x + w - 70, path - 15, 26, 30, { shape: 'polygon', points: [[0, 0], [1, 0.5], [0, 1]], decorative: true })
  s.steps.forEach((st, i) => {
    const bx = x + i * cw + pad, last = i === n - 1
    tx(c, 'heading', st.label, bx, top + 40, cw - 2 * pad, path - gap / 2 - top - 36, 36, { min: 21, valign: 'top', color: last ? on : ink(c), on: last ? fill : c.bodyBg })
    tx(c, 'body', st.detail, bx, path + gap / 2 - 10, cw - 2 * pad, top + h - 30 - (path + gap / 2 - 10), 25, { min: 16, animate: false, color: last ? on : quiet(c), on: last ? fill : c.bodyBg })
  })
}
/** Milestones as a street of buildings on one ground line: each gains a storey, the last is finished in brick. */
function timeline(c: Ctx, s: C<'timeline'>) {
  const y = head(c, s.title) + 30, x = c.M, w = inner(c), n = s.steps.length, cw = w / n
  const lh = Math.max(...s.steps.map((st) => need(c, 'heading', st.label, cw - 36, 34))), dh = Math.max(...s.steps.map((st) => need(c, 'body', st.detail, cw - 36, 24)))
  const ground = Math.round(c.bottom - Math.min(lh + dh + 50, (c.bottom - y) * 0.62))
  const storey = Math.min(62, (ground - y - 20) / (n + 1))
  s.steps.forEach((st, i) => {
    const bx = x + i * cw, bw = Math.min(cw - 70, 250), last = i === n - 1, floors = i + 1
    const face = last ? brick(c) : mix(c.bodyBg, i % 2 ? pool(c) : ink(c), 0.16 + 0.05 * i)
    const lit = last ? mix(c.bodyBg, '#FFFFFF', 0.4) : c.bodyBg
    const top = ground - floors * storey
    shape(c, face, bx, top, bw, floors * storey, { decorative: true, stroke: ink(c), strokeWidth: 4 })
    shape(c, ink(c), bx - 8, top - 8, bw + 16, 10, { decorative: true })
    const wins = Math.max(3, Math.floor(bw / 56)), gw = bw / wins
    for (let f = 0; f < floors; f++) for (let k = 0; k < wins; k++) {
      const wy = top + f * storey + storey * 0.24
      if (f === floors - 1 && k === Math.floor(wins / 2)) shape(c, ink(c), bx + k * gw + gw * 0.25, wy, gw * 0.5, storey * 0.76, { decorative: true })
      else shape(c, lit, bx + k * gw + gw * 0.27, wy, gw * 0.46, storey * 0.5, { decorative: true, stroke: ink(c), strokeWidth: 2 })
    }
    stack(c, [{ t: st.label, role: 'heading', size: 34, o: { min: 20, color: last ? brick(c) : ink(c) } }, { t: st.detail, size: 24, gap: 8, o: { min: 16, color: quiet(c) } }], bx, ground + 30, cw - 36, c.bottom - ground - 30)
  })
  wallH(c, x - 20, ground + 4, w + 20)
}
/** The people as doors along a corridor wall: a name plate each, the initials on the plate. */
function team(c: Ctx, s: C<'team'>) {
  const y = head(c, s.title) + 60, x = c.M, w = inner(c), n = s.people.length
  const cols = n <= 4 ? n : 3, rows = Math.ceil(n / cols), cw = w / cols
  const h = Math.min(c.bottom - y, rows === 1 ? 600 : 800), rh = h / rows
  room(c, x, y, w, h)
  s.people.forEach((p, i) => {
    const col = i % cols, row = Math.floor(i / cols), bx = x + col * cw, by = y + row * rh
    if (col) wallV(c, bx, by, rh)
    if (row && !col) wallH(c, x, by, w)
    const d = rows === 1 ? 130 : 92, pf = solid(i % 2 ? pool(c) : brick(c)), pad = 40
    shape(c, pf, bx + pad, by + 44, d, d, { animate: 'card' })
    tx(c, 'heading', initialsOf(p.name), bx + pad, by + 44, d, d, Math.round(d * 0.34), { color: onBg(c, pf), align: 'center', valign: 'middle', min: 20, animate: false })
    const blocks = [{ t: p.name, role: 'heading' as const, size: rows === 1 ? 38 : 28, o: { min: 21 } }, { t: p.role, role: 'caption' as const, size: 19, gap: 6, o: { color: brick(c), weight: 700, min: 15 } }]
    if (rows === 1) stack(c, [...blocks, { t: p.bio, size: 25, gap: 16, o: { color: quiet(c), min: 16 } }], bx + pad, by + 44 + d + 30, cw - 2 * pad, rh - d - 44 - 30 - 30)
    else {
      stack(c, blocks, bx + pad + d + 24, by + 44, cw - 2 * pad - d - 24, d, 'middle')
      if (p.bio) tx(c, 'body', p.bio, bx + pad, by + 44 + d + 18, cw - 2 * pad, rh - d - 44 - 18 - 26, 20, { color: quiet(c), min: 15, animate: false })
    }
  })
  void stackNeed
}
/** The ask measured wall to wall: the figure enormous between two dimension lines, what it buys under it, the picture in the room beside. */
function bigNumber(c: Ctx, s: C<'big-number'>) {
  const pw = c.photo ? Math.round(c.W * 0.34) : 0, x = c.M
  const w = inner(c) - (pw ? pw + 80 : 0)
  if (pw) { const px = c.W - c.M - pw; pictureOr(c, px, 120, pw, c.bottom - 120, { radius: 0.1 }, () => {}); room(c, px, 120, pw, c.bottom - 120); measure(c, px, 66, pw) }
  const y0 = s.title ? head(c, s.title, { w }) + 34 : c.M
  const n = s.context.length, rh = 84, ch = n * rh
  const lh = Math.min(120, need(c, 'heading', s.label, w, 32))
  const vh = clamp(c.bottom - y0 - lh - ch - 120, 130, 300)
  const vs = oneLine(s.value, w, Math.round(vh * 0.92))
  measure(c, x, y0 + 16, w)
  tx(c, 'metric', s.value, x, y0 + 40, w, vh, vs, { color: brick(c), lineHeight: 1, valign: 'middle', min: 60 })
  tx(c, 'heading', s.label, x, y0 + 40 + vh + 14, w, lh, 32, { min: 20, animate: false })
  s.context.forEach((t, i) => {
    const y = c.bottom - ch + i * rh
    shape(c, i ? mix(ink(c), c.bodyBg, 0.6) : ink(c), x, y, w, i ? 2 : 6, { decorative: true })
    seg(c, [x + 6, y + rh / 2 + 14], [x + 32, y + rh / 2 - 10], brick(c), 5)
    tx(c, 'body', t, x + 62, y + 8, w - 62, rh - 10, 24, { valign: 'middle', min: 16, animate: false })
  })
}

export const SET: R5Set = {
  variants: {
    'title-body': { 'fpl-apartment': { draw: brief, fits: (c, s: never) => wide(c) && (s as C<'title-body'>).bullets.length > 1 } },
    pillars: { 'fpl-corridor': { draw: pillars, fits: wide } },
    'split-image-text': { 'fpl-window': { draw: split, fits: wide } },
    metrics: { 'fpl-rooms': { draw: metrics, fits: wide } },
    chart: { 'fpl-chart': { draw: chart, fits: wide } },
    table: { 'fpl-schedule': { draw: table, fits: wide } },
    comparison: { 'fpl-before-after': { draw: comparison, fits: wide } },
    process: { 'fpl-walk': { draw: process, fits: wide } },
    timeline: { 'fpl-storeys': { draw: timeline, fits: wide } },
    team: { 'fpl-doors': { draw: team, fits: wide } },
    'big-number': { 'fpl-measure': { draw: bigNumber, own: true, fits: wide } },
  },
  covers: { 'fpl-cover': { draw: cover, fits: wide } },
}
