import type { Metadata } from 'next'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import Link from 'next/link'
import { PricingSection } from '@/components/sections/PricingSection'
import FaqSection from '@/components/sections/FaqSection'
import { JsonLd } from '@/components/seo/JsonLd'
import { PRICING_FAQS } from '@/lib/faq'
import { breadcrumbLd, withShare } from '@/lib/seo'

export const metadata: Metadata = withShare({
  title: 'Pricing and plans',
  description: 'Start free with 150 credits. Upgrade to Pro, Gold or Premium for export, AI pictures, presenting and more credits.',
  alternates: { canonical: '/pricing' },
})

export default function PricingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <JsonLd data={breadcrumbLd([['Home', '/'], ['Pricing', '/pricing']])} />
      <Header />
      <main>
        <PricingSection heading="h1" />
        <p className="px-5 pb-6 text-center text-sm font-medium text-[#475569]">Paying from India? See the <Link href="/pricing/india" className="font-bold text-primary underline">plans and prices in rupees</Link>.</p>
        <FaqSection faqs={PRICING_FAQS} more />
      </main>
      <Footer />
    </div>
  )
}
