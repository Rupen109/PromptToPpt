import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, FileText, Globe, Image as ImageIcon, Mic, Paperclip, Plus, StickyNote, X } from '@prompttoppt/ui/icons'
import { ApiError, type DeckSource, type SourceDiff } from '@prompttoppt/api-client'
import { api } from '@/lib/api'
import { ReadPdfPages } from '../ReadPdfPages'
import { VersionDiffDialog } from '../VersionDiffDialog'

const ICON = { file: FileText, link: Globe, picture: ImageIcon, text: StickyNote, recording: Mic } as const
const STATUS = { ready: ['Ready', 'text-emerald-700 bg-emerald-50'], partial: ['Partly read', 'text-amber-800 bg-amber-50'], failed: ["Couldn't be read", 'text-red-700 bg-red-50'], missing: ['No longer exists', 'text-amber-800 bg-amber-50'] } as const

/**
 * The deck's sources, always at hand in Edit with AI: what is attached, whether it is ready, what the assistant can take from it and what was already made from it. The assistant uses
 * them without being told again; this is where the person sees (and can change) which ones. Detaching takes a source off this deck only.
 */
export function DeckSources({ presentationId, known, onAdd, onDetach, onSwap, disabled }: { presentationId: string; known: { id: string; title: string; type: string }[]; onAdd: () => void; onDetach: (id: string) => void; /** move this deck to a newer version of the source */ onSwap: (fromId: string, to: { id: string; type: string; title: string; url?: string }) => void; disabled?: boolean }) {
  const [rows, setRows] = useState<DeckSource[] | null>(null)
  const [open, setOpen] = useState(false)
  const [reading, setReading] = useState<DeckSource | null>(null)
  const [reload, setReload] = useState(0)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [diff, setDiff] = useState<{ source: DeckSource; diff: SourceDiff } | null>(null)
  const say = (m: string) => { setMessage(m) }
  async function check(s: DeckSource) {
    setBusyId(s.id); setMessage(null)
    try { const r = await api.refetchSource(s.id); say(r.changed ? `${r.message} ${r.description ?? ''}` : r.message); setReload((x) => x + 1) } catch (e) { say(e instanceof ApiError ? e.message : 'Could not check the page now.') } finally { setBusyId(null) }
  }
  async function render(s: DeckSource) {
    setBusyId(s.id); setMessage(null)
    try { const r = await api.renderSource(s.id); say(`${r.message}${r.creditsCharged ? ` ${r.creditsCharged} credits for reading chart pictures.` : ''}${r.limitations.length ? ` ${r.limitations.join(' ')}` : ''}`); setReload((x) => x + 1) } catch (e) { say(e instanceof ApiError ? e.message : 'Could not read the page with a browser.') } finally { setBusyId(null) }
  }
  async function replace(s: DeckSource, f: File) {
    setBusyId(s.id); setMessage(null)
    try { const r = await api.replaceSource(s.id, f); say(r.changed ? `${r.message} ${r.description ?? ''}` : r.message); setReload((x) => x + 1) } catch (e) { say(e instanceof ApiError ? e.message : 'Could not read that file.') } finally { setBusyId(null) }
  }
  async function compare(s: DeckSource) {
    if (!s.newer) return
    setBusyId(s.id)
    try { setDiff({ source: s, diff: await api.sourceDiff(s.newer.id, s.id) }) } catch (e) { say(e instanceof ApiError ? e.message : 'Could not compare the versions.') } finally { setBusyId(null) }
  }
  const ids = known.map((k) => k.id)
  const key = ids.join(',')
  useEffect(() => {
    let off = false
    let timer: ReturnType<typeof setTimeout> | undefined
    // a source attached a moment ago is in the open deck before it is in the saved one: ask again shortly (up to 3 times) until the registry knows every source
    const load = (left: number) => {
      if (!ids.length) return
      api.deckSources(presentationId).then((r) => {
        if (off) return
        setRows(r)
        if (left > 0 && ids.some((id) => !r.some((x) => x.id === id))) timer = setTimeout(() => load(left - 1), 2500)
      }).catch(() => { if (!off) setRows(null) })
    }
    load(3)
    return () => { off = true; clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentationId, key, reload])

  if (!ids.length) return null
  const list = rows ?? []
  return (
    <section aria-label="Deck sources" className="px-4 pt-2 text-[11px] text-slate-600">
      <button type="button" aria-expanded={open} onClick={() => setOpen((x) => !x)} className="inline-flex items-center gap-1 font-medium hover:text-slate-900" data-testid="deck-sources-toggle">
        {open ? <ChevronDown aria-hidden size={12} /> : <ChevronRight aria-hidden size={12} />}<Paperclip aria-hidden size={12} />
        Using {ids.length === 1 ? '1 source' : `${ids.length} sources`} from this deck
      </button>
      {open && (
        <ul className="mt-1.5 space-y-1.5" data-testid="deck-sources-list">
          {known.map((k) => list.find((x) => x.id === k.id) ?? ({ id: k.id, kind: k.type === 'url' ? 'link' : k.type === 'image' ? 'picture' : k.type === 'text' ? 'text' : 'file', type: k.type, title: k.title, status: 'ready', parts: 0, tables: 0, charts: 0, can: 'Checking what can be taken from it…', usedOn: [], version: 1, canRefetch: false, canReplace: false, canRender: false, readMode: 'static' } as DeckSource)).map((s) => {
            const Icon = ICON[s.kind] ?? FileText
            const [label, tone] = STATUS[s.status] ?? STATUS.ready
            return (
              <li key={s.id} className="rounded-lg border border-border bg-white p-2">
                <div className="flex items-start gap-1.5">
                  <Icon aria-hidden size={14} className="mt-0.5 shrink-0 text-slate-500" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-800" title={s.title}>{s.title}</p>
                    <p className="flex flex-wrap items-center gap-x-1.5"><span className={`rounded px-1 py-px text-[10px] font-semibold ${tone}`}>{label}</span>{s.can && <span>{s.can}</span>}</p>
                    {s.usedOn.length > 0 && <p>Used on slide{s.usedOn.length > 1 ? 's' : ''} {s.usedOn.join(', ')}</p>}
                    {s.retrievedAt && <p data-testid="source-version">Version {s.version} · read {new Date(s.retrievedAt).toLocaleDateString()}{s.lastCheckedAt ? ` · checked ${new Date(s.lastCheckedAt).toLocaleDateString()}` : ''}</p>}
                    {s.newer && (
                      <div className="mt-1 rounded border border-amber-300 bg-amber-50 p-1.5 text-amber-900" data-testid="source-newer">
                        <p className="font-semibold">A newer version ({s.newer.version}) exists{s.newer.change ? `: ${s.newer.change}` : ''}.</p>
                        <p>This deck still uses version {s.version}; nothing was replaced.</p>
                        <p className="mt-1 flex flex-wrap gap-x-3">
                          <button type="button" disabled={busyId === s.id} onClick={() => void compare(s)} className="font-semibold underline">See what changed</button>
                          <button type="button" disabled={disabled} onClick={() => { onSwap(s.id, { id: s.newer!.id, type: s.type, title: s.title, ...(s.url ? { url: s.url } : {}) }); setReload((x) => x + 1) }} className="font-semibold underline">Use version {s.newer.version} for this deck</button>
                        </p>
                      </div>
                    )}
                    <p className="flex flex-wrap gap-x-3">
                      {s.readMode === 'browser' && <p data-testid="source-browser">Read with a browser{s.limitations?.length ? <span className="text-amber-800"> · {s.limitations.join(' ')}</span> : null}</p>}
                    {s.canRender && s.readMode !== 'browser' && !s.newer && <button type="button" disabled={disabled || busyId === s.id} onClick={() => void render(s)} className="font-semibold text-primary hover:underline disabled:opacity-40">{busyId === s.id ? 'Reading…' : 'Read charts drawn by script (browser)'}</button>}
                    {s.canRefetch && !s.newer && <button type="button" disabled={disabled || busyId === s.id} onClick={() => void check(s)} className="font-semibold text-primary hover:underline disabled:opacity-40">{busyId === s.id ? 'Checking…' : 'Check the page for changes'}</button>}
                      {s.canReplace && !s.newer && <label className="font-semibold text-primary hover:underline cursor-pointer">{busyId === s.id ? 'Reading…' : 'Replace with a new file…'}<input type="file" className="sr-only" disabled={disabled || busyId === s.id} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void replace(s, f) }} /></label>}
                    </p>
                    {s.status === 'failed' && s.error && <p className="text-red-700">{s.error}</p>}
                    {s.type === 'pdf' && (s.status === 'ready' || s.status === 'partial') && <button type="button" disabled={disabled} onClick={() => setReading(s)} className="font-semibold text-primary hover:underline disabled:opacity-40">{s.missingPages?.length ? 'Read the missing pages as pictures…' : 'Read charts on PDF pages…'}</button>}
                  </div>
                  <button type="button" disabled={disabled} aria-label={`Detach ${s.title} from this deck`} title="Detach from this deck (the file is kept)"
                    onClick={() => { if (confirm(`Detach "${s.title}" from this deck?\n\nThe assistant will no longer use it for this deck. The file stays in your library, other decks are not affected and the slides keep their citations.`)) onDetach(s.id) }}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded hover:bg-slate-100 disabled:opacity-40"><X aria-hidden size={12} /></button>
                </div>
              </li>
            )
          })}
          <li><button type="button" onClick={onAdd} disabled={disabled} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline disabled:opacity-40"><Plus aria-hidden size={12} />Add another source</button></li>
        </ul>
      )}
      {message && <p role="status" className="mt-1.5 rounded bg-slate-100 p-1.5 text-slate-800" data-testid="source-message">{message}</p>}
      {diff && <VersionDiffDialog title={diff.source.title} diff={diff.diff} onClose={() => setDiff(null)} />}
      {reading && <ReadPdfPages source={reading} chartPages={reading.chartPages} initialPages={reading.missingPages?.length ? (reading.missingPages.slice(0, 5).join(', ')) : ''} onClose={() => setReading(null)} onDone={() => setReload((x) => x + 1)} />}
    </section>
  )
}
