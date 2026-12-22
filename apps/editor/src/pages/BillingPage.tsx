import { ArrowLeft } from '@prompttoppt/ui/icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { formatMoney, upgradeCarryLines, type BillingOverview, type Entitlements, type TopUpOffer } from '@prompttoppt/api-client'
import { paidPlanIdSchema } from '@prompttoppt/validation'
import { Sidebar } from '@/components/Sidebar'
import { api } from '@/lib/api'
import { buyCredits, checkoutErrorMessage, setSimulatorMode, subscribe, testModeHint, type PaymentStage } from '@/lib/checkout'
import { useEntitlements } from '@/lib/entitlements'
import { WEB_URL } from '@/lib/env'
import { SlideLoader } from '../components/SlideLoader'
import { ONCE_PROVIDER } from '@prompttoppt/validation'

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

function Bar({ label, value, max, tone = 'bg-primary' }: { label: string; value: number; max: number; tone?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  return <div className="h-2 rounded-full bg-slate-200 overflow-hidden" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max}><div className={`h-full ${tone}`} style={{ width: `${pct}%` }} /></div>
}

function Limit({ label, used, max }: { label: string; used?: number; max: number | null }) {
  return (
    <div className="rounded-xl border border-border p-4">
      <div className="text-sm text-slate-600">{label}</div>
      <div className="font-heading font-bold text-xl mt-0.5">{used === undefined ? (max === null ? 'Unlimited' : max.toLocaleString()) : <>{used.toLocaleString()} <span className="text-sm font-medium text-slate-600">/ {max === null ? 'unlimited' : max.toLocaleString()}</span></>}</div>
      {used !== undefined && max !== null && <div className="mt-2"><Bar label={label} value={used} max={max} tone={used >= max ? 'bg-red-500' : 'bg-primary'} /></div>}
    </div>
  )
}

/**
 * Plan, renewal, payment history and cancel. Also the landing target of the website's pricing buttons
 * (`/billing?plan=pro&interval=year`): after login it opens checkout straight away.
 */
