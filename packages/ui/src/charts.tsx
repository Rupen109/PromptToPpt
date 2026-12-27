import { axisTitlePlaces, canGoHorizontal, canStack, canThreeD, lineSeries, shadeHex, chartColor, isHighlighted, chartInk, chartPalette, chartShowsFigures, legendPlace, highlightText, linearFitXY, linearTrend, scatterXs, stackLayout, valueScale, type ChartType, type LegendPlace, type Theme } from '@prompttoppt/validation'
import { fontStack } from './fonts'

type ChartProps = {
  chartType: ChartType; labels: string[]; series: { name: string; values: number[]; as?: 'line' | undefined }[]; unit?: string | undefined; width: number; height: number; theme: Theme
  /** the editor's own choices (see packages/validation/src/chart-style.ts) */
  colors?: string[] | undefined; legend?: LegendPlace | undefined; trendline?: boolean | undefined; dataLabels?: boolean | undefined
  /** the colours the chart sits on (chart-style.ts slideBackdrop): its colours and words are chosen to show on them */
  backdrop?: readonly string[] | undefined
  /** bars on top of each other, or as shares of 100% (bar charts with two series or more) */
  stack?: 'stacked' | 'percent' | undefined
  /** bars drawn sideways (bar charts only: chart-style.ts canGoHorizontal) */
  horizontal?: boolean | undefined
  /** items drawn in the second colour (one-series bar charts: chart-style.ts canHighlight) */
  highlight?: string[] | undefined
  /** a true 3D column or pie (chart-style.ts canThreeD) */
  threeD?: boolean | undefined
  /** the axis titles (chart-style.ts axisTitlePlaces: where each one goes) */
  axisTitles?: { category?: string | undefined; value?: string | undefined } | undefined
}

/** legend entries laid out in rows that fit `maxWidth` (each entry: a swatch and its text) */
function legendRows(items: string[], maxWidth: number, charW = 13): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = []
  let x = 0, y = 0
  for (const t of items) {
    const w = 34 + t.length * charW + 24
    if (x > 0 && x + w > maxWidth) { x = 0; y += 38 }
    out.push({ x, y })
    x += w
  }
  return out
}

/**
 * A chart's data as it can be drawn: every figure a finite number (an empty cell or a stray "NaN" counts as 0), and null when there is nothing to draw (no items,
 * no series, no figures, or a pie with no slice above zero). Such a chart shows a plain "nothing to show" frame instead of an empty or broken drawing.
 */
export function drawableChart(chartType: ChartType, labels: readonly string[], series: readonly { name: string; values: readonly number[]; as?: 'line' | undefined }[]): { labels: string[]; series: { name: string; values: number[]; as?: 'line' }[] } | null {
  // (a series drawn as a line on a bar chart keeps saying so: chart-style.ts lineSeries)
  const clean = series.map((s) => ({ name: s.name, values: s.values.slice(0, labels.length).map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)), ...(s.as === 'line' ? { as: 'line' as const } : {}) }))
  if (!labels.length || !clean.length || clean.every((s) => !s.values.length)) return null
  if ((chartType === 'pie' || chartType === 'doughnut') && !clean[0]!.values.some((v) => v > 0)) return null
  return { labels: [...labels], series: clean }
}

/** SVG charts (themed): the colour of each series or slice, the legend, a trend line and the figures on the marks are the person's choices (chart-style.ts), the rest follows the deck. */
export function Chart(props: ChartProps) {
  const data = drawableChart(props.chartType, props.labels, props.series)
  if (!data) {
    const ink = chartInk(props.theme.colors, props.backdrop ?? [props.theme.colors.background])
    const circular = props.chartType === 'pie' || props.chartType === 'doughnut'
    return (
      <svg width={props.width} height={props.height} data-empty-chart="">
        <rect x={4} y={4} width={Math.max(0, props.width - 8)} height={Math.max(0, props.height - 8)} rx={16} fill="none" stroke={ink} strokeOpacity={0.35} strokeWidth={3} strokeDasharray="14 10" />
        <text x={props.width / 2} y={props.height / 2 + 10} textAnchor="middle" fontFamily={fontStack(props.theme.fonts.body)} fontSize={Math.max(16, Math.min(30, props.width / 18))} fill={ink} fillOpacity={0.7}>{circular ? 'No figures above zero to show' : 'No data to show'}</text>
      </svg>
    )
  }
  return drawChart({ ...props, ...data })
}

