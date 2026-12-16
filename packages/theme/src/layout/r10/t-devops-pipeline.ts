import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, inner, mix, pal, para, picture, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 10, Technology (docs/TEMPLATE_REDESIGN_PLAN.md "Round 4" to "Round 7" rules): the compositions of DevOps Pipeline, none shared with any other template.
 *  · DEVOPS PIPELINE (dark)  dvp-*  "Green build": a terminal-dark near-black ground with one phosphor-green signal and one violet secondary. The signature is a git commit
 *    graph (branch lines with commit dots) running down the left edge of every slide and drawn into the diagrams themselves (a forked comparison, a timeline of merged
 *    feature branches, an agenda as a git log, pillars as parallel CI jobs), CI stages as connected status chips (ticks for passed, a pulsing violet dot for running),
 *    segmented progress bars and terminal windows (three dots in a title bar) around charts, tables and pictures.
 * No fixed words or figures: every word or number drawn comes from the slide's own content; the chips, ticks, bars and code lines are wordless shapes.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6
const ink = (c: Ctx) => pal(c).textPrimary
const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** the phosphor green: the design's primary when it shows on the ground, else its other colours, else the ink */
const green = (c: Ctx) => [pal(c).primary, pal(c).accent, pal(c).secondary].find((x) => contrastRatio(x, c.bodyBg) >= 3) ?? ink(c)
/** the one violet secondary: the design's accent when it shows and is not the green, else the secondary, else a quiet ink */
const violet = (c: Ctx) => [pal(c).accent, pal(c).secondary].find((x) => x !== green(c) && contrastRatio(x, c.bodyBg) >= 3) ?? mix(ink(c), c.bodyBg, 0.3)
/** quiet supporting text */
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, isDarkBg(c) ? 0.34 : 0.3)
/** hairlines, empty tracks and queued chips */
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.8)
/** the terminal panel and its darker title bar */
const panel = (c: Ctx) => mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.05 : 0.04)
const panelBar = (c: Ctx) => mix(c.bodyBg, ink(c), isDarkBg(c) ? 0.1 : 0.08)
/** a dimmed green for rails and finished bars */
const dimGreen = (c: Ctx) => mix(green(c), c.bodyBg, 0.55)
/** the green as a fill that carries a mark or text, and the ink on it */
const greenFill = (c: Ctx) => solid(green(c))
const onFill = (fill: string) => (contrastRatio('#0B0F1A', fill) >= contrastRatio('#FFFFFF', fill) ? '#0B0F1A' : '#FFFFFF')

// ─────────────────────────── the signature ───────────────────────────

