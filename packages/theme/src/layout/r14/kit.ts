/**
 * Round 14 (festivals and celebrations, 2026-12-18): the same building blocks as round 5 (layout/r5/kit.ts), in one import, plus a few plain helpers every round-14 file
 * uses (colour pushes, subtitle parts, chart readings). They draw nothing: every composition stays its own template's.
 */
import type { SlideContent, TextElement } from '@prompttoppt/validation'
import { contrastRatio, fmt, mix, withUnit, type Ctx } from '../r5/kit'
export * from '../r5/kit'
export { fitTable } from '../table-fit'
export { hexToHsl, hslToHex, readableOn } from '../../color'
export { textWidth } from '../../text-metrics'

export type C<Lt extends SlideContent['layout']> = Extract<SlideContent, { layout: Lt }>
export type Para = TextElement['paragraphs']
export type Pt = [number, number]
export const wide = (c: Ctx) => c.W >= c.H * 1.6
export const isDarkOn = (bg: string) => contrastRatio(bg, '#FFFFFF') > contrastRatio(bg, '#000000')
export const isDarkBg = (c: Ctx) => isDarkOn(c.bodyBg)
export const r0 = Math.round
export const ground = (c: Ctx) => c.bodyBg.slice(0, 7)

/** a colour pushed towards white (on a dark fill) or black (on a light one) until it reads at `need` on `on` */
export function deepen(hex: string, need: number, on: string): string {
  const to = isDarkOn(on) ? '#FFFFFF' : '#000000'
  let x = hex
  for (let i = 0; i < 24 && contrastRatio(x, on) < need; i++) x = mix(x, to, 0.08)
  return x
}

/** the parts of a subtitle written with separators ("Festival of lights · 6 November 2026 · Saffronleaf") */
export const parts = (t?: string) => (t ?? '').split(/\s+[·|•]\s+|\n/).map((p) => p.trim()).filter(Boolean)

export const isPie = (s: C<'chart'>) => s.chartType === 'pie' || s.chartType === 'doughnut'
export const timeLike = (s: C<'chart'>) => !isPie(s) && /^(Q[1-4]|H[12]|FY|W\d|Week|Month|Year|(19|20)\d\d|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.test((s.labels[0] ?? '').trim())
/** a chart figure with its unit: the chart's own, else a short unit in brackets at the end of its title ("(₹ thousand)" gives "₹412 thousand") */
export function reading(s: C<'chart'>, x: number): string {
  if (s.unit) return withUnit(fmt(x), s.unit)
  const u = s.title.match(/\(([^(),]{1,12})\)\s*$/)?.[1]?.trim()
  if (!u) return fmt(x)
  const cur = u.match(/^([₹$€£])\s*(.*)$/)
  return cur ? `${cur[1]}${fmt(x)}${cur[2] ? ` ${cur[2]}` : ''}` : `${fmt(x)} ${u}`
}
/** a number in a figure ("1,850" → 1850), or undefined */
export const numOf = (t?: string) => { const m = (t ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/); return m ? Number.parseFloat(m[0]) : undefined }
/** a person's name and the rest of an attribution ("Asha Rao, Managing Director" → ["Asha Rao", "Managing Director"]) */
export function splitAttribution(a: string): [string, string | undefined] {
  const m = a.match(/^([^,—–]{2,50})[,—–]\s*(.+)$/)
  return m ? [m[1]!.trim(), m[2]!.trim()] : [a.trim(), undefined]
}
