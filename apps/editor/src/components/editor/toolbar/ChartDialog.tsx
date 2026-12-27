import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Plus, Trash2, X } from '@prompttoppt/ui/icons'
import { CHART_TYPES, canGoHorizontal, canStack, canThreeD, hasAxes, chartLookOn, chartShowsFigures, chartTypeProblem, type SlideElement, type Theme } from '@prompttoppt/validation'
import { Chart } from '@prompttoppt/ui'
import { slideBase } from '@prompttoppt/theme'
import { Portal } from '@/components/Portal'
import * as T from '@/editor/toolbar-commands'
import { useDoc } from '@/editor/store'
import { useDialog } from '@/lib/useDialog'
import { notify } from '@/lib/notify'

type ChartEl = Extract<SlideElement, { type: 'chart' }>

/** One text or number box: keeps what is being typed and saves when you leave it (a change elsewhere, like undo, shows up once it is not focused). */
function Field({ label, value, onSave, number, className = 'w-full', max = 80, placeholder, bold }: { label: string; value: string; onSave: (v: string) => void; number?: boolean; className?: string; max?: number; placeholder?: string; bold?: boolean }) {
  const [text, setText] = useState(value)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (document.activeElement !== ref.current) setText(value) }, [value])
  return <input ref={ref} aria-label={label} value={text} maxLength={max} placeholder={placeholder} inputMode={number ? 'decimal' : undefined} onChange={(e) => setText(e.target.value)} onBlur={() => { if (text !== value) onSave(text) }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    className={`h-10 rounded-lg border border-border bg-white px-3 text-sm outline-none transition-colors hover:border-slate-300 focus:border-primary focus:ring-2 focus:ring-primary/15 ${number ? 'text-right tabular-nums' : ''} ${bold ? 'font-semibold' : ''} ${className}`} />
}

/** one setting of the Style panel: its name on the left, its controls on the right (the same column for every row, so the panel reads as a form) */
function Row({ label, children, testId }: { label: string; children: ReactNode; testId?: string }) {
  return (
    <div data-testid={testId} className="grid grid-cols-[104px_minmax(0,1fr)] items-start gap-3 py-2.5">
      <span className="pt-2 text-sm font-medium text-slate-600">{label}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-700">{children}</div>
    </div>
  )
}
const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <label className="inline-flex h-10 cursor-pointer items-center gap-2"><input type="checkbox" aria-label={label === 'Show the figures' ? 'Show figures' : label} checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-slate-900" />{label}</label>
)
const selectCls = 'h-10 rounded-lg border border-border bg-white px-3 text-sm outline-none hover:border-slate-300 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50'
const addCls = 'inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-sm font-medium text-slate-700 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40'

/**
 * Edit a chart's categories, series and figures (double-click a chart, "Edit data", or the "Sample data" tag). Every change is one undo step; "Done" says these are the person's own figures.
 * Laid out for room (owner, 2026-12-27: "I can't see the plus to add a series, I have to scroll"): the add buttons sit in a bar above the grid that never scrolls away, the grid scrolls on its own,
 * the chart as the slide draws it and the style settings are a column of their own on the right, and the title and Done stay in view.
 */
