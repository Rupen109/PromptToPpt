import { ChevronDown, ChevronRight, X } from '@prompttoppt/ui/icons'
import { Fragment, useCallback, useEffect, useState, type FormEvent } from 'react'
import { api } from '@/lib/api'
import { int, pct } from '@/lib/format'
import { Badge, EmptyNote, Panel, SectionPage, Stat, Stats, dateTime } from '../ui'
import { useAsync, useFilters } from '../useUsage'

/**
 * Owner section: each day's new accounts and what those people did. Days are the owner's own calendar days; the page reloads by itself
 * every minute, so "Today" is live. Our own and test accounts are left out (the list at the bottom). Server: services/api/src/admin/signups.ts.
 */
interface Day { day: string; accounts: number; madeDeck: number; decks: number; cameBack: number; decksThatDay: number }
interface Daily { tz: string; days: Day[]; total: Omit<Day, 'day'>; leftOut: number }
interface Person { email: string; createdAt: string; country: string | null; source: string | null; emailVerified: boolean; decks: number; cameBack: boolean }
interface Ours { email: string; staff: boolean; listed: boolean; createdAt: string }

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const REFRESH_MS = 60_000
const DAYS = { today: 1, '7d': 7, '30d': 30, '90d': 90 } as const
const FIELD = 'rounded-lg border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary'

/** whole local days: "7 days" = today and the 6 before it, each from midnight */
export function rangeStart(range: string, now = new Date()) {
  const n = DAYS[range as keyof typeof DAYS] ?? 30
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - (n - 1))
  return d
}
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const dayLabel = (ymd: string) => {
  if (ymd === today()) return 'Today'
  const d = new Date(`${ymd}T12:00:00`)
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}
const share = (part: number, whole: number) => (whole ? ` (${pct(part / whole)})` : '')

/** the live clock: bumps every minute so the numbers reload while the page is open */
function useTick() {
  const [tick, setTick] = useState(0)
  useEffect(() => { const t = setInterval(() => setTick((n) => n + 1), REFRESH_MS); return () => clearInterval(t) }, [])
  return tick
}