/** a straight stroke between two points (a rotated bar: PowerPoint-safe) */
function seg(c: Ctx, x1: number, y1: number, x2: number, y2: number, t: number, color: string, o: { decorative?: boolean; opacity?: number } = {}) {
  const L = Math.hypot(x2 - x1, y2 - y1)
  if (L < 1) return
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
  shape(c, color, Math.round((x1 + x2) / 2 - L / 2), Math.round((y1 + y2) / 2 - t / 2), Math.round(L), t, { rotation: Math.round(a * 100) / 100, radius: t / 2, decorative: o.decorative ?? true, ...(o.opacity !== undefined ? { opacity: o.opacity } : {}) })
}
/** a check mark centred on (cx, cy), `s` wide */
function tick(c: Ctx, cx: number, cy: number, s: number, color: string) {
  const t = Math.max(3, Math.round(s * 0.16))
  seg(c, cx - s * 0.36, cy + s * 0.02, cx - s * 0.1, cy + s * 0.28, t, color)
  seg(c, cx - s * 0.12, cy + s * 0.28, cx + s * 0.4, cy - s * 0.3, t, color)
}
/** a commit dot: filled (a commit on the line), or hollow with the line colour as its ring */
function commit(c: Ctx, cx: number, cy: number, r: number, color: string, o: { hollow?: boolean; halo?: boolean; decorative?: boolean } = {}) {
  if (o.halo) ([[2.6, 0.08], [1.8, 0.16]] as const).forEach(([k, op]) => shape(c, color, cx - r * k, cy - r * k, r * 2 * k, r * 2 * k, { shape: 'ellipse', opacity: op, decorative: true }))
  shape(c, o.hollow ? c.bodyBg : color, cx - r, cy - r, r * 2, r * 2, { shape: 'ellipse', ...(o.hollow ? { stroke: color, strokeWidth: Math.max(3, Math.round(r * 0.36)) } : {}), decorative: o.decorative ?? true })
}
/** a status chip: a passed stage (green disc with a tick), the running one (violet ring with a pulsing dot) or a queued one (grey ring) */
function status(c: Ctx, cx: number, cy: number, r: number, state: 'done' | 'run' | 'queued') {
  if (state === 'done') { shape(c, greenFill(c), cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', animate: 'card' }); tick(c, cx, cy, r * 1.05, onFill(greenFill(c))) }
  else if (state === 'run') {
    ;([[2.1, 0.07], [1.6, 0.13]] as const).forEach(([k, op]) => shape(c, violet(c), cx - r * k, cy - r * k, 2 * r * k, 2 * r * k, { shape: 'ellipse', opacity: op, decorative: true }))
    shape(c, c.bodyBg, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: violet(c), strokeWidth: Math.max(3, Math.round(r * 0.16)), animate: 'accent' })
    shape(c, violet(c), cx - r * 0.42, cy - r * 0.42, r * 0.84, r * 0.84, { shape: 'ellipse', decorative: true })
  } else shape(c, c.bodyBg, cx - r, cy - r, 2 * r, 2 * r, { shape: 'ellipse', stroke: rule(c), strokeWidth: Math.max(3, Math.round(r * 0.14)), decorative: true })
}

/**
 * The commit graph down the left edge of every content slide: a faint green main line with a commit dot where the heading sits, and a violet feature branch that forks off
 * lower down and merges back (locked decoration).
 */
function rail(c: Ctx, headY?: number) {
  const x = Math.round(c.M * 0.42), bx = Math.round(c.M * 0.72)
  shape(c, dimGreen(c), x - 2, 0, 4, c.H, { decorative: true, opacity: 0.7 })
  if (headY !== undefined) commit(c, x, headY, 9, green(c))
  const y1 = Math.round(c.H * 0.56), y2 = Math.round(c.H * 0.84)
  seg(c, x, y1, bx, y1 + 36, 4, violet(c), { opacity: 0.75 })
  shape(c, violet(c), bx - 2, y1 + 36, 4, y2 - y1 - 72, { decorative: true, opacity: 0.75 })
  seg(c, bx, y2 - 36, x, y2, 4, violet(c), { opacity: 0.75 })
  commit(c, bx, Math.round((y1 + y2) / 2), 6, violet(c))
  commit(c, x, y2, 7, dimGreen(c), { hollow: true })
}
const ground = (c: Ctx, headY?: number) => rail(c, headY)

/** A terminal window: a panel with a darker title bar holding three wordless dots (the last one green). Returns the y where its body starts. */
function term(c: Ctx, x: number, y: number, w: number, h: number, o: { bar?: number } = {}) {
  const bar = o.bar ?? 46
  shape(c, panel(c), x, y, w, h, { radius: 12, stroke: rule(c), strokeWidth: 2, animate: 'card' })
  shape(c, panelBar(c), x + 2, y + 2, w - 4, bar - 2, { radius: 10, decorative: true })
  shape(c, panelBar(c), x + 2, y + bar - 12, w - 4, 12, { decorative: true })
  ;[0, 1, 2].forEach((i) => shape(c, i === 2 ? green(c) : mix(ink(c), c.bodyBg, 0.62), x + 22 + i * 26, y + bar / 2 - 7, 14, 14, { shape: 'ellipse', decorative: true }))
  return y + bar
}

/** The heading of every content slide: a green prompt chevron and the title in the monospace heading font, sentence case. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; maxH?: number } = {}): number {
  const size = o.size ?? 54
  const ps = [para(title)]
  const h = Math.round(Math.min(o.maxH ?? size * 2.5, Math.max(size * 1.2, textNeed(c, 'title', ps, w - 46, size) * 1.04 + 4)))
  shape(c, green(c), x, y + Math.round(size * 0.6) - 15, 20, 30, { shape: 'chevron', animate: 'accent' })
  text(c, 'title', ps, x + 46, y, w - 46, h, size, { weight: 700, tracking: -1, lineHeight: 1.1, min: 36, valign: 'top' })
  return y + h
}
/** the y of the heading's first line (where the rail puts its commit dot) */
const headDot = (c: Ctx, y: number, size = 54) => y + Math.round(size * 0.6)
const sub = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { size?: number; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center'; color?: string } = {}) =>
  text(c, 'heading', [para(t)], x, y, w, h, o.size ?? 24, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.color ? { color: o.color } : {}) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right'; byParagraph?: boolean; weight?: number; min?: number } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 18, { min: o.min ?? 16, animate: o.byParagraph ? undefined : false, color: o.color ?? quiet(c), valign: o.valign ?? 'top', align: o.align ?? 'left', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
const cap = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; size?: number } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, o.size ?? 16, { color: o.color ?? quiet(c), uppercase: true, tracking: 2, weight: 700, min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })
const hair = (c: Ctx, x: number, y: number, w: number) => shape(c, rule(c), x, y, w, 2, { animate: false })
/** the parts of a subtitle written with separators ("Quayside Software · CI/CD review") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)

/** a figure written in words ("1,240", "₹3.2 L", "38 min", "−3%"): its value; null when there is none */
function figureOf(t: string): number | null {
  const m = t.match(/(?<![A-Za-z\d.,])([+−–-])?\s?[₹$€£]?\s?(\d+(?:,\d{2,3})*(?:\.\d+)?)/)
  if (!m) return null
  const v = Number.parseFloat(m[2]!.replace(/,/g, ''))
  if (!Number.isFinite(v)) return null
  return m[1] === '−' || m[1] === '–' || m[1] === '-' ? -v : v
}

