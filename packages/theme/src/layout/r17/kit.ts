/**
 * Round 17 (2026-12-24): the drawing parts of the later rounds plus what this round's six templates share: text that always reads on what is under it, measured stacks of text, and a few
 * pieces of geometry (free outlines, ring sectors). Every composition and cover stays its own template's.
 */
import type { TextElement } from '@prompttoppt/validation'
import { bgAt } from '../ink'
import { contrastRatio, deepen, isPie, keyFigure, pal, para, shape, slidePicture, text, textNeed, type C, type Ctx, type Para, type Pt } from '../r15/kit'
import type { ShapeOpts, TextOpts } from '../primitives'
export * from '../r15/kit'
export { bgAt } from '../ink'

type Role = TextElement['role']
export type TxOpts = TextOpts & { /** the colour under the words, when it is not the box's own ground (a polygon, a ring) */ on?: string }
const asPara = (t: string | Para): Para => (typeof t === 'string' ? [para(t)] : t)
/** text in a colour that reads at 4.5:1 or better on what is really under it */
export function tx(c: Ctx, role: Role, t: string | Para, x: number, y: number, w: number, h: number, size: number, o: TxOpts = {}): TextElement {
  const { on, ...rest } = o
  // a family with one weight (DM Serif Display) is never fake-bolded
  if (rest.weight === undefined && c.style.headingWeight <= 400 && (role === 'heading' || role === 'metric' || role === 'subtitle')) rest.weight = 400
  const el = text(c, role, asPara(t), x, y, w, h, size, rest)
  const ground = on ?? bgAt(c, x, y, w, h, el.zIndex)
  const hex = el.color.startsWith('#') ? el.color : ((pal(c) as unknown as Record<string, string>)[el.color] ?? pal(c).textPrimary)
  if (contrastRatio(hex, ground) < 4.5) el.color = deepen(hex, 4.55, ground)
  return el
}
/** the height words need in a column, with a little air */
export const need = (c: Ctx, role: Role, t: string | Para, w: number, size: number) => Math.ceil(textNeed(c, role, asPara(t), w, size) * 1.04) + 4

export type Block = { t: string | undefined; role?: Role; size: number; gap?: number; o?: TxOpts }
/** the height a stack of text blocks needs */
export const stackNeed = (c: Ctx, blocks: Block[], w: number) => blocks.filter((b) => b.t).reduce((a, b, i) => a + (i ? (b.gap ?? 10) : 0) + need(c, b.role ?? 'body', b.t!, w, b.size), 0)
/** blocks of text one under another, each as tall as its words; when the room is short every block gives way in proportion. Returns the y under the last one. */
export function stack(c: Ctx, blocks: Block[], x: number, y: number, w: number, h: number, valign: 'top' | 'middle' | 'bottom' = 'top'): number {
  const list = blocks.filter((b) => b.t)
  const gaps = list.reduce((a, b, i) => a + (i ? (b.gap ?? 10) : 0), 0)
  const needs = list.map((b) => need(c, b.role ?? 'body', b.t!, w, b.size))
  const total = needs.reduce((a, b) => a + b, 0)
  const f = Math.min(1, Math.max(0.2, (h - gaps) / total))
  let cy = y + (valign === 'top' ? 0 : Math.max(0, h - gaps - total * f) * (valign === 'middle' ? 0.5 : 1))
  list.forEach((b, i) => {
    if (i) cy += b.gap ?? 10
    const bh = Math.floor(needs[i]! * f)
    tx(c, b.role ?? 'body', b.t!, x, cy, w, bh, b.size, { animate: false, min: 15, ...b.o })
    cy += bh
  })
  return cy
}
/** a free outline: corners in slide units, drawn as one editable shape */
export function poly(c: Ctx, pts: readonly Pt[], fill: string, o: ShapeOpts = {}) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(1, Math.max(...xs) - x), h = Math.max(1, Math.max(...ys) - y)
  return shape(c, fill, x, y, w, h, { ...o, shape: 'polygon', points: pts.map((p) => [(p[0] - x) / w, (p[1] - y) / h]) })
}
const rad = (d: number) => (d * Math.PI) / 180
export const at = (cx: number, cy: number, r: number, deg: number): Pt => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))]
/** part of a ring between two radii and two angles (degrees, 0 = right, clockwise) */
export function sector(c: Ctx, cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, fill: string, o: ShapeOpts = {}) {
  const n = Math.max(4, Math.min(30, Math.ceil(Math.abs(a1 - a0) / 4)))
  const outer = Array.from({ length: n + 1 }, (_, i) => at(cx, cy, r1, a0 + ((a1 - a0) * i) / n))
  const innerPts = r0 <= 0 ? [[cx, cy] as Pt] : Array.from({ length: n + 1 }, (_, i) => at(cx, cy, r0, a1 - ((a1 - a0) * i) / n))
  return poly(c, [...outer, ...innerPts], fill, o)
}
/** the slide's picture, or `other` drawn in its place when there is none */
export function pictureOr(c: Ctx, x: number, y: number, w: number, h: number, o: Parameters<typeof slidePicture>[5], other: () => void) {
  if (!slidePicture(c, x, y, w, h, o)) other()
}
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
export const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0)
/** a figure's leading number ("₹62 L" gives 62, "4.1x" gives 4.1); undefined when it has none */
export const lead = (v?: string) => { const m = v?.replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? Number(m[0]) : undefined }
/** how big stages are next to each other, 0 to 1: their own figures when they all have comparable ones that fall, else even steps */
export function shares(values: (string | undefined)[], floor = 0.16): number[] {
  const mult = (v: string) => (/\b(cr|crore)\b/i.test(v) ? 1e7 : /\b(l|lakh)\b/i.test(v) ? 1e5 : /\d\s*k\b/i.test(v) ? 1e3 : /\d\s*(m|mn|million)\b/i.test(v) ? 1e6 : /\d\s*(b|bn|billion)\b/i.test(v) ? 1e9 : 1)
  const n = values.map((v) => (v ? (lead(v) ?? NaN) * mult(v) : NaN))
  const ok = n.every((v, i) => Number.isFinite(v) && v > 0 && (i === 0 || v <= n[i - 1]!))
  return n.map((v, i) => (ok ? Math.max(floor, v / n[0]!) : 1 - ((1 - Math.max(floor, 0.3)) * i) / Math.max(1, n.length - 1)))
}
const TIME = /\b(19|20)\d\d\b|\bfy\s?\d\d|\b(q[1-4]|h[12])\b|^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|^(week|day|month|year|w|m|y)\s?\d/i
/** the figure a chart is about: the latest one when its labels run through time, else the highest; `last` / `max` say which bar to mark */
export function focusFigure(s: C<'chart'>, o: { /** a full year of months: its peak, not December */ season?: boolean } = {}): { figure?: { at: number; value: number; label: string }; mark: { highlightLast?: boolean; highlightMax?: boolean } } {
  const time = s.labels.filter((l) => TIME.test(l.trim())).length >= s.labels.length / 2
  const season = o.season && s.labels.length === 12 && s.labels.every((l) => /^[a-z]{3,9}$/i.test(l.trim()))
  if ((time && !season) || isPie(s)) { const f = keyFigure(s); return { ...(f ? { figure: f } : {}), mark: { highlightLast: true } } }
  const v = (s.series[0]?.values ?? []).slice(0, s.labels.length)
  if (!v.length) return { mark: {} }
  const at = v.indexOf(Math.max(...v))
  return { figure: { at, value: v[at]!, label: [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ') }, mark: { highlightMax: true } }
}