function drawChart({ chartType, labels, series, unit, width: W, height: H, theme, colors, legend, trendline, dataLabels: figures, stack, horizontal, highlight, threeD: asked3D, backdrop: given, axisTitles }: ChartProps) {
  const dataLabels = chartShowsFigures({ dataLabels: figures, chartType, labels, series })
  const backdrop = given ?? [theme.colors.background]
  const deck = chartPalette(theme.colors, backdrop)
  const color = (i: number) => chartColor(colors, i, deck)
  /** a bar's colour: a highlighted item of a one-series bar chart takes the second colour */
  const barColor = (si: number, i: number) => (isHighlighted({ chartType, series, stack, threeD: asked3D, highlight }, labels[i] ?? '') ? color(1) : color(si))
  const text = chartInk(theme.colors, backdrop)
  const font = { fontFamily: fontStack(theme.fonts.body), fontSize: 24, fill: text }
  const circular = chartType === 'pie' || chartType === 'doughnut'
  const threeD = !!asked3D && canThreeD({ chartType, horizontal, stack })
  const place = legendPlace({ legend, circular, series: series.length })
  const fmt = (v: number) => `${(Math.round(v * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}${unit ?? ''}` // (thousands separated: 21,966)

  if (circular) {
    const values = series[0]!.values.slice(0, labels.length)
    const total = values.reduce((a, b) => a + Math.max(0, b), 0) || 1
    const entries = labels.slice(0, values.length).map((l, i) => `${l} (${fmt(values[i]!)})`)
    const rows = place === 'bottom' ? legendRows(entries, W - 40) : []
    const legendH = rows.length ? rows.at(-1)!.y + 38 : 0
    // a 3D pie is the same circle seen from above at a slant: its height is squeezed (`tilt`) and it has a wall of `depth` below
    const tilt = threeD ? 0.55 : 1
    // (a 3D pie is wider than it is tall, so the room the legend needs on the right is kept: the flat pie was always limited by its height)
    const legendW = place === 'right' ? Math.max(...entries.map((t) => t.length)) * 13 + 90 : 0
    const r = Math.min(place === 'right' ? W * 0.4 : W * 0.45, threeD ? (H - legendH - 20 - H * 0.08) * 0.5 / tilt : (H - legendH - 20) * 0.5, ...(threeD && place === 'right' ? [(W - legendW - 50) / 2] : []))
    const depth = threeD ? Math.round(r * 0.18) : 0
    const cx = place === 'right' ? r + 20 : W / 2
    const cy = (H - legendH - depth) / 2 + (threeD ? 0 : 0)
    const bounds = values.reduce<number[]>((acc, v) => [...acc, acc[acc.length - 1]! + (Math.max(0, v) / total) * Math.PI * 2], [-Math.PI / 2])
    const slice = (i: number, dy = 0) => {
      const a0 = bounds[i]!, a1 = bounds[i + 1]!
      const large = a1 - a0 > Math.PI ? 1 : 0
      const p = (a: number, rad: number) => `${cx + rad * Math.cos(a)} ${cy + dy + rad * tilt * Math.sin(a)}`
      const hole = chartType === 'doughnut' ? r * 0.55 : 0
      // one slice is the whole circle: an arc that ends where it starts draws nothing, so it is drawn as two halves (and the hole of a doughnut the same way)
      if (a1 - a0 >= Math.PI * 2 - 1e-9) {
        const ring = (rad: number) => `M ${p(a0, rad)} A ${rad} ${rad * tilt} 0 1 1 ${p(a0 + Math.PI, rad)} A ${rad} ${rad * tilt} 0 1 1 ${p(a0, rad)} Z`
        return `${ring(r)}${hole ? ` ${ring(hole)}` : ''}`
      }
      if (a1 - a0 <= 0) return ''
      return `M ${p(a0, r)} A ${r} ${r * tilt} 0 ${large} 1 ${p(a1, r)} L ${p(a1, hole)} ${hole ? `A ${hole} ${hole * tilt} 0 ${large} 0 ${p(a0, hole)}` : ''} Z`
    }
    return (
      <svg width={W} height={H}>
        {/* the wall of a 3D pie: each slice's shape drawn again lower and darker, from the bottom up, before the tops */}
        {threeD && Array.from({ length: depth }, (_, k) => depth - k).flatMap((dy) => values.map((_, i) => <path key={`w${dy}-${i}`} data-wall="" d={slice(i, dy)} fillRule="evenodd" fill={shadeHex(color(i), 0.62)} />))}
        {values.map((v, i) => {
          const a0 = bounds[i]!
          const a1 = bounds[i + 1]!
          const hole = chartType === 'doughnut' ? r * 0.55 : 0
          const mid = (a0 + a1) / 2, lr = hole ? (r + hole) / 2 : r * 0.62
          return (
            <g key={i}>
              <path d={slice(i)} fill={color(i)} fillRule="evenodd" stroke={backdrop[0]} strokeWidth={threeD ? 2 : 4} />
              {dataLabels && v > 0 && a1 - a0 > 0.25 && <text x={cx + lr * Math.cos(mid)} y={cy + lr * tilt * Math.sin(mid) + 8} textAnchor="middle" {...font} fill={theme.colors.onPrimary}>{fmt(v)}</text>}
            </g>
          )
        })}
        {place === 'right' && entries.map((t, i) => (
          <g key={t + i} transform={`translate(${cx * 2 + 30}, ${60 + i * 44})`}>
            <rect width={22} height={22} rx={4} fill={color(i)} />
            <text x={34} y={19} {...font}>{t}</text>
          </g>
        ))}
        {place === 'bottom' && entries.map((t, i) => (
          <g key={t + i} transform={`translate(${20 + rows[i]!.x}, ${H - legendH + rows[i]!.y})`}>
            <rect width={22} height={22} rx={4} fill={color(i)} />
            <text x={34} y={19} {...font}>{t}</text>
          </g>
        ))}
      </svg>
    )
  }

  const names = series.map((s) => s.name || 'Series')
  const rightW = place === 'right' ? Math.min(W * 0.35, 60 + Math.max(...names.map((n) => n.length)) * 13) : 0
  const rows = place === 'bottom' ? legendRows(names, W - 100) : []
  const bottomH = rows.length ? rows.at(-1)!.y + 44 : 0
  // stacked bars (chart-style.ts): the scale fits the biggest total, or 0-100 for shares; otherwise from the lowest figure (or 0) to the highest, so negative figures hang below the zero line
  // a combo chart (chart-style.ts lineSeries): some series of the bars drawn as lines over them; only the bar series are stacked or share the room of a category
  const asLine = lineSeries({ chartType, horizontal, threeD: asked3D, stack, series })
  const barIdx = series.map((_, i) => i).filter((i) => !asLine[i])
  const barSeries = barIdx.map((i) => series[i]!)
  const lineVals = series.flatMap((s, i) => (asLine[i] ? s.values.slice(0, labels.length) : []))
  const stacked = stack && canStack({ chartType, series: barSeries }) ? stackLayout(barSeries, labels.length, stack) : null
  const scale = stacked ? (stack === 'percent' ? { lo: 0, hi: 100, ticks: [0, 25, 50, 75, 100] } : valueScale([...stacked.seg.at(-1)!.map((g) => g.y1), ...lineVals])) : valueScale(series.flatMap((s) => s.values.slice(0, labels.length)))
  const { lo, hi } = scale
  const span = hi - lo || 1
  const step = scale.ticks.length > 1 ? scale.ticks[1]! - scale.ticks[0]! : 1
  const decimals = Math.max(0, Math.min(3, -Math.floor(Math.log10(step) + 1e-9)))
  const axisFmt = (v: number) => (stack === 'percent' && stacked ? `${Math.round(v)}%` : Number(v.toFixed(decimals)).toLocaleString('en-US', { maximumFractionDigits: decimals }))
  const sideways = !!horizontal && canGoHorizontal({ chartType })
  // axis titles: one turned beside the upright axis, one under the axis along the bottom; each takes its own band of room
  const titles = axisTitlePlaces({ chartType, horizontal, axisTitles })
  const titleFont = { ...font, fontSize: 22, fontWeight: 600 }
  const leftBand = titles.left ? 44 : 0, bottomBand = titles.bottom ? 40 : 0
  const leftTitle = (cy: number) => titles.left ? <text data-axis-title="left" transform={`translate(28, ${cy}) rotate(-90)`} textAnchor="middle" {...titleFont}>{titles.left}</text> : null

  if (sideways) {
    // horizontal bars: the items down the left (first at the top, as a ranking reads; the file does the same), the figures along the bottom; no trend line (PowerPoint cannot draw one over sideways bars)
    const labelW = Math.min(W * 0.35, 24 + Math.max(...labels.map((l) => l.length)) * 13)
    const pad = { l: labelW + 16 + leftBand + (dataLabels && !stacked && lo < 0 ? 70 : 0), r: 20 + rightW + (dataLabels && !stacked ? 80 : 0), t: 16, b: 56 + bottomH + bottomBand } // (room for the figures beside the bars at either end)
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b
    const gh = ih / labels.length
    const x = (v: number) => pad.l + ((v - lo) / span) * iw
    return (
      <svg width={W} height={H}>
        {scale.ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={pad.t} y2={pad.t + ih} stroke={text} strokeOpacity={Math.abs(t) < 1e-9 && lo < 0 ? 0.6 : 0.2} />
            {/* the last figure ends at the chart's edge instead of running off it */}
            <text x={x(t)} y={pad.t + ih + 34} textAnchor={t === scale.ticks.at(-1) ? 'end' : 'middle'} {...font}>{axisFmt(t)}</text>
          </g>
        ))}
        {labels.map((l, i) => <text key={l + i} x={pad.l - 12} y={pad.t + gh * i + gh / 2 + 8} textAnchor="end" {...font}>{l}</text>)}
        {leftTitle(pad.t + ih / 2)}
        {titles.bottom && <text data-axis-title="bottom" x={pad.l + iw / 2} y={pad.t + ih + 74} textAnchor="middle" {...titleFont}>{titles.bottom}</text>}
        {stacked
          ? stacked.seg.map((segs, si) => segs.map((g, i) => {
              const bh = gh * 0.6, y0 = pad.t + gh * i + gh * 0.2, left = x(g.y0), w = x(g.y1) - x(g.y0)
              return (
                <g key={`${si}-${i}`}>
                  {w > 0 && <rect x={left} y={y0} width={w} height={bh} fill={color(si)} />}
                  {dataLabels && w >= 60 && <text x={left + w / 2} y={y0 + bh / 2 + 7} textAnchor="middle" {...font} fontSize={20} fill={highlightText(color(si))}>{fmt(g.v)}</text>}
                </g>
              )
            }))
          : series.map((s, si) => {
              const bh = (gh * 0.7) / series.length
              return s.values.slice(0, labels.length).map((v, i) => {
                const y0 = pad.t + gh * i + gh * 0.15 + bh * si, a = x(Math.min(0, v)), b = x(Math.max(0, v))
                return (
                  <g key={`${si}-${i}`}>
                    <rect x={a} y={y0} width={b - a} height={Math.max(1, bh - 4)} rx={4} fill={barColor(si, i)} />
                    {/* a negative figure goes inside the end of its bar when it fits, else beside it (the chart keeps room on the left for that) */}
                    {dataLabels && (v < 0 && b - a >= 70
                      ? <text x={a + 10} y={y0 + (bh - 4) / 2 + 7} textAnchor="start" {...font} fontSize={20} fill={highlightText(color(si))}>{fmt(v)}</text>
                      : <text x={v < 0 ? a - 8 : b + 8} y={y0 + (bh - 4) / 2 + 7} textAnchor={v < 0 ? 'end' : 'start'} {...font} fontSize={20}>{fmt(v)}</text>)}
                  </g>
                )
              })
            })}
        {place === 'bottom' && names.map((n, si) => (
          <g key={n + si} transform={`translate(${pad.l + rows[si]!.x}, ${H - bottomH + 4 + rows[si]!.y})`}>
            {asLine[si] ? <g data-legend-line=""><line x1={0} x2={22} y1={11} y2={11} stroke={color(si)} strokeWidth={5} /><circle cx={11} cy={11} r={6} fill={color(si)} /></g> : <rect width={22} height={22} rx={4} fill={color(si)} />}
            <text x={34} y={19} {...font}>{n}</text>
          </g>
        ))}
        {place === 'right' && names.map((n, si) => (
          <g key={n + si} transform={`translate(${W - rightW + 20}, ${pad.t + si * 44})`}>
            {asLine[si] ? <g data-legend-line=""><line x1={0} x2={22} y1={11} y2={11} stroke={color(si)} strokeWidth={5} /><circle cx={11} cy={11} r={6} fill={color(si)} /></g> : <rect width={22} height={22} rx={4} fill={color(si)} />}
            <text x={34} y={19} {...font}>{n}</text>
          </g>
        ))}
      </svg>
    )
  }

  // the left margin fits the widest axis figure ("30,000" needs more room than "30")
  const axisW = Math.max(...scale.ticks.map((t) => axisFmt(t).length)) * 14 + 24
  const depth3 = threeD && chartType === 'bar' ? Math.round(Math.min(34, W * 0.025)) : 0 // (3D columns: how far back they go, up and to the right)
  const pad = { l: Math.max(70, axisW) + leftBand, r: 20 + rightW + depth3, t: 20 + depth3 + (dataLabels ? 22 : 0), b: 60 + bottomH + bottomBand + (dataLabels && lo < 0 && chartType !== 'bar' ? 30 : 0) } // (figures under the lowest points need room above the item names)
  const iw = W - pad.l - pad.r
  const ih = H - pad.t - pad.b
  const y = (v: number) => pad.t + ih - ((v - lo) / span) * ih
  const gw = iw / labels.length
  // a scatter's x axis is numeric (its labels read as numbers: chart-style.ts scatterXs); labels that are not numbers draw it as a line chart instead
  const xs = chartType === 'scatter' ? scatterXs(labels) : null
  const xLo = xs ? Math.min(...xs) : 0, xHi = xs ? Math.max(...xs) : 1
  const xSpan = xHi - xLo || 1, x0 = xLo - xSpan * 0.05, x1 = xHi + xSpan * 0.05
  const px = (i: number) => (xs ? pad.l + ((xs[i]! - x0) / (x1 - x0)) * iw : pad.l + gw * i + gw / 2)
  const xTicks = xs ? [0, 0.25, 0.5, 0.75, 1].map((t) => xLo + (xHi - xLo) * t) : []
  return (
    <svg width={W} height={H}>
      {scale.ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={text} strokeOpacity={0.2} />
          <text x={pad.l - 10} y={y(t) + 8} textAnchor="end" {...font}>{axisFmt(t)}</text>
        </g>
      ))}
      {lo < 0 && <line data-zero="" x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} stroke={text} strokeOpacity={0.6} strokeWidth={2} />}
      {xs
        ? xTicks.map((v, i) => <text key={`x${i}`} x={pad.l + ((v - x0) / (x1 - x0)) * iw} y={H - 20 - bottomH - bottomBand} textAnchor="middle" {...font}>{Number(v.toFixed(2))}</text>)
        : labels.map((l, i) => <text key={l + i} x={pad.l + gw * i + gw / 2} y={H - 20 - bottomH - bottomBand} textAnchor="middle" {...font}>{l}</text>)}
      {leftTitle(pad.t + ih / 2)}
      {titles.bottom && <text data-axis-title="bottom" x={pad.l + iw / 2} y={H - bottomH - 12} textAnchor="middle" {...titleFont}>{titles.bottom}</text>}
      {stacked
        ? stacked.seg.map((segs, k) => segs.map((g, i) => {
            // one bar per category, the series on top of each other; a figure inside its segment when there is room, in the colour that reads on it (the file does the same: chart-labels.ts)
            const si = barIdx[k]!
            const bw = gw * 0.6, x0 = pad.l + gw * i + gw * 0.2, top = y(g.y1), h = y(g.y0) - y(g.y1)
            return (
              <g key={`${si}-${i}`}>
                {h > 0 && <rect x={x0} y={top} width={bw} height={h} fill={color(si)} />}
                {dataLabels && h >= 30 && <text x={x0 + bw / 2} y={top + h / 2 + 7} textAnchor="middle" {...font} fontSize={20} fill={highlightText(color(si))}>{fmt(g.v)}</text>}
              </g>
            )
          }))
        : chartType === 'bar'
        ? barIdx.map((si, k) => {
            const s = series[si]!
            const bw = (gw * 0.7) / barIdx.length
            return s.values.slice(0, labels.length).map((v, i) => {
              // a bar grows up from the zero line, or (a negative figure) hangs down from it
              const top = y(Math.max(0, v)), h = y(Math.min(0, v)) - top
              return (
                <g key={`${si}-${i}`}>
                  {depth3 > 0
                    ? (() => {
                        const bx = pad.l + gw * i + gw * 0.15 + bw * k, bwid = bw - 4, c = barColor(si, i)
                        return (
                          <g data-3d="">
                            <polygon points={`${bx + bwid},${top} ${bx + bwid + depth3},${top - depth3} ${bx + bwid + depth3},${top - depth3 + h} ${bx + bwid},${top + h}`} fill={shadeHex(c, 0.65)} />
                            <polygon points={`${bx},${top} ${bx + depth3},${top - depth3} ${bx + bwid + depth3},${top - depth3} ${bx + bwid},${top}`} fill={shadeHex(c, 1.3)} />
                            <rect x={bx} y={top} width={bwid} height={h} fill={c} />
                          </g>
                        )
                      })()
                    : <rect x={pad.l + gw * i + gw * 0.15 + bw * k} y={top} width={bw - 4} height={h} rx={4} fill={barColor(si, i)} />}
                  {/* a negative figure goes inside the end of its bar (below it would sit on the item names), or just above the zero line when the bar is too short */}
                  {dataLabels && <text x={pad.l + gw * i + gw * 0.15 + bw * k + (bw - 4) / 2 + depth3 / 2} y={v >= 0 ? top - 8 - depth3 : h >= 34 ? top + h - 10 : top - 8 - depth3} textAnchor="middle" {...font} fontSize={20} {...(v < 0 && h >= 34 ? { fill: highlightText(color(si)) } : {})}>{fmt(v)}</text>}
                </g>
              )
            })
          })
        : xs
        ? series.map((s, si) => (
            <g key={si} data-scatter="">
              {s.values.slice(0, labels.length).map((v, i) => <circle key={i} cx={px(i)} cy={y(v)} r={10} fill={color(si)} stroke={backdrop[0]} strokeWidth={2} />)}
              {dataLabels && s.values.slice(0, labels.length).map((v, i) => <text key={`l${i}`} x={px(i)} y={y(v) - 18} textAnchor="middle" {...font} fontSize={20}>{fmt(v)}</text>)}
            </g>
          ))
        : series.map((s, si) => {
            const pts = s.values.slice(0, labels.length).map((v, i) => `${px(i)},${y(v)}`)
            return (
              <g key={si}>
                {/* an area chart: the same line, with the space between it and the zero line filled (see-through, so overlapping series stay visible) */}
                {chartType === 'area' && pts.length > 1 && <polygon data-area="" fill={color(si)} fillOpacity={0.35} points={[`${px(0)},${y(0)}`, ...pts, `${px(pts.length - 1)},${y(0)}`].join(' ')} />}
                <polyline fill="none" stroke={color(si)} strokeWidth={5} points={pts.join(' ')} />
                {dataLabels && s.values.slice(0, labels.length).map((v, i) => <text key={i} x={px(i)} y={v < 0 ? y(v) + 32 : y(v) - 14} textAnchor="middle" {...font} fontSize={20}>{fmt(v)}</text>)}
              </g>
            )
          })}
      {chartType === 'bar' && series.map((s, si) => {
        // a combo chart's line series: a line through the middle of each category, a dot on each figure, the figures above (chart-style.ts lineSeries)
        if (!asLine[si]) return null
        const vals = s.values.slice(0, labels.length)
        return (
          <g key={`line${si}`} data-combo-line="">
            {vals.length > 1 && <polyline fill="none" stroke={color(si)} strokeWidth={5} points={vals.map((v, i) => `${px(i)},${y(v)}`).join(' ')} />}
            {vals.map((v, i) => <circle key={i} cx={px(i)} cy={y(v)} r={8} fill={color(si)} stroke={backdrop[0]} strokeWidth={2} />)}
            {dataLabels && vals.map((v, i) => <text key={`l${i}`} x={px(i)} y={v < 0 ? y(v) + 32 : y(v) - 16} textAnchor="middle" {...font} fontSize={20}>{fmt(v)}</text>)}
          </g>
        )
      })}
      {trendline && xs && series.map((s, si) => {
        // a scatter's trend line fits the real x values (the file uses PowerPoint's own trendline, the same least squares)
        const f = linearFitXY(xs, s.values.slice(0, labels.length))
        return f ? <line key={`t${si}`} data-trend="" x1={px(xs.indexOf(xLo))} y1={y(f(xLo))} x2={px(xs.indexOf(xHi))} y2={y(f(xHi))} stroke={color(si)} strokeWidth={4} strokeDasharray="14 10" strokeOpacity={0.85} /> : null
      })}
      {trendline && !stacked && !xs && series.map((s, si) => {
        const t = linearTrend(s.values.slice(0, labels.length))
        return t ? <polyline key={`t${si}`} data-trend="" fill="none" stroke={color(si)} strokeWidth={4} strokeDasharray="14 10" strokeOpacity={0.85} points={t.map((v, i) => `${pad.l + gw * i + gw / 2},${y(v)}`).join(' ')} /> : null
      })}
      {place === 'bottom' && names.map((n, si) => (
        <g key={n + si} transform={`translate(${pad.l + rows[si]!.x}, ${H - bottomH + 4 + rows[si]!.y})`}>
          {asLine[si] ? <g data-legend-line=""><line x1={0} x2={22} y1={11} y2={11} stroke={color(si)} strokeWidth={5} /><circle cx={11} cy={11} r={6} fill={color(si)} /></g> : <rect width={22} height={22} rx={4} fill={color(si)} />}
          <text x={34} y={19} {...font}>{n}</text>
        </g>
      ))}
      {place === 'right' && names.map((n, si) => (
        <g key={n + si} transform={`translate(${W - rightW + 20}, ${pad.t + si * 44})`}>
          {asLine[si] ? <g data-legend-line=""><line x1={0} x2={22} y1={11} y2={11} stroke={color(si)} strokeWidth={5} /><circle cx={11} cy={11} r={6} fill={color(si)} /></g> : <rect width={22} height={22} rx={4} fill={color(si)} />}
          <text x={34} y={19} {...font}>{n}</text>
        </g>
      ))}
    </svg>
  )
}
