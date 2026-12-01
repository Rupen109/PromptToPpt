import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { int } from '@/lib/format'
import { cost as usd } from '../currency'
import { Badge, ErrorBox, SectionPage, dateTime } from '../ui'

type SourceId = 'gemini_free' | 'gemini_paid' | 'openrouter'
interface Source {
  id: SourceId; label: string; detail: string; position: number; enabled: boolean; configured: boolean; active: boolean; keyCount?: number; pausedForMs: number
  last24h: { calls: number; failed: number; costUsd: number; lastSuccessAt: string | null; lastErrorCode: string | null; lastErrorAt: string | null }
  updatedBy: string | null; updatedAt: string | null
}
interface View { switchable: boolean; provider: string; environment: string; live: boolean; answeringFirst: SourceId | null; sources: Source[] }
interface Draft { order: SourceId[]; enabled: Record<SourceId, boolean> }

const draftOf = (v: View): Draft => ({ order: v.sources.map((s) => s.id), enabled: Object.fromEntries(v.sources.map((s) => [s.id, s.enabled])) as Record<SourceId, boolean> })
const same = (a: Draft, b: Draft) => a.order.join() === b.order.join() && (Object.keys(a.enabled) as SourceId[]).every((k) => a.enabled[k] === b.enabled[k])

/**
 * Which door Gemini is reached through and in what order: free keys, the paid AI Studio key, OpenRouter. The first one that is on (and has a key on the server) answers;
 * when it refuses or is busy the same call goes to the next. This page only ever sees booleans and counts: the keys stay in the server's secrets.
 */
