import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contentImage, contrastRatio, fmt, mix, n2, pal, para, picture, seriesStats, shape, solid, text, textNeed, withUnit, type Ctx, type Cover, type R5Set } from './kit'
import { fitTable } from '../table-fit'
import { textWidth } from '../../text-metrics'

/**
 * Round 10, Technology (docs/TEMPLATE_REDESIGN_PLAN.md "Round 10"): API REFERENCE (light), apr-*, redesigned as a modern API documentation site.
 *  · the signature: a slim docs sidebar down the left of every content slide (a brand mark, a search box and grouped navigation, the page you are on highlighted in indigo);
 *  · dark code panels with syntax-coloured lines (keys indigo, strings amber, numbers green, comments grey), drawn as coloured runs of one text box;
 *  · HTTP method badges (GET green, POST blue, PUT/PATCH amber, DELETE red), response-status chips (200, 401, 429…) and endpoint paths in monospace;
 *  · code words inside sentences (paths, snake_case names, dotted event names, headers) set as inline code: indigo on a pale marker;
 *  · pictures in browser windows (three dots and an address bar); the cover is a request and its JSON response, with no picture.
 * Indigo and amber on white. All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
type Run = Para[number]['runs'][number]
const wide = (c: Ctx) => c.W >= c.H * 1.6
const ink = (c: Ctx) => pal(c).textPrimary
const isDark = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
const quiet = (c: Ctx) => mix(ink(c), c.bodyBg, isDark(c) ? 0.34 : 0.32)
const rule = (c: Ctx) => mix(ink(c), c.bodyBg, 0.86)
/** the indigo of links, the active page and the key figure: the design's primary when it reads on the ground, else its other colours, else the ink */
const indigo = (c: Ctx) => [pal(c).primary, pal(c).secondary, pal(c).accent].find((x) => contrastRatio(x, c.bodyBg) >= 4.5) ?? ink(c)
const amber = (c: Ctx) => pal(c).accent
/** a colour moved away from its background (towards white on a dark one, black on a light one) until it reads at `need` */
function lift(col: string, bg: string, need = 4.5): string {
  const to = contrastRatio(bg, '#FFFFFF') >= contrastRatio(bg, '#000000') ? '#FFFFFF' : '#000000'
  let x = col
  for (let i = 0; i < 16 && contrastRatio(x, bg) < need; i++) x = mix(x, to, 0.12)
  return x
}
/** white or near-black, whichever reads on a fill */
const onFill = (f: string) => (contrastRatio('#FFFFFF', f) >= contrastRatio('#0B0F1A', f) ? '#FFFFFF' : '#0B0F1A')
const tint = (c: Ctx, col: string, t = 0.9) => mix(col, c.bodyBg, t)
const R = Math.round
const SB = 248
/** the content area to the right of the sidebar */
const area = (c: Ctx) => { const x = SB + 80; return { x, w: c.W - c.M - x } }

// ─────────────────────────── code colours ───────────────────────────

/** the dark code panel and its syntax colours, every one readable on the panel */
function syn(c: Ctx) {
  const bg = isDark(c) ? mix(c.bodyBg, '#000000', 0.5) : mix(pal(c).primary, '#0B0D17', 0.86)
  return {
    bg, bar: mix(bg, '#FFFFFF', 0.07), line: mix(bg, '#FFFFFF', 0.12),
    plain: lift('#E6E8F2', bg, 7), punc: lift('#AEB4CF', bg), key: lift(mix(pal(c).primary, '#FFFFFF', 0.5), bg), str: lift(mix(pal(c).accent, '#FFFFFF', 0.2), bg),
    num: lift('#7EE2B8', bg), com: lift('#8D94B8', bg), fn: lift('#93C5FD', bg),
  }
}
type K = 'plain' | 'punc' | 'key' | 'str' | 'num' | 'com' | 'fn'
const ln = (c: Ctx, ...toks: [string, K][]): Para[number] => { const s = syn(c); const runs = toks.filter((t) => t[0]).map(([t, k]): Run => ({ text: t, color: s[k] })); return { runs: runs.length ? runs : [{ text: ' ' }] } }
const IND = '  '
const q = (t: string) => `"${t.replace(/"/g, '\'')}"`
/** a JSON "key": "value" line */
const kv = (c: Ctx, k: string, v: string, last = false, kind: K = 'str') => ln(c, [IND, 'plain'], [q(k), 'key'], [': ', 'punc'], [kind === 'str' ? q(v) : v, kind], [last ? '' : ',', 'punc'])

/** HTTP methods and response codes */
const METHOD: Record<string, string> = { GET: '#15803D', POST: '#1D4ED8', PUT: '#B45309', PATCH: '#B45309', DELETE: '#B91C1C', HEAD: '#6D28D9', OPTIONS: '#475569' }
const isMethod = (t: string) => /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(t.trim())
const statusOf = (t: string) => { const m = t.trim().match(/^([1-5]\d\d)(?:\s|$)/); return m ? Number(m[1]) : null }
const statusCol = (code: number) => (code < 300 ? '#15803D' : code < 400 ? '#1D4ED8' : code < 500 ? '#B45309' : '#B91C1C')

/** words as a URL path or a function name ("Create a key" gives create-a-key / create_a_key) */
const words = (t: string, n: number) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s_-]/g, ' ').split(/[\s_-]+/).filter(Boolean).slice(0, n)
const slug = (t: string, n = 4) => words(t, n).join('-').slice(0, 34).replace(/-$/, '')
const snake = (t: string, n = 3) => words(t, n).join('_').slice(0, 24).replace(/_$/, '')

/** the parts of a subtitle written with separators ("Developer guide · Shipments and tracking") */
const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)

/**
 * A sentence with its code words set as inline code (indigo on a pale marker): emails stay plain; backticked words, METHOD /paths, /paths, snake_case and dotted names,
 * X- and Two-Word headers and "201 Created" status lines are code.
 */
const CODE = /(`[^`]+`|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/[\w/{}.:-]*|(?<![\w/])\/[\w{}.:-]+(?:\/[\w{}.:-]+)*|\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b|\b[a-z][a-z0-9]*(?:\.[a-z][a-z0-9_]*)+\b|\bX-[A-Za-z][\w-]*|\b[A-Z][a-z]+-[A-Z][a-z]+\b|\b[1-5]\d\d [A-Z][a-z]+\b)/g
function codeRuns(c: Ctx, t: string, bg: string, base?: Partial<Run>): Para[number] {
  const hl = mix(indigo(c), bg, isDark(c) ? 0.8 : 0.89)
  const col = lift(isDark(c) ? mix(indigo(c), '#FFFFFF', 0.4) : mix(indigo(c), '#000000', 0.15), hl)
  const runs: Run[] = []
  let at = 0
  for (const m of t.matchAll(CODE)) {
    const w = m[0].replace(/[.,;:!?)]+$/, '')
    const email = /@/.test(w)
    if (email || (w.length < 5 && !w.startsWith('/'))) continue
    if (m.index! > at) runs.push({ text: t.slice(at, m.index), ...base })
    runs.push({ text: w.replace(/`/g, ''), color: col, highlight: hl, ...(base?.bold ? { bold: true } : {}) })
    at = m.index! + w.length
  }
  if (at < t.length) runs.push({ text: t.slice(at), ...base })
  return { runs: runs.length ? runs : [{ text: t, ...base }] }
}

