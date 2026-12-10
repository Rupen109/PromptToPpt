import { ArrowRight, Check } from '@prompttoppt/ui/icons'
import { formatMoney, freePlanLine, planHighlights, priceFor } from '@prompttoppt/api-client'
import { modified } from '@/lib/page-dates'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import { Card } from '@/components/ui/Card'
import { LEGAL, gstRegistered } from '@/lib/legal'
import { loadPlansInr } from '@/lib/plans'
import { APP_REF, SITE_REF, breadcrumbLd, withShare } from '@/lib/seo'
import { SITE_URL } from '@/lib/env'
import { PAY_METHODS_INR } from '@/lib/payments'

/**
 * Pricing in Indian rupees for everyone to read (SEO audit 2026-12-10, action plan #15). The site's /pricing shows rupees only to visitors the server places in India, and search
 * engines crawl from elsewhere and so see dollars: this page is the rupee prices at a fixed address. Every price, credit and limit comes from the plan data (a fixed rupee path of the API),
 * so it cannot disagree with the pricing page; the refund rule comes from the same constants as the refund page. The payment methods are the owner's confirmation of 2026-12-10 (UPI AutoPay enabled and working; cards; net banking), the same as the pricing cards and the FAQ say.
 */
const PATH = '/pricing/india'
/** what an Indian customer can pay with: the one wording in lib/payments.ts (the pricing cards and the FAQ use it too) */
const PAY_METHODS = `Pay in rupees with ${PAY_METHODS_INR}.`
const paidOf = <T extends { prices: { amountMinor: number }[] }>(plans: T[]): T[] => plans.filter((p) => p.prices.some((x) => x.amountMinor > 0))

export async function generateMetadata(): Promise<Metadata> {
  const data = await loadPlansInr()
  const from = paidOf(data?.plans ?? []).map((p) => p.prices.find((x) => x.interval === 'month')).filter(Boolean).map((x) => x!.amountMinor).sort((a, b) => a - b)[0]
  return withShare({
    title: 'AI Presentation Maker Pricing in India (₹)',
    description: from ? `SlidesDone pricing in Indian rupees: start free, then paid plans from ${formatMoney(from, 'INR')} a month. Pro, Gold and Premium compared. Cancel any time.` : 'SlidesDone pricing in Indian rupees: start free, then Pro, Gold or Premium. Cancel any time.',
    alternates: { canonical: PATH },
  })
}