export default function AiSources() {
  const [view, setView] = useState<View | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const load = () => api.admin.get<View>('/ai-sources').then((v) => { setView(v); setDraft(draftOf(v)) }).catch((e: Error) => setError(e.message))
  useEffect(() => { void load() }, [])
  // usage and the safety breaker change by themselves: refresh every half minute (never while there are unsaved edits)
  useEffect(() => {
    const t = setInterval(() => { if (view && draft && same(draft, draftOf(view))) void load() }, 30_000)
    return () => clearInterval(t)
  })

  const dirty = !!view && !!draft && !same(draft, draftOf(view))
  const byId = new Map(view?.sources.map((s) => [s.id, s]))
  const move = (i: number, d: -1 | 1) => setDraft((x) => { if (!x) return x; const o = [...x.order]; const j = i + d; if (j < 0 || j >= o.length) return x; [o[i], o[j]] = [o[j]!, o[i]!]; return { ...x, order: o } })
  const toggle = (id: SourceId) => setDraft((x) => (x ? { ...x, enabled: { ...x.enabled, [id]: !x.enabled[id] } } : x))

  async function save() {
    if (!view || !draft) return
    const turningFreeOn = draft.enabled.gemini_free && !view.sources.find((s) => s.id === 'gemini_free')?.enabled
    if (turningFreeOn && view.live && !confirm('Switch the FREE keys on for the live site?\n\nGoogle may use what customers send through free keys to improve its products, and free keys have small daily limits.\n\nOnly continue if you are happy with that.')) return
    setBusy(true); setError(null); setSaved(false)
    try {
      const v = await api.admin.send<View>('PUT', '/ai-sources', { ...draft, ...(turningFreeOn && view.live ? { acknowledgeFreeTier: true } : {}) })
      setView(v); setDraft(draftOf(v)); setSaved(true)
    } catch (e) { setError((e as Error).message || 'Could not save') } finally { setBusy(false) }
  }

  const freeLive = !!view?.live && !!view.sources.find((s) => s.id === 'gemini_free')?.active
  const noneOn = !!draft && !!view && !view.sources.some((s) => draft.enabled[s.id] && s.configured)

  return (
    <SectionPage title="AI sources" subtitle="Choose where the AI is reached from and in what order. The first source that is on answers; if it refuses or is busy, the same request moves on to the next. Changes apply within seconds and are written to the audit log." noRange error={error && !view ? error : null} loading={!view && !error}>
      {view && draft && (
        <>
          {!view.switchable && <p role="note" className="mb-5 rounded-lg border border-amber-400 bg-amber-50 text-amber-900 px-4 py-3 text-sm">This server runs <code>AI_PROVIDER={view.provider}</code> (a test or load-test setup), so there is nothing to switch here. The order below is what a normal server would use.</p>}
          {freeLive && <div role="alert" className="mb-5 rounded-lg border border-amber-400 bg-amber-50 text-amber-900 px-4 py-3 text-sm font-semibold">Free keys are ON for the live site. Google may use what customers send through them to improve its products, and their daily limits are small.</div>}
          {noneOn && <div role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 text-red-800 px-4 py-3 text-sm font-semibold">No source with a key is switched on: every AI request would fail. Switch one on before saving.</div>}
          {error && <ErrorBox message={error} />}

          <ol className="grid gap-4" aria-label="AI sources in the order they are tried">
            {draft.order.map((id, i) => {
              const s = byId.get(id)!
              const on = draft.enabled[id] && s.configured
              const first = draft.order.findIndex((x) => draft.enabled[x] && byId.get(x)!.configured) === i && on
              return (
                <li key={id} className={`bg-white border rounded-xl p-5 ${first ? 'border-blue-500 ring-1 ring-blue-200' : 'border-border'}`}>
                  <div className="flex items-start gap-4 flex-wrap">
                    <div className="flex flex-col items-center gap-1">
                      <button type="button" aria-label={`Move ${s.label} up`} disabled={busy || i === 0} onClick={() => move(i, -1)} className="h-8 w-8 rounded-lg border border-border bg-white disabled:opacity-30">↑</button>
                      <span className="text-sm font-bold tabular-nums" aria-hidden>{i + 1}</span>
                      <button type="button" aria-label={`Move ${s.label} down`} disabled={busy || i === draft.order.length - 1} onClick={() => move(i, 1)} className="h-8 w-8 rounded-lg border border-border bg-white disabled:opacity-30">↓</button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-semibold flex items-center gap-2 flex-wrap">
                        {s.label}
                        {first && <Badge tone="blue">Answers first</Badge>}
                        {on && !first && <Badge tone="green">Backup</Badge>}
                        {!draft.enabled[id] && <Badge>Off</Badge>}
                        {s.configured ? <Badge tone="green">{s.keyCount !== undefined ? `${s.keyCount} key${s.keyCount === 1 ? '' : 's'} on the server` : 'Key on the server'}</Badge> : <Badge tone="amber">No key on the server</Badge>}
                        {s.pausedForMs > 0 && <Badge tone="red">Paused by the safety breaker ({Math.ceil(s.pausedForMs / 1000)} s)</Badge>}
                      </h2>
                      <p className="text-sm text-slate-600 mt-1 max-w-[680px]">{s.detail}</p>
                      {!s.configured && <p className="text-xs text-slate-600 mt-1">To use it, add its key to the server's secrets (never here). It is then listed as available.</p>}
                    </div>
                    <button type="button" role="switch" aria-checked={draft.enabled[id]} aria-label={`${s.label} on`} disabled={busy || (!s.configured && !draft.enabled[id])} onClick={() => toggle(id)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40 ${draft.enabled[id] ? 'bg-blue-600' : 'bg-slate-300'}`}>
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${draft.enabled[id] ? 'left-[22px]' : 'left-0.5'}`} />
                    </button>
                  </div>
                  <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-4 mt-4 pt-4 border-t border-border">
                    <div><dt className="text-xs font-semibold text-slate-600">Calls, last 24 hours</dt><dd className="tabular-nums">{int(s.last24h.calls)}{s.last24h.failed > 0 && <span className="text-red-700"> · {int(s.last24h.failed)} failed</span>}</dd></div>
                    <div><dt className="text-xs font-semibold text-slate-600">Cost, last 24 hours</dt><dd className="tabular-nums">{usd(s.last24h.costUsd)}</dd></div>
                    <div><dt className="text-xs font-semibold text-slate-600">Last success</dt><dd>{s.last24h.lastSuccessAt ? dateTime(s.last24h.lastSuccessAt) : 'None yet'}</dd></div>
                    <div><dt className="text-xs font-semibold text-slate-600">Last error</dt><dd>{s.last24h.lastErrorCode ? <><code>{s.last24h.lastErrorCode}</code>{s.last24h.lastErrorAt && <> · {dateTime(s.last24h.lastErrorAt)}</>}</> : 'None'}</dd></div>
                  </dl>
                  {s.updatedAt && <p className="text-xs text-slate-600 mt-3">Last changed by {s.updatedBy ?? 'unknown'} at {dateTime(s.updatedAt)}</p>}
                </li>
              )
            })}
          </ol>

          <div className="sticky bottom-0 mt-5 -mx-1 px-1 py-3 bg-[#f7f7f8]/95 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-slate-600" role="status">{saved && !dirty ? 'Saved. New requests follow this order now.' : dirty ? 'You have changes that are not saved yet.' : 'Nothing changed.'}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setDraft(draftOf(view)); setSaved(false); setError(null) }} disabled={busy || !dirty} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white hover:bg-slate-50 disabled:opacity-40">Undo changes</button>
              <button type="button" onClick={() => void save()} disabled={busy || !dirty || noneOn || !view.switchable} className="px-3 py-1.5 text-sm rounded-lg bg-foreground text-white disabled:opacity-40">{busy ? 'Saving…' : 'Save order'}</button>
            </div>
          </div>
        </>
      )}
    </SectionPage>
  )
}