// ─────────────────────────── the signature ───────────────────────────

/** The docs sidebar: a pale indigo strip down the left with a brand mark, a search box and three groups of navigation; one entry (`active`) is the page you are on. Locked decoration. */
function nav(c: Ctx, active: number) {
  const bg = mix(c.bodyBg, indigo(c), isDark(c) ? 0.08 : 0.045)
  const dz = () => -80 + c.els.filter((e) => e.decorative).length
  const d = (fill: string, x: number, y: number, w: number, h: number, o: { radius?: number; stroke?: string } = {}) =>
    shape(c, fill, x, y, w, h, { decorative: true, z: dz(), radius: o.radius ?? 0, ...(o.stroke ? { stroke: o.stroke, strokeWidth: 2 } : {}) })
  d(bg, 0, 0, SB, c.H)
  d(rule(c), SB - 2, 0, 2, c.H)
  d(solid(pal(c).primary), 36, 44, 38, 38, { radius: 10 })
  d(amber(c), 60, 68, 14, 14, { radius: 4 })
  d(mix(ink(c), bg, 0.7), 88, 51, 104, 11, { radius: 6 })
  d(mix(ink(c), bg, 0.84), 88, 70, 64, 8, { radius: 4 })
  d(c.bodyBg, 28, 112, SB - 56, 44, { radius: 10, stroke: rule(c) })
  d(mix(ink(c), bg, 0.84), 46, 129, 84, 10, { radius: 5 })
  d(mix(ink(c), bg, 0.84), SB - 76, 124, 28, 20, { radius: 5 })
  const widths = [118, 92, 138, 80, 124, 100, 86, 132, 74, 110, 96, 120]
  let y = 200, k = 0
  for (const g of [4, 3, 4]) {
    d(mix(ink(c), bg, 0.55), 36, y, 68, 8, { radius: 4 })
    y += 34
    for (let i = 0; i < g; i++, k++) {
      if (k === active) {
        d(mix(bg, indigo(c), 0.13), 20, y - 15, SB - 40, 40, { radius: 8 })
        d(indigo(c), 20, y - 15, 4, 40, { radius: 2 })
        d(indigo(c), 40, y, widths[k % widths.length]!, 10, { radius: 5 })
      } else d(mix(ink(c), bg, 0.8), 40, y, widths[k % widths.length]!, 10, { radius: 5 })
      y += 44
    }
    y += 28
  }
}

/** the heading of every content slide: Space Mono, bold, sentence case, with an optional monospace crumb over it in indigo. Returns the y under it. */
function head(c: Ctx, title: string, x: number, y: number, w: number, o: { size?: number; kicker?: string | undefined; maxH?: number } = {}): number {
  let top = y
  if (o.kicker) { crumb(c, o.kicker, x, top, w); top += 44 }
  const size = o.size ?? 52
  const ps = [para(title)]
  const h = R(Math.min(o.maxH ?? size * 2.6, Math.max(size * 1.25, textNeed(c, 'title', ps, w, size) * 1.04 + 4)))
  text(c, 'title', ps, x, top, w, h, size, { weight: 700, tracking: 0, lineHeight: 1.12, min: 36, valign: 'top' })
  return top + h
}
const crumb = (c: Ctx, t: string, x: number, y: number, w: number) => text(c, 'metric', [para(t)], x, y, w, 32, 20, { weight: 700, color: indigo(c), min: 16, animate: false, valign: 'top', lineHeight: 1.2 })
const sub = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'heading', ps, x, y, w, h, o.size ?? 22, { weight: 700, uppercase: false, tracking: 0, min: 20, animate: false, valign: o.valign ?? 'top', ...(o.color ? { color: o.color } : {}) })
const body = (c: Ctx, ps: Para, x: number, y: number, w: number, h: number, o: { size?: number; color?: string; valign?: 'top' | 'middle' | 'bottom'; weight?: number; min?: number; byParagraph?: boolean } = {}) =>
  text(c, 'body', ps, x, y, w, h, o.size ?? 18, { min: o.min ?? 16, animate: o.byParagraph ? undefined : false, color: o.color ?? ink(c), valign: o.valign ?? 'top', ...(o.byParagraph ? { byParagraph: true } : {}), ...(o.weight ? { weight: o.weight } : {}) })
