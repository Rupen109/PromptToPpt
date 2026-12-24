import { FileUp, Loader2, X } from '@prompttoppt/ui/icons'
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { ApiError, isGateError, type CustomerListAnswer, type CustomerListView, type CustomerSheet } from '@prompttoppt/api-client'
import { columnFor, gapsIn } from '@prompttoppt/deck-edit'
import type { Presentation } from '@prompttoppt/validation'
import { Portal } from '@/components/Portal'
import { SlideLoader } from '@/components/SlideLoader'
import { api } from '@/lib/api'
import { useEntitlements } from '@/lib/entitlements'
import { download } from '@/lib/export'
import { useDialog } from '@/lib/useDialog'
import { CheckTab } from './CheckTab'
import { nameColumnOf, sampleList, useProblems } from './list'
import { MatchTab } from './MatchTab'
import { SendTab } from './SendTab'

type Tab = 'match' | 'check' | 'send'
/** runs something on the server and shows its answer (the list as it now is); says what went wrong, or offers the plan that has it. False = it did not happen. */
export type Run = (what: () => Promise<CustomerListAnswer>, fallback: string) => Promise<boolean>

/**
 * One deck, many customers: a deck with gaps ({Company}) and a spreadsheet with a row per customer. Three steps on one screen: which column fills which gap, a look at each
 * customer's version, then a PowerPoint file and a private link for each. Owner only.
 */
export function CustomersDialog({ deckId, doc, saved, onReplaceWords, onClose }: {
  deckId: string
  doc: Presentation
  /** resolves when the server has the person's latest edits: files and links are made from the saved deck */
  saved: () => Promise<void>
  /** turns words of the deck into a gap (one undo step) and says how often they were found */
  onReplaceWords: (phrase: string, name: string) => number
  onClose: () => void
}) {
  const { upgrade } = useEntitlements()
  const [answer, setAnswer] = useState<CustomerListAnswer | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('match')
  const [replacing, setReplacing] = useState(false)
  const [busy, setBusy] = useState(false)
  const working = useRef(false) // files are being made: closing would stop them
  const onWorking = useCallback((on: boolean) => { working.current = on }, [])
  /** leaving would stop files that are being made: the person decides */
  const leave = (then: () => void) => { if (!working.current || confirm('Your files are still being made. Leave and stop?')) then() }
  const close = () => leave(onClose)
  const ref = useDialog<HTMLDivElement>(true, close)

  const failed = useCallback((e: unknown, fallback: string) => {
    if (isGateError(e) && e.code === 'UPGRADE_REQUIRED') { onClose(); upgrade.show(e.message, e.code) }
    else setError(e instanceof Error && (e instanceof ApiError || e.name === 'NotSavedError') ? e.message : fallback)
  }, [onClose, upgrade])
  const load = useCallback(() => { api.getCustomers(deckId).then((a) => { setError(null); setAnswer(a) }).catch((e) => failed(e, 'Your customer list could not be loaded.')) }, [deckId, failed])
  // once per opening: `failed` changes with the page behind the dialog, and loading again would throw away what is being typed
  const first = useRef(load)
  useEffect(() => { first.current() }, [])

  const run: Run = async (what, fallback) => {
    setBusy(true); setError(null); setNote(null)
    try { setAnswer(await what()); return true } catch (e) { failed(e, fallback); return false } finally { setBusy(false) }
  }
  const list = answer?.list ?? null

  return (
    <Portal><div className="fixed inset-0 z-50 bg-black/40 grid place-items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="One deck, many customers" className="bg-white sm:rounded-2xl w-full max-w-5xl h-dvh sm:h-[min(92dvh,860px)] flex flex-col shadow-xl outline-none overflow-hidden">
        <div className="flex items-start gap-3 px-4 sm:px-6 pt-4 sm:pt-5">
          <div className="min-w-0 flex-1">
            <h2 className="font-heading font-bold text-xl">One deck, many customers</h2>
            <p className="text-sm text-slate-600">{list ? <><span className="font-medium text-slate-800 break-words">{list.title}</span> · {list.rows.length} customer{list.rows.length === 1 ? '' : 's'}</> : 'Fill this deck from an Excel list: each customer gets their own version.'}</p>
          </div>
          <button onClick={close} aria-label="Close" className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"><X aria-hidden size={22} /></button>
        </div>
        <div aria-live="polite" className="px-4 sm:px-6">
          {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}{!answer && <button onClick={load} className="ml-2 underline">Try again</button>}</p>}
          {!error && note && <p role="status" className="mt-2 text-sm text-green-800">{note}</p>}
        </div>
        {!answer ? (error ? null : <div className="p-6"><SlideLoader size="sm" /></div>)
          : !list || replacing ? <FileStep deckId={deckId} doc={doc} limit={answer.limit} had={list} busy={busy} run={run} failed={failed} onSaved={(n) => { setReplacing(false); setTab('match'); setNote(n) }} {...(list ? { onBack: () => setReplacing(false) } : {})} />
            : <Steps deckId={deckId} doc={doc} list={list} tab={tab} setTab={setTab} busy={busy} run={run} saved={saved} onWorking={onWorking} leave={leave} setNote={setNote} failed={failed} onReplaceWords={onReplaceWords} onReplaceList={() => { setNote(null); setReplacing(true) }} />}
      </div>
    </div></Portal>
  )
}

