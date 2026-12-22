import { CalendarClock, Check, Coins, Layers, Sparkles, X } from '@prompttoppt/ui/icons'
import { useEffect, useState } from 'react'
import { currentPlanNote, formatMoney, planActionLabel, planHighlights, planStanding, priceFor, standingBuys, standingNote, upgradeCarryLines, type BillingInterval, type ChangePreview, type PlansResponse, type SubscriptionSummary, type TopUpOffer } from '@prompttoppt/api-client'
import type { PaidPlanId, PlanId } from '@prompttoppt/validation'
import { api } from '@/lib/api'
import { buyCredits, checkoutErrorMessage, setSimulatorMode, subscribe, testModeHint } from '@/lib/checkout'
import { useDialog } from '@/lib/useDialog'
import { useEntitlements } from '@/lib/entitlements'
import { soldOnce } from '@prompttoppt/validation'

/** Shown whenever the server answers UPGRADE_REQUIRED / INSUFFICIENT_CREDITS / LIMIT_REACHED. */
export function UpgradeModal() {
  const { ent, refresh, upgrade, apply, setPayment } = useEntitlements()
  const [plans, setPlans] = useState<PlansResponse | null>(null)
  const [busy, setBusy] = useState<PlanId | null>(null)
  const [interval, setInterval] = useState<BillingInterval>('month')
  const [error, setError] = useState<string | null>(null)
  const [paid, setPaid] = useState<{ plan: string; credits: number; slides: number; renews: string } | null>(null)
  /** buying credits instead of a bigger plan: the plan's own credits again, at the plan's own price */
  const [topUp, setTopUp] = useState<TopUpOffer | null>(null)
  const [toppingUp, setToppingUp] = useState(false)
  const [toppedUp, setToppedUp] = useState<{ credits: number; balance: number } | null>(null)
  const [testHint, setTestHint] = useState(false)
  /** the person's running paid plan (null = free plan): marks "Current plan" and turns the other cards into upgrade / switch */
  const [sub, setSub] = useState<SubscriptionSummary | null>(null)
  /** an upgrade waiting for the person's OK, with what moves over (owner 2026-12-18: they are told before paying that no credits are lost) */
  const [confirm, setConfirm] = useState<{ planId: PaidPlanId; name: string; price: string; lines: string[] } | null>(null)
  const close = () => {
    setError(null)
    setPaid(null)
    setConfirm(null)
    upgrade.hide()
  }
  const dialogRef = useDialog<HTMLDivElement>(upgrade.open, close)

  useEffect(() => {
    if (upgrade.open && !plans) api.plans().then(setPlans).catch(() => {})
    if (upgrade.open) void api.billing().then((b) => {
      setSimulatorMode(!!b.simulator); setTestHint(b.testMode); setSub(b.subscription)
      if (b.subscription && b.subscription.provider !== 'grant') setInterval(b.subscription.interval) // open on the billing period they pay
    }).catch(() => {})
    // a paid plan that has run out can buy its own credits again instead of moving up a plan
    if (upgrade.open) void api.topUpOffer().then(setTopUp).catch(() => setTopUp(null))
  }, [upgrade.open, plans])

  if (!upgrade.open) return null
  const outOfCredits = upgrade.code === 'INSUFFICIENT_CREDITS'
  const choices = plans?.plans.filter((p) => p.id !== 'starter') ?? []

  /** An upgrade first shows what carries over; anything else goes straight to the payment window. */
  async function choose(id: PaidPlanId, name: string, price: string, standing: string) {
    if (standing !== 'upgrade' && standing !== 'other-interval') return pay(id)
    setBusy(id)
    setError(null)
    try {
      const preview: ChangePreview = await api.changePreview(id, interval)
      setConfirm({ planId: id, name, price, lines: upgradeCarryLines(preview, plans?.plans.find((x) => x.id === sub?.planId)?.name ?? 'current', name) })
    } catch (e) {
      setError(checkoutErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  async function pay(id: PaidPlanId) {
    setConfirm(null)
    setBusy(id)
    setError(null)
    try {
      const what = `${id.charAt(0).toUpperCase()}${id.slice(1)}, ${interval === 'month' ? 'monthly' : 'yearly'}`
      setPayment({ stage: 'opening', what, lines: [] })
      const e = await subscribe(id, interval, (c) => setTestHint(c.testMode), (st) => setPayment(st === 'paying' ? null : { stage: 'confirming', what, lines: [] }))
      apply(e) // the new plan and credits are on screen now; the loader goes once everything has been re-read
      await refresh()
      setPaid({ plan: e.plan.name, credits: e.credits.balance, slides: e.limits.maxSlides, renews: new Date(e.credits.resetsAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) })
    } catch (e) {
      setError(checkoutErrorMessage(e))
    } finally {
      setPayment(null)
      setBusy(null)
    }
  }

  async function addCredits() {
    setToppingUp(true)
    setError(null)
    try {
      setPayment({ stage: 'opening', what: 'Your credits', lines: [] })
      const e = await buyCredits((sessionInfo) => setTestHint(sessionInfo.testMode), (st) => setPayment(st === 'paying' ? null : { stage: 'confirming', what: 'Your credits', lines: [] }))
      apply(e)
      await refresh()
      setToppedUp({ credits: topUp?.credits ?? 0, balance: e.credits.balance })
    } catch (e) {
      setError(checkoutErrorMessage(e))
    } finally {
      setPayment(null)
      setToppingUp(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Upgrade your plan" className={`bg-white rounded-2xl w-full ${paid ? 'max-w-md p-0 overflow-hidden' : 'max-w-5xl p-6 overflow-y-auto'} shadow-xl max-h-[90vh] outline-none`}>
        {!paid && (
          <div className="flex items-start justify-between mb-1">
            <h2 className="font-heading font-bold text-2xl">{upgrade.code ? 'Upgrade to continue' : sub ? 'Change your plan' : 'Choose a plan'}</h2>
            <button onClick={close} aria-label="Close" className="text-slate-500 hover:text-slate-800 text-2xl leading-none"><X aria-hidden size={24} /></button>
          </div>
        )}
        {paid ? (
          <div data-testid="payment-success">
            <div className="relative px-8 pt-10 pb-8 text-center bg-gradient-to-b from-emerald-50 to-white">
              <button onClick={close} aria-label="Close" className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"><X aria-hidden size={22} /></button>
              <div className="mx-auto w-20 h-20 rounded-full bg-emerald-100 grid place-items-center ring-8 ring-emerald-50">
                <span className="w-14 h-14 rounded-full bg-emerald-500 text-white grid place-items-center shadow-md"><Check aria-hidden size={32} strokeWidth={3} /></span>
              </div>
              <p className="mt-5 text-xs font-bold tracking-widest text-emerald-700 uppercase">Payment successful</p>
              <h2 className="mt-1 font-heading font-extrabold text-3xl">Welcome to {paid.plan}</h2>
              <p className="mt-2 text-slate-600" role="status">You&apos;re on {paid.plan} now — {paid.credits.toLocaleString()} credits are ready.</p>
            </div>
            <dl className="mx-8 grid grid-cols-3 gap-3 text-center border-y border-border py-5">
              <div><Coins aria-hidden size={18} className="mx-auto text-primary" /><dd className="mt-1 font-bold text-lg tabular-nums">{paid.credits.toLocaleString()}</dd><dt className="text-xs text-slate-500">credits</dt></div>
              <div><Layers aria-hidden size={18} className="mx-auto text-primary" /><dd className="mt-1 font-bold text-lg tabular-nums">{paid.slides}</dd><dt className="text-xs text-slate-500">slides per deck</dt></div>
              <div><CalendarClock aria-hidden size={18} className="mx-auto text-primary" /><dd className="mt-1 font-bold text-lg">{paid.renews}</dd><dt className="text-xs text-slate-500">credits renew</dt></div>
            </dl>
            <div className="px-8 py-6">
              <button onClick={close} className="w-full h-12 rounded-xl bg-primary text-white font-semibold inline-flex items-center justify-center gap-2"><Sparkles aria-hidden size={18} />Start creating</button>
              {testHint && <p className="mt-3 text-center text-xs text-amber-700">Test payment: no real money was charged.</p>}
            </div>
          </div>
        ) : (
          <>
            {upgrade.reason && <p className="text-slate-700 mb-4" role="status">{upgrade.reason}</p>}
            {toppedUp ? (
              <div data-testid="topup-success" role="status" className="mb-5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4">
                <p className="font-semibold text-emerald-900">{toppedUp.credits.toLocaleString()} credits added. You have {toppedUp.balance.toLocaleString()} now.</p>
                <p className="mt-1 text-sm text-emerald-800">Credits you buy do not expire at your monthly reset — your plan&apos;s own credits are used first. Your plan and renewal date are unchanged.</p>
                <button onClick={close} className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Carry on</button>
              </div>
            ) : topUp?.available ? (
              <div data-testid="topup-offer" className={`mb-5 rounded-2xl border p-4 ${outOfCredits ? 'border-primary bg-primary/5' : 'border-border bg-slate-50'}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{outOfCredits ? 'Out of credits? Just top up.' : 'Need more credits on this plan?'}</p>
                    <p className="mt-0.5 text-sm text-slate-600">
                      Get your {topUp.planName} credits again now: <b>{topUp.credits.toLocaleString()} credits</b> for <b>{formatMoney(topUp.amountMinor, topUp.currency)}</b>. They never expire at the monthly reset, and your plan and renewal date do not change.
                    </p>
                  </div>
                  <button onClick={() => void addCredits()} disabled={toppingUp || busy !== null} data-testid="topup-buy" className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                    <Coins aria-hidden size={16} />{toppingUp ? 'Opening secure checkout…' : `Buy ${topUp.credits.toLocaleString()} credits`}
                  </button>
                </div>
                {!outOfCredits && <p className="mt-2 text-xs text-slate-500">Or move up a plan below for more credits every month and more features.</p>}
              </div>
            ) : null}
            {ent && <p className="text-xs text-slate-500 mb-4">You&apos;re on {ent.plan.name} · {ent.credits.balance} credits left · resets {new Date(ent.credits.resetsAt).toLocaleDateString()}</p>}
            <div className="flex justify-center mb-4">
              <div role="group" aria-label="Billing period" className="bg-slate-100 p-1 rounded-full inline-flex text-xs font-bold">
                {([['month', 'MONTHLY'], ['year', 'ANNUAL']] as const).map(([k, label]) => (
                  <button key={k} type="button" aria-pressed={interval === k} onClick={() => setInterval(k)} className={`py-1.5 px-4 rounded-full ${interval === k ? 'bg-white shadow-sm' : 'text-slate-500'}`}>{label}</button>
                ))}
              </div>
            </div>
            {confirm && (
              <div data-testid="upgrade-confirm" role="region" aria-label="Confirm upgrade" className="mb-5 rounded-2xl border border-primary bg-primary/5 p-4">
                <p className="font-semibold">{sub?.planId === confirm.planId ? `Switch ${confirm.name} to annual billing for ${confirm.price}` : `Upgrade to ${confirm.name} for ${confirm.price}`}</p>
                <ul className="mt-1 text-sm text-slate-700 space-y-0.5">
                  {confirm.lines.map((l) => <li key={l} className="flex items-start gap-1.5"><Check aria-hidden size={16} className="mt-0.5 shrink-0 text-green-700" />{l}</li>)}
                  <li className="text-slate-600">Your new plan starts today with its own credits.</li>
                </ul>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => void pay(confirm.planId)} disabled={busy !== null} data-testid="upgrade-confirm-pay" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Opening secure checkout…' : `Continue to payment`}</button>
                  <button onClick={() => setConfirm(null)} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold">Back</button>
                </div>
              </div>
            )}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {choices.map((p) => {
                const price = priceFor(p, interval)
                const h = planHighlights(p, p.id === 'gold' ? plans?.plans.find((x) => x.id === 'pro') : p.id === 'premium' ? plans?.plans.find((x) => x.id === 'gold') : undefined)
                const standing = planStanding(p.id, interval, sub)
                const current = standing === 'current'
                const mine = current || standing === 'extend' || standing === 'ending' // a plan paid once is theirs and can be extended (validation soldOnce)
                const note = standingNote(standing, sub, Object.fromEntries((plans?.plans ?? []).map((x) => [x.id, x.name])))
                return (
                  <div key={p.id} data-plan={p.id} data-standing={standing} className="relative rounded-xl border border-border p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-heading font-bold text-lg">{p.name}</div>
                      {mine && <span className="rounded-full bg-green-700 px-2.5 py-0.5 text-xs font-bold text-white">Current plan</span>}
                    </div>
                    {price && <div><span className="text-3xl font-extrabold">{price.text}</span><span className="text-slate-500"> /mo</span><div className="text-xs text-slate-500">{price.billed}</div></div>}
                    {mine && sub && <p className="text-xs font-semibold text-green-800">{currentPlanNote(sub)}</p>}
                    {standing === 'other-interval' && sub && <p className="text-xs font-semibold text-slate-600">Your plan, billed {sub.interval === 'year' ? 'annually' : 'monthly'} now</p>}
                    {h.lead && <p className="mt-2 text-sm font-semibold text-slate-800">{h.lead}</p>}
                    <ul className="text-sm text-slate-700 space-y-1 my-2">{h.items.slice(0, 7).map((x) => <li key={x} className="flex items-start gap-1.5"><Check aria-hidden size={16} className="mt-0.5 shrink-0 text-primary" />{x}</li>)}</ul>
                    {/* plans only go up (owner 2026-12-18): a lower plan, or a cancelled plan that still runs, gets a line saying why, never a buy button */}
                    {standingBuys(standing) || current ? (
                      <button onClick={() => void choose(p.id as PaidPlanId, p.name, (() => { const c = p.prices.find((x) => x.interval === interval); return c ? `${formatMoney(c.amountMinor, c.currency)}${interval === 'year' ? ' a year' : ' a month'}` : '' })(), standing)} disabled={busy !== null || current} className={`mt-auto text-center rounded-lg py-2 text-sm font-semibold ${current ? 'bg-white border border-green-700 text-green-800 cursor-default' : 'bg-primary text-white disabled:opacity-50'}`}>
                        {busy === p.id ? 'One moment…' : standing === 'none' ? (plans && soldOnce(plans.currency) ? `Get ${p.name}` : `Subscribe to ${p.name}`) : planActionLabel(p, standing, interval)}
                      </button>
                    ) : (
                      <p data-testid="plan-no-buy" className="mt-auto rounded-lg bg-slate-50 border border-border px-3 py-2 text-xs text-slate-600">{note}</p>
                    )}
                  </div>
                )
              })}
            </div>
            {testHint && <p className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-2 mt-4">{testModeHint()}</p>}
            {error && <p className="text-sm text-red-600 mt-4" role="alert">{error}</p>}
            <p className="text-xs text-slate-500 mt-4">
              {plans && soldOnce(plans.currency)
                ? <>Secure payment by Razorpay with PayPal. Paid once for a month or a year: nothing renews by itself, and we e-mail you before your plan ends.</>
                : <>Secure payments by Razorpay{plans?.currency === 'INR' ? ': UPI (UPI AutoPay renews plans from your UPI app), cards or net banking' : ': any major international card'}. Cancel any time — you keep your plan until the period ends.</>}
              {plans?.currency === 'INR' && ' Prices include applicable taxes.'}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