export default function Signups() {
  const { range } = useFilters()
  const tick = useTick()
  const from = rangeStart(range).toISOString()
  const [oursTick, setOursTick] = useState(0) // the left-out list changed: reload the numbers
  const daily = useAsync(() => api.admin.get<Daily>('/signups/daily', { from, tz: TZ }), `signups-${from}-${tick}-${oursTick}`)
  const [open, setOpen] = useState<string | null>(null)
  const d = daily.data
  const t = d?.total

  return (
    <SectionPage title="Sign-ups" subtitle="New accounts per day and what those people did. Your own and test accounts are left out. Updates every minute." error={daily.error} loading={daily.loading && !d}>
      {t && (
        <Stats>
          <Stat title={range === 'today' ? 'New accounts today' : 'New accounts'} value={int(t.accounts)} />
          <Stat title="Made a presentation" value={int(t.madeDeck)} sub={t.accounts ? `of ${int(t.accounts)} new accounts${share(t.madeDeck, t.accounts)}` : undefined} />
          <Stat title="Presentations they made" value={int(t.decks)} sub={`all presentations made in these days: ${int(t.decksThatDay)}`} />
          <Stat title="Came back another day" value={int(t.cameBack)} sub={t.accounts ? `of ${int(t.accounts)}${share(t.cameBack, t.accounts)}` : undefined} />
        </Stats>
      )}

      <Panel title="Day by day" note={`Click a day to see who signed up. Days follow your time zone (${d?.tz ?? TZ}). "Made a presentation" and "came back" count what those people did up to now.`}>
        {!d?.days.length ? <EmptyNote /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" aria-label="Sign-ups per day">
              <thead>
                <tr className="text-left text-xs text-slate-600 border-b border-border">
                  <th scope="col" className="py-2 pr-4 font-semibold">Day</th>
                  <th scope="col" className="py-2 pr-4 font-semibold text-right">New accounts</th>
                  <th scope="col" className="py-2 pr-4 font-semibold text-right">Made a presentation</th>
                  <th scope="col" className="py-2 pr-4 font-semibold text-right">Presentations they made</th>
                  <th scope="col" className="py-2 pr-4 font-semibold text-right">Came back another day</th>
                  <th scope="col" className="py-2 pr-4 font-semibold text-right">All presentations made that day</th>
                </tr>
              </thead>
              <tbody>
                {d.days.map((r) => {
                  const isOpen = open === r.day
                  return (
                    <Fragment key={r.day}>
                      <tr className={`border-b border-slate-100 ${r.accounts ? '' : 'text-slate-400'}`}>
                        <td className="py-2 pr-4">
                          <button type="button" disabled={!r.accounts} onClick={() => setOpen(isOpen ? null : r.day)} aria-expanded={isOpen} className="inline-flex items-center gap-1 font-medium enabled:hover:underline disabled:cursor-default">
                            {r.accounts ? (isOpen ? <ChevronDown aria-hidden size={14} /> : <ChevronRight aria-hidden size={14} />) : <span className="w-3.5" />}{dayLabel(r.day)}
                          </button>
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums font-semibold">{int(r.accounts)}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{int(r.madeDeck)}{r.accounts ? <span className="text-slate-500">{share(r.madeDeck, r.accounts)}</span> : null}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{int(r.decks)}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{int(r.cameBack)}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{int(r.decksThatDay)}</td>
                      </tr>
                      {isOpen && <tr><td colSpan={6} className="bg-slate-50 px-3 py-2"><People day={r.day} tick={tick} onLeaveOut={() => { setOursTick((n) => n + 1) }} /></td></tr>}
                    </Fragment>
                  )
                })}
              </tbody>
              {t && (
                <tfoot>
                  <tr className="border-t border-border font-semibold">
                    <td className="py-2 pr-4">Total</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{int(t.accounts)}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{int(t.madeDeck)}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{int(t.decks)}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{int(t.cameBack)}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{int(t.decksThatDay)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </Panel>

      <LeftOut key={oursTick} onChange={() => setOursTick((n) => n + 1)} />
    </SectionPage>
  )
}

/** the people behind one day's row */
function People({ day, tick, onLeaveOut }: { day: string; tick: number; onLeaveOut: () => void }) {
  const list = useAsync(() => api.admin.get<{ items: Person[] }>('/signups/people', { day, tz: TZ }), `signups-people-${day}-${tick}`)
  if (list.error) return <p role="alert" className="text-sm text-red-700">{list.error}</p>
  if (!list.data) return <p role="status" className="text-sm text-slate-600">Loading…</p>
  if (!list.data.items.length) return <p className="text-sm text-slate-600">Nobody (left out accounts are not shown).</p>
  return (
    <ul className="divide-y divide-slate-200" aria-label={`People who signed up on ${dayLabel(day)}`}>
      {list.data.items.map((p) => (
        <li key={p.email} className="py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <strong className="break-all font-medium">{p.email}</strong>
          <span className="text-slate-500">{new Date(p.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
          {p.country && <span className="text-slate-500">{p.country}</span>}
          {p.decks ? <Badge tone="green">{p.decks} presentation{p.decks === 1 ? '' : 's'}</Badge> : <Badge>no presentation yet</Badge>}
          {p.cameBack && <Badge tone="blue">came back</Badge>}
          {!p.emailVerified && <Badge tone="amber">e-mail not confirmed</Badge>}
          {p.source && <span className="text-xs text-slate-500">from {p.source}</span>}
          <LeaveOutButton email={p.email} onDone={onLeaveOut} />
        </li>
      ))}
    </ul>
  )
}

function LeaveOutButton({ email, onDone }: { email: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <button type="button" disabled={busy} className="ml-auto text-xs text-slate-600 underline hover:text-slate-900 disabled:opacity-50"
      onClick={async () => {
        if (!confirm(`Leave ${email} out of the counts? Use this for your own and test accounts.`)) return
        setBusy(true)
        try { await api.admin.send('POST', '/signups/internal', { email, internal: true }); onDone() } finally { setBusy(false) }
      }}>Leave out (ours / test)</button>
  )
}

/** the accounts left out of every number above: the owner's list (editable) and staff accounts (always left out) */
function LeftOut({ onChange }: { onChange: () => void }) {
  const [items, setItems] = useState<Ours[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => { api.admin.get<{ items: Ours[] }>('/signups/internal').then((d) => setItems(d.items)).catch((e: Error) => setError(e.message)) }, [])
  useEffect(() => { load() }, [load])
  async function set(address: string, internal: boolean) {
    setError(null); setBusy(true)
    try { await api.admin.send('POST', '/signups/internal', { email: address, internal }); setEmail(''); onChange() } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }
  const add = (e: FormEvent) => { e.preventDefault(); if (email.trim()) void set(email.trim(), true) }
  return (
    <Panel title={`Left out of these counts${items ? ` (${items.length})` : ''}`} note="Your own and test accounts, so the numbers show real customers only. Owner and support accounts are always left out.">
      <form onSubmit={add} className="flex flex-wrap gap-2 mb-3" aria-label="Leave an account out">
        <label className="sr-only" htmlFor="leave-out-email">E-mail address</label>
        <input id="leave-out-email" type="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={`${FIELD} w-72 max-w-full`} />
        <button type="submit" disabled={busy || !email.trim()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Leave out</button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700 mb-2">{error}</p>}
      {items && !items.length && <p className="text-sm text-slate-600">None yet.</p>}
      <ul className="flex flex-wrap gap-2" aria-label="Accounts left out">
        {(items ?? []).map((o) => (
          <li key={o.email} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white pl-3 pr-1.5 py-1 text-sm" title={`Account made ${dateTime(o.createdAt)}`}>
            <span className="break-all">{o.email}</span>
            {o.staff ? <Badge>owner / support</Badge> : (
              <button type="button" disabled={busy} onClick={() => void set(o.email, false)} aria-label={`Count ${o.email} again`} className="grid place-items-center size-5 rounded-full hover:bg-slate-100 text-slate-500"><X aria-hidden size={12} /></button>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  )
}
