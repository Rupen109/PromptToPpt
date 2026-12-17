import { Zap } from '@prompttoppt/ui/icons'
import type { Metadata } from 'next'
import { HOME_DESCRIPTION, withShare } from '@/lib/seo'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { HeroSection } from '@/components/sections/HeroSection'
import { LiveSimulatorSection } from '@/components/sections/LiveSimulatorSection'
import { ModalitiesSection } from '@/components/sections/ModalitiesSection'
import StudioMockupSection from '@/components/sections/StudioMockupSection'
import WorkflowSection from '@/components/sections/WorkflowSection'
import { TemplatesSection } from '@/components/sections/TemplatesSection'
import { PricingSection } from '@/components/sections/PricingSection'
import FaqSection from '@/components/sections/FaqSection'
import { ReviewsSection } from '@/components/sections/ReviewsSection'
import { loadFreePlanLine } from '@/lib/plans'

export const metadata: Metadata = withShare({
  // "Free" leads (owner, 2026-12-17): making and editing decks with AI is free; downloading is on paid plans, as the hero's free-plan line and the FAQ say
  // brand first, like the brand results people see for other tools (owner 2026-12-17: a search for "slidesdone" should show SlidesDone's own result)
  title: { absolute: 'SlidesDone: Free AI Presentation Maker & PPT Generator' },
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: '/',
  },
})

export default async function HomePage() {
  const freeLine = await loadFreePlanLine()
  return (
    <div className="flex flex-col min-h-screen bg-background font-sans text-foreground selection:bg-highlight selection:text-foreground">
      {/* ─── Top Promo Banner ─── */}
      <div className="bg-secondary text-foreground border-b-2 border-foreground text-center min-h-[38px] py-1.5 sm:py-2 px-4 font-heading text-xs sm:text-sm font-extrabold flex flex-nowrap sm:flex-wrap justify-center items-center gap-x-3 gap-y-2 relative z-50">
        <span className="inline-flex items-center gap-1.5 min-w-0"><Zap aria-hidden size={14} className="shrink-0" /><span className="sm:hidden">New: make a deck from any file or link</span><span className="hidden sm:inline">New: make a deck from a PDF, Word, Excel or PowerPoint file, an email, a shared Google Doc, a web page, your own recording or a YouTube transcript</span></span>
        <Link href="/signup" className="inline-flex shrink-0 items-center bg-foreground text-white py-1 px-3 pointer-coarse:min-h-11 pointer-coarse:px-4 rounded-sm text-xs font-bold uppercase hover:bg-slate-800 transition-colors">Try Free</Link>
      </div>

      <Header />
      
      <main>
        <HeroSection freeLine={freeLine} />
        <LiveSimulatorSection />
        {/* "Trusted by" logos are left out until there are real customers to show (components/sections/TrustedBySection.tsx is kept for then) */}
        <ModalitiesSection />
        <StudioMockupSection />
        <WorkflowSection />
        <TemplatesSection />
        <PricingSection />
        <FaqSection more />
        <ReviewsSection />
      </main>
      <Footer />
    </div>
  )
}
