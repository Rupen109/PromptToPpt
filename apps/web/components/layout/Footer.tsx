import Link from 'next/link'
import { Logo } from '@prompttoppt/ui/logo'

const COLS = [
  { title: 'Product', links: [['Ingestion Modes', '/#modalities'], ['Interactive Studio', '/#studio'], ['Curated Templates', '/templates'], ['Morph animation templates', '/morph-animation-templates'], ['AI PPT maker', '/ai-ppt-maker'], ['AI pitch deck generator', '/ai-pitch-deck-generator'], ['Alternatives', '/alternatives'], ['SaaS Pricing', '/pricing']] },
  { title: 'Resources', links: [['About SlidesDone', '/about'], ['FAQ', '/faq'], ['Blog', '/blog'], ['Trending', '/trending'], ['How we write the news', '/how-we-write-the-news'], ['Guides: how to use SlidesDone', '/guides'], ['Free tools', '/free-tools'], ['Support', '/support']] },
  { title: 'Formats & Sources', links: [['PDF & PowerPoint input', '/#modalities'], ['Website link sources', '/#modalities'], ['Animated templates', '/templates'], ['Export on Pro & Gold', '/pricing']] },
] as const

// the pages a payment provider (Razorpay) checks are all here, in one row: contact, about, pricing, terms, privacy, refunds
const LEGAL_LINKS = [['Contact us', '/support'], ['About us', '/about'], ['Pricing', '/pricing'], ['Terms of Service', '/terms'], ['Privacy Policy', '/privacy'], ['Cancellation & refunds', '/refunds'], ['Shipping & delivery', '/shipping'], ['Cookie notice', '/cookies']] as const

export function Footer() {
  return (
    <footer className="bg-white border-t-2 border-foreground px-5 md:px-10 pt-14">
      <div className="max-w-[1200px] mx-auto">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-10 sm:gap-10 pb-12 border-b-2 border-[#f1f5f9]">
          <div className="flex flex-col gap-4 items-start col-span-2 lg:col-span-1">
            <Link href="/" aria-label="SlidesDone home" className="pointer-coarse:py-1"><Logo size={32} /></Link>
            <p className="text-xs leading-5 text-[#475569] max-w-[270px]">Vibrant AI presentation maker for venture decks, executive board reviews and fast product storytelling.</p>
          </div>
          {COLS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h5 className="font-heading font-extrabold text-xs uppercase tracking-[0.6px] text-foreground mb-3">{c.title}</h5>
              <ul className="flex flex-col gap-2 pointer-coarse:gap-0">
                {c.links.map(([label, href]) => <li key={label}><Link href={href} className="font-heading font-bold text-xs leading-4 text-[#475569] hover:text-primary transition-colors inline-block pointer-coarse:py-3.5">{label}</Link></li>)}
              </ul>
            </nav>
          ))}
          <div>
            <h5 className="font-heading font-extrabold text-xs uppercase tracking-[0.6px] text-foreground mb-3">Trust & Privacy</h5>
            <p className="text-xs leading-4 text-[#475569] max-w-[270px] mb-3">Your decks and sources are private to your account, and never go into analytics tools.</p>
            <ul className="flex flex-col gap-2 pointer-coarse:gap-0">
              {LEGAL_LINKS.map(([label, href]) => <li key={href}><Link href={href} className="font-heading font-bold text-xs leading-4 text-[#475569] hover:text-primary transition-colors inline-block pointer-coarse:py-3.5">{label}</Link></li>)}
            </ul>
          </div>
        </div>
        <div className="py-8 flex flex-col sm:flex-row items-center justify-between gap-3 font-heading font-bold text-xs text-[#475569]">
          <span>© {new Date().getFullYear()} SlidesDone. All rights reserved.</span>
          <span className="flex gap-6"><Link href="/pricing" className="text-[#475569] hover:text-primary inline-block pointer-coarse:py-3.5">Pricing</Link><Link href="/templates" className="text-[#475569] hover:text-primary inline-block pointer-coarse:py-3.5">Templates</Link><Link href="/login" className="text-[#475569] hover:text-primary inline-block pointer-coarse:py-3.5">Log in</Link></span>
        </div>
      </div>
    </footer>
  )
}