/** The slide's picture, in colour, fading into the dark at its inner edge (`side` is where it sits). */
function fadePhoto(c: Ctx, x: number, w: number, side: 'left' | 'right', src?: C<'split-image-text'>) {
  const g = c.bodyBg.slice(0, 7)
  if (!src) {
    if (!c.photo) return false
    picture(c, c.photo, x, 0, w, c.H, { kb: false, radius: 0 })
  } else c.els.push({ type: 'image', id: c.id(), x, y: 0, width: w, height: c.H, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: src.imageAlt, fit: 'cover', clip: 'none', prompt: src.imagePrompt, ...(src.imageUrl ? { src: src.imageUrl } : {}), ...(src.imageAttribution ? { attribution: src.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  const el = c.els[c.els.length - 1] as { type: string; overlay?: unknown; filter?: unknown }
  if (el.type === 'image') {
    el.filter = { brightness: 0.86, contrast: 1.08 }
    el.overlay = side === 'right' ? { from: `${g}FF`, to: `${g}1A`, angle: 90, opacity: 1 } : { from: `${g}1A`, to: `${g}FF`, angle: 90, opacity: 1 }
  }
  shape(c, c.bodyBg, side === 'right' ? x - 4 : x + w - 4, 0, 8, c.H, { decorative: true })
  return true
}

/**
 * The cover's pipeline bar, wordless: `n` capsule chips joined by a line, each with a status mark and two abstract label bars; the first ones passed (ticks), one running
 * (violet), the rest queued; a segmented progress track under them filled to the running chip.
 */
function pipelineBar(c: Ctx, x: number, y: number, w: number, n = 5, done = 3) {
  const gap = 34, ch = 66
  const cw = (w - gap * (n - 1)) / n
  for (let i = 0; i < n; i++) {
    const cx = x + i * (cw + gap)
    const st = i < done ? 'done' : i === done ? 'run' : 'queued'
    if (i > 0) shape(c, i <= done ? dimGreen(c) : rule(c), cx - gap, y + ch / 2 - 2, gap, 4, { decorative: true })
    shape(c, panel(c), cx, y, cw, ch, { radius: ch / 2, stroke: st === 'done' ? dimGreen(c) : st === 'run' ? violet(c) : rule(c), strokeWidth: 2, animate: 'card' })
    status(c, cx + ch / 2, y + ch / 2, 17, st)
    const lx = cx + ch - 4, lw = cw - ch - 20
    if (lw > 30) {
      shape(c, st === 'queued' ? rule(c) : mix(ink(c), c.bodyBg, 0.55), lx, y + ch / 2 - 11, Math.round(lw * [0.82, 0.64, 0.74, 0.7, 0.58][i % 5]!), 8, { radius: 4, decorative: true })
      shape(c, rule(c), lx, y + ch / 2 + 5, Math.round(lw * [0.5, 0.7, 0.44, 0.6, 0.52][i % 5]!), 6, { radius: 3, decorative: true })
    }
  }
  // the progress track: segments filled green up to the running chip, its last segment violet
  const ty = y + ch + 30, segs = 32, sg = 5
  const sw = (w - sg * (segs - 1)) / segs
  const fill = Math.round(((done + 0.5) / n) * segs)
  for (let i = 0; i < segs; i++) shape(c, i < fill - 1 ? green(c) : i === fill - 1 ? violet(c) : rule(c), Math.round(x + i * (sw + sg)), ty, Math.max(2, Math.round(sw)), 10, { radius: 2, decorative: true, opacity: i < fill - 1 ? 0.9 : 1 })
  return ty + 10
}

/** a few wordless "code lines" (rounded bars in quiet tones, one in green) — decoration for an empty corner */
function codeBars(c: Ctx, x: number, y: number, w: number, rows = 6) {
  const lens = [0.62, 0.38, 0.8, 0.5, 0.7, 0.3, 0.56, 0.44]
  for (let i = 0; i < rows; i++) {
    const ind = [0, 1, 1, 2, 1, 0, 1, 2][i]! * 34
    shape(c, i === 2 ? dimGreen(c) : rule(c), x + ind, y + i * 30, Math.round((w - ind) * lens[i % lens.length]!), 10, { radius: 5, decorative: true })
  }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** Title: a green kicker, the name very large in the monospace face, the line under it, the wordless pipeline bar of stage chips, the rest of the subtitle as a status line; the corridor photo on the right fading into the dark. */
function coverTitle(c: Ctx, s: Cover) {
  const pw = c.photo ? Math.round(c.W * 0.42) : 0
  const has = fadePhoto(c, c.W - pw, pw, 'right')
  rail(c, c.M + 23)
  const x = c.M, w = c.W - (has ? pw : 0) - c.M - (has ? 30 : c.M)
  const ps = parts(s.subtitle)
  const kicker = ps.length >= 2 && ps[0]!.length <= 48 ? ps[0]! : ''
  const line = ps.length >= 2 ? ps[1]! : ps[0] ?? ''
  const foot = ps.length >= 3 ? ps.slice(2) : []
  if (kicker) {
    shape(c, green(c), x, c.M + 12, 14, 22, { shape: 'chevron', decorative: true })
    cap(c, kicker, x + 30, c.M + 6, w - 30, 34, { color: green(c), size: 18, valign: 'middle' })
  }
  const size = 128
  const th = Math.round(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 6)))
  const lh = line ? Math.min(110, textNeed(c, 'body', [para(line)], w * 0.92, 22) + 10) : 0
  const footH = foot.length ? 84 : 0
  // the title, its line and the pipeline bar as one block, a little above the middle of the room under the kicker
  const blockH = th + (lh ? 26 + lh : 0) + 70 + 106
  const roomTop = c.M + 70, roomBot = c.bottom - footH
  const ty = Math.round(roomTop + Math.max(0, (roomBot - roomTop - blockH) * 0.42))
  text(c, 'title', [para(s.title)], x, ty, w, th, size, { weight: 700, tracking: -3, lineHeight: 1.04, valign: 'top', min: 56 })
  if (line) body(c, [para(line)], x, ty + th + 26, w * 0.92, lh, { size: 22, color: quiet(c), min: 18 })
  pipelineBar(c, x, ty + th + (lh ? 26 + lh : 0) + 70, Math.min(w, 860))
  if (foot.length) {
    const [first, ...rest] = foot
    commit(c, x + 8, c.bottom - 22, 7, green(c))
    text(c, 'caption', [{ runs: [{ text: first!, bold: true, color: ink(c) }, ...(rest.length ? [{ text: `  ·  ${rest.join('  ·  ')}`, color: quiet(c) }] : [])] }], x + 32, c.bottom - 44, w - 32, 44, 18, { min: 15, valign: 'middle', animate: false })
  }
}

/** Section: the section name large, its line under it, the pipeline bar under that; the photo on the right, or a merge drawn in the commit graph and wordless code lines when there is none. */
function coverSection(c: Ctx, s: Cover) {
  const pw = c.photo ? Math.round(c.W * 0.38) : 0
  const has = fadePhoto(c, c.W - pw, pw, 'right')
  const x = c.M, w = c.W - (has ? pw : 0) - c.M - (has ? 60 : c.M + c.W * 0.3)
  const size = 92
  const th = Math.round(Math.min(size * 3.2, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], w, size) * 1.04 + 4)))
  const sh = s.subtitle ? Math.min(140, textNeed(c, 'body', [para(s.subtitle)], w * 0.9, 22) + 12) : 0
  const y = Math.round((c.H - th - (sh ? 30 + sh : 0) - 140) / 2)
  rail(c, y + Math.round(size * 0.6))
  text(c, 'title', [para(s.title)], x, y, w, th, size, { weight: 700, tracking: -3, lineHeight: 1.05, valign: 'top', min: 48 })
  if (s.subtitle) body(c, [para(s.subtitle)], x, y + th + 30, w * 0.9, sh, { size: 22 })
  pipelineBar(c, x, y + th + (sh ? 30 + sh : 0) + 54, Math.min(w, 760), 4, 2)
  if (!has) {
    const gx = c.W - c.M - c.W * 0.22, top = c.M + 60, bot = c.bottom - 60
    shape(c, dimGreen(c), gx - 2, top, 4, bot - top, { decorative: true })
    seg(c, gx, top + 120, gx + 90, top + 200, 4, violet(c))
    shape(c, violet(c), gx + 88, top + 200, 4, bot - top - 400, { decorative: true })
    seg(c, gx + 90, bot - 200, gx, bot - 120, 4, violet(c))
    ;[top, top + 120, (top + bot) / 2, bot - 120, bot].forEach((yy, i) => commit(c, gx, yy, i === 4 ? 14 : 10, green(c), { hollow: i !== 4, halo: i === 4 }))
    ;[top + 300, bot - 300].forEach((yy) => commit(c, gx + 90, yy, 9, violet(c)))
    codeBars(c, gx + 150, top + 250, c.W - c.M - gx - 150, 8)
  }
}

