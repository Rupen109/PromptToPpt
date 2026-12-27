'use client'

import { useRef, useState } from 'react'
import type { FreeExcelResult, FreeSheetChart, FreeSheetTable } from '@prompttoppt/api-client'
import { BarChart3 } from '@prompttoppt/ui/icons'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { api } from '@/lib/api'
import { openInEditor, toolError } from '@/lib/free-tools'
import { useToolRuns } from './ToolRuns'

const MAX_MB = 10
const COLOURS = ['#4f46e5', '#f59e0b', '#10b981', '#e11d48', '#0ea5e9']
const KIND = { number: 'figures', date: 'dates', text: 'words' } as const
const fmt = (v: number) => (Math.abs(v) >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 0 }) : String(Number(v.toPrecision(4))))

/** A small drawing of the chart a table would make (plain SVG: no chart library on this page). Figures are the cells' own. */
function MiniChart({ c }: { c: FreeSheetChart }) {
  const W = 520, H = 220, L = 44, B = 36, T = 12
  const all = c.series.flatMap((s) => s.values.filter((v): v is number => v !== null))
  if (c.type === 'doughnut') {
    const vals = c.series[0]!.values.map((v) => Math.max(0, v ?? 0)); const sum = vals.reduce((a, b) => a + b, 0) || 1
    const starts = vals.map((_, i) => -Math.PI / 2 + (vals.slice(0, i).reduce((x, y) => x + y, 0) / sum) * Math.PI * 2)
    const arc = (a: number, a2: number) => { const large = a2 - a > Math.PI ? 1 : 0; const pt = (r: number, t: number) => `${110 + r * Math.cos(t)} ${110 + r * Math.sin(t)}`; return `M ${pt(90, a)} A 90 90 0 ${large} 1 ${pt(90, a2)} L ${pt(50, a2)} A 50 50 0 ${large} 0 ${pt(50, a)} Z` }
    return (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Doughnut chart of ${c.series[0]!.name} by ${c.label}`} className="w-full h-auto">
        {vals.map((v, i) => <path key={i} d={arc(starts[i]!, starts[i]! + (v / sum) * Math.PI * 2)} fill={`hsl(${(i * 47) % 360} 65% 55%)`} />)}
        {c.labels.map((l, i) => <g key={l + i}><rect x={230} y={14 + i * 22} width={10} height={10} rx={2} fill={`hsl(${(i * 47) % 360} 65% 55%)`} /><text x={246} y={24 + i * 22} fontSize="13" fill="#334155">{l}: {fmt(vals[i]!)}{c.unit === '%' ? '%' : ''}</text></g>)}
      </svg>
    )
  }
  const max = Math.max(0, ...all), min = Math.min(0, ...all), span = max - min || 1
  const y = (v: number) => T + (H - T - B) * (1 - (v - min) / span)
  const n = c.labels.length, step = (W - L - 8) / n
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${c.type === 'line' ? 'Line' : 'Bar'} chart of ${c.series.map((s) => s.name).join(', ')} by ${c.label}`} className="w-full h-auto">
      <line x1={L} x2={W - 4} y1={y(0)} y2={y(0)} stroke="#94a3b8" />
      <text x={L - 6} y={y(max) + 4} fontSize="11" textAnchor="end" fill="#64748b">{fmt(max)}</text>
      {min < 0 && <text x={L - 6} y={y(min) + 4} fontSize="11" textAnchor="end" fill="#64748b">{fmt(min)}</text>}
      {c.labels.map((l, i) => <text key={l + i} x={L + step * (i + 0.5)} y={H - 14} fontSize="11" textAnchor="middle" fill="#475569">{l.length > 9 ? `${l.slice(0, 8)}…` : l}</text>)}
      {c.type === 'line'
        ? c.series.map((s, k) => <polyline key={s.name} fill="none" stroke={COLOURS[k % COLOURS.length]} strokeWidth="3" points={s.values.map((v, i) => (v === null ? '' : `${L + step * (i + 0.5)},${y(v)}`)).filter(Boolean).join(' ')} />)
        : c.series.map((s, k) => s.values.map((v, i) => { if (v === null) return null; const w = (step * 0.7) / c.series.length; const x = L + step * i + step * 0.15 + w * k; return <rect key={`${k}-${i}`} x={x} width={w} y={Math.min(y(v), y(0))} height={Math.abs(y(v) - y(0))} fill={COLOURS[k % COLOURS.length]} rx="2" /> }))}
    </svg>
  )
}

