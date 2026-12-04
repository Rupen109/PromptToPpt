import { useMemo } from 'react'
import type { UsageDimension, UsageRow } from '@prompttoppt/api-client'
import { api } from '@/lib/api'
import { compact, int, ms, pct } from '@/lib/format'
import { cost as usd } from '../currency'
import { Legend, ShareBars, TokenBars } from '../charts'
import { Filters } from '../Filters'
import { EmptyNote, ErrorBox, Panel, Stat, Stats } from '../ui'
import { useAsync, useFilters } from '../useUsage'

/**
 * System → AI usage: one page for what the AI ledger records (tokens, calls, cost, latency), sliced by model, by task or by person.
 * The slice lives in the URL (`?by=`), next to the filters, so a view can be bookmarked.
 */
const SLICES = [['model', 'By model'], ['requestType', 'By task'], ['user', 'By person'], ['provider', 'By provider']] as const satisfies readonly (readonly [UsageDimension, string])[]
type Slice = (typeof SLICES)[number][0]

function Table({ rows, keyLabel }: { rows: UsageRow[]; keyLabel: string }) {
  if (rows.length === 0) return <EmptyNote />
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-slate-600 border-b border-border">{[keyLabel, 'Calls', 'Failed', 'Input', 'Output', 'Total tokens', 'Cost', 'Avg latency'].map((h, i) => <th key={h} scope="col" className={`py-2 pr-4 font-semibold ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-slate-100 last:border-0">
              <td className="py-2 pr-4 max-w-[280px] truncate" title={r.label ?? r.key}>{r.label ?? r.key}</td>
              {[int(r.calls), int(r.failed), compact(r.inputTokens), compact(r.outputTokens), compact(r.totalTokens), usd(r.costUsd), ms(r.avgLatencyMs)].map((v, i) => <td key={i} className="py-2 pr-4 text-right tabular-nums">{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function AiUsage() {
  const { filters, params, set, range } = useFilters()
  const by: Slice = SLICES.find(([k]) => k === params.get('by'))?.[0] ?? 'model'
  const key = JSON.stringify(filters)
  const summary = useAsync(() => api.admin.summary(filters), `s${key}`)
  const hourly = range === 'today'
  const series = useAsync(() => api.admin.timeseries(filters, hourly ? 'hour' : 'day'), `t${key}`)
  const rows = useAsync(() => api.admin.breakdown(filters, by, 30), `b${by}${key}`)
  // filter choices come from what the ledger actually holds (all time), so a renamed task or a new model shows up without a code change
  const choices = {
    models: useAsync(() => api.admin.breakdown({}, 'model', 100), 'models'),
    providers: useAsync(() => api.admin.breakdown({}, 'provider', 20), 'providers'),
    tasks: useAsync(() => api.admin.breakdown({}, 'requestType', 100), 'tasks'),
  }
  const names = (r: { data: UsageRow[] | null }) => r.data?.map((x) => x.key) ?? []
  const s = summary.data
  const label = SLICES.find(([k]) => k === by)![1].replace('By ', '')
  const column = label.charAt(0).toUpperCase() + label.slice(1)
  const top = useMemo(() => [...(rows.data ?? [])].sort((x, y) => y.costUsd - x.costUsd).slice(0, 8).map((r) => ({ key: r.key, label: r.label ?? r.key, value: r.costUsd })), [rows.data])

  return (
    <>
      <h1 className="font-heading font-bold text-2xl">AI usage</h1>
      <p className="text-slate-600 text-sm mb-5">Every AI call the app made, from the usage ledger: tokens, cost, failures and speed.</p>
      <Filters models={names(choices.models)} providers={names(choices.providers)} tasks={names(choices.tasks)} />
      {(summary.error || rows.error) && <ErrorBox message={summary.error ?? rows.error ?? ''} />}
      <Stats>
        <Stat title="AI cost" value={s ? usd(s.costUsd) : '—'} sub={s ? `${usd(s.costPerJobUsd)} per deck created` : ''} />
        <Stat title="AI calls" value={s ? int(s.calls) : '—'} sub={s ? `${pct(s.failureRate)} failed` : ''} tone={s && s.failureRate > 0.05 ? 'bad' : undefined} />
        <Stat title="Tokens" value={s ? compact(s.totalTokens) : '—'} sub={s ? `${compact(s.inputTokens)} in · ${compact(s.outputTokens)} out` : ''} />
        <Stat title="People using AI" value={s ? int(s.activeUsers) : '—'} sub={s ? `${int(s.jobs)} decks created` : ''} />
      </Stats>
      <Panel title="Tokens over time" right={<Legend />}>
        {series.loading ? <p className="py-10 text-center text-sm text-slate-600">Loading…</p> : <TokenBars bucket={hourly ? 'hour' : 'day'} points={(series.data ?? []).map((p) => ({ t: p.t, input: p.inputTokens, output: p.outputTokens, reasoning: p.reasoningTokens }))} />}
      </Panel>
      <Panel title={`Cost by ${label}`} right={
        <div role="group" aria-label="Group usage" className="inline-flex rounded-lg border border-border overflow-hidden bg-white text-sm">
          {SLICES.map(([k, l]) => <button key={k} aria-pressed={by === k} onClick={() => set({ by: k === 'model' ? undefined : k })} className={`px-3 py-1 ${by === k ? 'bg-foreground text-white' : 'hover:bg-slate-50'}`}>{l}</button>)}
        </div>
      }>
        {rows.loading && !rows.data ? <p className="py-8 text-center text-sm text-slate-600">Loading…</p> : (
          <>
            {top.length > 1 && <div className="mb-5"><ShareBars rows={top} format={usd} /></div>}
            <Table rows={rows.data ?? []} keyLabel={column} />
          </>
        )}
      </Panel>
    </>
  )
}
