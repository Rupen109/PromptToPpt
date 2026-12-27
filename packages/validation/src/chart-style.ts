/**
 * How a chart is styled beyond its data: the colour of each series or slice, the legend, a trend line and the figures on the marks. ONE place, read by the editor's SVG chart, by the PowerPoint export
 * and by the editor's chart dialog, so a chart looks the same on screen and in the file.
 */
export type LegendPlace = 'none' | 'bottom' | 'right'

/** every chart the product draws (screen and PowerPoint file): bars, lines, AREAS (filled lines), SCATTER (points at numeric x, y), pie and doughnut */
export const CHART_TYPES = ['bar', 'line', 'area', 'scatter', 'pie', 'doughnut'] as const
export type ChartType = (typeof CHART_TYPES)[number]

/** a scatter chart's x values: its labels read as numbers ("12", "3.5", "1,200"); null when any label is not a number (a scatter needs numbers on both axes) */
export function scatterXs(labels: readonly string[]): number[] | null {
  const xs = labels.map((l) => { const t = l.replace(/,/g, '').trim(); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN })
  return xs.length >= 2 && xs.every(Number.isFinite) ? xs : null
}

/** why a chart cannot be shown as `to` (null = it can): a pie or doughnut shows one series; a scatter needs a number for every label (its x values) */
export function chartTypeProblem(c: { labels: readonly string[]; series: readonly unknown[] }, to: ChartType): string | null {
  if ((to === 'pie' || to === 'doughnut') && c.series.length > 1) return `a ${to} chart shows one series, and this chart has ${c.series.length}`
  if (to === 'scatter' && !scatterXs(c.labels)) return 'a scatter chart needs a number for every label (they are its x values)'
  return null
}

/** the straight line that fits points (x, y) best (least squares): a function giving the line's y at any x, or null with fewer than two different x */
export function linearFitXY(xs: readonly number[], ys: readonly number[]): ((x: number) => number) | null {
  const n = Math.min(xs.length, ys.length)
  if (n < 2) return null
  const mx = xs.slice(0, n).reduce((a, b) => a + b, 0) / n, my = ys.slice(0, n).reduce((a, b) => a + b, 0) / n
  let num = 0, den = 0
  for (let i = 0; i < n; i++) { num += (xs[i]! - mx) * (ys[i]! - my); den += (xs[i]! - mx) ** 2 }
  if (den === 0) return null
  const slope = num / den
  return (x) => my + slope * (x - mx)
}

/** the colour of series or slice `i`: the one the person chose, else the deck's own */
/** the deck's own chart colours, in order (series or slices take them in turn): ONE list for the screen, the PowerPoint export and the assistant */
export const deckChartColors = (c: { primary: string; accent: string; secondary: string; textSecondary: string }): string[] => [c.primary, c.accent, c.secondary, c.textSecondary]
export const chartColor = (chosen: readonly string[] | undefined, i: number, deck: readonly string[]): string => chosen?.[i] ?? deck[i % deck.length]!

/** where the legend goes (never for one series of a bar or line chart unless asked; always for pie and doughnut unless switched off) */
export function legendPlace(o: { legend?: LegendPlace | undefined; circular: boolean; series: number }): LegendPlace {
  if (o.legend) return o.legend
  return o.circular ? 'right' : o.series > 1 ? 'bottom' : 'none'
}

/** the straight line that fits the figures best (least squares over their positions 0, 1, 2…): the values of that line at each position, or null when there are fewer than two figures */
export function linearTrend(values: readonly number[]): number[] | null {
  const n = values.length
  if (n < 2) return null
  const mx = (n - 1) / 2
  const my = values.reduce((a, b) => a + b, 0) / n
  let num = 0, den = 0
  values.forEach((v, i) => { num += (i - mx) * (v - my); den += (i - mx) ** 2 })
  const slope = den === 0 ? 0 : num / den
  return values.map((_, i) => my + slope * (i - mx))
}

/**
 * Stacked bars: a bar chart only, and only with two series or more (one series stacked is the same chart). ONE rule for the editor, the assistant and the drawing.
 * A trend line is not drawn on a stacked chart: a series' own line over bars stacked on others would show figures the bars do not.
 */
