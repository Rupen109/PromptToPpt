/**
 * Round 15 (business and personal templates, 2026-12-18): the same building blocks as round 5 (layout/r5/kit.ts), in one import, plus a few drawing helpers the four
 * round-15 templates share (pieces of geometry and native chart / table / picture placement only: every composition and cover stays its own template's).
 */
import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, mix, pal, shape, type Ctx } from '../r5/kit'
import { fitTable } from '../table-fit'
export * from '../r5/kit'
export { fitTable } from '../table-fit'
export { initialsOf } from '../content'

export type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
export type Para = TextElement['paragraphs']
export type Pt = readonly [number, number]
/** the compositions need the 16:9 canvas; elsewhere the slide type's default is drawn */
export const wide = (c: Ctx) => c.W >= c.H * 1.6
export const isDarkBg = (c: Ctx) => contrastRatio(c.bodyBg, '#FFFFFF') > contrastRatio(c.bodyBg, '#000000')
/** the parts of a subtitle written with separators ("Business plan · Tava & Tiffin · January 2027") */
export const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)
/** "Email: a@b.example" → label and value (a contact line), else undefined */
export const labelled = (p: string) => { const m = p.match(/^([^:]{2,22}):\s+(.+)$/); return m ? { label: m[1]!.trim(), value: m[2]!.trim() } : undefined }
/** a colour pushed toward `towards` until it reads at `need` on `on` */
export function deepen(hex: string, need: number, on: string, towards?: string): string {
  const to = towards ?? (contrastRatio(on, '#FFFFFF') > contrastRatio(on, '#000000') ? '#FFFFFF' : '#000000')
  let x = hex
  for (let i = 0; i < 24 && contrastRatio(x, on) < need; i++) x = mix(x, to, 0.1)
  return x
}
/** the first of the design's colours that shows on the ground at `need`, else the ink */
export const showing = (c: Ctx, need = 3, list?: string[]) => (list ?? [pal(c).accent, pal(c).primary, pal(c).secondary]).find((x) => contrastRatio(x, c.bodyBg) >= need) ?? pal(c).textPrimary
/** z for decorations: behind everything else on the slide */
export const dz = (c: Ctx) => -80 + c.els.filter((e) => e.decorative).length

/** a straight bar from one point to another (a thin turned rectangle: one editable PowerPoint shape) */
export function seg(c: Ctx, a: Pt, b: Pt, color: string, th = 3, opacity = 1) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (len < 2) return
  shape(c, color, (a[0] + b[0]) / 2 - len / 2, (a[1] + b[1]) / 2 - th / 2, len, th, { rotation: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, radius: th / 2, opacity, decorative: true })
}
/** a small deterministic random stream (decorations come out the same every time a slide is drawn) */
export function rng(seed: string) {
  let h = 2166136261
  for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10007) / 10007 }
}

