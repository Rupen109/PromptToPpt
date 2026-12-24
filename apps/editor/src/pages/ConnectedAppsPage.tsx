import { useCallback, useEffect, useState } from 'react'
import { APP_MAY, ApiError, vouchedBy, type ConnectedApp } from '@prompttoppt/api-client'
import { Blocks, Check } from '@prompttoppt/ui/icons'
import { Sidebar } from '@/components/Sidebar'
import { api } from '@/lib/api'
import { WEB_URL } from '@/lib/env'
import { useFlag } from '@/lib/flags'

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

/** The apps (Claude, ChatGPT) this person let into their account: what each may do, when it was last used, and the way to end it. */
export function ConnectedAppsPage() {
  const [apps, setApps] = useState<ConnectedApp[] | 'loading' | 'problem'>('loading')
  const on = useFlag('mcp_connector')
  const [ending, setEnding] = useState<string | null>(null)
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)
  const load = useCallback(() => api.connectedApps().then(setApps, () => setApps('problem')), [])
  useEffect(() => { void load() }, [load])

  async function disconnect(app: ConnectedApp) {
    if (!window.confirm(`Disconnect ${app.name}? It can no longer see or change your presentations. What it already made stays in your account.`)) return
    setEnding(app.clientId)
    setSaid(null)
    try {
      await api.disconnectApp(app.clientId)
      setSaid({ ok: true, text: `${app.name} is disconnected.` })
    } catch (e) {
      // (already ended in another tab: that is what was asked for)
      setSaid(e instanceof ApiError && e.status === 404 ? { ok: true, text: `${app.name} is disconnected.` } : { ok: false, text: `${app.name} is still connected. Please try again.` })
    }
    await load()
    setEnding(null)
  }

  return (
    <div className="flex min-h-screen pt-14 lg:pt-0 bg-[#f6f7fb]">
      <Sidebar />
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-[820px]">
        <h1 className="font-heading font-bold text-2xl sm:text-3xl mb-1">Connected apps</h1>
        <p className="text-slate-600 mb-6">Apps you allowed to use your SlidesDone account. You can disconnect one at any time, and it stops working at once.{on && <> <a href={`${WEB_URL}/claude`} className="font-semibold text-primary underline">How to use SlidesDone in Claude</a></>}</p>
        <div role="status">{said?.ok && <p className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{said.text}</p>}</div>
        <div role="alert">{said && !said.ok && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{said.text}</p>}</div>
        {apps === 'loading' ? <p className="py-16 text-center text-slate-500">Loading…</p>
          : apps === 'problem' ? <div className="py-16 text-center text-slate-600"><p>Your connected apps could not be loaded.</p><button type="button" onClick={() => { setApps('loading'); void load() }} className="mt-3 min-h-11 px-4 font-semibold text-primary hover:underline">Try again</button></div>
          : apps.length === 0 ? <div className="rounded-xl border border-border bg-white px-6 py-14 text-center"><Blocks aria-hidden size={32} className="mx-auto mb-3 text-slate-400" /><p className="font-semibold">No connected apps</p><p className="mt-1 text-sm text-slate-600">When you connect SlidesDone in an app such as Claude, it appears here.</p></div>
          : (
            <ul className="space-y-4">
              {apps.map((a) => {
                const from = vouchedBy(a.clientId)
                return (
                  <li key={a.clientId} className="min-w-0 rounded-xl border border-border bg-white p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <h2 className="font-heading font-bold text-lg [overflow-wrap:anywhere]">{a.name}</h2>
                        <p className="text-sm text-slate-600 [overflow-wrap:anywhere]">{from ? `From ${from} · ` : ''}Connected {day(a.connectedAt)}{a.lastUsedAt ? ` · Last used ${day(a.lastUsedAt)}` : ''}</p>
                      </div>
                      <button type="button" disabled={ending !== null} onClick={() => void disconnect(a)} aria-label={`Disconnect ${a.name}`} className="min-h-11 shrink-0 rounded-lg border border-border px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 sm:min-h-10">{ending === a.clientId ? 'Disconnecting…' : 'Disconnect'}</button>
                    </div>
                    <ul className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                      {a.scopes.filter((s) => s !== 'offline_access').map((s) => <li key={s} className="flex gap-2"><Check aria-hidden size={18} className="mt-0.5 shrink-0 text-green-700" /><span>{APP_MAY[s] ?? s}</span></li>)}
                    </ul>
                  </li>
                )
              })}
            </ul>
          )}
      </main>
    </div>
  )
}