export const canStack = (c: { chartType: string; series: { length: number } }) => c.chartType === 'bar' && c.series.length >= 2
/** the stacked layout of the bars: for each category, each series' segment from `y0` to `y1` (figures, or shares 0-100 for `percent`) and the axis maximum */
export function stackLayout(series: { values: number[] }[], categories: number, mode: 'stacked' | 'percent'): { seg: { y0: number; y1: number; v: number }[][]; max: number } {
  const totals = Array.from({ length: categories }, (_, i) => series.reduce((a, s) => a + Math.max(0, s.values[i] ?? 0), 0))
  const seg = series.map(() => [] as { y0: number; y1: number; v: number }[])
  for (let i = 0; i < categories; i++) {
    let acc = 0
    series.forEach((s, si) => {
      const v = Math.max(0, s.values[i] ?? 0)
      const h = mode === 'percent' ? (totals[i] ? (v / totals[i]!) * 100 : 0) : v
      seg[si]!.push({ y0: acc, y1: acc + h, v }); acc += h
    })
  }
  return { seg, max: mode === 'percent' ? 100 : Math.max(1, ...totals) * 1.1 }
}

/**
 * Highlighted items ("highlight the highest value"): a bar chart of ONE series, side by side (each bar then has its own colour, which PowerPoint draws natively too). The highlighted
 * bars take the chart's SECOND colour (`colors[1]`, else the deck's second chart colour), the others its first. Items are kept by NAME, so sorting or editing the figures keeps them.
 * ONE rule for the screen, the PowerPoint file, the editor and the assistant.
 */
export const canHighlight = (c: { chartType: string; series: { length: number }; stack?: string | undefined; threeD?: boolean | undefined }) => c.chartType === 'bar' && c.series.length === 1 && !c.stack && !c.threeD
const itemName = (s: string) => s.trim().toLowerCase()
/** whether item `label` of the chart is highlighted (and the chart can show it) */
export const isHighlighted = (c: { chartType: string; series: { length: number }; stack?: string | undefined; threeD?: boolean | undefined; highlight?: readonly string[] | undefined }, label: string) => canHighlight(c) && !!c.highlight?.some((h) => itemName(h) === itemName(label))
/** the colour of each bar of a highlighted chart: the highlighted ones in the second colour */
export const barColors = (c: { chartType: string; labels: readonly string[]; series: { length: number }; stack?: string | undefined; highlight?: readonly string[] | undefined }, chosen: readonly string[] | undefined, deck: readonly string[]) => c.labels.map((l) => chartColor(chosen, isHighlighted(c, l) ? 1 : 0, deck))

/**
 * A TRUE 3D chart: upright columns (side by side: not sideways, not stacked) or a pie. Drawn with depth on screen, as PowerPoint's own 3D column / 3D pie in the file. A trend line is not
 * drawn on a 3D chart (it would float in front of the columns). ONE rule for the screen, the PowerPoint file, the editor and the assistant.
 */
export const canThreeD = (c: { chartType: string; horizontal?: boolean | undefined; stack?: string | undefined }) => c.chartType === 'pie' || (c.chartType === 'bar' && !c.horizontal && !c.stack)
/**
 * A COMBO chart: series of a bar chart drawn as a LINE over the bars ("signups as bars, paying traders as a line"). A series says so with `as: 'line'`. It is drawn as a line only on upright,
 * flat bars that are not shares of 100% (sideways, 3D or 100% bars draw every series as bars, the setting kept for when they change back) and only while at least one series is still bars.
 * Stacked bars stack the bar series; a line is never stacked. ONE rule for the screen, the PowerPoint file, the editor and the assistant.
 */
export const canCombo = (c: { chartType: string; horizontal?: boolean | undefined; threeD?: boolean | undefined; stack?: string | undefined; series: { length: number } }) => c.chartType === 'bar' && !c.horizontal && !c.threeD && c.stack !== 'percent' && c.series.length >= 2
/** for each series, whether it is drawn as a line (see canCombo) */
export function lineSeries(c: { chartType: string; horizontal?: boolean | undefined; threeD?: boolean | undefined; stack?: string | undefined; series: readonly { as?: 'line' | undefined }[] }): boolean[] {
  const lines = c.series.map((s) => canCombo(c) && s.as === 'line')
  return lines.every(Boolean) ? lines.map(() => false) : lines
}