/** Closing: the closing words very large, the contact lines in a terminal window under them (each after a green prompt); the photo on the right fading into the dark. */
function coverClosing(c: Ctx, s: Cover) {
  const pw = c.photo ? Math.round(c.W * 0.38) : 0
  const has = fadePhoto(c, c.W - pw, pw, 'right')
  rail(c, c.M + 70)
  const x = c.M, w = c.W - (has ? pw : 0) - c.M - (has ? 60 : c.M)
  const ps = parts(s.subtitle).slice(0, 4)
  const rowH = 58
  const winH = ps.length ? 46 + 30 + ps.length * rowH + 22 : 0
  const ty = c.M + 20
  const titleH = c.bottom - ty - (winH ? winH + 60 : 0)
  text(c, 'title', [para(s.title)], x, ty, w, titleH, 120, { weight: 700, tracking: -3, lineHeight: 1.04, valign: winH ? 'bottom' : 'middle', min: 56 })
  if (!ps.length) return
  const wy = c.bottom - winH
  const ww = Math.min(w, 1000)
  const by = term(c, x, wy, ww, winH)
  ps.forEach((p, i) => {
    const y = by + 22 + i * rowH
    shape(c, green(c), x + 30, y + rowH / 2 - 11, 14, 22, { shape: 'chevron', decorative: true })
    const m = p.match(/^([^:]{2,22}):\s+(.+)$/)
    const runs = m ? [{ text: `${m[1]}: `, color: quiet(c) }, { text: m[2]!, color: ink(c) }] : [{ text: p, color: ink(c) }]
    text(c, 'body', [{ runs }], x + 62, y, ww - 92, rowH, 18, { min: 16, valign: 'middle', animate: false })
  })
}

function coverDvp(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a git log: a green main line with one commit per item (hollow rings, the last one the filled HEAD with a halo), a violet branch beside it; each item's name and note to the right. The heading at the left. */
function agendaDvp(c: Ctx, s: C<'agenda'>) {
  ground(c, headDot(c, c.M + 10, 60))
  const lw = inner(c) * 0.34
  head(c, s.title, c.M, c.M + 10, lw, { size: 60, maxH: 340 })
  codeBars(c, c.M + 46, c.bottom - 220, lw - 100, 6)
  const n = s.items.length
  const gx = c.M + inner(c) * 0.44
  const top = c.M + 10
  const rh = Math.min(124, (c.bottom - top) / n)
  const y0 = Math.round(top + (c.bottom - top - rh * n) * 0.5)
  const cy = (i: number) => y0 + i * rh + rh / 2
  shape(c, green(c), gx - 2, cy(0), 4, cy(n - 1) - cy(0), { decorative: true, opacity: 0.85 })
  if (n >= 4) {
    const bx = gx - 52
    seg(c, gx, cy(0), bx, cy(0) + rh * 0.6, 4, violet(c))
    shape(c, violet(c), bx - 2, cy(0) + rh * 0.6, 4, cy(n - 1) - cy(0) - rh * 1.2, { decorative: true })
    seg(c, bx, cy(n - 1) - rh * 0.6, gx, cy(n - 1), 4, violet(c))
    for (let i = 1; i < n - 1; i++) if (i % 2 === 0) commit(c, bx, cy(i), 7, violet(c))
  }
  s.items.forEach((it, i) => {
    const last = i === n - 1
    commit(c, gx, cy(i), last ? 15 : 12, green(c), { hollow: !last, halo: last })
    const tx = gx + 56, tw = c.W - c.M - tx
    if (it.detail && rh >= 88) {
      const lh = Math.round(rh * 0.5)
      sub(c, it.label, tx, cy(i) - lh, tw, lh - 2, { size: 26, valign: 'bottom', ...(last ? { color: green(c) } : {}) })
      body(c, [para(it.detail)], tx, cy(i) + 4, tw, rh / 2 - 8, { size: 16, min: 14 })
    } else sub(c, it.label, tx, cy(i) - rh / 2, tw, rh, { size: 26, valign: 'middle', ...(last ? { color: green(c) } : {}) })
    if (!last) shape(c, rule(c), tx, Math.round(cy(i) + rh / 2), tw, 1, { decorative: true })
  })
}

/** The figures in one wide terminal window: a column per figure split by hairlines, a status dot and the name over each, the value very large in the monospace face (the first in green), a short bar and the note under it. */
function metricsDvp(c: Ctx, s: C<'metrics'>) {
  ground(c, headDot(c, c.M + 10))
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.8)
  const n = s.metrics.length
  const pad = 40
  const cw = inner(c) / n
  const iw = cw - 2 * pad
  const lh = Math.min(110, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], iw - 30, 22))) + 6)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(150, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], iw, 18) : 0))) + 8) : 0
  const need = 46 + pad + lh + 24 + 140 + 30 + (dh ? 20 + dh : 0) + pad
  const room = c.bottom - y0 - 60
  const h = Math.min(room, Math.max(need, Math.round(room * 0.78)))
  const wy = Math.round(y0 + 60 + (room - h) * 0.4)
  const by = term(c, c.M, wy, inner(c), h)
  const free = h - need
  s.metrics.forEach((m, i) => {
    const x = c.M + i * cw
    if (i > 0) shape(c, rule(c), x, by + 30, 2, h - 46 - 60, { decorative: true })
    let y = by + pad + Math.round(free * 0.45)
    commit(c, x + pad + 8, y + 15, 8, i === 0 ? green(c) : violet(c), { halo: i === 0 })
    sub(c, m.label, x + pad + 30, y, iw - 30, lh, { size: 22 })
    y += lh + 24
    text(c, 'metric', [para(m.value)], x + pad, y, iw, 140, 92, { weight: 700, tracking: -3, valign: 'middle', min: 40, ...(i === 0 ? { color: green(c) } : {}) })
    y += 140 + 14
    shape(c, i === 0 ? green(c) : rule(c), x + pad, y, 72, 6, { radius: 3, decorative: true })
    if (m.detail) text(c, 'caption', [para(m.detail)], x + pad, y + 26, iw, dh, 18, { min: 15, color: quiet(c), animate: false })
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title */
function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(x)} ${u}`
}
/** The chart inside a terminal window on the right (its first series green, the second violet); at the left the range, the latest reading very large in green and the takeaway. */
function chartDvp(c: Ctx, s: C<'chart'>) {
  ground(c, headDot(c, c.M + 10))
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.86) + 40
  const lw = Math.round(inner(c) * 0.3)
  const wx = c.M + lw + 56, ww = c.W - c.M - wx
  const by = term(c, wx, y0, ww, c.bottom - y0)
  const v = s.series[0]?.values ?? []
  const single = s.chartType === 'bar' && s.series.length === 1
  let colors: string[]
  let highlight: string[] | undefined
  if (single) { colors = [dimGreen(c), green(c)]; const at = Math.min(v.length, s.labels.length) - 1; highlight = at >= 0 ? [s.labels[at]!] : undefined }
  else if (isPie(s)) { const big = v.indexOf(Math.max(...v)); colors = s.labels.map((_, i) => (i === big ? green(c) : i === (big + 1) % s.labels.length ? violet(c) : mix(rule(c), ink(c), [0.1, 0.3, 0.5, 0.2, 0.4][i % 5]!))) }
  else colors = s.series.map((_, i) => (i === 0 ? green(c) : i === 1 ? violet(c) : mix(rule(c), ink(c), [0.3, 0.5][i % 2]!)))
  const nLeg = isPie(s) ? s.labels.length : s.series.length
  c.els.push({ type: 'chart', id: c.id(), x: wx + 30, y: by + 24, width: ww - 60, height: c.bottom - by - 48, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: nLeg > 1 ? 'bottom' : 'none', ...(s.series.length > 1 || s.labels.length > 6 ? { dataLabels: false } : {}), ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the reading at the left
  const x = c.M + 46, w = lw - 46
  let y = y0
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  if (at >= 0 && v[at] !== undefined) {
    const label = isPie(s) ? (s.labels[at] ?? '') : !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} → ${s.labels[at]}` : (s.labels[at] ?? '')
    cap(c, label, x, y, w, 30, { color: green(c) })
    text(c, 'metric', [para(reading(s, v[at]!))], x, y + 40, w, 120, 84, { weight: 700, tracking: -3, valign: 'middle', min: 40, color: green(c) })
    y += 40 + 120 + 30
    hair(c, x, y, w)
    y += 34
  }
  body(c, [para(s.takeaway)], x, y, w, c.bottom - y, { size: 20, color: ink(c), weight: 500, min: 16 })
}

