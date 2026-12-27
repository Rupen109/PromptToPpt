import Link from 'next/link'
import { Logo } from '@prompttoppt/ui/logo'
import { DesktopAuth } from './AuthActions'
import { HeaderFit } from './HeaderFit'
import { LanguageSelect } from './LanguageSelect'
import { MobileNav } from './MobileNav'
import { FeaturesMenu, ResourcesMenu, TemplatesMenu } from './NavMenus'
import { CATEGORIES, DESIGNS_NEWEST_FIRST } from '@prompttoppt/theme'
import { LANDINGS, landingDesigns } from '@/lib/template-landing'

const LINK = 'relative inline-flex items-center rounded-lg px-3 py-2 font-heading font-bold text-sm text-[#475569] whitespace-nowrap transition-colors hover:bg-[#f1f5f9] hover:text-primary'

export function Header() {
  // plain data only: the header is on every page, so the menu must not import the template designs itself
  const collections = LANDINGS.map((l) => ({
    href: `/free-templates/${l.slug}`, label: `Free ${l.keyword}`, blurb: l.blurb ?? CATEGORIES.find((c) => c.id === l.category)?.blurb ?? '',
    designs: landingDesigns(l, DESIGNS_NEWEST_FIRST).slice(0, 6).map((d) => ({ id: d.id, name: d.name, tagline: d.tagline })),
  }))
  // the free .pptx downloads (round 11, `freeDownload`): first in the Templates menu, owner 2026-12-17 ("in templates top > free downloadable templates")
  const freeDownloads = {
    href: '/free-ppt-templates', label: 'Free downloadable templates', blurb: 'PowerPoint templates you can download free: the .pptx file, with no sign-up and no login. One for every kind of deck.',
    designs: DESIGNS_NEWEST_FIRST.filter((d) => d.freeDownload).slice(0, 6).map((d) => ({ id: d.id, name: d.name, tagline: d.tagline })),
  }
  return (
    <header className="sticky top-0 z-50 bg-white md:bg-white/95 md:backdrop-blur-md border-b-2 border-foreground">
      <HeaderFit className="relative max-w-[1280px] mx-auto h-16 sm:h-20 px-4 sm:px-5 md:px-10 flex items-center justify-between gap-3 sm:gap-6">
        <Link href="/" aria-label="SlidesDone home" translate="no" className="shrink-0"><Logo size={38} /></Link>

        <nav className="hidden xl:flex xl:group-data-[fit]/fit:hidden items-center gap-1" aria-label="Main">
          <FeaturesMenu />
          <TemplatesMenu items={collections} free={freeDownloads} />
          <Link href="/pricing" className={LINK}>Pricing</Link>
          <ResourcesMenu />
          <Link href="/support" className={LINK}>Support</Link>
        </nav>

        <div className="flex items-center gap-3 md:gap-4">
          <div className="hidden sm:block"><LanguageSelect /></div>
          <DesktopAuth />
          <MobileNav collections={[freeDownloads, ...collections].map(({ href, label }) => ({ href, label }))} />
        </div>
      </HeaderFit>
    </header>
  )
}
