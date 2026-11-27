import { Gift, Undo2 } from '@prompttoppt/ui/icons'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api } from '@/lib/api'
import { SectionPage, dateTime } from '../ui'

type Status = 'pending' | 'active' | 'ended' | 'revoked' | 'replaced'
interface Row { id: string; email: string; planId: string; months: number; note: string | null; status: Status; startsAt: string | null; endsAt: string | null; createdAt: string; grantedBy: string | null }
const PLANS = [['pro', 'Pro'], ['gold', 'Gold'], ['premium', 'Premium']] as const
const MONTHS = [1, 3, 6, 12] as const
const BADGE: Record<Status, [string, string]> = {
  pending: ['Waiting for sign-up', 'bg-amber-100 text-amber-900'],
  active: ['Active', 'bg-green-100 text-green-800'],
  ended: ['Ended', 'bg-slate-100 text-slate-700'],
  revoked: ['Revoked', 'bg-slate-100 text-slate-700'],
  replaced: ['Replaced by a paid plan', 'bg-indigo-100 text-indigo-800'],
}
const FIELD = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary'

/**
 * Owner section: give a paid plan without a payment. Enter an e-mail, a plan and how many months; the person is e-mailed and has the plan at once
 * (or as soon as that address signs up — it may sign up even while the site is invite-only). Credits renew every month; it ends by itself.
 * A grant never replaces someone's running paid plan. Server: services/api/src/billing/grants.ts.
 */
export default function Grants() {
  const [items, setItems] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [planId, setPlanId] = useState<(typeof PLANS)[number][0]>('pro')
  const [months, setMonths] = useState<(typeof MONTHS)[number]>(1)
  const [note, setNote] = useState('')
  const load = useCallback(() => { api.admin.get<{ items: Row[] }>('/grants').then((d) => setItems(d.items)).catch((e: Error) => setError(e.message)) }, [])
  useEffect(() => { load() }, [load])

  async function give(e: FormEvent) {
    e.preventDefault()
    setError(null); setDone(null); setBusy(true)
    try {
      const r = await api.admin.send<{ status: 'active' | 'pending'; endsAt: string | null }>('POST', '/grants', { email: email.trim(), planId, months, ...(note.trim() ? { note: note.trim() } : {}) })
      const name = PLANS.find(([id]) => id === planId)?.[1]
      setDone(r.status === 'active'
        ? `${email.trim()} now has ${name} until ${r.endsAt ? dateTime(r.endsAt) : '—'}. They have been e-mailed.`
        : `${email.trim()} has no account yet: they have been e-mailed, and ${name} starts the moment they sign up with that address.`)
      setEmail(''); setNote('')
      load()
    } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }
  async function revoke(r: Row) {
    if (!confirm(`Revoke ${r.planId} for ${r.email}? ${r.status === 'active' ? 'They move to the free plan right away.' : 'The waiting grant is cancelled.'}`)) return
    setError(null); setDone(null)
    try { await api.admin.send('POST', `/grants/${r.id}/revoke`); load() } catch (err) { setError((err as Error).message) }
  }

  return (
    <SectionPage title="Granted plans" subtitle="Give someone a paid plan without a payment. They are e-mailed and have it at once, or as soon as they sign up with that address. Credits renew every month and it ends by itself." noRange error={error} loading={items === null}>
      <form onSubmit={(e) => void give(e)} className="bg-white border border-border rounded-xl p-4 grid gap-3 sm:grid-cols-[2fr_1fr_1fr] items-end" aria-label="Grant a plan">
        <label className="block text-sm font-medium sm:col-span-3 sm:max-w-md">E-mail address<input type="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} className={`${FIELD} mt-1`} placeholder="name@example.com" /></label>
        <label className="block text-sm font-medium">Plan
          <select value={planId} onChange={(e) => setPlanId(e.target.value as typeof planId)} className={`${FIELD} mt-1`}>{PLANS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        </label>
        <label className="block text-sm font-medium">For
          <select value={months} onChange={(e) => setMonths(Number(e.target.value) as typeof months)} className={`${FIELD} mt-1`}>{MONTHS.map((m) => <option key={m} value={m}>{m} month{m === 1 ? '' : 's'}</option>)}</select>
        </label>
        <label className="block text-sm font-medium">Note (only you see it)<input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className={`${FIELD} mt-1`} placeholder="e.g. partner, reviewer" /></label>
        <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy || !email.trim()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Gift aria-hidden size={16} />{busy ? 'Granting…' : 'Grant plan and e-mail them'}</button>
          <span className="text-xs text-slate-500">Someone already paying for a plan cannot be given a grant over it.</span>
        </div>
        {done && <p role="status" className="sm:col-span-3 rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-900">{done}</p>}
      </form>

      <h2 className="mt-8 mb-3 font-heading font-bold text-lg">All grants</h2>
      {items && items.length === 0 && <p className="py-8 text-center text-sm text-slate-600">No plans granted yet.</p>}
      <ul className="space-y-2" aria-label="All grants">
        {(items ?? []).map((r) => {
          const [label, tone] = BADGE[r.status]
          return (
            <li key={r.id} className="bg-white border border-border rounded-xl p-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <strong className="break-all">{r.email}</strong>
              <span className="capitalize">{r.planId} · {r.months} month{r.months === 1 ? '' : 's'}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>
              {r.endsAt && <span className="text-slate-600">{r.status === 'active' ? 'until' : 'ended'} {dateTime(r.endsAt)}</span>}
              {r.note && <span className="text-slate-500">“{r.note}”</span>}
              <span className="text-xs text-slate-400">granted {dateTime(r.createdAt)}{r.grantedBy ? ` by ${r.grantedBy}` : ''}</span>
              {(r.status === 'active' || r.status === 'pending') && (
                <button onClick={() => void revoke(r)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"><Undo2 aria-hidden size={14} />Revoke</button>
              )}
            </li>
          )
        })}
      </ul>
    </SectionPage>
  )
}
