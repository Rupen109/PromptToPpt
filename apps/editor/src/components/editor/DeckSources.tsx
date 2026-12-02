import { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, FileText, Globe, Image as ImageIcon, Mic, Paperclip, Plus, StickyNote, X } from '@prompttoppt/ui/icons'
import type { DeckSource } from '@prompttoppt/api-client'
import { api } from '@/lib/api'
import { ReadPdfPages } from '../ReadPdfPages'

const ICON = { file: FileText, link: Globe, picture: ImageIcon, text: StickyNote, recording: Mic } as const
const STATUS = { ready: ['Ready', 'text-emerald-700 bg-emerald-50'], partial: ['Partly read', 'text-amber-800 bg-amber-50'], failed: ["Couldn't be read", 'text-red-700 bg-red-50'], missing: ['No longer exists', 'text-amber-800 bg-amber-50'] } as const

/**
 * The deck's sources, always at hand in Edit with AI: what is attached, whether it is ready, what the assistant can take from it and what was already made from it. The assistant uses
 * them without being told again; this is where the person sees (and can change) which ones. Detaching takes a source off this deck only.
 */
export function DeckSources({ presentationId, known, onAdd, onDetach, disabled }: { presentationId: string; known: { id: string; title: string; type: string }[]; onAdd: () => void; onDetach: (id: string) => void; disabled?: boolean }) {
  const [rows, setRows] = useState<DeckSource[] | null>(null)
  const [open, setOpen] = useState(false)
  const [reading, setReading] = useState<DeckSource | null>(null)
  const [reload, setReload] = useState(0)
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
          {known.map((k) => list.find((x) => x.id === k.id) ?? ({ id: k.id, kind: k.type === 'url' ? 'link' : k.type === 'image' ? 'picture' : k.type === 'text' ? 'text' : 'file', type: k.type, title: k.title, status: 'ready', parts: 0, tables: 0, charts: 0, can: 'Checking what can be taken from it…', usedOn: [] } as DeckSource)).map((s) => {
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
      {reading && <ReadPdfPages source={reading} initialPages={reading.missingPages?.length ? (reading.missingPages.slice(0, 5).join(', ')) : ''} onClose={() => setReading(null)} onDone={() => setReload((x) => x + 1)} />}
    </section>
  )
}
