import Link from 'next/link'
import { loadPlans } from '@/lib/plans'
import { PricingCards } from './PricingCards'
import { JsonLd } from '@/components/seo/JsonLd'
import { SITE_URL } from '@/lib/env'
import { Section, SectionHeader } from './ui'

export async function PricingSection({ heading = 'h2' }: { heading?: 'h1' | 'h2' } = {}) {
  const initial = await loadPlans()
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
      <PricingCards initial={initial} />
      <p className="mt-8 text-center text-sm font-medium text-[#475569]">Paid plans renew automatically until you cancel, and credits do not roll over. Cancel any time; see the <Link href="/refunds" className="font-bold text-primary underline">cancellation and refund policy</Link> and the <Link href="/terms" className="font-bold text-primary underline">Terms</Link>.</p>
    </Section>
  )
}

export default PricingSection
