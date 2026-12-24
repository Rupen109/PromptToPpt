import { ChevronLeft, ChevronRight } from '@prompttoppt/ui/icons'
import { useMemo, useState } from 'react'
import type { CustomerListView, CustomerRowView } from '@prompttoppt/api-client'
import { personalise, type PersonaliseProblem } from '@prompttoppt/deck-edit'
import { FitSlide } from '@prompttoppt/ui'
import type { Presentation } from '@prompttoppt/validation'
import { api } from '@/lib/api'
import type { Run } from './CustomersDialog'
import { nameOf, PROBLEM } from './list'

/** Step 2: every customer's version, with the cells that need a look, corrected here without going back to Excel. */
export function CheckTab({ deckId, doc, list, problems, busy, run, onNext }: { deckId: string; doc: Presentation; list: CustomerListView; problems: Map<string, PersonaliseProblem[]>; busy: boolean; run: Run; onNext: () => void }) {
  const [at, setAt] = useState<string | null>(null)
  const [only, setOnly] = useState(false)
  const flagged = list.rows.filter((r) => problems.get(r.id)?.length)
  const shown = only && flagged.length ? flagged : list.rows
  const row = shown.find((r) => r.id === at) ?? shown[0]
  if (!row) return <p className="p-6 text-sm text-slate-600">There are no customers in this list. Upload a new file.</p>
  const n = shown.indexOf(row), all = list.rows.indexOf(row)
  const go = (k: number) => setAt(shown[(n + k + shown.length) % shown.length]!.id)
  const label = (r: CustomerRowView) => nameOf(list, r, list.rows.indexOf(r))
  return (
    <div className="md:grid md:grid-cols-[240px_minmax(0,1fr)] md:h-full">
      <div className="max-md:hidden border-r border-border overflow-y-auto min-h-0">
        <ul aria-label="Customers" className="p-2">
          {shown.map((r) => { const bad = problems.get(r.id)?.length ?? 0; return (
            <li key={r.id}><button onClick={() => setAt(r.id)} aria-current={r === row} className={`w-full flex items-center gap-2 text-left rounded-lg px-3 py-2 text-sm ${r === row ? 'bg-blue-50 text-blue-900 font-semibold' : 'hover:bg-slate-100'}`}><span className="truncate flex-1">{label(r)}</span>{bad > 0 && <span className="rounded-full bg-amber-100 text-amber-900 px-1.5 text-xs font-semibold" aria-label={`${bad} to look at`}>{bad}</span>}</button></li>
          ) })}
        </ul>
      </div>
      <div className="min-w-0 md:overflow-y-auto md:min-h-0 px-4 sm:px-6 py-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => go(-1)} aria-label="Previous customer" className="h-11 w-11 grid place-items-center rounded-lg border border-border hover:bg-slate-50"><ChevronLeft aria-hidden size={18} /></button>
          <select aria-label="Customer" value={row.id} onChange={(e) => setAt(e.target.value)} className="md:hidden flex-1 min-w-0 h-11 border border-border rounded-lg px-3 text-sm bg-white">{shown.map((r) => <option key={r.id} value={r.id}>{label(r)}</option>)}</select>
          <span className="max-md:hidden max-w-48 truncate font-semibold" title={label(row)} data-testid="cust-name">{label(row)}</span>
          <button onClick={() => go(1)} aria-label="Next customer" className="h-11 w-11 grid place-items-center rounded-lg border border-border hover:bg-slate-50"><ChevronRight aria-hidden size={18} /></button>
          <span className="text-sm text-slate-600 whitespace-nowrap">{n + 1} of {shown.length}</span>
          {flagged.length > 0 && <label className="flex items-center gap-2 text-sm py-2"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />Only the {flagged.length} to look at</label>}
          <button onClick={onNext} className="ml-auto max-sm:w-full px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold">Files and links</button>
        </div>
        <Version key={row.id} deckId={deckId} doc={doc} list={list} row={row} name={nameOf(list, row, all)} busy={busy} run={run} />
      </div>
    </div>
  )
}

function Version({ deckId, doc, list, row, name, busy, run }: { deckId: string; doc: Presentation; list: CustomerListView; row: CustomerRowView; name: string; busy: boolean; run: Run }) {
  // the version is drawn from the cells as they are typed, so a shorter name is seen to fit before it is saved
  const [values, setValues] = useState(row.values)
  const [saved, setSaved] = useState(row.values)
  if (saved !== row.values) { setSaved(row.values); setValues(row.values) } // the server's answer after a save
  const changed = values.some((v, i) => v !== row.values[i])
  const mine = useMemo(() => personalise(doc, list.columns, values, list.mapping), [doc, list.columns, list.mapping, values])
  const slides = mine.doc.slides.map((s, i) => ({ s, i })).filter(({ s, i }) => s !== doc.slides[i])
  const same = doc.slides.length - slides.length
  return (
    <>
      {mine.problems.length > 0 && <ul aria-label="To look at" className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 list-disc pl-8">{mine.problems.map((p) => <li key={`${p.kind}${p.gap}${p.slide}`}>{PROBLEM[p.kind](p)}</li>)}</ul>}
      <details className="rounded-xl border border-border" open={mine.problems.some((p) => p.kind !== 'unmatched') || changed}>
        <summary className="px-4 py-3 text-sm font-semibold cursor-pointer">This customer’s details</summary>
        <form onSubmit={(e) => { e.preventDefault(); void run(() => api.saveCustomer(deckId, row.id, values), 'The change was not saved. Please try again.') }} className="px-4 pb-4">
          <div className="grid gap-3 sm:grid-cols-2">{list.columns.map((c, i) => <label key={c} className="text-xs font-medium text-slate-700 min-w-0">{c}<input value={values[i] ?? ''} maxLength={1000} onChange={(e) => setValues(values.map((v, k) => (k === i ? e.target.value : v)))} className="mt-1 block w-full border border-border rounded-lg px-3 py-2 text-sm font-normal text-foreground" /></label>)}</div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button disabled={!changed || busy} className="px-4 py-2 rounded-lg bg-foreground text-white text-sm font-semibold disabled:opacity-50">Save details</button>
            {changed && <button type="button" onClick={() => setValues(row.values)} className="text-sm underline">Undo</button>}
            <button type="button" disabled={busy} onClick={() => { if (confirm(`Remove ${name} from the list?${row.link ? ' Their link will stop working.' : ''}`)) void run(() => api.deleteCustomer(deckId, row.id), 'The customer was not removed. Please try again.') }} className="ml-auto text-sm text-red-700 underline disabled:opacity-50">Remove this customer</button>
          </div>
        </form>
      </details>
      {slides.length === 0 ? <p className="text-sm text-slate-600">No slide changes for this customer. Go to Match and mark the words that change.</p> : (
        <>
          <ul className={`grid gap-4 ${slides.length > 1 ? 'lg:grid-cols-2' : ''}`} aria-label={`Slides for ${name}`}>
            {slides.map(({ s, i }) => <li key={s.id}><div className="rounded-lg border border-border overflow-hidden pointer-events-none"><FitSlide slide={s} theme={mine.doc.theme} aspect={mine.doc.aspectRatio} footer={{ index: i, total: doc.slides.length, title: mine.doc.title }} /></div><span className="block text-xs text-slate-600 mt-1">Slide {i + 1}</span></li>)}
          </ul>
          {same > 0 && <p className="text-sm text-slate-600">The other {same} slide{same === 1 ? ' is' : 's are'} the same for everyone.</p>}
        </>
      )}
    </>
  )
}