function TableCard({ t }: { t: FreeSheetTable }) {
  return (
    <li className="list-none rounded-2xl border-2 border-foreground bg-white p-4 md:p-5">
      <h3 className="font-heading font-extrabold text-lg text-foreground">{t.title}</h3>
      <p className="text-xs font-medium text-[#64748b]">{t.where} · {t.rows.toLocaleString('en-US')} row{t.rows === 1 ? '' : 's'}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Columns">
        {t.columns.map((c, i) => <li key={c.name + i} className="list-none rounded-full border border-[#cbd5e1] bg-[#f8f9fc] px-2.5 py-0.5 text-xs font-bold text-foreground">{c.name} <span className="font-medium text-[#64748b]">· {KIND[c.kind]}{c.unit ? ` (${c.unit})` : ''}</span></li>)}
      </ul>
      {t.chart ? (
        <figure className="mt-4">
          <MiniChart c={t.chart} />
          {t.chart.type !== 'doughnut' && t.chart.series.length > 1 && <ul aria-label="Legend" className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{t.chart.series.map((s, k) => <li key={s.name} className="list-none flex items-center gap-1.5 text-xs font-bold text-foreground"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: COLOURS[k % COLOURS.length] }} />{s.name}</li>)}</ul>}
          <figcaption className="mt-1 text-xs font-medium text-[#475569]">
            Chart it would make: {t.chart.type === 'line' ? 'a line chart' : t.chart.type === 'doughnut' ? 'a doughnut chart' : t.chart.horizontal ? 'a bar chart (sideways)' : 'a column chart'} of {t.chart.valueName ? `${t.chart.valueName} by ${t.chart.label}, one ${t.chart.type === 'line' ? 'line' : 'colour'} each for ${t.chart.series.map((s) => s.name).join(', ')}${t.chart.moreSeries ? ` (and ${t.chart.moreSeries} more)` : ''}` : `${t.chart.series.map((s) => s.name).join(', ')} by ${t.chart.label}`}
            {t.chart.moreItems ? ` (first ${t.chart.labels.length} items shown here; the slide can use all)` : ''}.
          </figcaption>
        </figure>
      ) : <p className="mt-3 text-sm font-medium text-[#475569]">No column of figures here, so it would be a table slide rather than a chart.</p>}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-start text-xs">
          <thead><tr>{t.header.map((h, i) => <th key={h + i} scope="col" className="border-b-2 border-foreground px-2 py-1 font-extrabold text-foreground">{h}</th>)}</tr></thead>
          <tbody>{t.sample.map((r, i) => <tr key={i} className="border-b border-[#e2e8f0]">{t.header.map((_, j) => <td key={j} className="px-2 py-1 font-medium text-[#475569]">{r[j] ?? ''}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </li>
  )
}

/** what the editor is asked to make (the workbook goes with it as the source, so the figures come from its cells) */
export function sheetPrompt(out: FreeExcelResult): string {
  const lines = out.tables.filter((t) => t.chart).map((t) => `- ${t.title}: a ${t.chart!.type === 'doughnut' ? 'doughnut' : t.chart!.type} chart of ${t.chart!.valueName ? `${t.chart!.valueName} by ${t.chart!.label} for each ${t.header[0] ?? 'item'}` : `${t.chart!.series.map((s) => s.name).join(', ')} by ${t.chart!.label}`}`)
  const text = `Create a presentation about "${out.title}" from the attached spreadsheet. Open with the main finding, give each important table its own slide, and close with what the numbers mean.${lines.length ? `\nShow these as charts:\n${lines.join('\n')}` : ''}\nUse only the figures in the spreadsheet, exactly as they are.`
  return text.length <= 3900 ? text : `${text.slice(0, 3890)}…`
}

/**
 * Excel to PPT: the visitor picks an .xlsx or .csv; the server reads it (no AI) and returns its tables, what each column holds and the chart each would make.
 * "Make slides" opens the editor with the whole workbook as the source, so the AI data visuals chart its real figures.
 */
export function ExcelTool() {
  const count = useToolRuns()
  const input = useRef<HTMLInputElement>(null)
  const [name, setName] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [out, setOut] = useState<FreeExcelResult | null>(null)

  async function pick(f: File | undefined) {
    setOut(null); setError(null)
    if (!f) return
    if (/\.(xls|xlsb|ods|numbers)$/i.test(f.name)) return setError('That is an older or other spreadsheet type. Open it in Excel (or Google Sheets) and save it as .xlsx or .csv, then choose that.')
    if (!/\.(xlsx|xlsm|csv|tsv)$/i.test(f.name)) return setError('Choose an Excel workbook (.xlsx) or a CSV file.')
    if (f.size > MAX_MB * 1024 * 1024) return setError(`That file is larger than ${MAX_MB} MB. Save just the sheets you need, or sign up free to use files up to 15 MB.`)
    setName(f.name); setBusy(true)
    try { setOut(await api.freeExcel(f)); count('run') } catch (e) { setError(toolError(e, 'Could not read that spreadsheet. Please try again.')) } finally { setBusy(false) }
  }
  async function toDeck() {
    if (!out) return
    setOpening(true); setError(null); count('use')
    try { await openInEditor(sheetPrompt(out), [out.attachmentId]) } catch (e) { setError(toolError(e, 'Could not open the editor. Please add the spreadsheet again.')); setOpening(false) }
  }

  return (
    <div className="flex flex-col gap-6 text-start">
      <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files[0]) }}
          className="w-full rounded-2xl border-2 border-dashed border-foreground bg-[#f8f9fc] px-6 py-10 text-center hover:bg-[#f0f4f8] focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60">
          <BarChart3 aria-hidden size={28} className="mx-auto text-primary" />
          <span className="mt-2 block font-heading font-extrabold text-lg text-foreground">{busy ? `Reading ${name}…` : name ?? 'Drop your Excel or CSV file here, or click to choose'}</span>
          <span className="mt-1 block text-sm font-medium text-[#64748b]">.xlsx or .csv · up to {MAX_MB} MB · no sign-up</span>
        </button>
        <input ref={input} type="file" accept=".xlsx,.xlsm,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" className="sr-only" aria-label="Choose a spreadsheet" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
        {busy && <p role="status" className="mt-3 text-sm font-medium text-[#475569]">Finding the tables and the columns of figures…</p>}
        {error && !out && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
        <p className="mt-4 text-xs font-medium text-[#64748b]">The preview is made from your cells by code, with no AI. The file is kept for one hour so the editor can use it, then removed if you don’t continue.</p>
      </Card>
      {out && (
        <Card tone="white" radius="3xl" shadow="md" border hover={false} className="p-5 md:p-7" wrapperClassName="h-auto">
          <h2 className="font-heading font-extrabold text-2xl text-foreground">{out.title}</h2>
          <p className="mt-1 text-xs font-medium text-[#64748b]">{out.sheets} sheet{out.sheets === 1 ? '' : 's'} · {out.tables.length + out.moreTables} table{out.tables.length + out.moreTables === 1 ? '' : 's'} found{out.moreTables ? ` (the first ${out.tables.length} shown; the deck can use all)` : ''}</p>
          {out.tables.length
            ? <ol className="mt-5 flex flex-col gap-4" aria-label="Tables found">{out.tables.map((t, i) => <TableCard key={t.where + i} t={t} />)}</ol>
            : <p className="mt-4 text-sm font-medium text-[#475569]">No table with a header row was found, but the sheet’s text was read: the deck can still use it. A table needs a first row of column names and at least one row under it.</p>}
          <div className="mt-7"><Button variant="accent" size="lg" arrow disabled={opening} onClick={() => void toDeck()}>{opening ? 'Opening the editor…' : 'Make slides from this spreadsheet'}</Button></div>
          {error && <p role="alert" className="mt-4 text-sm font-bold text-red-700">{error}</p>}
          <p className="mt-3 text-xs font-medium text-[#64748b]">Free to start, no credit card. The charts on your slides are drawn from these cells and stay editable in the editor.</p>
        </Card>
      )}
    </div>
  )
}