/** The stages as a running pipeline: a segmented progress track across, a status chip per stage on it (passed stages ticked in green, the last one running in violet), each stage's name and note on a panel under it. */
function processDvp(c: Ctx, s: C<'process'>) {
  ground(c, headDot(c, c.M + 10))
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.82)
  const n = s.steps.length
  const gap = 28
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 28
  const lh = Math.min(100, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], cw - 2 * pad, 26))) + 6)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], cw - 2 * pad, 20))) + 10
  const cardH = Math.min(c.bottom - y0 - 240, Math.max(300, pad + 6 + lh + 14 + dh + pad, Math.round((c.bottom - y0 - 240) * 0.75)))
  const block = 110 + 50 + cardH
  const ty = Math.round(y0 + 70 + Math.max(0, (c.bottom - y0 - 70 - block) * 0.5)) + 40
  const cx = (i: number) => c.M + i * (cw + gap) + cw / 2
  // the track, in segments: green to the last-but-one stage, violet into the last
  const x0 = cx(0), x1 = cx(n - 1)
  const segs = Math.max(12, Math.round((x1 - x0) / 34)), sg = 6
  const sw = (x1 - x0 - sg * (segs - 1)) / segs
  const doneTo = (n - 1.5) / (n - 1)
  for (let i = 0; i < segs; i++) {
    const f = (i + 0.5) / segs
    shape(c, f < (n - 2) / (n - 1) ? green(c) : f < doneTo + 0.001 ? violet(c) : rule(c), Math.round(x0 + i * (sw + sg)), ty - 5, Math.max(2, Math.round(sw)), 10, { radius: 2, decorative: true, opacity: f < (n - 2) / (n - 1) ? 0.85 : 1 })
  }
  s.steps.forEach((st, i) => {
    const last = i === n - 1
    status(c, cx(i), ty, 34, last ? 'run' : 'done')
    const x = c.M + i * (cw + gap), y = ty + 34 + 50
    shape(c, panel(c), x, y, cw, cardH, { radius: 12, stroke: rule(c), strokeWidth: 2, animate: 'card' })
    shape(c, last ? violet(c) : green(c), x + pad, y, 56, 5, { decorative: true })
    shape(c, last ? violet(c) : dimGreen(c), cx(i) - 2, ty + 34, 4, 50, { decorative: true })
    sub(c, st.label, x + pad, y + pad + 6, cw - 2 * pad, lh, { size: 26, ...(last ? { color: violet(c) } : {}) })
    body(c, [para(st.detail)], x + pad, y + pad + 6 + lh + 14, cw - 2 * pad, cardH - (pad + 6 + lh + 14) - pad + 6, { size: 20, min: 15 })
    if (cardH - (pad + 6 + lh + 14 + dh) - pad > 120) codeBars(c, x + pad, y + cardH - pad - 70, cw - 2 * pad, 3)
  })
}