const cap = (c: Ctx, t: string, x: number, y: number, w: number, h: number, o: { color?: string; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom' } = {}) =>
  text(c, 'caption', [para(t)], x, y, w, h, 16, { color: o.color ?? quiet(c), min: 14, animate: false, align: o.align ?? 'left', valign: o.valign ?? 'top' })

/** A badge or chip with its words in monospace, sized to the words: a method badge (solid fill) or a status chip (pale fill, deep ink). Returns its width. */
function pill(c: Ctx, label: string, x: number, y: number, h: number, fill: string, o: { size?: number; color?: string; right?: boolean; maxW?: number; radius?: number } = {}): number {
  const size = o.size ?? R(h * 0.5)
  const tw = textWidth(label, size, { font: c.theme.fonts.heading, weight: 700 })
  const pw = R(Math.min(o.maxW ?? 9999, tw + h * 0.8 + 6))
  const px = o.right ? x - pw : x
  shape(c, fill, px, y, pw, h, { radius: o.radius ?? 6 })
  text(c, 'metric', [para(label)], px, y, pw, h, size, { align: 'center', valign: 'middle', weight: 700, color: o.color ?? onFill(fill), min: Math.max(12, size - 8), animate: false, lineHeight: 1.1 })
  return pw
}
const methodBadge = (c: Ctx, m: string, x: number, y: number, h: number) => pill(c, m, x, y, h, solid(METHOD[m] ?? pal(c).primary))
/** a pale status chip in a colour's own deep ink */
function chip(c: Ctx, label: string, x: number, y: number, h: number, col: string, o: { right?: boolean; maxW?: number; on?: string } = {}): number {
  const fill = mix(col, o.on ?? c.bodyBg, isDark(c) ? 0.75 : 0.86)
  return pill(c, label, x, y, h, fill, { color: lift(isDark(c) ? mix(col, '#FFFFFF', 0.45) : mix(col, '#000000', 0.25), fill), ...o })
}

/** A dark code window: rounded panel, a title bar with three dots and an optional file name. Returns the area inside, under the bar. */
function codeWin(c: Ctx, x: number, y: number, w: number, h: number, tab?: string) {
  const s = syn(c)
  shape(c, s.bg, x, y, w, h, { radius: 16, animate: 'card' })
  shape(c, s.bar, x, y, w, 52, { radius: 16, decorative: true })
  shape(c, s.bar, x, y + 30, w, 22, { decorative: true })
  ;['#FF5F57', '#FEBC2E', '#28C840'].forEach((col, i) => shape(c, col, x + 24 + i * 24, y + 20, 13, 13, { shape: 'ellipse', decorative: true }))
  if (tab) text(c, 'metric', [para(tab)], x + 110, y + 8, w - 140, 36, 18, { weight: 400, color: s.com, valign: 'middle', min: 14, animate: false })
  return { x: x + 32, y: y + 52 + 26, w: w - 64, h: h - 52 - 26 - 26 }
}
/** lines of code as one text box (monospace, the panel's plain colour, each run in its own syntax colour) */
const code = (c: Ctx, lines: Para, x: number, y: number, w: number, h: number, size = 18) =>
  text(c, 'subtitle', lines, x, y, w, h, size, { weight: 400, color: syn(c).plain, lineHeight: 1.22, min: 14, animate: false, valign: 'top', uppercase: false, tracking: 0 })
const codeNeed = (c: Ctx, lines: Para, w: number, size = 18) => textNeed(c, 'subtitle', lines, w, size) * 1.04 + 6

/** A picture in a browser window: a light frame, three dots and an address bar over the picture (the slide's photo, or the split slide's own picture). False when there is none. */
function photoWin(c: Ctx, x: number, y: number, w: number, h: number, src: { kind: 'photo' } | { kind: 'split'; s: C<'split-image-text'> }): boolean {
  if (src.kind === 'photo' && !c.photo) return false
  const frame = mix(c.bodyBg, ink(c), isDark(c) ? 0.1 : 0.045)
  shape(c, frame, x, y, w, h, { radius: 16, stroke: rule(c), strokeWidth: 2, decorative: true })
  ;['#FF5F57', '#FEBC2E', '#28C840'].forEach((col, i) => shape(c, col, x + 22 + i * 22, y + 19, 12, 12, { shape: 'ellipse', decorative: true }))
  shape(c, c.bodyBg, x + 104, y + 11, w - 208, 28, { radius: 14, decorative: true })
  shape(c, mix(ink(c), c.bodyBg, 0.82), x + 124, y + 21, Math.min(180, w * 0.3), 8, { radius: 4, decorative: true })
  if (src.kind === 'photo') picture(c, c.photo!, x + 10, y + 50, w - 20, h - 60, { radius: 10, kb: false })
  else contentImage(c, src.s, x + 10, y + 50, w - 20, h - 60, 10)
  return true
}

/** a title with its last word in indigo (the cover's "API v2 **reference**") */
function tail(c: Ctx, t: string): Para[number] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return { runs: [{ text: t.trim() }] }
  return { runs: [{ text: w.slice(0, -1).join(' ') + ' ' }, { text: w[w.length - 1]!, color: indigo(c) }] }
}

// ═══════════════════════════ COVERS ═══════════════════════════

/**
 * Code drawn without words: rows of rounded syntax-coloured bars, indented like code. Each row is an indent level and its segments (relative width, colour);
 * `scale` turns the relative widths into pixels. Locked decoration. Returns the y under the last row.
 */
type Seg = [number, K]
function codeBars(c: Ctx, x: number, y: number, rows: [number, ...Seg[]][], scale: number, pitch = 36): number {
  const s = syn(c)
  const col: Record<K, string> = { plain: s.plain, punc: s.punc, key: s.key, str: s.str, num: s.num, com: s.com, fn: s.fn }
  rows.forEach(([indent, ...segs], i) => {
    let bx = x + indent * 36
    for (const [len, k] of segs) {
      const bw = Math.max(10, R(len * scale))
      shape(c, col[k], bx, y + i * pitch, bw, 12, { radius: 6, opacity: k === 'com' ? 0.7 : 0.92, decorative: true })
      bx += bw + 10
    }
  })
  return y + rows.length * pitch
}
/** the JSON-looking body of the cover's response (relative widths) */
const RESPONSE: [number, ...Seg[]][] = [
  [0, [18, 'punc']],
  [1, [110, 'key'], [10, 'punc'], [230, 'str']],
  [1, [80, 'key'], [10, 'punc'], [300, 'str']],
  [1, [130, 'key'], [10, 'punc'], [70, 'num']],
  [1, [96, 'key'], [10, 'punc'], [18, 'punc']],
  [2, [120, 'key'], [10, 'punc'], [190, 'str']],
  [2, [70, 'key'], [10, 'punc'], [90, 'num']],
  [2, [150, 'com']],
  [1, [18, 'punc']],
  [0, [18, 'punc']],
]

/** A request and its response in a code window, drawn without words: a green method badge and a path bar, a divider, a green status chip and a bar, then the response body as syntax-coloured bars. */
function requestWindow(c: Ctx, x: number, w: number, o: { top?: number; bottom?: number } = {}) {
  const s = syn(c)
  const top = o.top ?? c.M, bottom = o.bottom ?? c.bottom
  const pitch = 38
  const h = R(Math.min(bottom - top, 52 + 34 + 46 + 40 + 42 + 40 + RESPONSE.length * pitch + 24))
  const y = R(top + Math.max(0, (bottom - top - h) / 2))
  const inr = codeWin(c, x, y, w, h)
  const scale = inr.w / 560
  // the request: a method badge and a path
  const ty = inr.y + 4
  shape(c, solid('#15803D'), inr.x, ty, 92, 44, { radius: 8, decorative: true })
  shape(c, onFill(solid('#15803D')), inr.x + 22, ty + 17, 48, 10, { radius: 5, opacity: 0.9, decorative: true })
  shape(c, s.plain, inr.x + 112, ty + 16, R(inr.w * 0.5), 12, { radius: 6, opacity: 0.9, decorative: true })
  shape(c, s.line, inr.x, ty + 44 + 22, inr.w, 2, { decorative: true })
  // the response: a status chip and its line
  const ry = ty + 44 + 46
  shape(c, solid('#15803D'), inr.x, ry, 70, 38, { radius: 8, decorative: true })
  shape(c, onFill(solid('#15803D')), inr.x + 18, ry + 14, 34, 10, { radius: 5, opacity: 0.9, decorative: true })
  shape(c, s.num, inr.x + 90, ry + 13, 40, 12, { radius: 6, opacity: 0.92, decorative: true })
  shape(c, s.com, inr.x + 140, ry + 13, R(inr.w * 0.3), 12, { radius: 6, opacity: 0.7, decorative: true })
  const rows = RESPONSE.slice(0, Math.max(3, Math.floor((y + h - 24 - (ry + 38 + 40)) / pitch)))
  codeBars(c, inr.x, ry + 38 + 40, rows, scale, pitch)
  return { y, h }
}

/** Title: a chip with the subtitle's first part, the title very large in Space Mono with its last word indigo, the rest of the subtitle under it, four method-badge shapes as a legend; at the right a request and its response drawn as code bars. No picture. */
function coverTitle(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle)
  const x = c.M, w = R(c.W * 0.4)
  const wx = R(c.W * 0.5), ww = c.W - c.M - wx
  const chipText = ps.length >= 2 && ps[0]!.length <= 40 ? ps[0]! : ''
  const line = (chipText ? ps.slice(1) : ps).join(' · ')
  // a pale indigo card behind the window and an amber block on its corner (depth, no figures)
  shape(c, mix(c.bodyBg, indigo(c), 0.07), wx + 44, c.M - 20, ww + 20, c.H - 2 * c.M + 40, { radius: 28, decorative: true })
  const win = requestWindow(c, wx, ww, { top: c.M + 10, bottom: c.bottom - 10 })
  shape(c, amber(c), wx - 30, win.y + win.h - 44, 64, 64, { radius: 14, decorative: true, z: -1 })
  // the left block (chip, title, line, legend), centred on the slide's height
  const chipH = chipText ? 100 : 0
  const legendH = 40
  const lineH = line ? R(Math.min(170, textNeed(c, 'body', [para(line)], w, 18) * 1.04 + 8)) : 0
  const room = c.bottom - c.M - chipH - legendH - 56 - (lineH ? lineH + 28 : 0)
  const th = R(Math.min(room, Math.max(140, textNeed(c, 'title', [para(s.title)], w, 96) * 1.04 + 8)))
  let y = R(c.M + Math.max(0, (c.bottom - c.M - (chipH + th + (lineH ? lineH + 28 : 0) + 56 + legendH)) / 2))
  if (chipText) {
    const tw = Math.min(w, textWidth(chipText, 20, { font: c.theme.fonts.body, weight: 600 }) + 76)
    shape(c, c.bodyBg, x, y, tw, 48, { radius: 24, stroke: rule(c), strokeWidth: 2 })
    shape(c, amber(c), x + 22, y + 19, 10, 10, { shape: 'ellipse', decorative: true })
    text(c, 'caption', [para(chipText)], x + 44, y, tw - 60, 48, 16, { weight: 600, color: ink(c), valign: 'middle', min: 14, animate: false })
    y += chipH
  }
  text(c, 'title', [tail(c, s.title)], x, y, w, th, 96, { weight: 700, tracking: -1, lineHeight: 1.06, valign: 'top', min: 44 })
  y += th
  if (line) { body(c, [para(line)], x, y + 28, w, lineH, { size: 18, color: quiet(c) }); y += 28 + lineH }
  // the method legend: four badge shapes in the method colours (no words)
  let lx = x
  for (const [m, bw] of [['GET', 74], ['POST', 88], ['PUT', 66], ['DELETE', 104]] as const) {
    const f = solid(METHOD[m]!)
    shape(c, f, lx, y + 56, bw, legendH, { radius: 8, decorative: true })
    shape(c, onFill(f), lx + 18, y + 56 + 15, bw - 36, 10, { radius: 5, opacity: 0.85, decorative: true })
    lx += bw + 12
  }
}

