import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { accentOn, chartEl, contrastRatio, fmt, inkOn, inner, mix, n2, onBg, pal, para, seriesStats, shape, solid, strong, text, textNeed, withUnit, type Cover, type Ctx, type R5Set } from './kit'
import { fitTable } from '../table-fit'

/**
 * Round 7, Marketing (docs/TEMPLATE_REDESIGN_PLAN.md "Round 7"): the compositions of one template, none shared with any other.
 *  · BLUEMARK (light)  bmk-*  a corporate brand strategy in deep navy and mustard on white: solid navy blocks that overlap photographs and bleed off the edges,
 *    very heavy two-line headings ending in a yellow full stop, yellow used sparingly (a bar, a figure, a table's header row), sharp rectangles everywhere.
 *  · the cover and the closing: a photograph under a navy wash (strong behind the words, lighter at the right so the picture shows), the title giant (the cover's in two-colour capitals, the closing's lower-case);
 *    the section: the title huge on white, a navy block, a tall yellow bar and the picture overlapping both on the right.
 * Colours come from the design (its primary is the navy, its accent the yellow), so every composition also reads in any other template.
 * All need a wide (16:9) canvas; elsewhere the slide type's default composition is used.
 */
type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
type Para = TextElement['paragraphs']
const wide = (c: Ctx) => c.W >= c.H * 1.6

// ── the navy, the yellow, and the pieces every slide is built from ─────────────