export default async function PricingIndiaPage() {
  const data = await loadPlansInr()
  const plans = data?.plans ?? []
  const free = plans.find((p) => p.prices.length > 0 && p.prices.every((x) => x.amountMinor === 0))
  const paid = paidOf(plans)
  const freeLine = freePlanLine(plans)
  const monthOf = (p: (typeof plans)[number]) => p.prices.find((x) => x.interval === 'month')
  const entry = paid.map(monthOf).filter(Boolean).sort((a, b) => a!.amountMinor - b!.amountMinor)[0]
  const days = LEGAL.refundWindowDays
  const pct = LEGAL.refundMaxCreditsUsedPercent
  const faqs = [
    { q: 'How much does SlidesDone cost in India?', a: paid.length ? `${paid.map((p) => `${p.name} is ${formatMoney(monthOf(p)!.amountMinor, 'INR')} a month for ${p.monthlyCredits.toLocaleString('en-US')} credits`).join('; ')}. There is also a free plan.` : 'See the plans above.' },
    { q: 'Is there a free plan?', a: freeLine ? `Yes. ${freeLine}.` : 'Yes, you can start free.' },
    { q: 'Can I pay yearly?', a: paid.length ? `Yes. ${paid.map((p) => { const y = priceFor(p, 'year'); return y ? `${p.name} is ${y.text} a month when billed annually` : '' }).filter(Boolean).join('; ')}.` : 'Yes, yearly billing is available.' },
    { q: 'Can I get a refund?', a: `Yes. A new paid plan can be refunded within ${days} calendar days if you have used no more than ${pct}% of its credits. The refund policy has the full rules.` },
    { q: 'How do I pay?', a: `${PAY_METHODS} Payments are processed by Razorpay, and we never see or store your card details.` },
    ...(gstRegistered() ? [] : [{ q: 'Is GST charged?', a: 'No. SlidesDone is not registered for GST, so the prices on this page carry no GST.' }]),
  ]
  const offers = paid.flatMap((p) => p.prices.filter((x) => x.interval === 'month').map((x) => ({
    '@type': 'Offer', name: `${p.name} plan`, price: (x.amountMinor / 100).toFixed(2), priceCurrency: 'INR', url: `${SITE_URL}${PATH}`, availability: 'https://schema.org/InStock',
    priceSpecification: { '@type': 'UnitPriceSpecification', price: (x.amountMinor / 100).toFixed(2), priceCurrency: 'INR', billingDuration: 1, unitCode: 'MON' },
  })))
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['Pricing', '/pricing'], ['Pricing in India', PATH]])} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE_URL}${PATH}#page`, name: 'AI presentation maker pricing in India', url: `${SITE_URL}${PATH}`, ...modified(PATH), inLanguage: 'en-IN', isPartOf: SITE_REF, about: APP_REF }} />
      {offers.length > 0 && <JsonLd data={{ '@context': 'https://schema.org', '@type': 'SoftwareApplication', '@id': `${SITE_URL}/#software`, name: 'SlidesDone', url: SITE_URL, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', offers }} />}
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
      <Header />
      <main>
        <section className="bg-gradient-to-b from-[#f8f9fc] to-[#f0f4f8] border-b-2 border-foreground px-5 md:px-10 py-14 md:py-20">
          <div className="max-w-[880px] mx-auto text-center">
            <p className="font-heading font-extrabold text-xs uppercase tracking-wide text-primary">Pricing in India</p>
            <h1 className="mt-3 font-heading font-extrabold text-4xl md:text-5xl leading-[1.05] text-foreground">AI presentation maker pricing in India, in rupees</h1>
            <p className="mt-5 text-lg leading-7 font-medium text-[#475569] max-w-[720px] mx-auto">
              SlidesDone starts free{entry ? `, and the paid plans start at ${formatMoney(entry.amountMinor, 'INR')} a month` : ''}. When you pay from India you are charged in Indian rupees, with no conversion on your side.
            </p>
            {freeLine && <p className="mt-4 text-sm font-bold text-slate-700">{freeLine}</p>}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className="inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground shadow-solid">Start free <ArrowRight aria-hidden size={18} /></Link>
              <Link href="/pricing" className="inline-flex items-center gap-2 bg-white text-foreground font-heading font-extrabold px-6 py-3 rounded-lg border-2 border-foreground">All plans</Link>
            </div>
          </div>
        </section>

        {paid.length > 0 && (
          <section aria-labelledby="plans-h" className="px-5 md:px-10 py-14 md:py-20">
            <div className="max-w-[1100px] mx-auto">
              <h2 id="plans-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Plans and prices in rupees</h2>
              <ul className="mt-8 grid gap-6 md:grid-cols-3">
                {paid.map((p, i) => {
                  const m = monthOf(p)
                  const y = priceFor(p, 'year')
                  const items = planHighlights(p).items.slice(0, 7)
                  return (
                    <li key={p.id}>
                      <Card index={i} className="h-full" wrapperClassName="h-full">
                        <div className="p-6 flex flex-col h-full">
                          <h3 className="font-heading font-extrabold text-xl text-foreground">{p.name}</h3>
                          <p className="mt-2 font-heading font-extrabold text-3xl text-foreground">{m ? formatMoney(m.amountMinor, 'INR') : ''}<span className="text-base font-bold text-slate-500"> a month</span></p>
                          {y && <p className="mt-1 text-sm text-slate-600">{y.text} a month when billed annually ({y.billed.replace(/^Billed annually /, '').replace(/[()]/g, '')}){y.saving ? `, ${y.saving.toLowerCase()}` : ''}</p>}
                          <ul className="mt-4 flex flex-col gap-2">{items.map((t) => <li key={t} className="flex gap-2 text-sm leading-6 text-[#475569]"><Check aria-hidden size={16} className="mt-1 shrink-0 text-primary" />{t}</li>)}</ul>
                        </div>
                      </Card>
                    </li>
                  )
                })}
              </ul>
              {free && <p className="mt-6 text-center text-sm text-slate-600">Or start on the free plan: {free.monthlyCredits.toLocaleString('en-US')} credits every month.</p>}
            </div>
          </section>
        )}

        <section aria-labelledby="pay-h" className="bg-white border-y-2 border-foreground px-5 md:px-10 py-14 md:py-16">
          <div className="max-w-[816px] mx-auto">
            <h2 id="pay-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">What to know before you pay</h2>
            <ul className="mt-8 flex flex-col gap-3">
              {[
                'Paid plans renew automatically until you cancel, and credits do not roll over. You can cancel any time.',
                `A new paid plan can be refunded within ${days} calendar days if you have used no more than ${pct}% of its credits. Read the full rules in the cancellation and refund policy.`,
                `${PAY_METHODS} Payments are processed by Razorpay, and we never see or store your card details.`,
                ...(gstRegistered() ? [] : ['SlidesDone is not registered for GST, so the prices above carry no GST.']),
                'Visitors from outside India pay in US dollars: the plans page shows the price for where you are.',
              ].map((t) => <li key={t} className="flex gap-3 rounded-xl border-2 border-foreground bg-[#f8f9fc] px-5 py-3 text-[#475569] leading-6"><Check aria-hidden size={18} className="mt-1 shrink-0 text-primary" />{t}</li>)}
            </ul>
            <p className="mt-6 text-center text-sm text-slate-600"><Link href="/refunds" className="text-primary font-semibold underline">Cancellation and refund policy</Link> · <Link href="/terms" className="text-primary font-semibold underline">Terms</Link> · <Link href="/alternatives" className="text-primary font-semibold underline">Compare with other AI presentation makers</Link></p>
          </div>
        </section>

        <section className="px-5 md:px-10 py-14 md:py-20" aria-labelledby="faq-h">
          <div className="max-w-[816px] mx-auto">
            <h2 id="faq-h" className="font-heading font-extrabold text-2xl md:text-3xl text-foreground text-center">Questions about pricing in India</h2>
            <div className="mt-8 flex flex-col gap-4">
              {faqs.map((f) => <Card key={f.q} tone="white" radius="2xl" shadow="sm" border hover={false} className="p-6" wrapperClassName="h-auto"><h3 className="font-heading font-extrabold text-base text-foreground">{f.q}</h3><p className="mt-2 text-sm leading-6 font-medium text-[#475569]">{f.a}</p></Card>)}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