function Steps({ deckId, doc, list, tab, setTab, busy, run, saved, onWorking, leave, setNote, failed, onReplaceWords, onReplaceList }: {
  deckId: string; doc: Presentation; list: CustomerListView; tab: Tab; setTab: (t: Tab) => void; busy: boolean; run: Run; saved: () => Promise<void>; onWorking: (on: boolean) => void; leave: (then: () => void) => void
  setNote: (n: string | null) => void; failed: (e: unknown, fallback: string) => void; onReplaceWords: (phrase: string, name: string) => number; onReplaceList: () => void
}) {
  const gaps = useMemo(() => gapsIn(doc), [doc])
  const open = gaps.filter((g) => columnFor(g.key, list.columns, list.mapping) === undefined).length
  const problems = useProblems(doc, list)
  const flagged = list.rows.filter((r) => problems.get(r.id)?.length).length
  const tabs: [Tab, string, number][] = [['match', '1. Match', open], ['check', '2. Check', flagged], ['send', '3. Send', 0]]
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-4 sm:px-6 py-3 border-b border-border">
        <div role="tablist" aria-label="Steps" className="flex gap-1.5">
          {tabs.map(([k, label, n]) => (
            <button key={k} role="tab" id={`cust-tab-${k}`} aria-selected={tab === k} aria-controls="cust-panel" onClick={() => { if (k !== tab) leave(() => { setTab(k); setNote(null) }) }} className={`px-3 sm:px-4 py-2 rounded-full text-sm whitespace-nowrap ${tab === k ? 'bg-foreground text-white' : 'bg-slate-100 hover:bg-slate-200'}`}>
              {label}{n > 0 && <span className={`ml-1.5 inline-block min-w-5 rounded-full px-1.5 text-xs font-semibold ${tab === k ? 'bg-white text-amber-900' : 'bg-amber-100 text-amber-900'}`} aria-label={`${n} to look at`}>{n}</span>}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-3 text-sm">
          <button disabled={busy} onClick={() => leave(onReplaceList)} className="py-1 text-slate-700 underline disabled:opacity-50">New file</button>
          <button disabled={busy} onClick={() => { const links = list.rows.filter((r) => r.link).length; if (confirm(`Delete this list and its ${list.rows.length} customer${list.rows.length === 1 ? '' : 's'}?${links ? ` ${links} link${links === 1 ? '' : 's'} you made will stop working.` : ''} Your presentation stays as it is.`)) void run(() => api.deleteCustomers(deckId), 'The list was not deleted. Please try again.') }} className="py-1 text-red-700 underline disabled:opacity-50">Delete list</button>
        </div>
      </div>
      <div role="tabpanel" id="cust-panel" aria-labelledby={`cust-tab-${tab}`} className="flex-1 min-h-0 overflow-y-auto">
        {tab === 'match' && <MatchTab deckId={deckId} doc={doc} gaps={gaps} list={list} busy={busy} run={run} onReplaceWords={onReplaceWords} onNext={() => setTab('check')} />}
        {tab === 'check' && <CheckTab deckId={deckId} doc={doc} list={list} problems={problems} busy={busy} run={run} onNext={() => setTab('send')} />}
        {tab === 'send' && <SendTab deckId={deckId} list={list} gaps={gaps.length} unmatched={open} flagged={flagged} busy={busy} run={run} saved={saved} onWorking={onWorking} setNote={setNote} failed={failed} />}
      </div>
    </>
  )
}

/** Choose the spreadsheet (and, when it has several lists, which one). */
function FileStep({ deckId, doc, limit, had, busy, run, failed, onSaved, onBack }: { deckId: string; doc: Presentation; limit: number; had: CustomerListView | null; busy: boolean; run: Run; failed: (e: unknown, fallback: string) => void; onSaved: (note: string) => void; onBack?: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [reading, setReading] = useState(false)
  const [over, setOver] = useState(false)
  const [file, setFile] = useState<{ title: string; sheets: CustomerSheet[] } | null>(null)
  const links = had?.rows.filter((r) => r.link).length ?? 0

  async function save(title: string, s: CustomerSheet) {
    let ended = 0
    const rows = s.rows.slice(0, limit)
    const ok = await run(async () => { const r = await api.saveCustomers(deckId, { title, columns: s.columns, rows, mapping: had?.mapping ?? {}, nameColumn: had && s.columns.includes(had.nameColumn) ? had.nameColumn : nameColumnOf(s.columns) }); ended = r.endedLinks; return r }, 'The list was not saved. Please try again.')
    if (ok) onSaved(`${rows.length} customer${rows.length === 1 ? '' : 's'} added.${ended ? ` ${ended} link${ended === 1 ? '' : 's'} ended, because ${ended === 1 ? 'that customer is' : 'those customers are'} not in the new file.` : ''}`)
  }
  async function read(f: File | undefined) {
    if (!f || reading || busy) return
    setReading(true); setFile(null)
    try {
      const r = await api.readCustomers(deckId, f)
      const only = r.sheets.length === 1 ? r.sheets[0]! : null
      if (only && only.rows.length + only.more <= limit) await save(r.title, only)
      else setFile(r)
    } catch (e) { failed(e, 'That file could not be read. Save it as .xlsx or CSV and try again.') } finally { setReading(false); if (input.current) input.current.value = '' }
  }
  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
      {onBack && <p className="text-sm text-slate-700">Upload a corrected or newer file. {links > 0 && <>Customers with the same name keep the link you already sent; the links of customers who are not in the new file stop working. </>}<button onClick={onBack} className="underline">Keep the list I have</button></p>}
      <button type="button" disabled={reading || busy} onClick={() => input.current?.click()} onDragOver={(e: DragEvent) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e: DragEvent) => { e.preventDefault(); setOver(false); void read(e.dataTransfer.files[0]) }}
        className={`w-full rounded-xl border-2 border-dashed px-4 py-8 text-center ${over ? 'border-primary bg-primary/5' : 'border-slate-300 hover:border-slate-400'}`}>
        {reading || busy ? <Loader2 aria-hidden size={26} className="mx-auto animate-spin text-slate-500" /> : <FileUp aria-hidden size={26} className="mx-auto text-slate-500" />}
        <span className="block mt-2 font-semibold">{reading || busy ? 'Reading your list…' : 'Choose an Excel or CSV file'}</span>
        <span className="block text-sm text-slate-600 mt-1">One row of column names, then one row for each customer. Up to {limit} customers.</span>
      </button>
      <input ref={input} type="file" accept=".xlsx,.xlsm,.csv,.tsv" aria-label="Customer list file" className="sr-only" tabIndex={-1} onChange={(e) => void read(e.target.files?.[0])} />
      {file && (
        <fieldset className="space-y-2">
          <legend className="font-semibold text-sm mb-2">{file.sheets.length > 1 ? 'Which sheet has your customers?' : 'This list is longer than your plan allows'}</legend>
          {file.sheets.map((s) => { const n = s.rows.length + s.more; return (
            <button key={s.name} disabled={busy} onClick={() => void save(file.sheets.length > 1 ? `${file.title}: ${s.name}`.slice(0, 200) : file.title, s)} className="w-full text-left rounded-xl border border-border px-4 py-3 hover:border-primary disabled:opacity-50">
              <span className="font-medium">{s.name}</span> <span className="text-sm text-slate-600">· {n} row{n === 1 ? '' : 's'}</span>
              {n > limit && <span className="block text-sm font-medium text-amber-800">Uses the first {limit} of {n}</span>}
              <span className="block text-xs text-slate-600 truncate">{s.columns.join(', ')}</span>
            </button>
          ) })}
        </fieldset>
      )}
      {!onBack && !file && (
        <>
          <ol className="grid sm:grid-cols-3 gap-3 text-sm">
            <li className="rounded-xl bg-slate-50 p-3"><b className="block">Mark what changes</b>Write a column’s name in curly brackets on a slide, like <code className="whitespace-nowrap">{'{Company}'}</code>. You can also do it here, after adding the list.</li>
            <li className="rounded-xl bg-slate-50 p-3"><b className="block">Check every version</b>See each customer’s slides. Empty cells and words that are too long are pointed out.</li>
            <li className="rounded-xl bg-slate-50 p-3"><b className="block">Send</b>Download a PowerPoint file for each customer, or give each one a private link and see who opened it.</li>
          </ol>
          <button onClick={() => download(new Blob([sampleList(gapsIn(doc))], { type: 'text/csv;charset=utf-8' }), 'customer-list.csv')} className="text-sm text-slate-700 underline">Download an empty list to fill in</button>
        </>
      )}
      <p className="text-xs text-slate-600">Only you can see this list. The people you edit with cannot. It is deleted for good when you delete it or this presentation.</p>
    </div>
  )
}
