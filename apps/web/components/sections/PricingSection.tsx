import Link from 'next/link'
import { loadPlansBoth } from '@/lib/plans'
import { PricingCards } from './PricingCards'
import { JsonLd } from '@/components/seo/JsonLd'
import { SITE_URL } from '@/lib/env'
import { Section, SectionHeader } from './ui'

export async function PricingSection({ heading = 'h2' }: { heading?: 'h1' | 'h2' } = {}) {
  // both currencies in the page; the browser shows the visitor's one from the first frame (lib/currency-pick.ts), so the price never jumps
  const both = await loadPlansBoth()
  const initial = both.USD ?? both.INR // the structured data keeps dollars, as before (crawlers are priced as visitors from abroad)
  // every plan as a priced offer, generated from the live plan data (so the markup can never disagree with the page)
  const offers = (initial?.plans ?? []).flatMap((pl) => pl.prices.filter((x) => x.interval === 'month' || pl.prices.length === 1).map((x) => ({
    '@type': 'Offer', name: `${pl.name} plan`, price: (x.amountMinor / 100).toFixed(2), priceCurrency: x.currency, url: `${SITE_URL}/pricing`, availability: 'https://schema.org/InStock',
    priceSpecification: { '@type': 'UnitPriceSpecification', price: (x.amountMinor / 100).toFixed(2), priceCurrency: x.currency, billingDuration: 1, unitCode: x.interval === 'year' ? 'ANN' : 'MON' },
  })))
  return (
    <Section id="pricing" className={heading === 'h1' ? 'max-md:!pt-8' : ''}>
      {offers.length > 0 && <JsonLd data={{ '@context': 'https://schema.org', '@type': 'SoftwareApplication', '@id': `${SITE_URL}/#software`, name: 'SlidesDone', url: SITE_URL, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', offers }} />}
      <SectionHeader
        as={heading}
        size={48}
        title={<>Invest in Closed Deals, Not<br className="hidden md:block" /> Slide Fatigue</>}
        subtitle={<>Start generating for free. Upgrade when you need to export, present and share — and for more credits each month.</>}
        max="max-w-[672px]"
      />
      <PricingCards initial={both} />
      <p className="mt-8 text-center text-sm font-medium text-[#475569]">
        {/* rupee plans are subscriptions; dollar plans are paid once (packages/validation soldOnce): the line follows the currency shown (lib/currency-pick.ts) */}
        <span data-show-cur="INR">Paid plans renew automatically until you cancel, and credits do not roll over. Cancel any time.</span>
        <span data-show-cur="USD">Plans paid in dollars are bought once for a month or a year and do not renew by themselves; credits do not roll over.</span>{' '}
        See the <Link href="/refunds" className="font-bold text-primary underline">cancellation and refund policy</Link> and the <Link href="/terms" className="font-bold text-primary underline">Terms</Link>.</p>
    </Section>
  )
}

export default PricingSection