/** the one cell in green: the last column of a "Total" row, else the total row's figure in a column named for a target, else in the first column of figures */
function greenCell(s: C<'table'>): { row: number; column: number } | null {
  if (s.header.length < 2) return null
  const numeric = (i: number) => s.rows.filter((r) => figureOf(r[i] ?? '') !== null).length >= Math.max(2, s.rows.length - 1)
  const cols = s.header.map((_, i) => i).filter((i) => i > 0 && numeric(i))
  if (!cols.length) return null
  const col = cols.find((i) => /target|goal|total|after|new/i.test(s.header[i] ?? '')) ?? cols[0]!
  const total = s.rows.findIndex((r) => /^(total|overall|all)\b/i.test((r[0] ?? '').trim()))
  if (total >= 0 && figureOf(s.rows[total]![col] ?? '') !== null) return { row: total, column: col }
  return null
}
/** The table in a terminal window: a dark header band, open rows on hairlines, the total in green. */
function tableDvp(c: Ctx, s: C<'table'>) {
  ground(c, headDot(c, c.M + 10))
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.84) + 50
  const pad = 30
  const tw = inner(c) - 2 * pad
  const room = c.bottom - y0 - 46 - 2 * pad
  const shares = s.header.map((_, i) => (i === 0 ? (s.header.length > 3 ? 1.6 : 1.3) : 1))
  const f = fitTable(c, s.header, s.rows, tw, room, { max: 34, min: 20, weights: shares })
  const winH = Math.min(c.bottom - y0, f.h + 46 + 2 * pad)
  const wy = Math.round(y0 + Math.max(0, c.bottom - y0 - winH) * 0.3)
  const by = term(c, c.M, wy, inner(c), winH)
  const hl = greenCell(s)
  c.els.push({ type: 'table', id: c.id(), x: c.M + pad, y: by + pad, width: tw, height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.f, columnWidths: f.shares, headerFill: mix(panel(c), green(c), 0.1), headerColor: green(c), rowFill: 'none', altRowFill: 'none', textColor: ink(c), borderColor: rule(c), ...(hl ? { highlights: [{ ...hl, fill: greenFill(c) }] } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
}

/** The two options as a fork in the commit graph: the left one on the green main line, the right one on a violet branch that forks off it; each heading at its branch's first commit, its points as commits down the line. */
function comparisonDvp(c: Ctx, s: C<'comparison'>) {
  ground(c, headDot(c, c.M + 10))
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.84) + 56
  const gap = 90
  const colW = (inner(c) - gap) / 2
  const sides = [s.left, s.right]
  const lane = (i: number) => c.M + 22 + i * (colW + gap)
  const tx = (i: number) => lane(i) + 52, tw = colW - 52 - 10
  const hh = Math.min(120, Math.max(...sides.map((sd) => textNeed(c, 'heading', [para(sd.heading)], tw, 30))) + 6)
  const m = Math.max(s.left.bullets.length, s.right.bullets.length)
  const forkY = y0
  const headY = forkY + 76
  const top = headY + hh + 34
  const rh = Math.min(150, (c.bottom - top) / Math.max(1, m))
  // the fork: the main line comes down to a commit, the branch leaves it to the right
  const colr = [green(c), violet(c)]
  commit(c, lane(0), forkY, 12, green(c), { halo: true })
  shape(c, violet(c), lane(0) + 12, forkY - 2, lane(1) - lane(0) - 52, 4, { decorative: true })
  seg(c, lane(1) - 42, forkY, lane(1), forkY + 42, 4, violet(c))
  sides.forEach((sd, i) => {
    const endY = top + (sd.bullets.length - 0.5) * rh
    shape(c, colr[i]!, lane(i) - 2, i === 0 ? forkY + 12 : forkY + 42, 4, endY - (i === 0 ? forkY + 12 : forkY + 42), { decorative: true, opacity: 0.85 })
    commit(c, lane(i), headY + hh / 2, 14, colr[i]!, { hollow: false })
    sub(c, sd.heading, tx(i), headY, tw, hh, { size: 30, valign: 'middle', color: colr[i]! })
    sd.bullets.forEach((b, j) => {
      const y = top + j * rh
      commit(c, lane(i), y + rh / 2, 9, colr[i]!, { hollow: true })
      body(c, [para(b)], tx(i), y, tw, rh, { size: 22, color: ink(c), valign: 'middle', min: 16 })
      if (j < sd.bullets.length - 1) shape(c, rule(c), tx(i), Math.round(y + rh), tw, 1, { decorative: true })
    })
  })
}

/** The stages as terminal progress bars: each stage's name and note at the left, a segmented bar filled to scale (when every stage has a figure) in dim green, the last stage in full green, its figure at the right. */
function funnelDvp(c: Ctx, s: C<'funnel'>) {
  ground(c, headDot(c, c.M + 10))
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.84) + 56
  const n = s.stages.length
  const vals = s.stages.map((st) => (st.value ? figureOf(st.value) : null))
  const scaled = vals.every((x) => x !== null && x > 0)
  const max = scaled ? Math.max(...(vals as number[])) : 1
  const lw = Math.round(inner(c) * 0.3)
  const vw = 230
  const bx = c.M + lw + 40, bw = c.W - c.M - bx - vw - 30
  const gap = 18
  const rh = Math.min(150, (c.bottom - y0 - gap * (n - 1)) / n)
  const segs = 28, sg = 6
  const sw = (bw - sg * (segs - 1)) / segs
  const bh = Math.min(54, rh * 0.42)
  s.stages.forEach((st, i) => {
    const last = i === n - 1
    const y = y0 + i * (rh + gap)
    const share = scaled ? Math.max(0.035, (vals[i] as number) / max) : 1 - (0.75 * i) / Math.max(1, n - 1)
    const fill = Math.max(1, Math.round(share * segs))
    if (st.detail) {
      const lh = Math.round(rh * 0.44)
      sub(c, st.label, c.M + 46, y, lw - 46, lh, { size: 26, valign: 'bottom', ...(last ? { color: green(c) } : {}) })
      body(c, [para(st.detail)], c.M + 46, y + lh + 4, lw - 46, rh - lh - 4, { size: 16, min: 14 })
    } else sub(c, st.label, c.M + 46, y, lw - 46, rh, { size: 26, valign: 'middle', ...(last ? { color: green(c) } : {}) })
    shape(c, last ? green(c) : dimGreen(c), c.M, y + rh / 2 - 13, 16, 26, { shape: 'chevron', decorative: true })
    const by = Math.round(y + rh / 2 - bh / 2)
    shape(c, panel(c), bx - 12, by - 12, bw + 24, bh + 24, { radius: 10, stroke: rule(c), strokeWidth: 2, animate: 'card' })
    for (let k = 0; k < segs; k++) shape(c, k < fill ? (last ? green(c) : dimGreen(c)) : mix(c.bodyBg, ink(c), 0.08), Math.round(bx + k * (sw + sg)), by, Math.max(2, Math.round(sw)), bh, { radius: 3, decorative: true })
    if (st.value) text(c, 'metric', [para(st.value)], bx + bw + 40, y, vw - 10, rh, 44, { weight: 700, tracking: -1, valign: 'middle', min: 26, animate: false, ...(last ? { color: green(c) } : {}) })
  })
}