export function BillingPage() {
  const { ent, refresh, upgrade, apply, setPayment } = useEntitlements()
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState<BillingOverview | null>(null)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [testHint, setTestHint] = useState(false)
  /** buying credits: this plan's own credits again, at this plan's own price */
  const [topUp, setTopUp] = useState<TopUpOffer | null>(null)

  const load = useCallback(async () => {
    await api.billing().then(setData).catch(() => setMsg({ kind: 'err', text: 'Could not load billing details.' }))
    await api.topUpOffer().then(setTopUp).catch(() => setTopUp(null))
  }, [])
  useEffect(() => {
    void api.billing().then((b) => { setSimulatorMode(!!b.simulator); setData(b); setTestHint(b.testMode) }).catch(() => setMsg({ kind: 'err', text: 'Could not load billing details.' }))
    void api.topUpOffer().then(setTopUp).catch(() => setTopUp(null))
  }, [])

  const run = useCallback(async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
      await Promise.all([refresh(), load()])
      setMsg({ kind: 'ok', text: ok })
    } catch (e) {
      const text = checkoutErrorMessage(e)
      if (text) setMsg({ kind: 'err', text })
    } finally {
      setBusy(false)
    }
  }, [refresh, load])

  /**
   * ONE way to pay, for a plan and for credits: the calm loader while the secure window opens, nothing of ours over Razorpay's window, the loader again once the person has paid
   * (until the NEW plan and credits are on screen: the verified entitlements go on screen at once, then the plan card is reloaded), then the confirmation.
   */
  const pay = useCallback(async (what: string, lines: string[], go: (onStage: (s: PaymentStage) => void) => Promise<Entitlements>, ok: string) => {
    setBusy(true)
    setMsg(null)
    setPayment({ stage: 'opening', what, lines })
    try {
      const e = await go((st) => setPayment(st === 'paying' ? null : { stage: 'confirming', what, lines: [] }))
      apply(e)
      await Promise.all([refresh(), load()])
      setMsg({ kind: 'ok', text: ok })
    } catch (e) {
      const text = checkoutErrorMessage(e)
      if (text) setMsg({ kind: 'err', text })
    } finally {
      setPayment(null)
      setBusy(false)
    }
  }, [apply, refresh, load, setPayment])

  /** Buy this plan's credits again, now. The plan, the price and the credits are all the server's; this only opens the window. */
  const addCredits = useCallback(
    () => pay('Your credits', [], (onStage) => buyCredits((c) => setTestHint(c.testMode), onStage), 'Payment successful — your credits have been added.'),
    [pay],
  )

  // Deep link from the pricing page ("Get Gold" there): straight to the payment window, whoever is clicking. Someone who already has a paid plan is told what an upgrade carries over WHILE
  // the window opens (a line on the loader and in the window itself), never asked to pick the plan a second time. The server refuses a lower plan or the same plan again, and that is said.
  const started = useRef(false)
  useEffect(() => {
    const plan = paidPlanIdSchema.safeParse(params.get('plan'))
    const interval = params.get('interval')
    if (started.current || !plan.success || (interval !== 'month' && interval !== 'year')) return
    started.current = true
    setParams({}, { replace: true })
    const name = plan.data.charAt(0).toUpperCase() + plan.data.slice(1)
    const what = `${name}, ${interval === 'month' ? 'monthly' : 'yearly'}`
    setPayment({ stage: 'opening', what, lines: [] })
    void (async () => {
      let lines: string[] = []
      try {
        const b = await api.billing()
        if (b.subscription) {
          const prev = await api.changePreview(plan.data, interval)
          const from = b.subscription.planId.charAt(0).toUpperCase() + b.subscription.planId.slice(1)
          lines = upgradeCarryLines(prev, from, name)
        }
      } catch { /* no preview: the window still opens, and the server decides what is allowed */ }
      const note = lines.length ? 'your unused credits carry over' : undefined
      await pay(what, lines, (onStage) => subscribe(plan.data, interval, (c) => setTestHint(c.testMode), onStage, note), 'Payment successful — your plan is active.')
    })()
  }, [params, setParams, pay, setPayment])

  const sub = data?.subscription
  const credits = ent?.credits
  const used = credits ? Math.max(0, credits.monthlyAllowance - (credits.balance - credits.bought)) : 0
  return (
    <div className="flex min-h-screen pt-14 lg:pt-0 bg-[#f6f7fb]">
      <Sidebar />
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-4xl">
        <h1 className="font-heading font-bold text-3xl mb-6">Plan &amp; credits</h1>
        {testHint && <p className="mb-4 rounded-lg px-4 py-3 text-sm bg-amber-50 border border-amber-200 text-amber-900">{testModeHint()}</p>}
        {msg && <p role={msg.kind === 'err' ? 'alert' : 'status'} className={`mb-4 rounded-lg px-4 py-3 text-sm ${msg.kind === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

        <section className="bg-white border border-border rounded-xl p-5 mb-6" aria-label="Current plan">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="text-sm text-slate-600">Current plan</div>
              <div className="font-heading font-bold text-2xl flex items-center gap-2">{ent?.plan.name ?? '…'} {ent && <span className="text-[11px] font-bold text-primary bg-primary/10 rounded-full px-2 py-0.5 align-middle">ACTIVE</span>}</div>
              {sub ? (
                <div className="text-sm text-slate-600 mt-1">
                  {sub.provider === ONCE_PROVIDER
                    ? <>Paid once · <span className="text-slate-800 font-semibold">paid until {when(sub.currentPeriodEnd)}</span> (does not renew by itself; we e-mail you before it ends)</>
                    : <>{sub.interval === 'year' ? 'Billed yearly' : 'Billed monthly'} · {sub.cancelAtPeriodEnd ? <span className="text-amber-700">Ends {when(sub.currentPeriodEnd)} (not renewing)</span> : <>Renews {when(sub.currentPeriodEnd)}</>}</>}
                  {sub.status === 'past_due' && <span className="text-red-700"> · last payment failed — update your payment method with Razorpay or it will not renew</span>}
                </div>
              ) : ent && <div className="text-sm text-slate-600 mt-1">Free plan · credits renew on {when(ent.credits.resetsAt)}</div>}
            </div>
            <div className="flex flex-col gap-2 items-end shrink-0">
              {(ent?.plan.id !== 'premium' || sub?.provider === ONCE_PROVIDER) && <button onClick={() => upgrade.show()} className="bg-primary text-white rounded-lg px-4 py-2 text-sm font-semibold">{sub?.provider === ONCE_PROVIDER ? 'Add time or change plan' : sub ? 'Change plan' : 'Upgrade'}</button>}
              {sub && !sub.cancelAtPeriodEnd && (
                <button
                  disabled={busy}
                  onClick={() => window.confirm(`Cancel your subscription? You keep ${ent?.plan.name} until ${when(sub.currentPeriodEnd)}.`) && void run(() => api.cancelSubscription(), 'Subscription cancelled. You keep your plan until the period ends.')}
                  className="text-sm text-slate-600 underline disabled:opacity-50"
                >
                  Cancel subscription
                </button>
              )}
            </div>
          </div>
          {data && !data.billingEnabled && <p className="text-xs text-amber-700 mt-3">Payments are not configured on this server yet.</p>}
          <p className="text-xs text-slate-600 mt-3">{sub?.provider === ONCE_PROVIDER ? 'Your plan was paid once and ends on its date unless you add time; credits renew every month of it and do not roll over.' : 'Paid plans renew automatically until you cancel; credits do not roll over.'} See the <a href={`${WEB_URL}/refunds`} className="underline">cancellation and refund policy</a> and the <a href={`${WEB_URL}/terms`} className="underline">Terms</a>.</p>
        </section>

        {data?.simulator && (
          <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 mb-6" aria-label="Test payment tools">
            <h2 className="font-heading font-bold text-lg text-amber-900">Test payment tools</h2>
            <p className="text-sm text-amber-900/80 mt-1 mb-3">Only visible while the server is in test-payment mode. They change your test subscription the way the payment provider would.</p>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy || !sub} onClick={() => void run(() => api.simulatorRenew(), 'Renewal simulated: the next period started, a payment was recorded and your credits renewed.')} className="rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 disabled:opacity-50">Simulate next renewal</button>
              <button disabled={busy || !sub} onClick={() => window.confirm('Refund your latest test payment in full? Your plan ends and its credits are taken back.') && void run(() => api.simulatorRefund(), 'Full refund simulated: your plan has ended.')} className="rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 disabled:opacity-50">Simulate full refund</button>
            </div>
          </section>
        )}

        <section className="bg-white border border-border rounded-xl p-5 mb-6" aria-label="Credits">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <div className="text-sm text-slate-600">Credits left</div>
              <div className="font-heading font-bold text-4xl">{credits ? credits.balance.toLocaleString() : '…'} {credits && <span className="text-base font-medium text-slate-600">{credits.bought ? `(${(credits.balance - credits.bought).toLocaleString()} of this month's ${credits.monthlyAllowance.toLocaleString()} + ${credits.bought.toLocaleString()} bought)` : `of ${credits.monthlyAllowance.toLocaleString()}`}</span>}</div>
            </div>
            {credits && <div className="text-sm text-slate-600 text-right">Resets on <b>{when(credits.resetsAt)}</b><br /><span className="text-slate-600">{used.toLocaleString()} used this period</span></div>}
          </div>
          {credits && <div className="mt-4"><Bar label="Credits left this period" value={credits.balance - credits.bought} max={credits.monthlyAllowance} tone={(credits.balance - credits.bought) / Math.max(1, credits.monthlyAllowance) < 0.1 ? 'bg-red-500' : 'bg-primary'} /></div>}
          {!!credits?.bought && <p className="mt-2 text-sm text-slate-600" data-testid="credits-bought">{credits.bought.toLocaleString()} credits were bought as a top-up — those do not expire when this month&apos;s reset.</p>}
          {topUp?.available && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-slate-50 p-4">
              <p className="text-sm text-slate-700">Run out before the reset? Buy your {topUp.planName} credits again: <b>{topUp.credits.toLocaleString()} credits</b> for <b>{formatMoney(topUp.amountMinor, topUp.currency)}</b>. Your plan and renewal date stay the same.</p>
              <button disabled={busy} data-testid="billing-topup" onClick={() => void addCredits()} className="shrink-0 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Buy credits</button>
            </div>
          )}
          {!!data?.topUps?.length && (
            <ul className="mt-3 text-sm text-slate-600" aria-label="Credits bought">
              {data.topUps.map((t) => <li key={t.id}>{when(t.at)} — {t.credits.toLocaleString()} credits for {formatMoney(t.amountMinor, t.currency)}{t.status === 'refunded' ? ' (refunded)' : ''}</li>)}
            </ul>
          )}
        </section>

        {ent && (
          <section className="mb-6" aria-label="Plan limits">
            <h2 className="font-heading font-bold text-lg mb-3">Your plan limits</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Limit label="Decks this month" used={ent.usage.presentationsThisPeriod} max={ent.limits.maxPresentationsPerMonth} />
              <Limit label="Slides per deck" max={ent.limits.maxSlides} />
              {ent.features.morph && <Limit label="Morph decks this month" used={ent.usage.morphDecksThisPeriod} max={ent.features.morphDecksPerMonth} />}
            </div>
          </section>
        )}

        <section className="bg-white border border-border rounded-xl p-5" aria-label="Payment history">
          <h2 className="font-heading font-bold text-lg mb-3">Payment history</h2>
          {!data ? <SlideLoader size="sm" /> : data.payments.length === 0 ? <p className="text-slate-600 text-sm">No payments yet.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-600"><th className="py-1 font-medium">Date</th><th className="font-medium">Plan</th><th className="font-medium">Status</th><th className="text-right font-medium">Amount</th></tr></thead>
              <tbody>
                {data.payments.map((p) => (
                  <tr key={p.id} className="border-t border-border">
                    <td className="py-2">{when(p.paidAt)}</td>
                    <td className="capitalize">{p.planId ?? '—'}</td>
                    <td className={p.status === 'captured' ? 'text-green-700' : p.status === 'failed' ? 'text-red-700' : ''}>{p.status === 'captured' ? 'Paid' : p.status}</td>
                    <td className="text-right">{formatMoney(p.amountMinor, p.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <p className="mt-6 text-sm"><Link to="/" className="text-primary inline-flex items-center gap-1"><ArrowLeft aria-hidden size={14} />Back to home</Link></p>
      </main>
    </div>
  )
}