/** the solid navy of the blocks (the design's primary, made a fill text can sit on) */
const NAVY = (c: Ctx) => solid(pal(c).primary)
/** the yellow highlight (the design's accent) */
const YEL = (c: Ctx) => pal(c).accent
/** the words on a navy block */
const onN = (c: Ctx) => onBg(c, NAVY(c))
/** the yellow as it reads on a navy block */
const yOnN = (c: Ctx) => accentOn(c, NAVY(c))
/** the heading ink on the white body */
const ink = (c: Ctx) => strong(c)
/** a pale navy wash (the quiet cells) */
const pale = (c: Ctx) => mix(NAVY(c), c.bodyBg, 0.92)
/** the yellow full stop of every heading: the accent where it shows on the ground at all, else the heading's own colour */
const dotOn = (c: Ctx, bg: string, fallback: string) => (contrastRatio(YEL(c), bg) >= 1.4 ? (bg === c.bodyBg ? YEL(c) : accentOn(c, bg)) : fallback)
/** a second navy for a picture-less cover: a step AWAY from the words' colour, so the words on it read even better */
const shadeAway = (c: Ctx) => mix(NAVY(c), contrastRatio(onN(c), '#FFFFFF') < 2 ? '#000000' : '#FFFFFF', 0.12)
const hexa = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`
const paras = (t: string | string[], list?: 'bullet') => (Array.isArray(t) ? t : [t]).map((x) => para(x, list))
const need = (c: Ctx, role: TextElement['role'], p: Para, w: number, size: number) => textNeed(c, role, p, w, size)
const pick = (sizes: number[], ok: (f: number) => boolean) => sizes.find(ok) ?? sizes[sizes.length - 1]!
const BODY = [26, 24, 22, 20, 18, 16]

/** a heading's words with the yellow full stop after them (none when it already ends in a mark) */
function dotted(c: Ctx, t: string, bg = c.bodyBg, color = ink(c), fit?: { w: number; size: number }): Para {
  const s = t.trim()
  const dot = /[.!?…:;]$/.test(s) ? [] : [{ text: '.', color: dotOn(c, bg, color) }]
  const one: Para = [{ runs: [{ text: s }, ...dot] }]
  // a short heading that wraps is broken into two lines of about the same length ("Brand / identity."), never one word left alone on the last line
  const n = s.split(/\s+/).length
  if (!fit || n < 2 || n > 8) return one
  const h1 = textNeed(c, 'title', one, fit.w, fit.size), line = textNeed(c, 'title', [para('Mg')], fit.w, fit.size)
  if (h1 < line * 1.5) return one
  const [a, b] = twoLines(s)
  const two: Para = [{ runs: [{ text: a }] }, { runs: [{ text: b }, ...dot] }]
  return textNeed(c, 'title', two, fit.w, fit.size) <= h1 + fit.size * 0.8 ? two : one
}
/** the heavy, tightly led heading (navy on white; white on a navy block) */
function head(c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, o: { onNavy?: boolean; valign?: 'top' | 'middle' | 'bottom'; min?: number } = {}) {
  const color = o.onNavy ? onN(c) : ink(c)
  const el = text(c, 'title', dotted(c, t, o.onNavy ? NAVY(c) : c.bodyBg, color, { w, size }), x, y, w, h, size, { color, lineHeight: 1.0, min: o.min ?? 44, valign: o.valign ?? 'top', uppercase: false, tracking: -1 })
  el.paraGap = 0
  return el
}
const headNeed = (c: Ctx, t: string, w: number, size: number) => need(c, 'title', dotted(c, t, c.bodyBg, ink(c), { w, size }), w, size)
/** body words */
function words(c: Ctx, t: string | string[], x: number, y: number, w: number, h: number, size: number, o: { color?: string; list?: 'bullet'; bold?: boolean; valign?: 'top' | 'middle' | 'bottom'; align?: 'left' | 'center' | 'right' } = {}) {
  return text(c, 'body', paras(t, o.list), x, y, w, h, size, { color: o.color ?? 'textPrimary', min: 20, valign: o.valign ?? 'top', align: o.align ?? 'left', animate: false, ...(o.bold ? { weight: 700 } : {}), ...(o.list ? { byParagraph: true } : {}) })
}
/** the height of small spaced bold capitals (measured as capitals, a little narrower for the spacing) */
const capsNeed = (c: Ctx, t: string, w: number, size: number) => need(c, 'caption', [para(t.toUpperCase())], w * 0.86, size)
const wordsNeed = (c: Ctx, t: string | string[], w: number, size: number, list?: 'bullet') => need(c, 'body', paras(t, list), w, size)
/** a bold label (a block's name) */
const label = (c: Ctx, t: string, x: number, y: number, w: number, h: number, size: number, color: string, align: 'left' | 'center' = 'left') =>
  text(c, 'heading', [para(t)], x, y, w, h, size, { color, min: 20, align, valign: 'top', animate: false, uppercase: false, tracking: 0, weight: 800 })
/** small bold capitals (the running labels) */
const caps = (c: Ctx, t: string, x: number, y: number, w: number, h: number, color: string, align: 'left' | 'center' | 'right' = 'left', valign: 'top' | 'middle' = 'top') =>
  text(c, 'caption', [para(t)], x, y, w, h, 16, { color, uppercase: true, tracking: 2, weight: 700, min: 16, align, valign, animate: false })
/** a solid navy block */
const block = (c: Ctx, x: number, y: number, w: number, h: number, animate: false | 'card' = 'card') => shape(c, NAVY(c), x, y, w, h, { animate })
/** a yellow bar (an ornament: no words on it) */
const bar = (c: Ctx, x: number, y: number, w: number, h: number) => shape(c, YEL(c), x, y, w, h, { decorative: true })

/** a photograph, sharp-cornered, optionally under a navy wash and pointed at part of the picture */
type Pic = { src?: string | undefined; alt: string; prompt?: string | undefined; attribution?: { source: string; license: string; url?: string | undefined } | undefined }
function photo(c: Ctx, p: Pic, x: number, y: number, w: number, h: number, o: { wash?: [number, number]; focus?: { x: number; y: number }; delay?: number } = {}) {
  const n = NAVY(c)
  c.els.push({
    type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: p.alt, fit: 'cover', clip: 'none', radius: 0,
    ...(p.src ? { src: p.src } : {}), ...(p.prompt ? { prompt: p.prompt } : {}), ...(p.attribution ? { attribution: p.attribution } : {}),
    ...(o.focus ? { focus: o.focus } : {}),
    ...(o.wash ? { overlay: { from: hexa(n, o.wash[0]), to: hexa(n, o.wash[1]), angle: 90, opacity: 1 } } : {}),
    animation: { type: 'fade-up', delay: o.delay ?? 0, duration: 800 },
  } as never)
}
const contentPic = (s: C<'split-image-text'>): Pic => ({ src: s.imageUrl, alt: s.imageAlt, prompt: s.imagePrompt, attribution: s.imageAttribution })

/** a subtitle's parts: "Brand · what it is · date" */
const partsOf = (sub: string | undefined) => (sub ?? '').split(/\s+[·|•]\s+/).map((t) => t.trim()).filter(Boolean)
/** a title in two lines of about the same length */
function twoLines(t: string): [string, string] {
  const w = t.trim().split(/\s+/)
  if (w.length < 2) return ['', t.trim()]
  let best = 1, score = Infinity
  for (let k = 1; k < w.length; k++) {
    const a = w.slice(0, k).join(' ').length, b = w.slice(k).join(' ').length
    const sc = Math.abs(a - b) + (a > b ? 1 : 0)
    if (sc < score) { score = sc; best = k }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')]
}
/** the largest capital size at which the longest word still fits the width on its own line */
const capFor = (t: string, w: number, max: number) => Math.max(56, Math.min(max, Math.floor(w / (0.82 * Math.max(4, ...t.split(/\s+/).map((x) => [...x].length))))))

/** the label at the lower right with a short hairline above it (on the navy covers) */
function cornerLabel(c: Ctx, t: string) {
  const w = Math.round(c.W * 0.3)
  shape(c, onN(c), c.W - c.M - 70, c.H - c.M - 58, 70, 3, { decorative: true })
  caps(c, t, c.W - c.M - w, c.H - c.M - 40, w, 44, onN(c), 'right')
}

// ═══════════════════════════ COVERS ═══════════════════════════

/** The cover: the picture under a heavy navy wash; the title giant in capitals, its first line yellow and its second white with a yellow full stop; the subtitle at the top right, the brand at the lower right. */
function coverTitle(c: Ctx, s: Cover) {
  block(c, 0, 0, c.W, c.H, false)
  if (c.photo) photo(c, c.photo, 0, 0, c.W, c.H, { wash: [0.72, 0.56] })
  else shape(c, shadeAway(c), Math.round(c.W * 0.62), 0, c.W - Math.round(c.W * 0.62), c.H, { decorative: true })
  const parts = partsOf(s.subtitle)
  const brand = parts.length >= 2 && parts[0]!.length <= 40 ? parts[0] : undefined
  const rest = brand ? parts.slice(1) : parts
  const rx = Math.round(c.W * 0.6), rw = c.W - c.M - rx
  let topH = 0
  if (rest.length >= 2) {
    const kh = Math.min(110, need(c, 'heading', [para(rest[0]!)], rw, 24) + 6)
    label(c, rest[0]!, rx, c.M, rw, kh, 24, yOnN(c))
    const ph = Math.min(170, wordsNeed(c, rest.slice(1).join(' · '), rw, 18) + 6)
    words(c, rest.slice(1).join(' · '), rx, c.M + kh + 12, rw, ph, 18, { color: onN(c) })
    topH = kh + 12 + ph
  } else if (rest.length === 1) {
    topH = Math.min(200, wordsNeed(c, rest[0]!, rw, 20) + 6)
    words(c, rest[0]!, rx, c.M, rw, topH, 20, { color: onN(c) })
  }
  if (brand) cornerLabel(c, brand)
  const [l1, l2] = twoLines(s.title)
  const p: Para = l1 ? [{ runs: [{ text: l1, color: yOnN(c) }] }, { runs: [{ text: l2 }, { text: '.', color: yOnN(c) }] }] : [{ runs: [{ text: l2 }, { text: '.', color: yOnN(c) }] }]
  const tw = Math.round(c.W * 0.74)
  const ty = Math.max(Math.round(c.H * 0.27), c.M + topH + 40), tb = c.H - c.M - 80
  const el = text(c, 'title', p, c.M, ty, tw, tb - ty, capFor(s.title, tw, 170), { color: onN(c), uppercase: true, lineHeight: 0.94, tracking: -2, valign: 'middle', min: 56 })
  el.paraGap = 0
}

/** The section: the title huge on white at the left; at the right a navy block, a tall yellow bar beside it and the picture overlapping both, bleeding off the edges. */
function coverSection(c: Ctx, s: Cover) {
  const nx = Math.round(c.W * 0.56)
  bar(c, nx - 64, Math.round(c.H * 0.22), 40, c.H - Math.round(c.H * 0.22))
  if (c.photo) {
    block(c, nx, 0, c.W - nx, Math.round(c.H * 0.74), false)
    photo(c, c.photo, nx + 64, Math.round(c.H * 0.16), c.W - nx - 64, c.H - Math.round(c.H * 0.16), { focus: { x: 0.5, y: 0.45 } })
  } else block(c, nx, 0, c.W - nx, c.H, false)
  const tw = nx - 64 - 70 - c.M
  bar(c, c.M, c.M, 90, 10)
  const sh = s.subtitle ? Math.min(220, wordsNeed(c, s.subtitle, tw, 22) + 8) : 0
  const top = Math.round(c.H * 0.2), bot = c.bottom - (sh ? sh + 34 : 0)
  head(c, s.title, c.M, top, tw, bot - top, 120, { valign: 'bottom', min: 48 })
  if (s.subtitle) words(c, s.subtitle, c.M, c.bottom - sh, tw, sh, 22, { color: 'textSecondary' })
}

/** The closing: the picture under the navy wash; the words huge (lower-case when short), the last word yellow with its full stop; the contact under them, the last part at the lower right. */
function coverClosing(c: Ctx, s: Cover) {
  block(c, 0, 0, c.W, c.H, false)
  if (c.photo) photo(c, c.photo, 0, 0, c.W, c.H, { wash: [0.76, 0.52] })
  else shape(c, shadeAway(c), 0, Math.round(c.H * 0.7), c.W, c.H - Math.round(c.H * 0.7), { decorative: true })
  const raw = s.title.trim()
  const t = raw.length <= 26 ? raw.toLowerCase() : raw
  const w = t.split(/\s+/)
  const last = w.pop()!.replace(/[.!?]+$/, '')
  const runs = [...(w.length ? [{ text: `${w.join(' ')} ` }] : []), { text: last, color: yOnN(c) }, { text: '.', color: yOnN(c) }]
  const parts = partsOf(s.subtitle)
  const corner = parts.length >= 2 && parts.at(-1)!.length <= 40 ? parts.at(-1) : undefined
  const lines = corner ? parts.slice(0, -1) : parts
  const lw = Math.round(c.W * 0.56)
  const lh = lines.length ? Math.min(220, need(c, 'body', lines.map((x) => para(x)), lw, 22) + 8) : 0
  const tb = c.H - c.M - 60 - (lh ? lh + 40 : 0)
  text(c, 'title', [{ runs }], c.M, c.M, Math.round(c.W * 0.84), tb - c.M, raw.length <= 26 ? 230 : 120, { color: onN(c), lineHeight: 0.92, tracking: -3, valign: 'bottom', min: 56, uppercase: false })
  if (lines.length) text(c, 'body', lines.map((x) => para(x)), c.M, tb + 40, lw, lh, 22, { color: onN(c), min: 20, animate: false })
  if (corner) cornerLabel(c, corner)
}

function coverBmk(c: Ctx, s: Cover) {
  const kind = (s as { layout?: string }).layout
  if (kind === 'thank-you') coverClosing(c, s)
  else if (kind === 'section-divider') coverSection(c, s)
  else coverTitle(c, s)
}

// ═══════════════════════════ CONTENT ═══════════════════════════

/** Vision and mission: the heading and the first side on white at the left; the second side in a navy block filling the right of the slide, a yellow bar over its edge. */
function visionGeo(c: Ctx, s: C<'comparison'>) {
  const lw = Math.round(c.W * 0.47) - c.M - 40
  const nx = Math.round(c.W * 0.54), rx = nx + 90, rw = c.W - c.M - rx
  const th = Math.min(330, headNeed(c, s.title, lw, 88) + 10)
  const lTop = c.M + th + 60
  const side = (sd: C<'comparison'>['left'], w: number, f: number) => Math.max(44, need(c, 'heading', [para(sd.heading)], w, 30) + 6) + 50 + wordsNeed(c, sd.bullets, w, f, 'bullet') + 8
  const size = pick(BODY, (f) => side(s.left, lw, f) <= c.bottom - lTop && side(s.right, rw, f) <= c.bottom - c.M)
  return { lw, nx, rx, rw, th, lTop, size, side, ok: side(s.left, lw, 16) <= c.bottom - lTop && side(s.right, rw, 16) <= c.bottom - c.M }
}
function comparisonBmk(c: Ctx, s: C<'comparison'>) {
  const g = visionGeo(c, s)
  block(c, g.nx, 0, c.W - g.nx, c.H)
  bar(c, g.nx - 22, Math.round(c.H * 0.12), 44, Math.round(c.H * 0.3))
  head(c, s.title, c.M, c.M, g.lw, g.th, 88)
  const draw = (sd: C<'comparison'>['left'], x: number, y: number, w: number, onNavy: boolean) => {
    const hh = Math.max(44, need(c, 'heading', [para(sd.heading)], w, 30) + 6)
    if (!onNavy) bar(c, x, y, 70, 8)
    label(c, sd.heading, x, y + 26, w, hh, 30, onNavy ? yOnN(c) : ink(c))
    const bh = wordsNeed(c, sd.bullets, w, g.size, 'bullet') + 8
    words(c, sd.bullets, x, y + 26 + hh + 24, w, bh, g.size, { list: 'bullet', ...(onNavy ? { color: onN(c) } : {}) })
  }
  draw(s.left, c.M, g.lTop, g.lw, false)
  const rh = g.side(s.right, g.rw, g.size)
  draw(s.right, g.rx, c.M + Math.max(0, Math.round((c.bottom - c.M - rh) / 2)) - 26, g.rw, true)
}
const comparisonFits = (c: Ctx, s: C<'comparison'>) => wide(c) && visionGeo(c, s).ok

/** The audience: a checkerboard of half-slide cells edge to edge, the heading in the first, each person in the next, navy and white in turn (a spare cell is yellow). */
function audienceGeo(c: Ctx, s: C<'team'>) {
  const n = s.people.length
  const cols = Math.ceil((n + 1) / 2)
  const cw = c.W / cols, ch = c.H / 2
  const pad = cols >= 4 ? 40 : 60
  const tw = (col: number) => cw - 2 * pad - (col === 0 ? Math.max(0, c.M - pad) : 0) - (col === cols - 1 ? Math.max(0, c.M - pad) : 0)
  const inH = ch - pad - Math.max(pad, c.M * 0.8)
  const roleH = (p: C<'team'>['people'][number], w: number) => Math.max(28, capsNeed(c, p.role, w, 16) + 4)
  const person = (p: C<'team'>['people'][number], w: number, f: number) => roleH(p, w) + 8 + Math.max(40, need(c, 'heading', [para(p.name)], w, 26) + 4) + 30 + (p.bio ? wordsNeed(c, p.bio, w, f) + 4 : 0)
  const fitsAt = (f: number) => s.people.every((p, i) => person(p, tw((i + 1) % cols), f) <= inH)
  const size = pick([24, 22, 20, 18, 16], fitsAt)
  const tSize = cols >= 3 ? 68 : 88
  return { n, cols, cw, ch, pad, tw, inH, roleH, person, size, tSize, ok: fitsAt(16) && headNeed(c, s.title, tw(0), 44) <= inH }
}
function teamBmk(c: Ctx, s: C<'team'>) {
  const g = audienceGeo(c, s)
  for (let i = 0; i < g.cols * 2; i++) {
    const col = i % g.cols, row = Math.floor(i / g.cols)
    const x = col * g.cw, y = row * g.ch
    const tx = x + g.pad + (col === 0 ? Math.max(0, c.M - g.pad) : 0), w = g.tw(col)
    const ty = y + (row === 0 ? Math.max(g.pad, c.M * 0.8) : g.pad)
    if (i === 0) {
      bar(c, tx, ty, 90, 10)
      head(c, s.title, tx, ty + 34, w, g.inH - 34, g.tSize)
      continue
    }
    const p = s.people[i - 1]
    const navy = (row + col) % 2 === 1
    if (!p) { bar(c, x, y, g.cw, g.ch); continue }
    if (navy) block(c, x, y, g.cw, g.ch)
    const fg = navy ? onN(c) : 'textPrimary'
    const hi = navy ? yOnN(c) : 'textSecondary'
    const rh = g.roleH(p, w)
    caps(c, p.role, tx, ty, w, rh, hi)
    const nh = Math.max(40, need(c, 'heading', [para(p.name)], w, 26) + 4)
    label(c, p.name, tx, ty + rh + 8, w, nh, 26, navy ? onN(c) : ink(c))
    shape(c, navy ? yOnN(c) : YEL(c), tx, ty + rh + 8 + nh + 10, 56, 6, { decorative: true })
    if (p.bio) words(c, p.bio, tx, ty + rh + 8 + nh + 30, w, g.inH - (rh + 8 + nh + 30), g.size, { color: fg })
  }
}
const teamFits = (c: Ctx, s: C<'team'>) => wide(c) && audienceGeo(c, s).ok

/** Positioning: the heading at the left; the market in four cells with thin white gutters, our cell (top right) solid navy, the others a pale wash, a yellow square where they meet; the axis names along the edges. */
function positionGeo(c: Ctx, s: C<'matrix'>) {
  const lw = Math.round(c.W * 0.3) - c.M
  const axL = s.yLabel ? 50 : 0, axB = s.xLabel ? 54 : 0
  const gx = Math.round(c.W * 0.35) + axL, gy = c.M, gw = c.W - c.M - gx, gh = c.bottom - c.M - axB
  const gap = 14, cw = (gw - gap) / 2, ch = (gh - gap) / 2, pad = 40
  const cell = (q: C<'matrix'>['quadrants'][number], f: number) => Math.max(40, need(c, 'heading', [para(q.heading)], cw - 2 * pad, 26) + 6) + 18 + wordsNeed(c, q.bullets, cw - 2 * pad, f, 'bullet')
  const size = pick([22, 20, 18, 16], (f) => s.quadrants.every((q) => cell(q, f) <= ch - 2 * pad))
  return { lw, axL, axB, gx, gy, gw, gh, gap, cw, ch, pad, cell, size, ok: s.quadrants.every((q) => cell(q, 16) <= ch - 2 * pad) && headNeed(c, s.title, lw, 44) <= c.bottom - c.M - 60 }
}
function matrixBmk(c: Ctx, s: C<'matrix'>) {
  const g = positionGeo(c, s)
  const th = Math.min(c.bottom - c.M - 60, headNeed(c, s.title, g.lw, 84) + 10)
  head(c, s.title, c.M, c.M, g.lw, th, 84)
  bar(c, c.M, c.M + th + 26, 90, 10)
  s.quadrants.forEach((q, i) => {
    const col = i % 2, row = Math.floor(i / 2)
    const x = g.gx + col * (g.cw + g.gap), y = g.gy + row * (g.ch + g.gap)
    const navy = i === 1
    const f = navy ? NAVY(c) : pale(c)
    shape(c, f, x, y, g.cw, g.ch, { animate: 'card' })
    const hh = Math.max(40, need(c, 'heading', [para(q.heading)], g.cw - 2 * g.pad, 26) + 6)
    label(c, q.heading, x + g.pad, y + g.pad, g.cw - 2 * g.pad, hh, 26, navy ? yOnN(c) : inkOn(c, f, 4.5))
    words(c, q.bullets, x + g.pad, y + g.pad + hh + 18, g.cw - 2 * g.pad, g.ch - 2 * g.pad - hh - 18, g.size, { list: 'bullet', color: navy ? onN(c) : inkOn(c, f, 7) })
  })
  bar(c, g.gx + g.cw + g.gap / 2 - 22, g.gy + g.ch + g.gap / 2 - 22, 44, 44)
  if (s.xLabel) caps(c, `${s.xLabel} →`, g.gx, c.bottom - 40, g.gw, 40, 'textSecondary', 'right')
  if (s.yLabel) text(c, 'caption', [para(`${s.yLabel} →`)], g.gx - g.axL - g.gh / 2 + 20, g.gy + g.gh / 2 - 20, g.gh, 40, 16, { color: 'textSecondary', uppercase: true, tracking: 2, weight: 700, min: 16, align: 'right', rotation: -90, animate: false })
}
const matrixFits = (c: Ctx, s: C<'matrix'>) => wide(c) && positionGeo(c, s).ok

/** The pillars: the heading at the top left with the intro beside it; the pillars as tall columns, the first solid navy with a yellow block peeking out behind it, the others white under a thick navy rule. */
function pillarsGeo(c: Ctx, s: C<'pillars'>) {
  const tw = Math.round(c.W * 0.5) - c.M
  const ix = Math.round(c.W * 0.56), iw = c.W - c.M - ix
  const th = Math.min(300, headNeed(c, s.title, tw, 84) + 10)
  const ih = s.intro ? Math.min(300, wordsNeed(c, s.intro, iw, 20) + 6) : 0
  const top = Math.max(th, ih)
  const y0 = c.M + top + 80
  const n = s.pillars.length, gap = 30
  const cw = (inner(c) - gap * (n - 1)) / n, pad = n >= 4 ? 36 : 44
  const colH = c.bottom - y0
  const col = (p: C<'pillars'>['pillars'][number], f: number) => 80 + Math.max(40, need(c, 'heading', [para(p.heading)], cw - 2 * pad, 24) + 6) + 16 + wordsNeed(c, p.detail, cw - 2 * pad, f)
  const size = pick([24, 22, 20, 18, 16], (f) => s.pillars.every((p) => col(p, f) <= colH - 2 * pad))
  return { tw, ix, iw, th, ih, top, y0, n, gap, cw, pad, colH, col, size, ok: s.pillars.every((p) => col(p, 16) <= colH - 2 * pad) && (!s.intro || wordsNeed(c, s.intro, iw, 20) <= 300) }
}
function pillarsBmk(c: Ctx, s: C<'pillars'>) {
  const g = pillarsGeo(c, s)
  head(c, s.title, c.M, c.M, g.tw, g.top, 84, { valign: 'bottom' })
  if (s.intro) words(c, s.intro, g.ix, c.M + g.top - g.ih, g.iw, g.ih, 20, { color: 'textSecondary' })
  s.pillars.forEach((p, i) => {
    const x = c.M + i * (g.cw + g.gap)
    const navy = i === 0
    if (navy) { bar(c, x - 28, g.y0 - 28, Math.round(g.cw * 0.5), g.colH); block(c, x, g.y0, g.cw, g.colH) }
    else shape(c, NAVY(c), x, g.y0, g.cw, 10, { animate: 'accent' })
    const tx = x + (navy ? g.pad : 0), w = g.cw - (navy ? 2 * g.pad : g.pad)
    const ty = g.y0 + g.pad
    text(c, 'metric', [para(n2(i))], tx, ty, w, 64, 56, { color: navy ? yOnN(c) : ink(c), min: 40, animate: false, lineHeight: 1 })
    const hh = Math.max(40, need(c, 'heading', [para(p.heading)], w, 24) + 6)
    label(c, p.heading, tx, ty + 80, w, hh, 24, navy ? onN(c) : ink(c))
    words(c, p.detail, tx, ty + 80 + hh + 16, w, g.y0 + g.colH - g.pad - (ty + 80 + hh + 16), g.size, { ...(navy ? { color: onN(c) } : {}) })
  })
}
const pillarsFits = (c: Ctx, s: C<'pillars'>) => wide(c) && pillarsGeo(c, s).ok

/** The identity: the heading, a bold lead and the points at the left; the picture as a two-tile collage bleeding off the right edge, and a navy block overlapping both tiles with the last point in white. */
function identityGeo(c: Ctx, s: C<'split-image-text'>) {
  const lw = Math.round(c.W * 0.47) - c.M - 50
  const nx = Math.round(c.W * 0.47), nw = Math.round(c.W * 0.27), np = 52
  const lead = s.bullets[0] ?? ''
  const navyText = s.bullets.length >= 3 ? s.bullets[s.bullets.length - 1]! : s.bullets.length === 2 ? s.bullets[1]! : ''
  const list = s.bullets.length >= 3 ? s.bullets.slice(1, -1) : []
  const th = Math.min(300, headNeed(c, s.title, lw, 84) + 10)
  const left = (f: number) => th + 40 + wordsNeed(c, lead, lw, f + 2) + 6 + (list.length ? 30 + wordsNeed(c, list, lw, f, 'bullet') + 6 : 0)
  const navyH = (f: number) => (navyText ? wordsNeed(c, navyText, nw - 2 * np, f) + 6 : 0)
  const ny = Math.round(c.H * 0.42), nRoom = c.H - c.M - ny - 2 * np
  const size = pick([24, 22, 20, 18, 16], (f) => left(f) <= c.bottom - c.M && navyH(f) <= nRoom)
  return { lw, nx, nw, np, lead, navyText, list, th, left, navyH, ny, nRoom, size, ok: left(16) <= c.bottom - c.M && navyH(16) <= nRoom }
}
function splitBmk(c: Ctx, s: C<'split-image-text'>) {
  const g = identityGeo(c, s)
  const px = Math.round(c.W * 0.58), split = Math.round(c.H * 0.6)
  photo(c, contentPic(s), px, 0, c.W - px, split, { focus: { x: 0.35, y: 0.4 } })
  const bx = px + Math.round((c.W - px) * 0.42)
  photo(c, contentPic(s), bx, split + 14, c.W - bx, c.H - split - 14, { focus: { x: 0.95, y: 0.75 }, delay: 150 })
  const nh = Math.max(Math.round(c.H * 0.34), g.navyH(g.size) + 2 * g.np)
  block(c, g.nx, g.ny, g.nw, Math.min(nh, c.H - c.M - g.ny))
  bar(c, g.nx, g.ny - 14, 120, 14)
  if (g.navyText) words(c, g.navyText, g.nx + g.np, g.ny + g.np, g.nw - 2 * g.np, nh - 2 * g.np, g.size, { color: onN(c) })
  const top = c.M + Math.max(0, Math.round((c.bottom - c.M - g.left(g.size)) * 0.3))
  head(c, s.title, c.M, top, g.lw, g.th, 84, { valign: 'bottom' })
  let y = top + g.th + 40
  const lh = wordsNeed(c, g.lead, g.lw, g.size + 2) + 6
  words(c, g.lead, c.M, y, g.lw, lh, g.size + 2, { bold: true, color: ink(c) })
  y += lh + 30
  if (g.list.length) words(c, g.list, c.M, y, g.lw, wordsNeed(c, g.list, g.lw, g.size, 'bullet') + 6, g.size, { list: 'bullet' })
}
const splitFits = (c: Ctx, s: C<'split-image-text'>) => wide(c) && identityGeo(c, s).ok

/** chart colours: navy, yellow, then the navy and the yellow softened */
const chartColors = (c: Ctx, n: number) => [NAVY(c), YEL(c), mix(NAVY(c), c.bodyBg, 0.5), mix(YEL(c), NAVY(c), 0.5), mix(NAVY(c), c.bodyBg, 0.75), pal(c).textPrimary].slice(0, Math.max(1, n))
const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** the one figure a chart is read for: the latest point of the first series (the largest slice of a pie) */
function keyFigure(s: C<'chart'>): { value: string; label: string } | undefined {
  const v = s.series[0]?.values ?? []
  const last = Math.min(v.length, s.labels.length) - 1
  if (last < 0) return undefined
  if (isPie(s)) { const i = v.slice(0, last + 1).indexOf(Math.max(...v.slice(0, last + 1))); return { value: withUnit(fmt(v[i]!), s.unit), label: s.labels[i] ?? '' } }
  const st = seriesStats(s)
  return { value: withUnit(fmt(v[last]!), s.unit), label: last >= 1 && st.change !== undefined ? `${s.labels[last]}: ${st.change >= 0 ? '+' : '−'}${fmt(Math.abs(st.change))}% since ${s.labels[0]}` : (s.labels[last] ?? '') }
}

/**
 * Bars or lines: the heading and the takeaway at the left, the chart filling the right; a navy block cut into the lower-left corner with the latest figure in yellow.
 * A pie or doughnut: the heading over the chart at the left; a navy panel down the right with the largest share in yellow, its name and the takeaway, a yellow bar over its edge.
 */
function chartGeo(c: Ctx, s: C<'chart'>) {
  if (isPie(s)) {
    const nx = Math.round(c.W * 0.6), rx = nx + 90, rw = c.W - c.M - rx
    const th = Math.min(260, headNeed(c, s.title, nx - c.M - 80, 80) + 10)
    const kf = keyFigure(s)
    const lab = kf ? Math.min(140, need(c, 'heading', [para(kf.label)], rw, 26) + 6) : 0
    const right = (f: number) => (kf ? 190 + lab + 50 : 0) + wordsNeed(c, s.takeaway, rw, f) + 6
    const size = pick([24, 22, 20, 18], (f) => right(f) <= c.H - 2 * c.M)
    return { pie: true as const, nx, rx, rw, th, kf, lab, right, size, ok: right(18) <= c.H - 2 * c.M }
  }
  const lw = Math.round(c.W * 0.34) - c.M
  const by = Math.round(c.H * 0.64)
  const th = Math.min(300, headNeed(c, s.title, lw, 80) + 10)
  const left = (f: number) => th + 50 + wordsNeed(c, s.takeaway, lw, f) + 6
  const size = pick([24, 22, 20, 18], (f) => left(f) <= by - 40 - c.M)
  return { pie: false as const, lw, by, th, left, size, ok: left(18) <= by - 40 - c.M }
}
function chartBmk(c: Ctx, s: C<'chart'>) {
  const g = chartGeo(c, s)
  const n = isPie(s) ? s.labels.length : s.series.length
  if (g.pie) {
    head(c, s.title, c.M, c.M, g.nx - c.M - 80, g.th, 80)
    const cy = c.M + g.th + 40
    chartEl(c, s, c.M, cy, g.nx - c.M - 80, c.bottom - cy, { colors: chartColors(c, n), legend: 'right' })
    block(c, g.nx, 0, c.W - g.nx, c.H)
    bar(c, g.nx - 20, Math.round(c.H * 0.62), 40, c.H - Math.round(c.H * 0.62))
    let y = c.M + Math.max(0, Math.round((c.H - 2 * c.M - g.right(g.size)) / 2))
    if (g.kf) {
      text(c, 'metric', [para(g.kf.value)], g.rx, y, g.rw, 170, 150, { color: yOnN(c), valign: 'bottom', min: 56, lineHeight: 0.95 })
      label(c, g.kf.label, g.rx, y + 190, g.rw, g.lab, 26, onN(c))
      shape(c, yOnN(c), g.rx, y + 190 + g.lab + 20, 70, 6, { decorative: true })
      y += 190 + g.lab + 50
    }
    words(c, s.takeaway, g.rx, y, g.rw, wordsNeed(c, s.takeaway, g.rw, g.size) + 6, g.size, { color: onN(c) })
    return
  }
  head(c, s.title, c.M, c.M, g.lw, g.th, 80)
  bar(c, c.M, c.M + g.th + 20, 90, 10)
  words(c, s.takeaway, c.M, c.M + g.th + 50, g.lw, g.by - 40 - (c.M + g.th + 50), g.size)
  const kf = keyFigure(s)
  const bw = Math.round(c.W * 0.34) + 20
  block(c, 0, g.by, bw, c.H - g.by)
  if (kf) {
    text(c, 'metric', [para(kf.value)], c.M, g.by + 44, bw - c.M - 40, 130, 110, { color: yOnN(c), valign: 'bottom', min: 48, lineHeight: 0.95 })
    words(c, kf.label, c.M, g.by + 190, bw - c.M - 40, c.H - c.M * 0.6 - (g.by + 190), 18, { color: onN(c) })
  }
  const cx = Math.round(c.W * 0.4)
  chartEl(c, s, cx, c.M, c.W - c.M - cx, c.bottom - c.M, { colors: chartColors(c, n), legend: n > 1 ? 'bottom' : 'none' })
}
const chartFits = (c: Ctx, s: C<'chart'>) => wide(c) && chartGeo(c, s).ok

/** the largest text size (up to `max`) at which the table's rows, wrapped at their column share, fit the room; short columns take less width */
function tableFit(c: Ctx, s: C<'table'>, room: number, width: number, max = 48) {
  // this design's own column proportions; the size, the widths that hold every word and the real height come from the shared measure (layout/table-fit.ts)
  const shares = s.header.map((_, i) => Math.pow(Math.min(40, Math.max(8, ...[s.header, ...s.rows].map((r) => (r[i] ?? '').length))), 0.8))
  const t = fitTable(c, s.header, s.rows, width, room, { max: max, min: 22, weights: shares })
  return { h: t.h, fontSize: t.f, columnWidths: t.shares }
}
/** The comparison table: the heading in a navy block cut into the top-left corner (a yellow strip at its edge); the table across the slide under it, a yellow header row, thin navy rules, cells centred. */
function tableBmk(c: Ctx, s: C<'table'>) {
  const bw = Math.round(c.W * 0.58), tw = bw - c.M - 80
  const th = Math.min(250, need(c, 'title', dotted(c, s.title, NAVY(c), onN(c)), tw, 76) + 10)
  const bh = c.M + th + 46
  block(c, 0, 0, bw, bh)
  bar(c, bw, 0, 30, Math.round(bh * 0.6))
  head(c, s.title, c.M, c.M, tw, th, 76, { onNavy: true })
  const y = bh + 50
  const room = c.bottom - y
  const f = tableFit(c, s, room, inner(c))
  const longCol = s.header.map((_, col) => s.rows.some((r) => (r[col] ?? '').length > 28))
  const aligns: { row: number; column: number; h: 'left' | 'center' }[] = []
  for (let row = -1; row < s.rows.length; row++) for (let col = 0; col < s.header.length; col++) aligns.push({ row, column: col, h: longCol[col] ? 'left' : 'center' })
  c.els.push({
    type: 'table', id: c.id(), x: c.M, y: y + Math.round((room - f.h) * 0.3), width: inner(c), height: f.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: f.fontSize, columnWidths: f.columnWidths,
    headerFill: YEL(c), headerColor: onBg(c, YEL(c)), rowFill: 'none', altRowFill: 'none', textColor: inkOn(c, c.bodyBg, 7), borderColor: mix(NAVY(c), c.bodyBg, 0.35), aligns,
    animation: { type: 'fade-up', delay: 150, duration: 600 },
  } as never)
}

/** The scorecard: the heading at the top left; a navy band across the whole slide from there to the foot, the figures in yellow along it with their names in white, thin rules between. */
function scoreGeo(c: Ctx, s: C<'metrics'>) {
  const n = s.metrics.length, gap = 70
  const cw = (inner(c) - gap * (n - 1)) / n
  const th = Math.min(260, headNeed(c, s.title, c.W * 0.62, 84) + 10)
  const y0 = c.M + th + 50
  const vh = n >= 4 ? 130 : 160
  const room = c.bottom - (y0 + 64)
  const col = (m: C<'metrics'>['metrics'][number], f: number) => vh + 34 + Math.max(40, need(c, 'heading', [para(m.label)], cw, 24) + 6) + (m.detail ? 14 + wordsNeed(c, m.detail, cw, f) + 4 : 0)
  const size = pick([20, 18, 16], (f) => s.metrics.every((m) => col(m, f) <= room))
  return { n, gap, cw, th, y0, vh, room, col, size, ok: s.metrics.every((m) => col(m, 16) <= room) }
}
function metricsBmk(c: Ctx, s: C<'metrics'>) {
  const g = scoreGeo(c, s)
  head(c, s.title, c.M, c.M, Math.round(c.W * 0.62), g.th, 84)
  block(c, 0, g.y0, c.W, c.H - g.y0)
  bar(c, c.W - c.M - 160, g.y0 - 12, 160, 24)
  const tallest = Math.max(...s.metrics.map((m) => g.col(m, g.size)))
  const top = g.y0 + 64 + Math.max(0, Math.round((g.room - tallest) * 0.45))
  s.metrics.forEach((m, i) => {
    const x = c.M + i * (g.cw + g.gap)
    if (i > 0) shape(c, onN(c), x - g.gap / 2, top, 2, tallest, { decorative: true, opacity: 0.3 })
    text(c, 'metric', [para(m.value)], x, top, g.cw, g.vh, n4(g.n), { color: yOnN(c), valign: 'bottom', min: 48, lineHeight: 0.95 })
    const lh = Math.max(40, need(c, 'heading', [para(m.label)], g.cw, 24) + 6)
    label(c, m.label, x, top + g.vh + 34, g.cw, lh, 24, onN(c))
    if (m.detail) words(c, m.detail, x, top + g.vh + 34 + lh + 14, g.cw, wordsNeed(c, m.detail, g.cw, g.size) + 4, g.size, { color: onN(c) })
  })
}
const n4 = (n: number) => (n >= 4 ? 110 : 140)
const metricsFits = (c: Ctx, s: C<'metrics'>) => wide(c) && scoreGeo(c, s).ok

/** The journey: the heading at the top left; a navy square per step strung on a thin navy line with an arrow at its end, the step's number in yellow inside; its name and words under it. */
function journeyGeo(c: Ctx, s: C<'process'>) {
  const n = s.steps.length
  const cw = inner(c) / n, sq = 140, tw = cw - 40
  const th = Math.min(260, headNeed(c, s.title, c.W * 0.62, 84) + 10)
  const col = (st: C<'process'>['steps'][number], f: number) => Math.max(40, need(c, 'heading', [para(st.label)], tw, 30) + 6) + 14 + wordsNeed(c, st.detail, tw, f) + 4
  const sy0 = c.M + th + 80
  const room = c.bottom - (sy0 + sq + 36)
  const size = pick([24, 22, 20, 18, 16], (f) => s.steps.every((st) => col(st, f) <= room))
  return { n, cw, sq, tw, th, col, sy0, room, size, ok: s.steps.every((st) => col(st, 16) <= room) }
}
function processBmk(c: Ctx, s: C<'process'>) {
  const g = journeyGeo(c, s)
  head(c, s.title, c.M, c.M, Math.round(c.W * 0.62), g.th, 84)
  const tallest = Math.max(...s.steps.map((st) => g.col(st, g.size)))
  const sy = g.sy0 + Math.max(0, Math.round((g.room - tallest) * 0.5))
  shape(c, NAVY(c), c.M + g.sq / 2, sy + g.sq / 2 - 2, c.W - c.M - g.sq / 2 - 30, 4, { decorative: true })
  shape(c, NAVY(c), c.W - 40, sy + g.sq / 2 - 14, 26, 28, { shape: 'triangle', rotation: 90, decorative: true })
  s.steps.forEach((st, i) => {
    const x = c.M + i * g.cw
    block(c, x, sy, g.sq, g.sq)
    text(c, 'metric', [para(n2(i))], x + 8, sy + 8, g.sq - 16, g.sq - 16, 64, { color: yOnN(c), align: 'center', valign: 'middle', min: 32, animate: false, lineHeight: 1 })
    const ly = sy + g.sq + 36
    const lh = Math.max(40, need(c, 'heading', [para(st.label)], g.tw, 30) + 6)
    label(c, st.label, x, ly, g.tw, lh, 30, ink(c))
    words(c, st.detail, x, ly + lh + 14, g.tw, c.bottom - (ly + lh + 14), g.size)
  })
}
const processFits = (c: Ctx, s: C<'process'>) => wide(c) && journeyGeo(c, s).ok

/** The rollout: the heading at the top left; a navy band across the whole slide carrying the dates in white capitals, a yellow square on its top edge at each step; each step's words under the band. */
function rolloutGeo(c: Ctx, s: C<'timeline'>) {
  const n = s.steps.length
  const cw = inner(c) / n, tw = cw - 36, bandH = 120
  const th = Math.min(260, headNeed(c, s.title, c.W * 0.62, 84) + 10)
  const by0 = c.M + th + 80
  const room = c.bottom - (by0 + bandH + 40)
  const labelOk = s.steps.every((st) => capsNeed(c, st.label, tw, 18) <= bandH - 24)
  const size = pick([24, 22, 20, 18, 16], (f) => s.steps.every((st) => wordsNeed(c, st.detail, tw, f) + 4 <= room))
  return { n, cw, tw, bandH, th, by0, room, labelOk, size, ok: labelOk && s.steps.every((st) => wordsNeed(c, st.detail, tw, 16) + 4 <= room) }
}
function timelineBmk(c: Ctx, s: C<'timeline'>) {
  const g = rolloutGeo(c, s)
  head(c, s.title, c.M, c.M, Math.round(c.W * 0.62), g.th, 84)
  const tallest = Math.max(...s.steps.map((st) => wordsNeed(c, st.detail, g.tw, g.size) + 4))
  const by = g.by0 + Math.max(0, Math.round((g.room - tallest) * 0.5))
  block(c, 0, by, c.W, g.bandH)
  s.steps.forEach((st, i) => {
    const x = c.M + i * g.cw
    bar(c, x, by - 13, 26, 26)
    text(c, 'caption', [para(st.label)], x, by + 12, g.tw, g.bandH - 24, 18, { color: onN(c), uppercase: true, tracking: 2, weight: 700, min: 16, valign: 'middle', animate: false })
    if (i > 0) shape(c, onN(c), x - 18, by + 26, 2, g.bandH - 52, { decorative: true, opacity: 0.3 })
    words(c, st.detail, x, by + g.bandH + 40, g.tw, c.bottom - (by + g.bandH + 40), g.size)
  })
}
const timelineFits = (c: Ctx, s: C<'timeline'>) => wide(c) && rolloutGeo(c, s).ok

/**
 * One number: a navy block holding the figure huge in yellow and what it counts in white; with the slide's picture the block overlaps the picture's edge (the picture bleeds off the
 * right of the slide), without one it fills the top right over a yellow bar. The heading at the top left, the context along the lower left beside yellow squares.
 */
function numberGeo(c: Ctx, s: C<'big-number'>) {
  const lw = Math.round(c.W * 0.38) - c.M - 60
  const th = s.title ? Math.min(280, headNeed(c, s.title, lw, 64) + 10) : 0
  const ctx = (f: number) => s.context.reduce((a, t) => a + wordsNeed(c, t, lw - 40, f) + 30, 0)
  const room = c.bottom - c.M - (th ? th + 50 : 0)
  const size = pick([24, 22, 20, 18, 16], (f) => ctx(f) <= room)
  return { lw, th, ctx, room, size, ok: ctx(16) <= room }
}
function bigNumberBmk(c: Ctx, s: C<'big-number'>) {
  const g = numberGeo(c, s)
  let bx: number, by: number, bw: number, bh: number
  if (c.photo) {
    const px = Math.round(c.W * 0.56)
    photo(c, c.photo, px, 0, c.W - px, c.H, { focus: { x: 0.5, y: 0.5 } })
    bx = Math.round(c.W * 0.38); by = Math.round(c.H * 0.2); bw = Math.round(c.W * 0.4); bh = Math.round(c.H * 0.58)
  } else {
    bx = Math.round(c.W * 0.44); by = 0; bw = c.W - bx; bh = Math.round(c.H * 0.76)
  }
  bar(c, bx, by + bh, Math.round(bw * 0.45), 28)
  block(c, bx, by, bw, bh)
  const pad = 64
  const lab = Math.min(Math.round(bh * 0.34), need(c, 'heading', [para(s.label)], bw - 2 * pad, 28) + 6)
  const vTop = by + (c.photo ? pad : c.M)
  text(c, 'metric', [para(s.value)], bx + pad - 6, vTop, bw - 2 * pad, by + bh - pad - lab - 24 - vTop, 220, { color: yOnN(c), valign: 'bottom', min: 72, lineHeight: 0.9 })
  label(c, s.label, bx + pad, by + bh - pad - lab, bw - 2 * pad, lab, 28, onN(c))
  if (s.title) head(c, s.title, c.M, c.M, g.lw, g.th, 64)
  const total = g.ctx(g.size)
  let y = c.bottom - total + 30
  s.context.forEach((t) => {
    const h = wordsNeed(c, t, g.lw - 40, g.size) + 4
    shape(c, YEL(c), c.M, y + 10, 16, 16, { decorative: true })
    words(c, t, c.M + 40, y, g.lw - 40, h, g.size)
    y += h + 26
  })
}
const bigNumberFits = (c: Ctx, s: C<'big-number'>) => {
  if (!wide(c) || !numberGeo(c, s).ok) return false
  const bw = Math.round(c.W * 0.4) - 128
  return need(c, 'heading', [para(s.label)], bw, 28) <= Math.round(c.H * 0.58 * 0.34)
}

export const MARKETING: R5Set = {
  variants: {
    comparison: { 'bmk-vision': { draw: comparisonBmk, fits: comparisonFits } },
    team: { 'bmk-audience': { draw: teamBmk, fits: teamFits } },
    matrix: { 'bmk-position': { draw: matrixBmk, fits: matrixFits } },
    pillars: { 'bmk-pillars': { draw: pillarsBmk, fits: pillarsFits } },
    'split-image-text': { 'bmk-identity': { draw: splitBmk, fits: splitFits } },
    chart: { 'bmk-chart': { draw: chartBmk, fits: chartFits } },
    table: { 'bmk-compete': { draw: tableBmk, fits: wide } },
    metrics: { 'bmk-scorecard': { draw: metricsBmk, fits: metricsFits } },
    process: { 'bmk-journey': { draw: processBmk, fits: processFits } },
    timeline: { 'bmk-rollout': { draw: timelineBmk, fits: timelineFits } },
    'big-number': { 'bmk-number': { draw: bigNumberBmk, own: true, fits: bigNumberFits } },
  },
  covers: { 'bmk-cover': { draw: coverBmk, fits: wide } },
}
