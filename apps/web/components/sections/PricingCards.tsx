'use client'

import { X } from '@prompttoppt/ui/icons'
import { useEffect, useState, type ReactNode } from 'react'
import { currentPlanNote, planActionLabel, planHighlights, planStanding, priceFor, standingBuys, standingNote, type BillingInterval, type PlansResponse, type SubscriptionSummary } from '@prompttoppt/api-client'
import { api } from '@/lib/api'
import { EDITOR_URL } from '@/lib/env'
import { useViewer } from '@/components/layout/AuthActions'
import { Button } from '@/components/ui/Button'
import { Card, type CardTone } from '@/components/ui/Card'
import { CardCarousel } from '@/components/ui/Carousel'
import { HARD } from './ui'
import { payLine } from '@/lib/payments'
import { soldOnce } from '@prompttoppt/validation'
import { confirmCurrency, type ShownCurrency } from '@/lib/currency-pick'

const Tick = () => (
  <span className="w-5 h-5 rounded-full grid place-items-center shrink-0 bg-highlight border border-foreground" aria-hidden>
    <svg width="8" height="8" viewBox="0 0 8 8" fill="none"><path d="M1 4.2 3.2 6.4 7 1.6" stroke="#181b25" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>
)
const Cross = () => <span className="w-5 h-5 rounded-full grid place-items-center shrink-0 bg-[#e2e8f0] border border-[#94a3b8] text-foreground" aria-hidden><X size={11} strokeWidth={3} /></span>

const CARD: Record<'starter' | 'pro' | 'gold' | 'premium', { label: string; tone: CardTone; labelColor: string; desc: string }> = {
  starter: { label: 'Free explorer', tone: 'cream', labelColor: 'text-[#475569]', desc: 'Try the AI presentation engine with free monthly credits.' },
  pro: { label: 'For founders & teams', tone: 'peach', labelColor: 'text-[#b02f00]', desc: 'Export, no watermark and AI pictures — for anyone who presents often.' },
  gold: { label: 'Power users & firms', tone: 'lavender', labelColor: 'text-primary', desc: 'Brand kits, live web search, Morph animation and every export format.' },
  premium: { label: 'Studios & heavy users', tone: 'cream', labelColor: 'text-[#475569]', desc: 'Our best AI models, the most credits and up to 100 slides a presentation.' },
}

/**
 * Renders plans from the API (single source: the `plan`/`plan_price` tables) in the Figma card design. Every price and every line that depends on the currency
 * is in the page TWICE (rupees and dollars, from /plans/inr and /plans/usd): <html data-cur>, set before the first paint (lib/currency-pick.ts), shows one,
 * so the price never jumps from dollars to rupees while the page loads. The browser then asks the API which currency is really this visitor's
 * (its own country signal) and confirms or switches once, and remembers it for the next visit.
 * A signed-in person sees their own plan marked "Current plan" (with when it renews or ends) and the other cards as upgrade / switch, the same rule as the
 * editor's upgrade window (planStanding in packages/api-client src/plans.ts). Nothing is decided here: buying still goes through the server.
 */
type Both = Record<ShownCurrency, PlansResponse | null>
const CURRENCIES: ShownCurrency[] = ['INR', 'USD']
/** one piece of text per currency, both in the page; CSS shows the one <html data-cur> names (globals.css) */
function PerCurrency({ render }: { render: (c: ShownCurrency) => ReactNode }) {
  return <>{CURRENCIES.map((c) => <span key={c} data-show-cur={c}>{render(c)}</span>)}</>
}

