'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/Card'
import { JsonLd } from '@/components/seo/JsonLd'
import Link from 'next/link'
import { ArrowRight } from '@prompttoppt/ui/icons'
import { ESSENTIAL_FAQS } from '@/lib/faq'
import { faqLd, type Faq } from '@/lib/seo'
import { Section, SectionHeader } from './ui'

const Chevron = ({ open }: { open: boolean }) => (
  <svg width="14" height="9" viewBox="0 0 14 9" fill="none" aria-hidden className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}><path d="M1 1.5 7 7.5 13 1.5" stroke="#181b25" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

/**
 * Answers describe what the product does today (see lib/faq.ts). The same list is emitted as FAQPage structured data. A page shows at most five questions;
 * `more` adds the way to every question (the FAQ page).
 */
export default function FaqSection({ faqs = ESSENTIAL_FAQS, heading = 'h2', more = false, title = 'Frequently Asked Questions', moreLabel = 'See all questions' }: { faqs?: readonly Faq[]; heading?: 'h1' | 'h2'; more?: boolean; /** a page in another language names the section in it */ title?: string; moreLabel?: string } = {}) {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <Section id="faq" bg="bg-[#f3f4f9]" className="!border-b-0">
      <div className="max-w-[816px] mx-auto">
        <JsonLd data={faqLd(faqs)} />
        <SectionHeader as={heading} title={title} />
        <div className="mt-8 flex flex-col gap-4">
          {faqs.map((f, i) => (
            <Card key={f.q} tone="white" radius="2xl" shadow="sm" border index={i} wrapperClassName="h-auto">
              <h3>
                <button type="button" aria-expanded={open === i} aria-controls={`faq-${i}`} id={`faq-q-${i}`} onClick={() => setOpen(open === i ? null : i)} className="w-full flex items-center justify-between gap-6 text-start px-[22px] py-[22px] font-heading font-extrabold text-lg leading-7 text-foreground rounded-2xl">
                  <span>{f.q}</span>
                  <Chevron open={open === i} />
                </button>
              </h3>
              {/* grid-rows trick: animates height to/from its natural size without measuring */}
              <div id={`faq-${i}`} role="region" aria-labelledby={`faq-q-${i}`} className={`grid transition-[grid-template-rows] duration-300 ease-out ${open === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden"><p className="px-[22px] pb-[22px] text-base leading-6 text-[#475569]">{f.a}</p></div>
              </div>
            </Card>
          ))}
        </div>
        {more && (
          <p className="mt-8 text-center">
            <Link href="/faq" className="inline-flex items-center gap-1.5 font-heading font-extrabold text-base text-foreground underline underline-offset-4 hover:text-primary">{moreLabel}<ArrowRight aria-hidden size={16} /></Link>
          </p>
        )}
      </div>
    </Section>
  )
}
