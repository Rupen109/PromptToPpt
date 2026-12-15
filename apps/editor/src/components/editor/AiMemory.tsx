import { Brain, Check, Pencil, Trash2, X } from '@prompttoppt/ui/icons'
import { useEffect, useState } from 'react'
import type { AssistantMemoryNote, AssistantMemoryView } from '@prompttoppt/api-client'
import { api } from '@/lib/api'
import { notify } from '@/lib/notify'

/**
 * "What the AI remembers" (docs/ASSISTANT_MEMORY.md): this deck's brief (read only) and notes, and the person's notes for all their decks, each in their own words.
 * Every note can be edited or deleted; "Forget all" per section; the switch turns personal memory off. Notes are added by saying them in the chat ("keep it formal").
 */
export function AiMemory({ presentationId, onClose }: { presentationId: string; onClose: () => void }) {
  const [view, setView] = useState<AssistantMemoryView | null>(null)
  const [failed, setFailed] = useState(false)
  const load = () => api.assistantMemory(presentationId).then((v) => { setView(v); setFailed(false) }).catch(() => setFailed(true))
  useEffect(() => { void load() }, [presentationId]) // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (fn: () => Promise<unknown>, done?: string) => {
    try { await fn(); await load(); if (done) notify(done, { tone: 'success', key: 'ai-memory' }) } catch { notify('That did not work. Please try again.', { tone: 'error', key: 'ai-memory' }) }
  }

  return (
    <div role="dialog" aria-label="What the AI remembers" className="absolute inset-0 z-20 bg-white flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h3 className="font-semibold inline-flex items-center gap-1.5"><Brain aria-hidden size={16} />What the AI remembers</h3>
        <button onClick={onClose} aria-label="Close memory" className="text-slate-500 hover:text-slate-800"><X aria-hidden size={18} /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-5 text-sm" data-testid="ai-memory">
        <p className="text-slate-600">Tell the assistant things that should last, like &ldquo;the audience is CFOs&rdquo; or &ldquo;keep it formal&rdquo;, and it remembers them for later messages. It says so each time. Your current message always comes first.</p>
        {failed && <p role="alert" className="text-red-700">Could not load the memory. <button className="underline" onClick={() => void load()}>Try again</button></p>}
        {!view && !failed && <p className="text-slate-500">Loading…</p>}
        {view && (<>
          <section aria-label="This deck" className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">This deck</h4>
              {view.deck.length > 0 && <button className="text-xs text-slate-500 hover:text-slate-800 underline" onClick={() => { if (confirm('Forget everything the AI remembers for this deck?')) void act(() => api.forgetDeckMemory(presentationId), 'Forgotten for this deck.') }}>Forget all</button>}
            </div>
            {view.brief && (
              <div className="rounded-lg bg-slate-50 border border-border px-3 py-2 text-slate-700" data-testid="ai-memory-brief">
                <p className="text-xs text-slate-500 mb-1">Made from</p>
                <p className="line-clamp-3">{view.brief.prompt}</p>
                {(view.brief.audience || view.brief.tone) && <p className="text-xs text-slate-500 mt-1">{[view.brief.audience && `Audience: ${view.brief.audience}`, view.brief.tone && `Tone: ${view.brief.tone}`].filter(Boolean).join(' · ')}</p>}
              </div>
            )}
            <Notes notes={view.deck} empty="Nothing yet for this deck." act={act} />
          </section>
          <section aria-label="All your decks" className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">All your decks</h4>
              {view.personal.length > 0 && <button className="text-xs text-slate-500 hover:text-slate-800 underline" onClick={() => { if (confirm('Forget everything the AI remembers for all your decks?')) void act(() => api.forgetPersonalMemory(), 'Forgotten for all your decks.') }}>Forget all</button>}
            </div>
            <label className="flex items-start gap-2 text-slate-700">
              <input type="checkbox" className="mt-0.5" checked={view.personalOn} onChange={(e) => void act(() => api.setPersonalMemory(e.target.checked))} data-testid="ai-memory-personal" />
              <span>Remember things I say for all my decks (&ldquo;always&rdquo;, &ldquo;in all my decks&rdquo;)</span>
            </label>
            <Notes notes={view.personal} empty={view.personalOn ? 'Nothing yet for all your decks.' : 'Off: nothing is used or saved for all your decks.'} act={act} />
          </section>
        </>)}
      </div>
    </div>
  )
}

function Notes({ notes, empty, act }: { notes: AssistantMemoryNote[]; empty: string; act: (fn: () => Promise<unknown>, done?: string) => Promise<void> }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [text, setText] = useState('')
  if (!notes.length) return <p className="text-slate-500">{empty}</p>
  return (
    <ul className="space-y-1.5">
      {notes.map((n) => (
        <li key={n.id} className="flex items-start gap-2 rounded-lg border border-border px-3 py-2" data-testid="ai-memory-note">
          {editing === n.id ? (
            <form className="flex-1 flex gap-2" onSubmit={(e) => { e.preventDefault(); setEditing(null); void act(() => api.editMemoryNote(n.id, text)) }}>
              <input autoFocus value={text} maxLength={160} onChange={(e) => setText(e.target.value)} aria-label="Edit note" className="flex-1 border border-border rounded px-2 py-1" />
              <button type="submit" aria-label="Save note" className="text-slate-600 hover:text-slate-900"><Check aria-hidden size={16} /></button>
            </form>
          ) : (<>
            <span className="flex-1 text-slate-800">{n.text}</span>
            <button aria-label={`Edit "${n.text}"`} onClick={() => { setEditing(n.id); setText(n.text) }} className="text-slate-400 hover:text-slate-700"><Pencil aria-hidden size={14} /></button>
            <button aria-label={`Delete "${n.text}"`} onClick={() => void act(() => api.deleteMemoryNote(n.id))} className="text-slate-400 hover:text-red-700"><Trash2 aria-hidden size={14} /></button>
          </>)}
        </li>
      ))}
    </ul>
  )
}