/** The steps along a green main line, each one a merge: a violet feature branch forks off before it, runs above the line with a commit on it and merges into the step's commit; the step's name and note on a panel under the line. */
function timelineDvp(c: Ctx, s: C<'timeline'>) {
  ground(c, headDot(c, c.M + 10))
  const y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.84)
  const n = s.steps.length
  const cw = inner(c) / n
  const pad = 26
  const iw = cw - 24 - 2 * pad
  const lh = Math.min(96, Math.max(...s.steps.map((st) => textNeed(c, 'heading', [para(st.label)], iw, 26))) + 6)
  const dh = Math.max(...s.steps.map((st) => textNeed(c, 'body', [para(st.detail)], iw, 20))) + 10
  const cardH = Math.min(c.bottom - y0 - 260, Math.max(300, pad + lh + 12 + dh + pad, Math.round((c.bottom - y0 - 260) * 0.75)))
  const block = 120 + 60 + cardH
  const ly = Math.round(y0 + 140 + Math.max(0, (c.bottom - y0 - 60 - block) * 0.5))
  const cx = (i: number) => c.M + cw * i + 24
  // the main line runs in from the rail
  shape(c, green(c), Math.round(c.M * 0.42), ly - 2, c.W - c.M - Math.round(c.M * 0.42), 4, { decorative: true, opacity: 0.85 })
  s.steps.forEach((st, i) => {
    const last = i === n - 1
    const x = cx(i)
    // the feature branch that merges into this step
    if (i > 0) {
      const fx = x - cw * 0.66, up = ly - 96
      seg(c, fx, ly, fx + 56, up, 4, violet(c))
      shape(c, violet(c), fx + 56, up - 2, x - 56 - fx - 56, 4, { decorative: true })
      seg(c, x - 56, up, x, ly, 4, violet(c))
      commit(c, Math.round((fx + x) / 2), up, 8, violet(c))
    }
    commit(c, x, ly, last ? 16 : 13, green(c), { hollow: !last, halo: last })
    const y = ly + 60
    shape(c, panel(c), x - 24, y, cw - 24, cardH, { radius: 12, stroke: rule(c), strokeWidth: 2, animate: 'card' })
    shape(c, dimGreen(c), x - 2, ly + 16, 4, y - ly - 16, { decorative: true })
    sub(c, st.label, x - 24 + pad, y + pad, iw, lh, { size: 26, ...(last ? { color: green(c) } : {}) })
    body(c, [para(st.detail)], x - 24 + pad, y + pad + lh + 12, iw, cardH - pad - lh - 12 - pad + 6, { size: 20, min: 15 })
    if (cardH - (pad + lh + 12 + dh) - pad > 120) codeBars(c, x - 24 + pad, y + cardH - pad - 70, iw, 3)
  })
}

/** The pillars as parallel CI jobs: from one green commit a bus line fans out to a job per pillar; each job a panel with a passed-check chip on its top edge, its name and its line. The intro under the heading. */
function pillarsDvp(c: Ctx, s: C<'pillars'>) {
  ground(c, headDot(c, c.M + 10))
  let y0 = head(c, s.title, c.M, c.M + 10, inner(c) * 0.84)
  if (s.intro) {
    const ih = Math.min(120, textNeed(c, 'body', [para(s.intro)], inner(c) * 0.7, 18) + 8)
    body(c, [para(s.intro)], c.M + 46, y0 + 16, inner(c) * 0.7, ih, { size: 18 })
    y0 += 16 + ih
  }
  const n = s.pillars.length
  const gap = 30
  const cw = (inner(c) - gap * (n - 1)) / n
  const pad = 36
  const hh = Math.min(110, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad, 28))) + 6)
  const busY = y0 + 60
  const top = busY + 70
  const h = c.bottom - top
  const cx = (i: number) => c.M + i * (cw + gap) + cw / 2
  commit(c, c.M + 22, busY, 12, green(c), { halo: true })
  shape(c, green(c), c.M + 34, busY - 2, cx(n - 1) - c.M - 34, 4, { decorative: true, opacity: 0.85 })
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (cw + gap)
    shape(c, dimGreen(c), cx(i) - 2, busY, 4, top - busY, { decorative: true })
    shape(c, panel(c), x, top, cw, h, { radius: 12, stroke: rule(c), strokeWidth: 2, animate: 'card' })
    status(c, cx(i), top, 26, 'done')
    sub(c, p.heading, x + pad, top + 26 + 34, cw - 2 * pad, hh, { size: 28, align: 'center' })
    body(c, [para(p.detail)], x + pad, top + 26 + 34 + hh + 16, cw - 2 * pad, h - (26 + 34 + hh + 16) - pad, { size: 20, align: 'center', color: mix(ink(c), panel(c), 0.2) })
    codeBars(c, x + pad, c.bottom - pad - 70, cw - 2 * pad, 3)
  })
}