export function ChartDialog({ slideId, elementId, onClose }: { slideId: string; elementId: string; onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(true, onClose)
  const slide = useDoc((s) => s.doc?.slides.find((x) => x.id === slideId))
  const el = slide?.elements.find((e) => e.id === elementId) as ChartEl | undefined
  const apply = useDoc((s) => s.apply)
  const theme = useDoc((s) => s.doc?.theme)
  if (!el || el.type !== 'chart' || !theme || !slide) return null
  const circular = el.chartType === 'pie' || el.chartType === 'doughnut'
  // what the chart shows now for each series or slice (the deck's own colours on this slide, chart-style.ts, unless the person chose)
  const deckLook = chartLookOn(slideBase(theme, slide).colors, slide) // (the slide's own brand, then its own look)
  const deck = deckLook.palette
  // the preview is the chart AT ITS REAL SIZE, scaled down: every label sits exactly where the slide puts it (a chart re-drawn at preview size would crowd its labels differently)
  const previewW = 420
  const previewScale = previewW / el.width
  const marks = circular ? el.labels : el.series.map((s, i) => s.name || `Series ${i + 1}`)
  const shown = marks.map((_, i) => el.colors?.[i] ?? deck[i % deck.length]!)
  const combo = el.chartType === 'bar' && el.series.length >= 2
  const addCategory = () => apply('Add category', (d) => T.addChartRow(d, slideId, elementId))
  const sideways = !!el.horizontal && canGoHorizontal(el)
  const along: 'category' | 'value' = sideways ? 'value' : 'category', upright: 'category' | 'value' = sideways ? 'category' : 'value'
  return (
    <Portal><div className="fixed inset-0 z-[70] grid place-items-center bg-black/40 p-3 sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Edit chart data" data-testid="chart-dialog" className="flex max-h-[94vh] w-full max-w-[1200px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl outline-none">
        {/* title: stays in view */}
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div>
            <h2 className="font-heading text-xl font-bold">Edit chart data</h2>
            <p className="mt-1 text-sm text-slate-600">{circular ? 'Each row is one slice of the circle.' : 'Each row is a category (what you compare), each column a series (what you compare it across).'} The chart on the right updates as you type.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X aria-hidden size={20} /></button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {el.placeholder && <p data-testid="chart-dialog-sample" className="mx-6 mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">These are sample figures, not real ones. Type your own, then press Done.</p>}
          <div className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_460px]">
            {/* DATA: the add buttons in a bar that never scrolls away; the grid scrolls inside its own frame, the category names staying in view */}
            <section aria-label="Chart data" className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h3 className="mr-auto font-heading text-base font-bold">Data <span className="ml-1 text-sm font-normal text-slate-500">{el.labels.length} {circular ? (el.labels.length === 1 ? 'slice' : 'slices') : el.labels.length === 1 ? 'category' : 'categories'}{circular ? '' : ` · ${el.series.length} series`}</span></h3>
                <button onClick={addCategory} disabled={el.labels.length >= T.CHART_MAX_LABELS} title={el.labels.length >= T.CHART_MAX_LABELS ? `A chart shows up to ${T.CHART_MAX_LABELS}` : undefined} className={addCls}><Plus aria-hidden size={15} />{circular ? 'Add slice' : 'Add category'}</button>
                {!circular && <button onClick={() => apply('Add series', (d) => T.addChartSeries(d, slideId, elementId))} disabled={el.series.length >= T.CHART_MAX_SERIES} title={el.series.length >= T.CHART_MAX_SERIES ? `A chart shows up to ${T.CHART_MAX_SERIES} series` : 'Add a series (another column)'} className={addCls}><Plus aria-hidden size={15} />Add series</button>}
              </div>
              <div className="max-h-[52vh] overflow-auto rounded-xl border border-border bg-slate-50/60">
                <table className="border-separate border-spacing-0 text-sm">
                  <thead className="sticky top-0 z-20">
                    <tr>
                      <th className="sticky left-0 z-10 border-b border-border bg-slate-100 px-3 py-2.5 text-left align-bottom text-xs font-semibold uppercase tracking-wide text-slate-500">{circular ? 'Slice' : 'Category'}</th>
                      {el.series.map((s, si) => (
                        <th key={si} className="border-b border-border bg-slate-100 px-2 py-2 text-left align-top font-normal">
                          <div className="flex items-center gap-1">
                            <Field bold label={`Series ${si + 1} name`} value={s.name} className="w-28" onSave={(v) => apply('Edit chart', (d) => T.setChartSeriesName(d, slideId, elementId, si, v))} />
                            {!circular && <button aria-label={`Delete series ${si + 1}`} title="Delete this series" disabled={el.series.length <= 1} onClick={() => apply('Delete series', (d) => T.removeChartSeries(d, slideId, elementId, si))} className="grid h-8 w-8 place-items-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent"><Trash2 aria-hidden size={15} /></button>}
                          </div>
                          {/* a combo chart: on a bar chart of two series or more, each series is bars or a line over the bars (chart-style.ts lineSeries); one series always stays bars */}
                          {combo && (() => {
                            const lastBars = s.as !== 'line' && el.series.every((x, i) => i === si || x.as === 'line')
                            return (
                              <select aria-label={`Show series ${si + 1} as`} value={s.as === 'line' ? 'line' : 'bar'} onChange={(e) => { let why: string | null = null; apply('Series as bars or a line', (d) => { why = T.setChartSeriesAs(d, slideId, elementId, si, e.target.value as 'bar' | 'line') }); if (why) notify(`That series cannot be a line: ${why}.`, { tone: 'error' }) }}
                                className="mt-1.5 h-8 w-28 rounded-md border border-border bg-white px-2 text-xs text-slate-700">
                                <option value="bar">As bars</option>
                                <option value="line" disabled={lastBars} title={lastBars ? 'One series stays as bars' : 'A line over the bars'}>As a line</option>
                              </select>
                            )
                          })()}
                        </th>
                      ))}
                      <th className="w-12 border-b border-border bg-slate-100" aria-hidden />
                    </tr>
                  </thead>
                  <tbody>
                    {el.labels.map((l, i) => (
                      <tr key={i} className="group">
                        <td className="sticky left-0 z-10 border-b border-border/70 bg-white px-3 py-1.5 group-hover:bg-slate-50"><Field label={`Category ${i + 1}`} value={l} className="w-40" onSave={(v) => apply('Edit chart', (d) => T.setChartLabel(d, slideId, elementId, i, v))} /></td>
                        {el.series.map((s, si) => (
                          <td key={si} className="border-b border-border/70 bg-white px-2 py-1.5 group-hover:bg-slate-50"><Field number max={20} label={`Series ${si + 1} value ${i + 1}`} value={String(s.values[i] ?? 0)} className="w-[9.5rem]" onSave={(v) => { const n = Number(v.replace(/,/g, '').trim()); if (v.trim() !== '' && Number.isFinite(n)) apply('Edit chart', (d) => T.setChartValue(d, slideId, elementId, si, i, n)) }} /></td>
                        ))}
                        <td className="border-b border-border/70 bg-white px-1 text-center group-hover:bg-slate-50"><button aria-label={`Delete category ${i + 1}`} title={circular ? 'Delete this slice' : 'Delete this category'} disabled={el.labels.length <= 1} onClick={() => apply('Delete category', (d) => T.removeChartRow(d, slideId, elementId, i))} className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent"><Trash2 aria-hidden size={15} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button onClick={addCategory} disabled={el.labels.length >= T.CHART_MAX_LABELS} className="flex w-full items-center gap-1.5 bg-white px-4 py-2.5 text-left text-sm text-slate-600 hover:bg-slate-50 hover:text-primary disabled:opacity-40"><Plus aria-hidden size={15} />{circular ? 'Add slice' : 'Add category'}</button>
              </div>
              <p className="mt-2 text-xs text-slate-500">{el.chartType === 'scatter' ? 'The categories are the X values (numbers). ' : ''}Press Enter or click away to keep a figure. Up to {T.CHART_MAX_LABELS} {circular ? 'slices' : `categories and ${T.CHART_MAX_SERIES} series`}.</p>
            </section>

            {/* the chart exactly as the slide draws it (same renderer, same colours), then its style: one column, read top to bottom */}
            <aside className="min-w-0 lg:sticky lg:top-0 lg:self-start">
              <figure data-testid="chart-preview" className="mx-auto w-fit overflow-hidden rounded-xl border border-border p-2.5 shadow-sm" style={{ background: deckLook.backdrop[0] ?? '#fff' }}>
                <div style={{ width: previewW, height: Math.round(el.height * previewScale) }}>
                  <div style={{ width: el.width, height: el.height, transform: `scale(${previewScale})`, transformOrigin: 'top left' }}>
                    <Chart chartType={el.chartType} labels={el.labels} series={el.series} unit={el.unit} width={el.width} height={el.height} theme={{ ...theme, colors: deckLook.colors as Theme['colors'] }} backdrop={deckLook.backdrop} colors={el.colors} legend={el.legend} trendline={el.trendline} dataLabels={el.dataLabels} stack={el.stack} horizontal={el.horizontal} highlight={el.highlight} threeD={el.threeD} axisTitles={el.axisTitles} />
                  </div>
                </div>
                <figcaption className="sr-only">This chart as the slide draws it</figcaption>
              </figure>

              <section aria-label="Chart style" data-testid="chart-style" className="mt-5 rounded-xl border border-border px-4 py-2">
                <h3 className="pt-2 font-heading text-base font-bold">Style</h3>
                <div className="divide-y divide-border/70">
                  <Row label="Type">
                    <select aria-label="Chart type" value={el.chartType} onChange={(e) => { let why: string | null = null; apply('Chart type', (d) => { why = T.setChartType(d, slideId, elementId, e.target.value as (typeof CHART_TYPES)[number]) }); if (why) notify(`This chart cannot be shown that way: ${why}.`, { tone: 'error' }) }} className={`${selectCls} min-w-[150px]`}>
                      {CHART_TYPES.map((t) => { const why = chartTypeProblem(el, t); return <option key={t} value={t} disabled={!!why} title={why ?? undefined}>{({ bar: 'Bar', line: 'Line', area: 'Area', scatter: 'Scatter (X, Y)', pie: 'Pie', doughnut: 'Doughnut' } as const)[t]}{why ? ' (not for this data)' : ''}</option> })}
                    </select>
                    {el.chartType === 'bar' && (
                      <select aria-label="Bars" value={canStack(el) ? (el.stack ?? 'side') : 'side'} disabled={!canStack(el)} title={canStack(el) ? undefined : 'Add a second series to stack the bars'} onChange={(e) => apply('Chart bars', (d) => T.setChartStack(d, slideId, elementId, e.target.value === 'side' ? null : (e.target.value as 'stacked' | 'percent')))} className={selectCls}>
                        <option value="side">Side by side</option><option value="stacked">Stacked</option><option value="percent">100% stacked</option>
                      </select>
                    )}
                  </Row>
                  <Row label="Show">
                      {canThreeD(el) && <Check label="3D" checked={!!el.threeD} onChange={(v) => apply('Chart in 3D', (d) => T.setChartThreeD(d, slideId, elementId, v))} />}
                      {el.chartType === 'bar' && <Check label="Sideways bars" checked={!!el.horizontal} onChange={(v) => apply('Chart bars sideways', (d) => T.setChartHorizontal(d, slideId, elementId, v))} />}
                      {!circular && !(el.stack && canStack(el)) && !(el.horizontal && el.chartType === 'bar') && <Check label="Trend line" checked={!!el.trendline} onChange={(v) => apply('Chart trend line', (d) => T.setChartTrendline(d, slideId, elementId, v))} />}
                      <Check label="Show the figures" checked={chartShowsFigures(el)} onChange={(v) => apply('Chart figures', (d) => T.setChartDataLabels(d, slideId, elementId, v))} />
                    </Row>
                  <Row label={circular ? 'Slice colours' : 'Colours'}>
                    {marks.map((m, i) => (
                      <label key={i} className="inline-flex items-center gap-2">
                        <input type="color" aria-label={`Colour of ${m}`} value={shown[i]} onChange={(e) => apply('Chart colour', (d) => T.setChartColor(d, slideId, elementId, i, e.target.value, deck), { mergeKey: `chart-colour:${elementId}:${i}` })} className="h-9 w-11 cursor-pointer rounded-md border border-border bg-white p-0.5" />
                        <span className="max-w-[120px] truncate">{m}</span>
                      </label>
                    ))}
                    {el.colors && <button onClick={() => apply('Chart colours', (d) => T.resetChartColors(d, slideId, elementId))} className="h-9 rounded-lg border border-border px-3 text-sm hover:bg-slate-50">Use deck colours</button>}
                  </Row>
                  <Row label="Legend">
                    <select aria-label="Legend" value={el.legend ?? 'auto'} onChange={(e) => apply('Chart legend', (d) => T.setChartLegend(d, slideId, elementId, e.target.value === 'auto' ? null : (e.target.value as 'none' | 'bottom' | 'right')))} className={`${selectCls} min-w-[150px]`}>
                      <option value="auto">Automatic</option><option value="bottom">Bottom</option><option value="right">Right</option><option value="none">None</option>
                    </select>
                  </Row>
                  {/* axis titles, named by where they show (sideways bars swap which axis is along the bottom: chart-style.ts axisTitlePlaces) */}
                  {hasAxes(el) && (
                    <Row label="Axis titles" testId="chart-axis-titles">
                      <div className="grid w-full gap-2">
                        <Field label="Bottom axis title" placeholder="Along the bottom" max={60} value={el.axisTitles?.[along] ?? ''} onSave={(v) => apply('Chart axis title', (d) => T.setChartAxisTitle(d, slideId, elementId, along, v))} />
                        <Field label="Side axis title" placeholder="Up the side" max={60} value={el.axisTitles?.[upright] ?? ''} onSave={(v) => apply('Chart axis title', (d) => T.setChartAxisTitle(d, slideId, elementId, upright, v))} />
                      </div>
                    </Row>
                  )}
                  <Row label="Unit">
                    <Field label="Unit" max={16} placeholder="%, $, k, users" className="w-40" value={el.unit ?? ''} onSave={(v) => apply('Edit chart', (d) => T.setChartUnit(d, slideId, elementId, v))} />
                    <span className="text-xs text-slate-500">written after every figure</span>
                  </Row>
                </div>
              </section>
            </aside>
          </div>
        </div>

        {/* Done: stays in view */}
        <footer className="flex items-center gap-3 border-t border-border bg-slate-50/70 px-6 py-3">
          <span className="text-xs text-slate-500">Changes show on the slide as you make them. Undo takes them back one by one.</span>
          <button data-testid="chart-dialog-done" onClick={() => { apply('Edit chart', (d) => T.confirmChartData(d, slideId, elementId)); onClose() }} className="ml-auto h-10 rounded-lg bg-foreground px-6 text-sm font-semibold text-white hover:opacity-90">Done</button>
        </footer>
      </div>
    </div></Portal>
  )
}
