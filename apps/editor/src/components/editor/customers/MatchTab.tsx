import { ArrowRight } from '@prompttoppt/ui/icons'
import { useState, type FormEvent } from 'react'
import type { CustomerListView } from '@prompttoppt/api-client'
import { columnFor, wordsToGap, type Gap } from '@prompttoppt/deck-edit'
import type { Presentation } from '@prompttoppt/validation'
import { api } from '@/lib/api'
import type { Run } from './CustomersDialog'

const KEEP = '\u0000keep' // (no column can have this name: the server refuses it)
const field = 'min-w-0 border border-border rounded-lg px-3 py-2.5 text-sm bg-white'

/** Step 1: which column fills which gap, and a way to turn words of a finished deck into gaps. */
export function MatchTab({ deckId, doc, gaps, list, busy, run, onReplaceWords, onNext }: { deckId: string; doc: Presentation; gaps: Gap[]; list: CustomerListView; busy: boolean; run: Run; onReplaceWords: (phrase: string, name: string) => number; onNext: () => void }) {
  const [phrase, setPhrase] = useState('')
  const [column, setColumn] = useState(list.nameColumn)
  const [said, setSaid] = useState<string | null>(null)
  const into = list.columns.includes(column) ? column : list.columns[0]!
  const found = phrase.trim().length > 1 ? wordsToGap(doc, phrase, into).found : 0
  const choose = (key: string, value: string) => { const mapping = { ...list.mapping }; if (value === '') delete mapping[key]; else mapping[key] = value === KEEP ? null : value; void run(() => api.setCustomerChoices(deckId, { mapping }), 'Your choice was not saved. Please try again.') }
  function replace(e: FormEvent) {
    e.preventDefault()
    const n = found ? onReplaceWords(phrase, into) : 0
    setSaid(n ? `“${phrase.trim()}” is now {${into}} in ${n} place${n === 1 ? '' : 's'}.` : `“${phrase.trim()}” was not found in this deck.`)
    if (n) setPhrase('')
  }
  const samples = (i: number) => list.rows.map((r) => r.values[i]).filter(Boolean).slice(0, 2).join(', ')
  return (
    <div className="px-4 sm:px-6 py-4 space-y-5">
      <section aria-label="Gaps in this deck">
        <h3 className="font-semibold">{gaps.length ? 'What goes where' : 'This deck has no gaps yet'}</h3>
        <p className="text-sm text-slate-600">{gaps.length ? 'Each gap in your slides is filled from a column of your list.' : 'Choose the words that change for each customer below, or write a column’s name in curly brackets on a slide.'}</p>
        {gaps.length > 0 && (
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {gaps.map((g) => {
              const c = columnFor(g.key, list.columns, list.mapping)
              return (
                <li key={g.key} data-gap={g.key} className="py-3 grid gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center">
                  <div className="min-w-0"><code className="font-semibold break-words">{`{${g.name}}`}</code><span className="block text-xs text-slate-600">{g.slides.length ? `Slide${g.slides.length === 1 ? '' : 's'} ${g.slides.join(', ')}` : 'In the title'}</span></div>
                  <div className="min-w-0">
                    <select aria-label={`Column for ${g.name}`} disabled={busy} value={c === null ? KEEP : c === undefined ? '' : list.columns[c]} onChange={(e) => choose(g.key, e.target.value)} className={`w-full ${field} ${c === undefined ? 'border-amber-500' : ''}`}>
                      {c === undefined && <option value="">Choose a column</option>}
                      {list.columns.map((x) => <option key={x} value={x}>{x}</option>)}
                      <option value={KEEP}>Leave this text as it is</option>
                    </select>
                    <span className={`block text-xs mt-1 truncate ${c === undefined ? 'text-amber-800 font-medium' : 'text-slate-600'}`}>{c === undefined ? 'Left blank until you choose' : c === null ? 'Not a gap' : samples(c) ? `Like: ${samples(c)}` : 'This column is empty'}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      <section aria-label="Turn words into a gap" className="rounded-xl bg-slate-50 p-4">
        <h3 className="font-semibold">Turn words into a gap</h3>
        <p className="text-sm text-slate-600">Is this deck already written for one customer? Type their name or price as it is on the slides.</p>
        <form onSubmit={replace} className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center">
          <input value={phrase} onChange={(e) => { setPhrase(e.target.value); setSaid(null) }} maxLength={200} aria-label="Words on the slides" placeholder="Words on the slides" className={field} />
          <ArrowRight aria-hidden size={18} className="text-slate-500 max-sm:hidden" />
          <select aria-label="Filled from column" value={into} onChange={(e) => setColumn(e.target.value)} className={field}>{list.columns.map((c) => <option key={c} value={c}>{`{${c}}`}</option>)}</select>
          <button disabled={phrase.trim().length < 2} className="px-4 py-2.5 rounded-lg bg-foreground text-white text-sm font-semibold disabled:opacity-50">Replace</button>
        </form>
        <p role="status" className="text-sm mt-2 min-h-5 text-slate-700">{said ?? (phrase.trim().length > 1 ? `Found ${found} time${found === 1 ? '' : 's'}` : '')}</p>
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium" htmlFor="cust-name">Customers are called by</label>
        <select id="cust-name" disabled={busy} value={list.nameColumn} onChange={(e) => void run(() => api.setCustomerChoices(deckId, { nameColumn: e.target.value }), 'Your choice was not saved. Please try again.')} className={field}>{list.columns.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <button onClick={onNext} disabled={gaps.length === 0} className="ml-auto max-sm:w-full px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-50">Check the versions</button>
      </div>
    </div>
  )
}
