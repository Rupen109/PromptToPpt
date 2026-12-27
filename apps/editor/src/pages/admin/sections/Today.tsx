import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { api } from '@/lib/api'
import { int, pct } from '@/lib/format'
import { useAttention } from '../attention'
import { cost as usd, useDisplay } from '../currency'
import { split } from '../revenue'
import { EmptyNote, Panel, SectionPage, TimeBars, money, useSection } from '../ui'
import { useAsync, useFilters } from '../useUsage'

/**
 * Home: the few numbers the owner checks every day, each linking to the page with the detail. "Needs your attention" is the state right now;
 * the rest follow the date range. Everything is read from the same endpoints as the detail pages, so the two never disagree.
 */
interface Sales { currencies: { currency: string; grossMinor: number; refundsMinor: number; netMinor: number; paymentCount: number; failedCount: number }[] }
interface Subs { users: { total: number; paid: number; free: number }; conversion: { signups: number; converted: number; rate: number | null } }
interface Margin { aiCostUsd: number; netRevenueUsd: number; grossMarginPct: number | null }
interface Health { health: { status: 'ok' | 'degraded' | 'down'; reasons: string[] }; calls: number }
interface Decks { created: number; creators: number }
interface Sources { answeringFirst: string | null; sources: { id: string; label: string }[] }
interface Point { t: string; aiCostUsd: number; revenueUsd: number }
interface SignupDay { total: { accounts: number; madeDeck: number; decks: number; cameBack: number; decksThatDay: number } }
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

type Tone = 'good' | 'warn' | 'bad' | undefined
const TONE = { good: 'border-green-200 bg-green-50', warn: 'border-amber-300 bg-amber-50', bad: 'border-red-300 bg-red-50' } as const
const VALUE_TONE = { good: 'text-green-800', warn: 'text-amber-900', bad: 'text-red-700' } as const

function Card({ to, title, value, sub, tone }: { to: string; title: string; value: ReactNode; sub?: ReactNode; tone?: Tone }) {
  return (
    <Link to={to} className={`block rounded-xl border p-4 hover:shadow-sm hover:border-slate-400 transition ${tone ? TONE[tone] : 'border-border bg-white'}`}>
      <div className="text-xs font-semibold text-slate-600">{title}</div>
      <div className={`text-2xl font-bold mt-1 tabular-nums ${tone ? VALUE_TONE[tone] : ''}`}>{value}</div>
      {sub && <div className="text-xs text-slate-600 mt-0.5">{sub}</div>}
    </Link>
  )
}
const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-6" aria-label={title}>
    <h2 className="text-[11px] font-bold tracking-wide text-slate-500 uppercase mb-2">{title}</h2>
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">{children}</div>
  </section>
)
const dash = '—'
const VERDICT = { ok: ['OK', 'good'], degraded: ['Degraded', 'warn'], down: ['Down', 'bad'] } as const

