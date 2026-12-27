import { Copy, Download, Link2 } from '@prompttoppt/ui/icons'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isGateError, type CustomerListView, type CustomerRowView, type ShareExpiry } from '@prompttoppt/api-client'
import { api } from '@/lib/api'
import { csvOf } from '@/lib/csv'
import { download } from '@/lib/export'
import { inZips, makeFiles, zipOf } from './batch'
import type { Run } from './CustomersDialog'
import { nameOf } from './list'

const opened = (r: CustomerRowView) => (!r.link ? '' : r.link.expiresAt && new Date(r.link.expiresAt) <= new Date() ? 'Expired' : r.link.views === 0 ? 'Not opened yet' : `Opened ${r.link.views} time${r.link.views === 1 ? '' : 's'}${r.link.lastViewedAt ? `, last on ${new Date(r.link.lastViewedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : ''}`)
const fileTitle = (list: CustomerListView) => list.title.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'customers'

/** Step 3: a PowerPoint file for each customer (one download), and a private link for each, with who opened it. */
export function SendTab({ deckId, list, gaps, unmatched, flagged, busy, run, saved, onWorking, setNote, failed }: {
  deckId: string; list: CustomerListView; gaps: number; unmatched: number; flagged: number; busy: boolean; run: Run; saved: () => Promise<void>; /** files are being made: leaving now would stop them */ onWorking: (on: boolean) => void
  setNote: (n: string | null) => void; failed: (e: unknown, fallback: string) => void
}) {
  const [progress, setProgress] = useState<{ done: number; total: number; packing?: boolean } | null>(null)
  const [missed, setMissed] = useState<{ id: string; why: string }[]>([])
  const [password, setPassword] = useState('')
  const [days, setDays] = useState('never')
  const stop = useRef<AbortController | null>(null)
  useEffect(() => () => { stop.current?.abort(); onWorking(false) }, [onWorking])
  const names = new Map(list.rows.map((r, i) => [r.id, nameOf(list, r, i)]))
  const linked = list.rows.filter((r) => r.link), without = list.rows.length - linked.length

  async function files(ids: string[]) {
    if (progress || ids.length === 0) return
    const mine = new AbortController()
    stop.current = mine; onWorking(true)
    setMissed([]); setNote(null); setProgress({ done: 0, total: ids.length })
    try {
      await saved()
      const r = await makeFiles(ids, (id) => api.customerPptx(deckId, id), { signal: mine.signal, onDone: (done, total) => setProgress({ done, total }), fatal: (e) => isGateError(e) && e.code === 'UPGRADE_REQUIRED' })
      if (r.stopped) { setNote('Stopped. Nothing was downloaded.'); return }
      const made = ids.flatMap((id) => { const f = r.files.get(id); return f ? [f] : [] }) // in the list's order
      if (made.length === 1 && ids.length === 1) download(made[0]!.blob, made[0]!.filename)
      else if (made.length) {
        setProgress({ done: made.length, total: ids.length, packing: true })
        const zips = inZips(made)
        for (const [i, z] of zips.entries()) download(await zipOf(z), `${fileTitle(list)}${zips.length > 1 ? `-${i + 1}-of-${zips.length}` : ''}.zip`)
      }
      setMissed(r.failed)
      if (made.length) setNote(`${made.length} PowerPoint file${made.length === 1 ? '' : 's'} downloaded.`)
    } catch (e) { if (!mine.signal.aborted) failed(e, 'The files could not be made. Please try again.') } finally { stop.current = null; onWorking(false); setProgress(null) }
  }
  async function links(e: FormEvent) {
    e.preventDefault()
    let made = 0
    const ok = await run(async () => { await saved(); const r = await api.createCustomerLinks(deckId, { ...(password ? { password } : {}), expiresInDays: days === 'never' ? null : (Number(days) as ShareExpiry) }); made = r.made; return r }, 'The links were not made. Please try again.')
    if (ok) { setPassword(''); setNote(`${made} link${made === 1 ? '' : 's'} made.`) }
  }
  async function copy(text: string, what: string) { try { await navigator.clipboard.writeText(text); setNote(`${what} is copied.`) } catch { failed(null, 'Your browser did not allow copying. Download the links instead.') } }
  const table = () => [[list.nameColumn, ...list.columns.filter((c) => c !== list.nameColumn), 'Link'], ...linked.map((r) => [r.values[list.columns.indexOf(list.nameColumn)] ?? '', ...r.values.filter((_, i) => list.columns[i] !== list.nameColumn), r.link!.url])]

  if (gaps === 0) return <p className="p-6 text-sm text-slate-700">Every customer would get the same slides, because this deck has no gaps yet. Go to Match and mark the words that change.</p>
  const field = 'border border-border rounded-lg px-3 py-2.5 text-sm bg-white w-full'
  return (
    <div className="px-4 sm:px-6 py-4 space-y-5">
      {(unmatched > 0 || flagged > 0) && <p className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">{unmatched > 0 ? `${unmatched} gap${unmatched === 1 ? ' has' : 's have'} no column and will be blank.` : `${flagged} customer${flagged === 1 ? ' has' : 's have'} something to look at in Check.`}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        <section aria-label="PowerPoint files" className="rounded-xl border border-border p-4 flex flex-col gap-3">
          <div><h3 className="font-semibold">PowerPoint files</h3><p className="text-sm text-slate-600">One editable file for each customer, together in one download.</p></div>
          {progress ? (
            <div className="mt-auto space-y-2">
              <progress aria-label="Files made" max={progress.total} value={progress.done} className="w-full h-2 accent-primary" />
              <div className="flex items-center text-sm"><span role="status">{progress.packing ? 'Putting them together…' : `${progress.done} of ${progress.total} made`}</span>{!progress.packing && <button onClick={() => stop.current?.abort()} className="ml-auto underline">Stop</button>}</div>
            </div>
          ) : <button onClick={() => void files(list.rows.map((r) => r.id))} disabled={busy} className="mt-auto px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2"><Download aria-hidden size={16} />Download {list.rows.length} file{list.rows.length === 1 ? '' : 's'}</button>}
          {missed.length > 0 && <div role="alert" className="text-sm text-red-700"><p className="font-medium">Not made: {missed.map((m) => names.get(m.id)).join(', ')}</p><p>{missed[0]!.why}</p><button onClick={() => void files(missed.map((m) => m.id))} className="underline">Try {missed.length === 1 ? 'it' : 'them'} again</button></div>}
        </section>
        <section aria-label="Private links" className="rounded-xl border border-border p-4 flex flex-col gap-3">
          <div><h3 className="font-semibold">Private links</h3><p className="text-sm text-slate-600">Each customer opens only their own version. Later changes to the deck or the list show there too.</p></div>
          {without > 0 && (
            <form onSubmit={(e) => void links(e)} className="mt-auto grid gap-2 grid-cols-2">
              <label className="text-xs font-medium text-slate-700">Password (optional)<input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} maxLength={72} placeholder="6 or more" className={`mt-1 ${field}`} /></label>
              <label className="text-xs font-medium text-slate-700">Links end<select value={days} onChange={(e) => setDays(e.target.value)} className={`mt-1 ${field}`}><option value="never">Never</option><option value="1">In 1 day</option><option value="7">In 7 days</option><option value="30">In 30 days</option><option value="90">In 90 days</option></select></label>
              <button disabled={busy} className="col-span-2 px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2"><Link2 aria-hidden size={16} />Make {without} {linked.length ? 'more ' : ''}link{without === 1 ? '' : 's'}</button>
            </form>
          )}
          {linked.length > 0 && (
            <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 text-sm">
              <button onClick={() => download(new Blob([csvOf(table())], { type: 'text/csv;charset=utf-8' }), `${fileTitle(list)}-links.csv`)} className="font-semibold underline">Download the list with links</button>
              <button disabled={busy} onClick={() => { if (confirm(`End all ${linked.length} links? Customers who have them can no longer open the presentation.`)) void run(() => api.endCustomerLinks(deckId), 'The links were not ended. Please try again.') }} className="text-red-700 underline disabled:opacity-50">End all links</button>
            </div>
          )}
        </section>
      </div>
      <ul aria-label="Each customer" className="divide-y divide-border border-y border-border">
        {list.rows.map((r) => (
          <li key={r.id} className="py-2 flex items-center gap-2 sm:gap-3">
            <div className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{names.get(r.id)}</span><span className="block text-xs text-slate-600" data-testid="cust-views">{opened(r)}{r.link?.hasPassword ? ' · password' : ''}</span></div>
            {r.link && <button onClick={() => void copy(r.link!.url, `The link for ${names.get(r.id)}`)} className="h-11 min-w-11 shrink-0 px-3 rounded-lg border border-border text-sm hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"><Copy aria-hidden size={15} /><span className="max-sm:sr-only">Copy link</span><span className="sr-only"> for {names.get(r.id)}</span></button>}
            <button disabled={!!progress || busy} onClick={() => void files([r.id])} aria-label={`Download the file for ${names.get(r.id)}`} className="h-11 w-11 shrink-0 grid place-items-center rounded-lg border border-border hover:bg-slate-50 disabled:opacity-50"><Download aria-hidden size={16} /></button>
            {r.link && <button disabled={busy} onClick={() => { if (confirm(`End the link for ${names.get(r.id)}?`)) void run(() => api.endCustomerLinks(deckId, r.id), 'The link was not ended. Please try again.') }} className="h-11 shrink-0 px-1 text-sm text-red-700 underline disabled:opacity-50">End<span className="sr-only"> the link for {names.get(r.id)}</span></button>}
          </li>
        ))}
      </ul>
    </div>
  )
}
