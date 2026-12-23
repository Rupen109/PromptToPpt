import type { Metadata } from 'next'
import { HOME_DESCRIPTION, withShare } from '@/lib/seo'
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
      {/* (no promo bar above the header: the owner removed it 2026-12-24, it looked heavy on every screen size) */}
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