/** Section: the sidebar, a large amber hash, the section name in Space Mono and its line under it; the picture in a browser window at the right when there is one. */
function coverSection(c: Ctx, s: Cover) {
  nav(c, 1)
  const { x, w } = area(c)
  const pw = c.photo ? R(w * 0.42) : 0
  const has = c.photo ? photoWin(c, c.W - c.M - pw, c.M, pw, c.bottom - c.M, { kind: 'photo' }) : false
  const tw = w - (has ? pw + 72 : 0)
  const size = 84
  const th = R(Math.min(c.H * 0.5, Math.max(size * 1.2, textNeed(c, 'title', [para(s.title)], tw, size) * 1.04 + 6)))
  const sh = s.subtitle ? R(Math.min(220, textNeed(c, 'body', [para(s.subtitle)], tw * 0.9, 20) + 12)) : 0
  const hashH = 150
  const y = R((c.H - hashH - th - (sh ? 30 + sh : 0)) / 2)
  // a large amber hash (the docs heading anchor), drawn as four bars
  const hc = lift(amber(c), c.bodyBg, 2.2), hy = y + 14
  shape(c, hc, x + 34, hy, 18, 120, { radius: 4, rotation: 12, decorative: true })
  shape(c, hc, x + 82, hy, 18, 120, { radius: 4, rotation: 12, decorative: true })
  shape(c, hc, x + 6, hy + 30, 124, 18, { radius: 4, decorative: true })
  shape(c, hc, x, hy + 72, 124, 18, { radius: 4, decorative: true })
  text(c, 'title', [para(s.title)], x, y + hashH, tw, th, size, { weight: 700, tracking: -1, lineHeight: 1.08, valign: 'top', min: 40 })
  if (s.subtitle) body(c, [para(s.subtitle)], x, y + hashH + th + 30, tw * 0.9, sh, { size: 20, color: quiet(c) })
}

/** Closing: the closing words very large with the last word indigo, the contact lines as key chips and values; the picture in a browser window at the right (or, without one, the request window). */
function coverClosing(c: Ctx, s: Cover) {
  const ps = parts(s.subtitle).slice(0, 4)
  const x = c.M, w = R(c.W * 0.44)
  const wx = R(c.W * 0.52), ww = c.W - c.M - wx
  shape(c, mix(c.bodyBg, indigo(c), 0.07), wx + 44, c.M - 20, ww + 20, c.H - 2 * c.M + 40, { radius: 28, decorative: true })
  if (!photoWin(c, wx, c.M, ww, c.bottom - c.M, { kind: 'photo' })) requestWindow(c, wx, ww)
  const rowH = 64
  const listH = ps.length * rowH
  const tTop = c.M + 20
  const th = c.bottom - tTop - (listH ? listH + 70 : 0)
  text(c, 'title', [tail(c, s.title)], x, tTop, w, th, 112, { weight: 700, tracking: -1, lineHeight: 1.04, valign: listH ? 'bottom' : 'middle', min: 44 })
  if (!ps.length) return
  const y0 = c.bottom - listH
  shape(c, rule(c), x, y0 - 34, w, 2, { animate: false })
  ps.forEach((p, i) => {
    const y = y0 + i * rowH
    const m = p.match(/^([^:]{2,18}):\s+(.+)$/)
    let vx = x
    if (m) vx = x + Math.max(150, chip(c, m[1]!.toLowerCase(), x, y + 10, 40, pal(c).primary, { maxW: 180 })) + 20
    else { shape(c, indigo(c), x, y + 26, 10, 10, { radius: 2, decorative: true }); vx = x + 30 }
    body(c, [para(m ? m[2]! : p)], vx, y, x + w - vx, rowH - 4, { size: 16, valign: 'middle', weight: 500, min: 14 })
  })
}