export default function Today() {
  const { filters } = useFilters()
  const { support, reviews } = useAttention()
  const sales = useSection<Sales>('/sales/summary')
  const subs = useSection<Subs>('/subscriptions/summary')
  const margin = useSection<Margin>('/margin/summary')
  const health = useSection<Health>('/performance/overview')
  const decks = useSection<Decks>('/presentations/summary')
  const series = useSection<Point[]>('/margin/timeseries')
  const sources = useAsync(() => api.admin.get<Sources>('/ai-sources'), 'today-sources')
  const usage = useAsync(() => api.admin.summary(filters), `today-usage${JSON.stringify(filters)}`)
  // today's sign-ups follow the calendar day, not the range buttons (real customers only, like the Sign-ups page)
  const midnight = new Date(new Date().setHours(0, 0, 0, 0)).toISOString()
  const signups = useAsync(() => api.admin.get<SignupDay>('/signups/daily', { from: midnight, tz: TZ }), `today-signups-${midnight}`)

  const cur = sales.data?.currencies.filter((c) => c.paymentCount > 0 || c.refundsMinor > 0) ?? []
  // the total of rupees and dollars together, in the display currency (the INR / USD switch), with the India / outside-India split
  const { currency: shown, rate } = useDisplay()
  const total = split(cur.map((c) => ({ currency: c.currency, minor: c.netMinor })), shown, rate)
  const failed = sales.data?.currencies.reduce((a, c) => a + c.failedCount, 0) ?? null
  const h = health.data
  const verdict = h ? VERDICT[h.health.status] : null
  const answering = sources.data?.sources.find((s) => s.id === sources.data?.answeringFirst)?.label
  const m = margin.data
  const error = sales.error ?? subs.error ?? margin.error

  return (
    <SectionPage title="Home" subtitle="What needs you now, and how the business is doing. Click any card for the detail." error={error}>
      <Group title="Needs your attention">
        <Card to="/admin/support" title="New support messages" value={support ?? dash} sub={support ? 'waiting for a reply' : 'all answered'} tone={support ? 'warn' : support === 0 ? 'good' : undefined} />
        <Card to="/admin/reviews" title="Reviews to approve" value={reviews ?? dash} sub={reviews ? 'not on the website until approved' : 'nothing waiting'} tone={reviews ? 'warn' : reviews === 0 ? 'good' : undefined} />
        <Card to="/admin/sales" title="Failed payments" value={failed === null ? dash : int(failed)} sub="in this range" tone={failed ? 'bad' : failed === 0 ? 'good' : undefined} />
        <Card to="/admin/health" title="AI health" value={verdict ? verdict[0] : dash} sub={h && h.health.reasons.length ? h.health.reasons[0] : answering ? `answering: ${answering}` : undefined} tone={verdict?.[1]} />
      </Group>

      <Group title="Today">
        <Card to="/admin/signups?range=today" title="New accounts today" value={signups.data ? int(signups.data.total.accounts) : dash} sub="real customers (yours and test accounts left out)" />
        <Card to="/admin/signups?range=today" title="Of them made a presentation" value={signups.data ? int(signups.data.total.madeDeck) : dash} sub={signups.data?.total.accounts ? `of ${int(signups.data.total.accounts)} (${pct(signups.data.total.madeDeck / signups.data.total.accounts)})` : undefined} />
        <Card to="/admin/signups?range=today" title="Presentations made today" value={signups.data ? int(signups.data.total.decksThatDay) : dash} sub="by all customers, new and old" />
      </Group>

      <Group title="Business">
        <Card to="/admin/sales" title="Total revenue (after refunds)" value={sales.data ? money(Math.round(total.total), shown) : dash}
          sub={cur.length ? `India ${money(Math.round(total.india), shown)} · outside India ${money(Math.round(total.outside), shown)} · ${int(cur.reduce((a, c) => a + c.paymentCount, 0))} payments` : 'no payments in this range'} />
        <Card to="/admin/subscriptions" title="New sign-ups" value={subs.data ? int(subs.data.conversion.signups) : dash} sub={subs.data?.conversion.rate != null ? `${pct(subs.data.conversion.rate)} went on to pay` : undefined} />
        <Card to="/admin/subscriptions" title="Paying customers" value={subs.data ? int(subs.data.users.paid) : dash} sub={subs.data ? `of ${int(subs.data.users.total)} people · ${int(subs.data.users.free)} free` : undefined} />
        <Card to="/admin/margin" title="AI cost" value={m ? usd(m.aiCostUsd) : dash} sub={m?.grossMarginPct != null ? `margin ${pct(m.grossMarginPct)} of revenue` : 'no revenue to compare yet'} tone={m?.grossMarginPct != null && m.grossMarginPct < 0.5 ? 'bad' : undefined} />
      </Group>

      <Group title="Usage">
        <Card to="/admin/presentations" title="Decks created" value={decks.data ? int(decks.data.created) : dash} sub={decks.data ? `by ${int(decks.data.creators)} people` : undefined} />
        <Card to="/admin/ai-usage" title="People using AI" value={usage.data ? int(usage.data.activeUsers) : dash} sub={usage.data ? `${int(usage.data.calls)} AI calls` : undefined} />
      </Group>

      <Panel title="Revenue and AI cost per day">
        {series.loading && !series.data ? <p role="status" className="py-8 text-center text-sm text-slate-600">Loading…</p> : !series.data?.length ? <EmptyNote /> : (
          <div className="grid gap-4 md:grid-cols-2">
            <div><h3 className="text-sm font-semibold mb-1">Revenue</h3><TimeBars label="Revenue per day" points={series.data.map((p) => ({ t: p.t, v: p.revenueUsd }))} format={usd} color="#15803D" /></div>
            <div><h3 className="text-sm font-semibold mb-1">AI cost</h3><TimeBars label="AI cost per day" points={series.data.map((p) => ({ t: p.t, v: p.aiCostUsd }))} format={usd} color="#B91C1C" /></div>
          </div>
        )}
      </Panel>
    </SectionPage>
  )
}
