/**
 * Round 13 (Medical & healthcare, 2026-12-18): the same building blocks as round 5 (layout/r5/kit.ts), plus a few plain drawing helpers the four medical templates share
 * (a polyline drawn as PowerPoint-safe shapes, colour lifting, subtitle parts, chart readings, cell figures). No composition lives here: each template draws its own.
 */
export * from '../r5/kit'
import type { SlideContent } from '@prompttoppt/validation'
import { contrastRatio, fmt, mix, pal, shape, withUnit, type Ctx } from '../r5/kit'

type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>

/** the 16:9 canvas the compositions are drawn for */
export const wideFit = (c: Ctx) => c.W >= c.H * 1.6
export const isDark = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** a colour moved toward `to` (default: the design's text colour) until it reads at `need` on `on` (default: the slide body) */
export function lift(c: Ctx, hex: string, need: number, on?: string, to?: string): string {
  const bg = on ?? c.bodyBg
  const target = to ?? (contrastRatio(pal(c).textPrimary, bg) >= 4.5 ? pal(c).textPrimary : contrastRatio('#FFFFFF', bg) > contrastRatio('#0B0F1A', bg) ? '#FFFFFF' : '#0B0F1A')
  let x = hex
  for (let i = 0; i < 18 && contrastRatio(x, bg) < need; i++) x = mix(x, target, 0.12)
  return x
}
/** a slide whose layout is given the surface (quote, big-number) keeps the design's own ground: a locked full-bleed ground under everything */
export function keepGround(c: Ctx) {
  const g = pal(c).background
  if (c.bodyBg !== g) { shape(c, g, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = g }
}
/** the parts of a subtitle written with separators ("Case presentation · Department of Medicine · March 2027") */
export const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
/** "Label: value" → [label, value] */
export const labelled = (p: string) => { const m = p.match(/^([^:]{2,24}):\s+(.+)$/); return m ? [m[1]!.trim(), m[2]!.trim()] as const : null }
export const isFigure = (p: string) => /^[+−-]?[₹$€£]?\d/.test(p)

export const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(₹ lakh)", "(%)", "(×1,000/µL)") */
export function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  if (cur) return `${cur[1]}${fmt(x)}${cur[2] ? (cur[2].length <= 2 ? cur[2] : ` ${cur[2]}`) : ''}`
  return u === '%' || u.length <= 2 ? `${fmt(x)}${u}` : `${fmt(x)} ${u}`
}
/** a figure written in a cell ("₹4.2 lakh", "+14%", "29,000 ↓"): its value; null when there is none */
export function cellFigure(t: string): number | null {
  const m = t.match(/(?<![A-Za-z\d.,])([+−–-])?\s?[₹$€£]?\s?(\d+(?:,\d{2,3})*(?:\.\d+)?)/)
  if (!m) return null
  const v = Number.parseFloat(m[2]!.replace(/,/g, ''))
  if (!Number.isFinite(v)) return null
  return m[1] && m[1] !== '+' ? -v : v
}

export type Pt = readonly [number, number]
/**
 * A polyline drawn as PowerPoint-safe shapes: every leg a filled band (a rectangle when level or upright, else a four-corner freeform at the leg's angle) and a round
 * joint at every bend, so a pulse trace or a route stays crisp and editable at any size. Locked decoration.
 */
export function polyline(c: Ctx, pts: Pt[], color: string, t = 6, o: { joints?: boolean; opacity?: number } = {}) {
  const h = t / 2
  const op = o.opacity !== undefined ? { opacity: o.opacity } : {}
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i]!
    const dx = x1 - x0, dy = y1 - y0
    const len = Math.hypot(dx, dy)
    if (len < 0.5) continue
    if (Math.abs(dy) < 0.5) { shape(c, color, Math.round(Math.min(x0, x1)), Math.round(y0 - h), Math.round(Math.abs(dx)), t, { decorative: true, ...op }); continue }
    if (Math.abs(dx) < 0.5) { shape(c, color, Math.round(x0 - h), Math.round(Math.min(y0, y1)), t, Math.round(Math.abs(dy)), { decorative: true, ...op }); continue }
    const nx = (-dy / len) * h, ny = (dx / len) * h
    const q: Pt[] = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]
    const minX = Math.min(...q.map((p) => p[0])), maxX = Math.max(...q.map((p) => p[0]))
    const minY = Math.min(...q.map((p) => p[1])), maxY = Math.max(...q.map((p) => p[1]))
    const w = Math.max(1, maxX - minX), hh = Math.max(1, maxY - minY)
    const r3 = (v: number) => Math.round(v * 1000) / 1000
    shape(c, color, Math.round(minX), Math.round(minY), Math.round(w), Math.round(hh), { shape: 'polygon', points: q.map(([x, y]) => [r3((x - minX) / w), r3((y - minY) / hh)] as [number, number]), decorative: true, ...op })
  }
  if (o.joints !== false) for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]!
    shape(c, color, Math.round(x - h), Math.round(y - h), t, t, { shape: 'ellipse', decorative: true, ...op })
  }
}
/** A medical cross (two crossed bars) centred on (cx, cy), `size` across, bars `k` of the size thick. Locked decoration. */
export function cross(c: Ctx, cx: number, cy: number, size: number, color: string, k = 0.34, o: { opacity?: number; radius?: number } = {}) {
  const b = Math.max(2, Math.round(size * k)), s = Math.round(size)
  const op = o.opacity !== undefined ? { opacity: o.opacity } : {}
  const r = o.radius ?? Math.round(b * 0.22)
  shape(c, color, Math.round(cx - s / 2), Math.round(cy - b / 2), s, b, { decorative: true, radius: r, ...op })
  shape(c, color, Math.round(cx - b / 2), Math.round(cy - s / 2), b, s, { decorative: true, radius: r, ...op })
}