function coverApr(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** The contents as a docs table of contents: cards in one or two columns (top to bottom), a hash and a two-digit index in each, the name and its line; the first card is the page you are on. */
function agendaApr(c: Ctx, s: C<'agenda'>) {
  nav(c, 0)
  const { x, w } = area(c)
  const y0 = head(c, s.title, x, c.M, w * 0.8) + 44
  const n = s.items.length
  const cols = n <= 3 ? 1 : 2, rows = Math.ceil(n / cols)
  const gap = 20
  const cw = (w - gap * (cols - 1)) / cols
  const rh = Math.min(cols === 1 ? 200 : 190, (c.bottom - y0 - gap * (rows - 1)) / rows)
  const gapY = rows > 1 ? Math.min(40, (c.bottom - y0 - rh * rows) / (rows - 1)) : 0
  s.items.forEach((it, i) => {
    const col = Math.floor(i / rows), row = i % rows
    const cx = x + col * (cw + gap), cy = y0 + row * (rh + gapY)
    const first = i === 0
    const fill = first ? mix(c.bodyBg, indigo(c), 0.07) : c.bodyBg
    shape(c, fill, cx, cy, cw, rh, { radius: 12, stroke: first ? indigo(c) : rule(c), strokeWidth: 2, animate: 'card' })
    shape(c, amber(c), cx + 28, cy + rh / 2 - 5, 10, 10, { radius: 3, decorative: true })
    text(c, 'metric', [para(n2(i))], cx + 50, cy, 80, rh, 26, { weight: 700, color: first ? lift(indigo(c), fill) : quiet(c), valign: 'middle', min: 18, animate: false })
    const tx = cx + 132, tw = cw - 132 - 64
    // the page's path under its name (the docs link), when the card has room for it
    const path = slug(it.label, 3)
    const withPath = !!path && rh >= 150
    const pathH = withPath ? 40 : 0
    if (it.detail && rh >= 100) {
      const lh = R((rh - pathH) * 0.5)
      sub(c, [para(it.label)], tx, cy + 6, tw, lh - 6, { size: 22, valign: 'bottom' })
      body(c, [para(it.detail)], tx, cy + lh + 4, tw, rh - lh - 14 - pathH, { size: 16, color: quiet(c), min: 14 })
    } else sub(c, [para(it.label)], tx, cy, tw, rh - pathH, { size: 22, valign: 'middle' })
    if (withPath) text(c, 'metric', [para('/' + path)], tx, cy + rh - 52, tw, 32, 18, { weight: 400, color: lift(indigo(c), fill), min: 14, animate: false, valign: 'top' })
    // the link arrow
    shape(c, first ? indigo(c) : mix(ink(c), c.bodyBg, 0.6), cx + cw - 46, cy + rh / 2 - 9, 14, 18, { shape: 'chevron', decorative: true })
  })
}

/** Figures as status tiles: a green dot and the name at the top of each, the value very large in monospace (the first in indigo), its note under it; a thin indigo edge on the first. */
function metricsApr(c: Ctx, s: C<'metrics'>) {
  nav(c, 2)
  const { x, w } = area(c)
  const y0 = head(c, s.title, x, c.M, w * 0.8) + 56
  const n = s.metrics.length
  const gap = 24
  const cw = (w - gap * (n - 1)) / n
  const pad = 32
  const iw = cw - 2 * pad
  const lh = Math.min(100, Math.max(...s.metrics.map((m) => textNeed(c, 'heading', [para(m.label)], iw - 28, 22))) + 6)
  const dh = s.metrics.some((m) => m.detail) ? Math.min(170, Math.max(...s.metrics.map((m) => (m.detail ? textNeed(c, 'caption', [para(m.detail)], iw, 16) : 0))) + 8) : 0
  const vh = 150
  const need = pad + lh + 30 + vh + 40 + (dh ? dh + 24 : 0) + pad
  const ch = Math.min(c.bottom - y0, Math.max(need, R((c.bottom - y0) * 0.5)))
  const top = R(y0 + (c.bottom - y0 - ch) * 0.45)
  const sizes = s.metrics.map((m) => Math.min(108, Math.floor((iw * 0.97) / Math.max(0.3, textWidth(m.value, 1, { font: c.theme.fonts.heading, weight: 700 })))))
  const vs = Math.max(40, Math.min(...sizes))
  s.metrics.forEach((m, i) => {
    const cx = x + i * (cw + gap)
    shape(c, c.bodyBg, cx, top, cw, ch, { radius: 14, stroke: rule(c), strokeWidth: 2, animate: 'card' })
    if (i === 0) shape(c, indigo(c), cx + 14, top, cw - 28, 5, { radius: 3, animate: 'accent' })
    shape(c, i === 0 ? indigo(c) : '#16A34A', cx + pad, top + pad + 9, 12, 12, { shape: 'ellipse', decorative: true })
    sub(c, [para(m.label)], cx + pad + 26, top + pad, iw - 26, lh, { size: 22 })
    const vy = top + pad + lh + 30
    text(c, 'metric', [para(m.value)], cx + pad, vy, iw, vh, vs, { weight: 700, tracking: -1, valign: 'middle', min: 32, lineHeight: 1.05, ...(i === 0 ? { color: indigo(c) } : {}) })
    if (m.detail) {
      const dy = top + ch - pad - dh
      shape(c, rule(c), cx + pad, dy - 20, iw, 2, { animate: false })
      text(c, 'caption', [codeRuns(c, m.detail, c.bodyBg)], cx + pad, dy, iw, dh, 16, { color: quiet(c), min: 14, animate: false })
    }
  })
}

/**
 * The steps as numbered docs steps down a line at the left (the first number filled indigo), each name with its line and its code words as inline code; at the right a code window
 * running the steps as function calls, one per step, ending in 200 OK.
 */
function processApr(c: Ctx, s: C<'process'>) {
  nav(c, 4)
  const { x, w } = area(c)
  const y0 = head(c, s.title, x, c.M, w * 0.8) + 50
  const n = s.steps.length
  const showCode = n <= 6
  const codeW = showCode ? R(w * 0.36) : 0
  const lw = w - (showCode ? codeW + 64 : 0)
  const rh = Math.min(230, (c.bottom - y0) / n)
  const dot = 52
  shape(c, rule(c), x + dot / 2 - 1, y0 + dot / 2, 2, rh * (n - 1), { animate: false })
  s.steps.forEach((st, i) => {
    const y = y0 + i * rh
    const first = i === 0
    const fill = first ? solid(pal(c).primary) : mix(c.bodyBg, indigo(c), 0.12)
    shape(c, fill, x, y, dot, dot, { shape: 'ellipse', animate: 'card' })
    text(c, 'metric', [para(String(i + 1))], x, y, dot, dot, 24, { weight: 700, align: 'center', valign: 'middle', color: first ? onFill(fill) : lift(indigo(c), fill), min: 16, animate: false, lineHeight: 1 })
    const tx = x + dot + 28, tw = lw - dot - 28
    sub(c, [para(st.label)], tx, y + 6, tw, 40, { size: 22 })
    body(c, [codeRuns(c, st.detail, c.bodyBg)], tx, y + 50, tw, rh - 50 - 16, { size: 18, color: quiet(c) })
  })
  if (!showCode) return
  // the steps as code drawn without words: per step a comment bar and a call (its length follows the step's name), then a green result line
  const rows: [number, ...Seg[]][] = []
  s.steps.forEach((st) => {
    rows.push([0, [70, 'com']])
    rows.push([0, [Math.min(300, 90 + st.label.length * 7), 'fn'], [26, 'punc']])
  })
  rows.push([0, [24, 'punc'], [56, 'num'], [44, 'str']])
  const pitch = 40
  const cx = x + lw + 64
  const ch = R(Math.min(c.bottom - y0, 52 + 30 + rows.length * pitch + 20))
  const cy = R(y0 + Math.max(0, (Math.min(c.bottom, y0 + rh * n) - y0 - ch) / 2))
  const inr = codeWin(c, cx, cy, codeW, ch)
  const fit = rows.slice(0, Math.max(1, Math.floor((cy + ch - 20 - (inr.y - 4)) / pitch)))
  codeBars(c, inr.x, inr.y - 4, fit, 1, pitch)
}

/** A docs reference table: a pale indigo header in Space Mono, open rows with a faint zebra, method cells as coloured badges and status codes in their colour, both centred. */
function tableApr(c: Ctx, s: C<'table'>) {
  nav(c, 5)
  const { x, w } = area(c)
  const y0 = head(c, s.title, x, c.M, w * 0.8) + 48
  const half = Math.max(1, Math.ceil(s.rows.length / 2))
  const methodCols = s.header.map((_, i) => i).filter((i) => s.rows.filter((r) => isMethod(r[i] ?? '')).length >= half)
  const statusCols = s.header.map((_, i) => i).filter((i) => /status|code|http/i.test(s.header[i] ?? '') && s.rows.filter((r) => statusOf(r[i] ?? '') !== null).length >= half)
  const highlights: { row: number; column: number; fill: string }[] = []
  s.rows.forEach((r, ri) => {
    for (const ci of methodCols) if (isMethod(r[ci] ?? '')) highlights.push({ row: ri, column: ci, fill: solid(METHOD[r[ci]!.trim()]!) })
    for (const ci of statusCols) { const st = statusOf(r[ci] ?? ''); if (st !== null) highlights.push({ row: ri, column: ci, fill: solid(statusCol(st)) }) }
  })
  const centred = [...methodCols, ...statusCols]
  const aligns = centred.flatMap((ci) => [-1, ...s.rows.map((_, ri) => ri)].map((row) => ({ row, column: ci, h: 'center' as const })))
  const room = c.bottom - y0
  const t = fitTable(c, s.header, s.rows, w, room, { max: 34, min: 20 })
  const y = y0 + R(Math.max(0, room - t.h) * 0.2)
  const headFill = mix(c.bodyBg, indigo(c), 0.09)
  c.els.push({
    type: 'table', id: c.id(), x, y, width: w, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares,
    headerFill: headFill, headerColor: lift(isDark(c) ? mix(indigo(c), '#FFFFFF', 0.4) : mix(indigo(c), '#000000', 0.2), headFill), rowFill: 'none', altRowFill: mix(c.bodyBg, ink(c), isDark(c) ? 0.04 : 0.025), textColor: ink(c), borderColor: rule(c),
    ...(highlights.length ? { highlights: highlights.slice(0, 40) } : {}), ...(aligns.length ? { aligns: aligns.slice(0, 200) } : {}),
    animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The heading and the points as numbered rows at the left (the first number filled indigo, its point in ink and bolder), code words as inline code; the picture in a browser window at the right. */
function splitApr(c: Ctx, s: C<'split-image-text'>) {
  nav(c, 6)
  const { x, w } = area(c)
  const pw = R(w * 0.46)
  photoWin(c, c.W - c.M - pw, c.M, pw, c.bottom - c.M, { kind: 'split', s })
  const tw = w - pw - 64
  const y0 = head(c, s.title, x, c.M, tw) + 48
  const n = s.bullets.length
  const gap = 16
  const rh = Math.min(170, (c.bottom - y0 - gap * (n - 1)) / Math.max(1, n))
  s.bullets.forEach((b, i) => {
    const y = y0 + i * (rh + gap)
    const first = i === 0
    const fill = first ? solid(pal(c).primary) : mix(c.bodyBg, indigo(c), 0.1)
    shape(c, fill, x, y + 2, 48, 48, { radius: 10, animate: 'card' })
    text(c, 'metric', [para(n2(i))], x, y + 2, 48, 48, 20, { weight: 700, align: 'center', valign: 'middle', min: 14, animate: false, color: first ? onFill(fill) : lift(indigo(c), fill), lineHeight: 1 })
    body(c, [codeRuns(c, b, c.bodyBg, first ? { bold: true } : {})], x + 72, y, tw - 72, rh - 10, { size: first ? 19 : 18, color: first ? ink(c) : mix(ink(c), c.bodyBg, 0.14), min: 16 })
    if (i < n - 1) shape(c, rule(c), x + 72, y + rh + gap / 2 - 1, tw - 72, 2, { animate: false })
  })
}

const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(ms)" gives "182 ms") */
function reading(s: C<'chart'>, v: number): string {
  if (s.unit) return withUnit(fmt(v), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(v)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(v)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(v)} ${u}`
}
/** The chart in a bordered dashboard card (the first series in indigo, the second in amber); at the right a code window with the latest reading as a JSON value, the takeaway and the change under it. */
function chartApr(c: Ctx, s: C<'chart'>) {
  nav(c, 7)
  const { x, w } = area(c)
  const range = !isPie(s) && s.labels.length > 1 ? `${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : undefined
  const y0 = head(c, s.title, x, c.M, w * 0.8, { kicker: range && range.length <= 40 ? range : undefined }) + 40
  const pw = R(w * 0.32)
  const cw = w - pw - 40
  shape(c, c.bodyBg, x, y0, cw, c.bottom - y0, { radius: 14, stroke: rule(c), strokeWidth: 2, animate: 'card' })
  const single = s.chartType === 'bar' && s.series.length === 1
  const v = s.series[0]?.values ?? []
  const second = lift(amber(c), c.bodyBg, 2.2)
  let colors: string[]
  let highlight: string[] | undefined
  if (single) { colors = [mix(indigo(c), c.bodyBg, 0.6), indigo(c)]; const at = Math.min(v.length, s.labels.length) - 1; highlight = at >= 0 ? [s.labels[at]!] : undefined }
  else if (isPie(s)) { const big = v.indexOf(Math.max(...v)); colors = s.labels.map((_, i) => (i === big ? indigo(c) : i % 2 ? second : mix(indigo(c), c.bodyBg, [0.4, 0.55, 0.7][i % 3]!))) }
  else colors = s.series.map((_, i) => (i === 0 ? indigo(c) : i === 1 ? second : mix(ink(c), c.bodyBg, [0.45, 0.65][i % 2]!)))
  const nLegend = isPie(s) ? s.labels.length : s.series.length
  c.els.push({ type: 'chart', id: c.id(), x: x + 24, y: y0 + 24, width: cw - 48, height: c.bottom - y0 - 48, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: nLegend > 1 ? 'bottom' : 'none', ...(highlight ? { highlight } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
  // the reading: a small code window with the latest figure
  const px = x + cw + 40
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  const has = at >= 0 && v[at] !== undefined
  let y = y0
  if (has) {
    const sy = syn(c)
    // the reading's name: the slice, or the first series when there are several (the chart's own words); else a key-coloured bar
    const keyName = isPie(s) ? (s.labels[at] ?? '') : s.series.length > 1 ? s.series[0]!.name : ''
    const h = 290
    const inr = codeWin(c, px, y0, pw, h)
    if (keyName) text(c, 'metric', [para(keyName)], inr.x, inr.y - 6, inr.w, 34, 18, { weight: 400, color: sy.key, min: 14, animate: false, valign: 'top' })
    else shape(c, sy.key, inr.x, inr.y + 4, 110, 12, { radius: 6, opacity: 0.92, decorative: true })
    text(c, 'metric', [para(reading(s, v[at]!))], inr.x, inr.y + 32, inr.w, 92, 68, { weight: 700, color: sy.str, valign: 'middle', min: 32, animate: false, lineHeight: 1.05 })
    const where = isPie(s) ? (s.series[0]?.name ?? '') : (s.labels[at] ?? '')
    if (where) text(c, 'metric', [ln(c, [where, 'com'])], inr.x, inr.y + 130, inr.w, 34, 18, { weight: 400, color: sy.com, min: 14, animate: false, valign: 'top' })
    y = y0 + h + 32
  }
  const st = seriesStats(s)
  const change = timeLike(s) && st.change !== undefined && Math.abs(st.change) >= 1 ? `${st.change > 0 ? '+' : '−'}${R(Math.abs(st.change))}%  ${s.labels[0]} → ${s.labels[s.labels.length - 1]}` : ''
  const chH = change ? 70 : 0
  const tps = [codeRuns(c, s.takeaway, c.bodyBg)]
  const th = R(Math.min(c.bottom - y - chH, textNeed(c, 'body', tps, pw, 19) * 1.04 + 8))
  body(c, tps, px, y, pw, th, { size: 19, weight: 500, min: 16 })
  if (change) chip(c, change, px, y + th + 24, 42, pal(c).primary, { maxW: pw })
}

/** One figure very large in monospace and indigo, its name under it, the context in an amber docs callout; the picture in a browser window at the right when the slide has one. */
function bigNumberApr(c: Ctx, s: C<'big-number'>) {
  nav(c, 8)
  const { x, w } = area(c)
  const pw = c.photo ? R(w * 0.4) : 0
  const has = c.photo ? photoWin(c, c.W - c.M - pw, c.M, pw, c.bottom - c.M, { kind: 'photo' }) : false
  const tw = w - (has ? pw + 64 : 0)
  const y0 = s.title ? head(c, s.title, x, c.M, tw, { size: 48, maxH: 130 }) + 16 : c.M
  const n = s.context.length
  const fill = mix(amber(c), c.bodyBg, isDark(c) ? 0.8 : 0.86)
  const ctxPs = s.context.map((t) => codeRuns(c, t, fill))
  const cTextW = tw - 40 - 32
  const cNeed = n ? Math.min(380, textNeed(c, 'body', ctxPs.map((p) => ({ ...p, list: 'bullet' as const })), cTextW, 17) * 1.04 + 8) : 0
  const cH = n ? R(cNeed + 52) : 0
  const labelH = R(Math.min(130, textNeed(c, 'body', [para(s.label)], tw, 20) * 1.04 + 8))
  const room = c.bottom - y0 - (n ? cH + 36 : 0) - labelH - 14
  const size = Math.max(60, Math.min(220, room / 1.08, Math.floor((tw * 0.96) / Math.max(0.3, textWidth(s.value, 1, { font: c.theme.fonts.heading, weight: 700 })))))
  // the figure and its name sit in the middle of the room between the heading and the callout
  const vh = R(Math.min(room, size * 1.12))
  const vy = R(y0 + (room - vh) * 0.5)
  text(c, 'metric', [para(s.value)], x, vy, tw, vh, size, { weight: 700, tracking: -2, valign: 'bottom', min: Math.min(size, 48), color: indigo(c), lineHeight: 1.02 })
  body(c, [para(s.label)], x, vy + vh + 14, tw, labelH, { size: 20, weight: 500, min: 16 })
  if (!n) return
  const cy = c.bottom - cH
  shape(c, fill, x, cy, tw, cH, { radius: 12, animate: 'card' })
  shape(c, lift(amber(c), c.bodyBg, 2), x, cy, 7, cH, { radius: 3, animate: false })
  body(c, ctxPs.map((p) => ({ ...p, list: 'bullet' as const })), x + 40, cy + 26, cTextW, cH - 52, { size: 17, min: 15, byParagraph: true })
}

/** Each pillar as a card with a dark code band holding its name in monospace (a coloured status dot before it), its line under the band with code words as inline code; the intro under the heading. */
function pillarsApr(c: Ctx, s: C<'pillars'>) {
  nav(c, 9)
  const { x, w } = area(c)
  let y0 = head(c, s.title, x, c.M, w * 0.8)
  if (s.intro) {
    const ih = R(Math.min(150, textNeed(c, 'body', [para(s.intro)], w * 0.8, 18) * 1.04 + 6))
    body(c, [codeRuns(c, s.intro, c.bodyBg)], x, y0 + 16, w * 0.8, ih, { size: 18, color: quiet(c) })
    y0 += 16 + ih
  }
  const top = y0 + 44
  const n = s.pillars.length
  const gap = 24
  const cw = (w - gap * (n - 1)) / n
  const pad = 28
  const sy = syn(c)
  const hh = R(Math.min(130, Math.max(...s.pillars.map((p) => textNeed(c, 'heading', [para(p.heading)], cw - 2 * pad - 26, 20))) + 44))
  const dNeed = Math.max(...s.pillars.map((p) => textNeed(c, 'body', [para(p.detail)], cw - 2 * pad, 20))) * 1.04 + 8
  const ch = R(Math.min(c.bottom - top, Math.max((c.bottom - top) * 0.55, hh + 30 + dNeed + 100)))
  const dots = ['#16A34A', solid(pal(c).primary), lift(amber(c), sy.bg, 3), '#DC2626']
  s.pillars.forEach((p, i) => {
    const cx = x + i * (cw + gap)
    shape(c, c.bodyBg, cx, top, cw, ch, { radius: 14, stroke: rule(c), strokeWidth: 2, animate: 'card' })
    shape(c, sy.bg, cx, top, cw, hh, { radius: 14, animate: 'card' })
    shape(c, sy.bg, cx, top + hh - 20, cw, 20, { decorative: true })
    shape(c, dots[i % dots.length]!, cx + pad, top + hh / 2 - 6, 12, 12, { shape: 'ellipse', decorative: true })
    sub(c, [para(p.heading)], cx + pad + 26, top, cw - 2 * pad - 26, hh, { size: 20, color: sy.plain, valign: 'middle' })
    body(c, [codeRuns(c, p.detail, c.bodyBg)], cx + pad, top + hh + 30, cw - 2 * pad, ch - hh - 30 - 70, { size: 20, color: mix(ink(c), c.bodyBg, 0.12) })
    text(c, 'metric', [para(n2(i))], cx + pad, top + ch - 58, 120, 34, 18, { weight: 700, color: quiet(c), min: 14, animate: false, valign: 'top' })
  })
}

/** The two sides as a split diff: a header bar with a − or + badge over each, every point a tinted row with a line number and its sign in the gutter (red on the left, green on the right). */
function comparisonApr(c: Ctx, s: C<'comparison'>) {
  nav(c, 10)
  const { x, w } = area(c)
  const y0 = head(c, s.title, x, c.M, w * 0.8) + 44
  const gap = 32
  const pw = (w - gap) / 2
  const hh = 76
  const sides = [{ side: s.left, col: '#B91C1C', sign: '−' }, { side: s.right, col: '#15803D', sign: '+' }]
  const iw = pw - 96 - 28
  const needs = sides.map(({ side }) => side.bullets.map((b) => textNeed(c, 'body', [para(b)], iw, 20) * 1.04 + 26))
  const room = c.bottom - y0 - hh - 24
  // row i is as tall on both sides (the taller of the two), and the rows grow (up to 1.8 times what their words need) towards the room; the gaps between them stay 8
  const nRows = Math.max(...needs.map((ns) => ns.length))
  const rowNeed = Array.from({ length: nRows }, (_, i) => Math.max(...needs.map((ns) => ns[i] ?? 0)))
  const sum = rowNeed.reduce((a, b) => a + b, 0)
  const k = Math.min(1.8, (room - 8 * Math.max(0, nRows - 1)) / Math.max(1, sum))
  const used = rowNeed.reduce((a, b) => a + R(b * k), 0) + 8 * Math.max(0, nRows - 1)
  const ph = R(Math.min(c.bottom - y0, hh + 16 + used + 20))
  sides.forEach(({ side, col, sign }, si) => {
    const px = x + si * (pw + gap)
    shape(c, c.bodyBg, px, y0, pw, ph, { radius: 14, stroke: rule(c), strokeWidth: 2, animate: 'card' })
    const hf = mix(col, c.bodyBg, isDark(c) ? 0.8 : 0.9)
    shape(c, hf, px, y0, pw, hh, { radius: 14, animate: 'card' })
    shape(c, hf, px, y0 + hh - 16, pw, 16, { decorative: true })
    const bf = solid(col)
    shape(c, bf, px + 24, y0 + hh / 2 - 19, 38, 38, { radius: 8 })
    text(c, 'metric', [para(sign)], px + 24, y0 + hh / 2 - 19, 38, 38, 26, { weight: 700, align: 'center', valign: 'middle', color: onFill(bf), min: 18, animate: false, lineHeight: 1 })
    sub(c, [para(side.heading)], px + 80, y0, pw - 104, hh, { size: 22, valign: 'middle' })
    let y = y0 + hh + 16
    side.bullets.forEach((b, i) => {
      const rh = R(rowNeed[i]! * k)
      const rf = mix(col, c.bodyBg, isDark(c) ? 0.86 : 0.95)
      shape(c, rf, px + 2, y, pw - 4, rh, { animate: 'card' })
      text(c, 'metric', [{ runs: [{ text: String(i + 1).padStart(2, ' '), color: lift(quiet(c), rf) }, { text: `  ${sign}`, color: lift(col, rf) }] }], px + 20, y, 70, rh, 18, { weight: 400, color: lift(quiet(c), rf), valign: 'middle', min: 14, animate: false })
      body(c, [codeRuns(c, b, rf)], px + 96, y + 13, iw, rh - 26, { size: 20, valign: 'middle', min: 14 })
      y += rh + 8
    })
  })
}

/** A changelog: the version tag (the label before "·") as a monospace badge at the left, a line of dots down the middle, a status chip coloured by its word (retired red, current green, beta amber) and the notes at the right. */
function timelineApr(c: Ctx, s: C<'timeline'>) {
  nav(c, 3)
  const { x, w } = area(c)
  const y0 = head(c, s.title, x, c.M, w * 0.8) + 50
  const n = s.steps.length
  const rh = Math.min(190, (c.bottom - y0) / n)
  const tagW = 260
  const lx = x + tagW + 44
  const split = s.steps.map((st) => { const m = st.label.match(/^(.{1,24}?)\s*[·|:–—]\s+(.{1,28})$/); return m ? { tag: m[1]!, state: m[2]! } : { tag: st.label, state: '' } })
  const hot = Math.max(0, split.findIndex((p) => /current|live|stable|now|\bga\b|active/i.test(p.state)))
  const hi = split.some((p) => /current|live|stable|now|\bga\b|active/i.test(p.state)) ? hot : n - 1
  shape(c, rule(c), lx + 9, y0 + 22, 2, rh * (n - 1), { animate: false })
  s.steps.forEach((st, i) => {
    const y = y0 + i * rh
    const { tag, state } = split[i]!
    const on = i === hi
    const tf = on ? solid(pal(c).primary) : mix(c.bodyBg, indigo(c), 0.1)
    pill(c, tag, x + tagW, y + 2, 42, tf, { right: true, maxW: tagW, color: on ? onFill(tf) : lift(indigo(c), tf), size: 20 })
    shape(c, on ? indigo(c) : c.bodyBg, lx, y + 12, 20, 20, { shape: 'ellipse', stroke: on ? indigo(c) : mix(ink(c), c.bodyBg, 0.5), strokeWidth: 3, decorative: true })
    let dy = y
    if (state) {
      const col = /retir|deprecat|sunset|end|removed|off/i.test(state) ? '#B91C1C' : /current|live|stable|now|\bga\b|active/i.test(state) ? '#15803D' : /beta|preview|alpha|next|soon|planned/i.test(state) ? '#B45309' : pal(c).primary
      chip(c, state, lx + 44, y + 4, 36, col, { maxW: w - tagW - 88 })
      dy = y + 50
    }
    body(c, [codeRuns(c, st.detail, c.bodyBg)], lx + 44, dy, x + w - lx - 44, y + rh - dy - 14, { size: 18, color: state ? quiet(c) : ink(c), valign: 'top' })
  })
}

/** The words in a large indigo docs callout (an indigo edge and an opening mark), the speaker under them; the picture in a browser window at the right. */
function quoteApr(c: Ctx, s: C<'quote'>) {
  // a quote slide is given the lighter surface as its ground; this design keeps its white page
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
  nav(c, 11)
  const { x, w } = area(c)
  const pw = c.photo ? R(w * 0.36) : 0
  const has = c.photo ? photoWin(c, c.W - c.M - pw, c.M, pw, c.bottom - c.M, { kind: 'photo' }) : false
  const tw = w - (has ? pw + 64 : 0)
  const fill = mix(indigo(c), c.bodyBg, isDark(c) ? 0.85 : 0.93)
  const pad = 56
  const qw = tw - pad - 40
  const qNeed = Math.min(c.bottom - c.M - 300, textNeed(c, 'quote', [para(s.quote)], qw, 40) * 1.06 + 10)
  const aH = s.attribution ? 90 : 0
  const markH = 110
  const bh = R(pad + markH + qNeed + (aH ? 30 + aH : 0) + pad - 30)
  const by = R(c.M + Math.max(0, (c.bottom - c.M - bh) / 2))
  shape(c, fill, x, by, tw, bh, { radius: 14, animate: 'card' })
  shape(c, indigo(c), x, by, 8, bh, { radius: 3, animate: false })
  text(c, 'metric', [para('“')], x + pad - 6, by + pad - 30, 140, markH + 10, 160, { weight: 700, color: lift(indigo(c), fill, 3), valign: 'top', min: 90, animate: false, lineHeight: 1 })
  const qy = by + pad + markH - 30
  text(c, 'quote', [para(s.quote)], x + pad, qy, qw, qNeed, 40, { weight: 500, lineHeight: 1.25, min: 26, valign: 'top', color: ink(c) })
  if (!s.attribution) return
  const ay = qy + qNeed + 30
  const m = s.attribution.match(/^([^,—–]{2,50})[,—–]\s*(.+)$/)
  const dash: Run = { text: '— ', color: lift(indigo(c), fill) }
  const ps: Para = m ? [{ runs: [dash, { text: m[1]!.trim(), bold: true }] }, { runs: [{ text: m[2]!.trim(), color: lift(quiet(c), fill) }] }] : [{ runs: [dash, { text: s.attribution, bold: true }] }]
  body(c, ps, x + pad, ay, qw, aH, { size: 18, min: 15, valign: 'top' })
}

export const SET: R5Set = {
  variants: {
    agenda: { 'apr-toc': { draw: agendaApr, fits: wide } },
    metrics: { 'apr-status': { draw: metricsApr, fits: wide } },
    process: { 'apr-steps': { draw: processApr, fits: wide } },
    table: { 'apr-ref': { draw: tableApr, fits: wide } },
    'split-image-text': { 'apr-window': { draw: splitApr, fits: wide } },
    chart: { 'apr-trace': { draw: chartApr, fits: wide } },
    'big-number': { 'apr-limit': { draw: bigNumberApr, own: true, fits: wide } },
    pillars: { 'apr-events': { draw: pillarsApr, fits: wide } },
    comparison: { 'apr-diff': { draw: comparisonApr, fits: wide } },
    timeline: { 'apr-changelog': { draw: timelineApr, fits: wide } },
    quote: { 'apr-callout': { draw: quoteApr, own: true, fits: wide } },
  },
  covers: { 'apr-cover': { draw: coverApr, fits: wide } },
}