/** a colour made darker (`f` below 1) or lighter (`f` above 1): the sides and tops of 3D columns and pie slices */
export function shadeHex(hex: string, f: number): string {
  const n = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1]
  if (!n) return hex
  const ch = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16))
  return `#${ch.map((c) => Math.max(0, Math.min(255, Math.round(f <= 1 ? c * f : c + (255 - c) * (f - 1))))).map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

/** bars drawn sideways: a bar chart only (long category names, rankings, many items). ONE rule for the screen, the PowerPoint file, the editor and the assistant. */
export const canGoHorizontal = (c: { chartType: string }) => c.chartType === 'bar'
/** charts drawn on two axes (every type but pie and doughnut): only these show axis titles */
export const hasAxes = (c: { chartType: string }) => c.chartType !== 'pie' && c.chartType !== 'doughnut'
/**
 * The axis titles as drawn, in the order the eye meets them: `left` (upright) and `bottom` (along). The category axis is along the bottom, except for sideways bars,
 * where the items go down the left and the figures along the bottom. Empty titles are not drawn. One rule for the screen and the file.
 */
export function axisTitlePlaces(c: { chartType: string; horizontal?: boolean | undefined; axisTitles?: { category?: string | undefined; value?: string | undefined } | undefined }): { left?: string; bottom?: string } {
  if (!hasAxes(c) || !c.axisTitles) return {}
  const cat = c.axisTitles.category?.trim() || undefined, val = c.axisTitles.value?.trim() || undefined
  const sideways = !!c.horizontal && canGoHorizontal(c)
  const left = sideways ? cat : val, bottom = sideways ? val : cat
  return { ...(left ? { left } : {}), ...(bottom ? { bottom } : {}) }
}

/**
 * The value axis of a bar, line, area or scatter chart: round steps (1, 2, 2.5 or 5 × a power of ten) from at or below the lowest figure (or 0) to at or above the highest
 * (or 0), about four of them. 0 is always a step, so the zero line is a labelled grid line and negative figures hang below it instead of
 * being cut off. ONE rule for the screen and the chart dialog (PowerPoint scales its own axis).
 */
export function valueScale(values: readonly number[]): { lo: number; hi: number; ticks: number[] } {
  const finite = values.filter(Number.isFinite)
  const min = Math.min(0, ...finite), max = Math.max(0, ...finite)
  const top = max, bottom = min // (no extra headroom: the figures above the bars have their own room in the chart's padding)
  const span = top - bottom || 1
  const raw = span / 4, p = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= raw - 1e-12)!
  const lo = bottom < 0 ? Math.floor(bottom / step + 1e-9) * step : 0
  const hi = top > 0 ? Math.ceil(top / step - 1e-9) * step : bottom < 0 ? 0 : step * 4
  const ticks: number[] = []
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Number(v.toPrecision(12)))
  return { lo, hi: Math.max(hi, lo + step), ticks }
}

/** whether the figures show on a chart's marks: the person's choice, else on for pies and doughnuts and for charts of 8 items or fewer, but not on a line chart of 3 lines or more (their
 * figures run into each other where the lines cross). One rule for the screen, the file, the dialog and the assistant. */
export const chartShowsFigures = (c: { dataLabels?: boolean | undefined; chartType: string; labels: { length: number }; series?: { length: number } | undefined }) => c.dataLabels ?? (c.chartType !== 'area' && (c.chartType === 'pie' || c.chartType === 'doughnut' || (c.labels.length <= 8 && !(c.chartType === 'line' && (c.series?.length ?? 1) > 2)))) // (an area chart shows no figures unless asked: on stacked colour fields they only clutter, as PowerPoint's own default)

/*
 * A chart reads on the slide it sits on. ONE rule for the screen, the PowerPoint file, the chart dialog and the assistant:
 *  - the slide's own colours are used (its themeOverrides), not only the deck's;
 *  - a deck colour that cannot be told from the slide's backdrop (nearly the same colour: a primary series on a primary slide) is swapped for the next deck colour that can. Brightness
 *    contrast alone is not the test: a yellow bar on white, or orange next to blue, is plainly visible;
 *  - the chart's words (axis, legend, figures above the bars) take the slide's secondary text colour when it reads on the backdrop (4.5:1, as for text), else its main text colour, else
 *    white or near-black.
 * A person's own chosen colours are kept as they are.
 */
export type ChartColors = { primary: string; accent: string; secondary: string; textSecondary: string; textPrimary: string; background: string }
const HEX6 = /^#[0-9a-f]{6}$/i
const rgbOf = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
const relLum = (h: string) => { const [r, g, b] = rgbOf(h).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const ratio = (a: string, b: string) => { const [hi, lo] = [relLum(a), relLum(b)].sort((x, y) => y - x) as [number, number]; return (hi + 0.05) / (lo + 0.05) }
/** how far apart two colours are (0 = the same; 441 = black and white) */
const distance = (a: string, b: string) => { const x = rgbOf(a), y = rgbOf(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) }
/** closer than this to the backdrop, a series cannot be told from it */
export const CHART_SAME_AS_BACKDROP = 60

/** the colours a slide's objects sit on: its colour, both ends of its gradient, or (a picture, or nothing chosen) the slide's background colour */
export function slideBackdrop(slide: { background?: { type: string; value: string; gradient?: { from: string; to: string } | undefined } | undefined }, colors: { background: string }): string[] {
  const b = slide.background
  if (b?.type === 'color' && HEX6.test(b.value)) return [b.value]
  if (b?.type === 'gradient' && b.gradient && HEX6.test(b.gradient.from) && HEX6.test(b.gradient.to)) return [b.gradient.from, b.gradient.to]
  return [colors.background]
}

/** the deck's chart colours for this backdrop: the ones that cannot be told from it are left out and the rest move up, then the slide's text colour fills in (the same deck colours, in the same order, wherever they show) */
export function chartPalette(colors: ChartColors, backdrop: readonly string[]): string[] {
  const shows = (c: string) => !HEX6.test(c) || backdrop.every((b) => !HEX6.test(b) || distance(c, b) >= CHART_SAME_AS_BACKDROP)
  const base = deckChartColors(colors)
  if (base.every(shows)) return base
  const fallback = backdrop.every((b) => !HEX6.test(b) || relLum(b) < 0.4) ? '#FFFFFF' : '#111111'
  const usable = [...base, colors.textPrimary, fallback].filter((c, i, a) => shows(c) && a.indexOf(c) === i)
  return base.map((_, i) => usable[i] ?? usable[i % usable.length] ?? fallback)
}

/** the colour of a chart's words on this backdrop */
export function chartInk(colors: ChartColors, backdrop: readonly string[]): string {
  const reads = (c: string) => HEX6.test(c) && backdrop.every((b) => !HEX6.test(b) || ratio(c, b) >= 4.5)
  if (reads(colors.textSecondary)) return colors.textSecondary
  if (reads(colors.textPrimary)) return colors.textPrimary
  return backdrop.filter((b) => HEX6.test(b)).every((b) => ratio('#FFFFFF', b) >= ratio('#111111', b)) ? '#FFFFFF' : '#111111'
}

/** a chart's colours on one slide (the deck's colours with the slide's own on top, its backdrop): what every caller uses */
export function chartLookOn(deckColors: ChartColors, slide: Parameters<typeof slideBackdrop>[0] & { themeOverrides?: { [K in keyof ChartColors]?: string | undefined } | undefined }): { colors: ChartColors; backdrop: string[]; palette: string[]; ink: string } {
  const own = Object.fromEntries(Object.entries(slide.themeOverrides ?? {}).filter(([, v]) => typeof v === 'string'))
  const colors = { ...deckColors, ...own } as ChartColors
  const backdrop = slideBackdrop(slide, colors)
  return { colors, backdrop, palette: chartPalette(colors, backdrop), ink: chartInk(colors, backdrop) }
}