export const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
const fmtN = (x: number) => (Math.abs(x) >= 1000 ? x.toLocaleString('en-IN') : String(Math.round(x * 100) / 100))
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(₹ Cr)" gives "₹38 Cr") */
export function reading(s: C<'chart'>, x: number): string {
  const u = (s.unit ?? s.title.match(/\(([^(),]{1,10})\)\s*$/)?.[1] ?? '').trim()
  if (!u) return fmtN(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  if (cur) return `${cur[1]}${fmtN(x)}${cur[2] ? ` ${cur[2]}` : ''}`
  return u === '%' || u.startsWith('/') ? `${fmtN(x)}${u}` : `${fmtN(x)} ${u}`
}
/** the figure a chart is about: the biggest slice of a pie, else the last value of the first series; its label */
export function keyFigure(s: C<'chart'>): { at: number; value: number; label: string } | undefined {
  const v = s.series[0]?.values ?? []
  if (!v.length) return undefined
  const at = isPie(s) ? v.indexOf(Math.max(...v)) : Math.min(v.length, s.labels.length) - 1
  if (at < 0 || v[at] === undefined) return undefined
  return { at, value: v[at]!, label: isPie(s) ? (s.labels[at] ?? '') : [s.labels[at] ?? '', s.series.length > 1 ? s.series[0]!.name : ''].filter(Boolean).join(' · ') }
}
/** the slide's chart as a native chart; `colors` one per series (or slice), `highlight` the last bar of a one-series bar chart in the second colour */
export function nativeChart(c: Ctx, s: C<'chart'>, x: number, y: number, w: number, h: number, colors: string[], o: { highlightLast?: boolean; highlightMax?: boolean; horizontal?: boolean } = {}) {
  const single = s.chartType === 'bar' && s.series.length === 1
  const at = Math.min(s.series[0]?.values.length ?? 0, s.labels.length) - 1
  const vals = (s.series[0]?.values ?? []).slice(0, s.labels.length)
  const top = vals.indexOf(Math.max(...vals))
  const highlight = single && at >= 0 ? (o.highlightMax && top >= 0 ? [s.labels[top]!] : o.highlightLast ? [s.labels[at]!] : undefined) : undefined
  const n = isPie(s) ? s.labels.length : s.series.length
  c.els.push({ type: 'chart', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, chartType: s.chartType, labels: s.labels, series: s.series, ...(s.unit ? { unit: s.unit } : {}), colors, legend: n > 1 ? (isPie(s) ? 'right' : 'bottom') : 'none', ...(highlight ? { highlight } : {}), ...(o.horizontal && single ? { horizontal: true } : {}), animation: { type: 'zoom', delay: 200, duration: 700 } } as never)
}
/** the slide's table as a native table, sized to its words; returns where it went */
export function nativeTable(c: Ctx, s: C<'table'>, x: number, y: number, w: number, room: number, look: { headerFill: string; headerColor: string; rowFill?: string; altRowFill: string; textColor: string; borderColor: string; highlights?: { row: number; column: number; fill: string }[]; max?: number; firstWeight?: number; lift?: number }) {
  const shares = s.header.map((_, i) => (i === 0 ? (look.firstWeight ?? (s.header.length > 3 ? 1.5 : 1.2)) : 1))
  const t = fitTable(c, s.header, s.rows, w, room, { max: look.max ?? 34, min: 20, weights: shares })
  const top = y + Math.round(Math.max(0, room - t.h) * (look.lift ?? 0.25))
  c.els.push({ type: 'table', id: c.id(), x, y: top, width: w, height: t.h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, header: s.header, rows: s.rows, fontSize: t.f, columnWidths: t.shares, headerFill: look.headerFill, headerColor: look.headerColor, rowFill: look.rowFill ?? 'none', altRowFill: look.altRowFill, textColor: look.textColor, borderColor: look.borderColor, ...(look.highlights?.length ? { highlights: look.highlights } : {}), animation: { type: 'fade-up', delay: 150, duration: 600 } } as never)
  return { y: top, h: t.h }
}
/** the cell to mark in a table: the last column of a total row, else of the last row when the table runs over years or plans, else none */
export function markCell(s: C<'table'>): { row: number; column: number } | null {
  if (s.header.length < 2 || !s.rows.length) return null
  const total = s.rows.findIndex((r) => /^(total|overall|all|net|ebitda|profit)\b/i.test((r[0] ?? '').trim()))
  const row = total >= 0 ? total : -1
  if (row < 0) return null
  const col = s.header.length - 1
  return (s.rows[row]?.[col] ?? '').trim() ? { row, column: col } : null
}
/** the picture of a split slide (the content's own), cropped to the box */
export function splitPicture(c: Ctx, s: C<'split-image-text'>, x: number, y: number, w: number, h: number, o: { radius?: number; clip?: 'none' | 'circle' | 'arch' } = {}) {
  c.els.push({ type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, alt: s.imageAlt, fit: 'cover', clip: o.clip ?? 'none', prompt: s.imagePrompt, ...(o.radius ? { radius: o.radius } : {}), ...(s.imageUrl ? { src: s.imageUrl } : {}), ...(s.imageAttribution ? { attribution: s.imageAttribution } : {}), animation: { type: 'zoom' as const, delay: 0, duration: 700 } } as never)
}
/** the slide's library picture (covers, quotes, big numbers), when there is one; false when there is none */
export function slidePicture(c: Ctx, x: number, y: number, w: number, h: number, o: { radius?: number; clip?: 'none' | 'circle' | 'arch'; overlay?: { from: string; to: string; angle: number; opacity: number }; focus?: { x: number; y: number } } = {}): boolean {
  if (!c.photo) return false
  c.els.push({ type: 'image', id: c.id(), x, y, width: w, height: h, rotation: 0, locked: false, zIndex: c.z++, opacity: 1, src: c.photo.src, alt: c.photo.alt, fit: 'cover', clip: o.clip ?? 'none', ...(c.photo.attribution ? { attribution: c.photo.attribution } : {}), ...(o.radius ? { radius: o.radius } : {}), ...(o.overlay ? { overlay: o.overlay } : {}), ...(o.focus ? { focus: o.focus } : {}), animation: { type: 'zoom' as const, delay: 0, duration: 700 } } as never)
  return true
}
/** a quote slide is given the lighter surface as its ground; these designs keep the ground of every other slide (a locked full-bleed ground under everything) */
export function keepGround(c: Ctx) {
  const ground = pal(c).background
  if (c.bodyBg !== ground) { shape(c, ground, 0, 0, c.W, c.H, { decorative: true, z: -100 }); c.bodyBg = ground }
}
/** "Name, role at company" → the name and the rest */
export const speaker = (a: string) => { const m = a.match(/^([^,—–]+)[,—–]\s*(.+)$/); return m ? { name: m[1]!.trim(), rest: m[2]!.trim() } : { name: a.trim(), rest: '' } }
/** a size at which a short figure stays on one line in `w` (wide faces assumed: a fallback font must fit too), never above `max` */
export const oneLine = (t: string, w: number, max: number) => Math.max(24, Math.min(max, Math.floor(w / Math.max(1, [...t].length * 0.75))))
