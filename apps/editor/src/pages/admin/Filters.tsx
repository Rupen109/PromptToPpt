import { useFilters } from './useUsage'

const RANGES = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days']] as const
const sel = 'border border-border rounded-lg px-2.5 py-1.5 text-sm bg-white'
const MORE = ['provider', 'model', 'requestType', 'environment', 'status'] as const

/**
 * The date range, plus the rarer filters folded under "More filters" (open by itself when one is set, with how many are on).
 * Choices come from the caller (what the ledger holds), never a hard-coded list.
 */
export function Filters({ models = [], providers = [], tasks = [] }: { models?: string[]; providers?: string[]; tasks?: string[] }) {
  const { range, set, params } = useFilters()
  const on = MORE.filter((k) => params.get(k)).length
  const select = (key: (typeof MORE)[number], label: string, all: string, options: readonly (string | readonly [string, string])[]) => (
    <label className="grid gap-1 text-xs font-semibold text-slate-600">{label}
      <select className={sel} value={params.get(key) ?? ''} onChange={(e) => set({ [key]: e.target.value || undefined })}>
        <option value="">{all}</option>
        {options.map((o) => (typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o[0]} value={o[0]}>{o[1]}</option>))}
      </select>
    </label>
  )
  return (
    <div className="mb-6" role="search" aria-label="Usage filters">
      <div className="flex flex-wrap items-start gap-3">
        <div role="group" aria-label="Date range" className="inline-flex rounded-lg border border-border overflow-hidden">
          {RANGES.map(([k, label]) => (
            <button key={k} onClick={() => set({ range: k, from: undefined, to: undefined })} aria-pressed={range === k} className={`px-3 py-1.5 text-sm ${range === k ? 'bg-foreground text-white' : 'bg-white hover:bg-slate-50'}`}>{label}</button>
          ))}
        </div>
        <details open={on > 0} className="group">
          <summary className="cursor-pointer list-none select-none px-3 py-1.5 text-sm rounded-lg border border-border bg-white hover:bg-slate-50">More filters{on > 0 && ` (${on} on)`}</summary>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            {select('provider', 'Provider', 'All providers', providers)}
            {select('model', 'Model', 'All models', models)}
            {select('requestType', 'Task', 'All tasks', tasks)}
            {select('environment', 'Environment', 'All environments', ['development', 'staging', 'production'])}
            {select('status', 'Result', 'Success and failure', [['success', 'Success'], ['error', 'Failure']])}
            {on > 0 && <button type="button" onClick={() => set(Object.fromEntries(MORE.map((k) => [k, undefined])))} className="px-3 py-1.5 text-sm rounded-lg text-red-700 hover:bg-red-50">Clear filters</button>}
          </div>
        </details>
      </div>
    </div>
  )
}