/** One figure very large in green, what it is under it, and the context as passed checks (green ticks); the picture on the left fading into the dark when the slide has one. */
function bigNumberDvp(c: Ctx, s: C<'big-number'>) {
  const pw = c.photo ? Math.round(c.W * 0.38) : 0
  const has = fadePhoto(c, 0, pw, 'left')
  if (!has) rail(c, s.title ? headDot(c, c.M + 10, 48) : undefined)
  const x = has ? pw + 70 : c.M, w = c.W - c.M - x
  const y0 = s.title ? head(c, s.title, x, c.M + 10, w, { size: 48 }) + 20 : c.M
  const n = s.context.length
  const rowH = 76
  const ctxH = n ? n * rowH : 0
  const labelH = Math.min(110, textNeed(c, 'body', [para(s.label)], w * 0.92, 22) + 10)
  const vh = Math.max(180, c.bottom - ctxH - (n ? 44 : 0) - labelH - 20 - y0)
  text(c, 'metric', [para(s.value)], x, y0, w, vh, 230, { weight: 700, tracking: -6, valign: 'bottom', min: 80, color: green(c), lineHeight: 1 })
  body(c, [para(s.label)], x, y0 + vh + 14, w * 0.92, labelH, { size: 22, color: ink(c), weight: 500, min: 18 })
  if (!n) return
  const top = c.bottom - ctxH
  hair(c, x, top - 22, w)
  s.context.forEach((t, i) => {
    const y = top + i * rowH
    status(c, x + 18, y + rowH / 2, 17, 'done')
    body(c, [para(t)], x + 58, y, w - 58, rowH, { size: 18, color: ink(c), valign: 'middle', min: 15 })
  })
}

/** The words large beside a violet bar, the speaker after a green commit dot; the picture on the right fading into the dark. */
function quoteDvp(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the lighter surface as its ground; this design keeps the terminal black of every other slide
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
  const pw = c.photo ? Math.round(c.W * 0.36) : 0
  const has = fadePhoto(c, c.W - pw, pw, 'right')
  rail(c)
  const x = c.M + 60, w = c.W - (has ? pw + 70 : c.M) - x
  const ah = s.attribution ? 110 : 0
  const qh = Math.min(c.bottom - c.M - ah - 60, textNeed(c, 'title', [para(s.quote)], w, 54) * 1.04 + 10)
  const qy = Math.round(c.M + (c.bottom - c.M - qh - ah - 40) * 0.45)
  shape(c, violet(c), c.M, qy + 6, 8, qh - 6, { radius: 4, animate: 'accent' })
  text(c, 'title', [para(s.quote)], x, qy, w, qh, 54, { weight: 700, tracking: -1, lineHeight: 1.2, valign: 'top', min: 30 })
  if (!s.attribution) return
  const y = qy + qh + 40
  commit(c, c.M + 4, y + 22, 10, green(c), { halo: true })
  const m = s.attribution.match(/^([^,—–]+)[,—–]\s*(.+)$/)
  if (m) {
    sub(c, m[1]!.trim(), x, y, w, 44, { size: 26, color: green(c), valign: 'middle' })
    cap(c, m[2]!.trim(), x, y + 52, w, 34)
  } else sub(c, s.attribution, x, y, w, 70, { size: 26, color: green(c) })
}

/** The heading and the points as an open task list (an empty green checkbox before each, the first in ink, the rest quieter) at the left; the picture in a terminal window on the right. */
function splitDvp(c: Ctx, s: C<'split-image-text'>) {
  ground(c, headDot(c, c.M + 10))
  const pw = Math.round(c.W * 0.42)
  const wx = c.W - c.M - pw, wy = c.M + 10, wh = c.bottom - wy
  const by = term(c, wx, wy, pw, wh)
  const ip = 14
  c.els.push({ type: 'image', id: c.id(), x: wx + ip, y: by + ip - 2, width: pw - 2 * ip, height: wy + wh - by - 2 * ip + 2, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: 'none', radius: 6, prompt: s.imagePrompt, ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'kenburns' as const, delay: 0, duration: 24000 } } as never)
  const x = c.M, w = wx - c.M - 70
  const y0 = head(c, s.title, x, c.M + 10, w) + 50
  const n = s.bullets.length
  const rh = Math.min(150, (c.bottom - y0) / Math.max(1, n))
  s.bullets.forEach((b, i) => {
    const y = y0 + i * rh
    const first = i === 0
    shape(c, c.bodyBg, x + 46, y + 8, 34, 34, { radius: 6, stroke: first ? green(c) : dimGreen(c), strokeWidth: 3, animate: 'card' })
    body(c, [para(b)], x + 104, y, w - 104, rh - 12, { size: first ? 22 : 20, color: first ? ink(c) : mix(ink(c), c.bodyBg, 0.18), weight: first ? 600 : 400, min: 16, valign: 'top' })
  })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'dvp-gitlog': { draw: agendaDvp, fits: wide } },
    metrics: { 'dvp-dashboard': { draw: metricsDvp, fits: wide } },
    chart: { 'dvp-trace': { draw: chartDvp, fits: wide } },
    process: { 'dvp-run': { draw: processDvp, fits: wide } },
    table: { 'dvp-console': { draw: tableDvp, fits: wide } },
    comparison: { 'dvp-fork': { draw: comparisonDvp, fits: wide } },
    funnel: { 'dvp-progress': { draw: funnelDvp, fits: wide } },
    timeline: { 'dvp-merges': { draw: timelineDvp, fits: wide } },
    pillars: { 'dvp-jobs': { draw: pillarsDvp, fits: wide } },
    'big-number': { 'dvp-readout': { draw: bigNumberDvp, own: true, fits: wide } },
    quote: { 'dvp-message': { draw: quoteDvp, own: true, fits: wide } },
    'split-image-text': { 'dvp-tasks': { draw: splitDvp, fits: wide } },
  },
  covers: { 'dvp-cover': { draw: coverDvp, fits: wide } },
}