export function PricingCards({ initial }: { initial: Both }) {
  const [both, setBoth] = useState<Both>(initial)
  /** the plans as one list (names, credits and features are the same in both currencies): whichever list is there */
  const data = both.USD ?? both.INR
  const [failed, setFailed] = useState(false)
  const [interval, setInterval] = useState<BillingInterval>('month')
  const viewer = useViewer()
  /** the signed-in person's running paid plan (null = none, or signed out) */
  const [sub, setSub] = useState<SubscriptionSummary | null>(null)

  useEffect(() => {
    // the API decides this visitor's currency from its own country signal: confirm it (or switch once) and remember it for the next visit
    api.plans().then((d) => {
      const c: ShownCurrency = d.currency === 'INR' ? 'INR' : 'USD'
      setBoth((b) => ({ ...b, [c]: d }))
      confirmCurrency(c)
    }).catch(() => !initial.INR && !initial.USD && setFailed(true))
  }, [initial])
  /** a plan in ONE currency's list. Never the other currency in its place: a list missing when the page was built (the API was unreachable, or older than the
   *  page; seen on 2026-12-11 right after a deploy) shows an empty price box until the visitor's own list arrives from the API, not a wrong currency */
  const planIn = (c: ShownCurrency, id: string) => both[c]?.plans.find((p) => p.id === id)
  useEffect(() => {
    if (!viewer) return
    let on = true
    api.billing().then((b) => {
      if (!on) return
      setSub(b.subscription)
      if (b.subscription && b.subscription.provider !== 'grant') setInterval(b.subscription.interval) // open on the billing period they pay
    }).catch(() => {})
    return () => { on = false }
  }, [viewer])

  if (!data) return <p className="text-center text-slate-600 py-12">{failed ? 'Pricing is temporarily unavailable. Please try again shortly.' : 'Loading pricing…'}</p>

  const byId = Object.fromEntries(data.plans.map((p) => [p.id, p]))
  const order = ['pro', 'gold', 'premium'].map((id) => byId[id]).filter((p): p is NonNullable<typeof p> => !!p)

  return (
    <>
      <div className="mt-6 sm:mt-8 flex justify-center">
        <div role="group" aria-label="Billing period" className={`inline-flex items-center gap-1 bg-[#f3f4f9] border-2 border-foreground rounded-2xl p-1.5 ${HARD.sm}`}>
          <Button size="sm" depth={interval === 'month' ? 'sm' : 'none'} variant={interval === 'month' ? 'yellow' : 'ghost'} aria-pressed={interval === 'month'} onClick={() => setInterval('month')} className="!text-foreground">Monthly</Button>
          <Button size="sm" depth={interval === 'year' ? 'sm' : 'none'} variant={interval === 'year' ? 'yellow' : 'ghost'} aria-pressed={interval === 'year'} onClick={() => setInterval('year')} className="!text-foreground">Annual</Button>
        </div>
      </div>

      <CardCarousel from="lg" label="Pricing plans" className="mt-4 lg:mt-16" gridClassName="lg:grid lg:grid-cols-3 lg:gap-8 lg:items-stretch lg:p-0">
        {order.map((plan, i) => {
          const c = CARD[plan.id]
          const popular = plan.id === 'gold' // the plan we point people at
          const priceIn = (c: ShownCurrency) => { const p = planIn(c, plan.id); return p ? priceFor(p, interval) : null }
          const h = planHighlights(plan, i > 0 ? order[i - 1] : undefined)
          const items = h.items.slice(0, 10)
          const standing = planStanding(plan.id, interval, sub)
          const current = standing === 'current'
          const mine = current || standing === 'extend' || standing === 'ending' // a plan paid once is theirs and can be extended (validation soldOnce)
          const href = plan.id === 'starter' ? '/signup' : current ? `${EDITOR_URL}/billing` : `${EDITOR_URL}/billing?plan=${plan.id}&interval=${interval}`
          const free = plan.id === 'starter'
          return (
            <Card key={plan.id} tone={c.tone} shadow={popular ? 'lg' : 'md'} index={i} wrapperClassName={popular ? 'h-full lg:h-auto lg:-mt-4' : 'h-full'} className="relative p-6 sm:p-8 flex flex-col h-full">
              {mine && <span data-testid="current-plan-badge" className={`absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#15803d] text-white border-2 border-foreground rounded-full px-4 py-1.5 font-heading font-extrabold text-xs uppercase ${HARD.sm}`}>Current plan</span>}
              {popular && !current && sub === null && <span className={`absolute -top-4 left-1/2 -translate-x-1/2 bg-accent text-white border-2 border-foreground rounded-full px-4 py-1.5 font-heading font-extrabold text-xs uppercase ${HARD.sm}`}>Most popular</span>}
              <div className={`font-heading font-extrabold text-xs uppercase tracking-[0.6px] leading-4 mt-1 ${c.labelColor}`}>{c.label}</div>
              <h3 className={`font-heading font-extrabold mt-2 text-foreground ${popular ? 'text-3xl leading-9' : 'text-2xl leading-8'}`}>{plan.name}</h3>
              <p className="text-sm leading-5 mt-3 min-h-10 text-[#475569]">{c.desc}</p>
              <div className="mt-4 sm:mt-6">
                <PerCurrency render={(cur) => {
                  const price = priceIn(cur)
                  if (!both[cur]) return <><span aria-hidden className="inline-block h-12 w-32 rounded-lg bg-slate-200/70 align-bottom" /><span className="sr-only">Loading the price</span></>
                  return price ? (
                    <>
                      <span className="font-heading font-extrabold text-5xl leading-none text-foreground">{price.text}</span>
                      <span className="text-sm font-bold text-[#475569]">{free ? ' / month forever' : ' / month'}</span>
                      {!free && <span className="block text-xs mt-2 text-[#475569]">{price.billed}</span>}
                    </>
                  ) : <span className="text-sm opacity-70">Not available in your currency yet</span>
                }} />
                {mine && sub && <p className="mt-3 text-sm font-bold text-[#15803d]">{currentPlanNote(sub)}</p>}
                {standing === 'other-interval' && sub && <p className="mt-3 text-sm font-bold text-[#475569]">Your plan, billed {sub.interval === 'year' ? 'annually' : 'monthly'} now</p>}
              </div>
              {h.lead && <p className="mt-8 -mb-3 max-lg:order-2 font-heading font-extrabold text-sm text-foreground">{h.lead}</p>}
              <ul className="mt-8 flex flex-col gap-3 flex-1 max-lg:order-2">
                {items.map((t) => {
                  const no = /^(No export|Watermark)/i.test(t) // limitations are shown as greyed crosses, not as benefits
                  return (
                    <li key={t} className={`flex items-start gap-2.5 text-sm leading-5 font-medium text-foreground ${no ? 'opacity-75' : ''}`}>{no ? <Cross /> : <Tick />}<span>{t}</span></li>
                  )
                })}
              </ul>
              {/* plans only go up (owner 2026-12-18): a lower plan, or the person's own plan while it is ending, shows why instead of a button */}
              {free || current || standingBuys(standing) ? (
                <Button href={href} block size="md" variant={current ? 'white' : plan.id === 'gold' ? 'primary' : plan.id === 'pro' ? 'accent' : 'white'} className="mt-8 max-lg:order-1 max-lg:mt-6" data-standing={standing}>{free ? 'Start free now' : current ? 'Manage your plan' : planActionLabel(plan, standing, interval)}</Button>
              ) : (
                <p data-testid="plan-no-buy" data-standing={standing} className="mt-8 max-lg:order-1 max-lg:mt-6 rounded-xl border-2 border-dashed border-foreground/30 px-4 py-3 text-center text-sm font-semibold text-[#475569]">{standingNote(standing, sub, Object.fromEntries(order.map((x) => [x.id, x.name])))}</p>
              )}
            </Card>
          )
        })}
      </CardCarousel>
      <p className="mt-6 lg:mt-10 text-center text-sm text-[#475569]">New here? <a href="/signup" className="font-bold underline">Start free with 150 credits</a>. Free decks carry a watermark and cannot be exported or presented.</p>
      <p className="mt-3 text-center text-sm text-[#475569]"><PerCurrency render={(cur) => soldOnce(cur)
        ? <>Paid once for {interval === 'year' ? 'a year' : 'a month'}: nothing renews by itself, and we e-mail you before your plan ends. {payLine(cur)}</>
        : <>Prices are billed {interval === 'year' ? 'annually' : 'monthly'}. Cancel any time. {payLine(cur)}</>} /></p>
      {/* the currency follows the visitor's country, looked up on our own server (services/api src/lib/geo.ts); DB-IP's licence (CC BY 4.0) asks for this credit */}
      <p className="mt-2 text-center text-xs text-[#64748b]"><PerCurrency render={(cur) => <>Prices are shown in {cur === 'INR' ? 'Indian rupees' : 'US dollars'} for your location (<a href="https://db-ip.com" className="underline" rel="noopener">IP geolocation by DB-IP</a>).</>} /></p>
    </>
  )
}
