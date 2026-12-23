import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from '@prompttoppt/ui/logo'
import { Instagram, Linkedin, Youtube } from '@prompttoppt/ui/icons'
import { SOCIAL_LINKS } from '@/lib/seo'
import { DESIGNS_NEWEST_FIRST } from '@prompttoppt/theme'
import { SEARCH_PHRASE } from '@/lib/template-seo'

/** each free .pptx download (round 11, `freeDownload`) by the name people search for, on every page (owner 2026-12-17: "in header and footer add the free templates download links") */
const FREE_DOWNLOAD_LINKS: [string, string][] = [
  ['All free downloadable templates', '/free-ppt-templates'],
  ...DESIGNS_NEWEST_FIRST.filter((d) => d.freeDownload).map((d) => [`${SEARCH_PHRASE[d.id] ?? d.name} template`, `/templates/${d.id}`] as [string, string]),
]

/** X's own mark (the lucide set only has the old bird) */
const XMark = () => <svg aria-hidden viewBox="0 0 24 24" width={16} height={16} fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
const ICON: Record<(typeof SOCIAL_LINKS)[number]['name'], ReactNode> = {
  LinkedIn: <Linkedin aria-hidden size={16} />, Instagram: <Instagram aria-hidden size={16} />, YouTube: <Youtube aria-hidden size={16} />, X: <XMark />,
}

const COLS = [
  { title: 'Product', links: [['Ingestion Modes', '/#modalities'], ['Interactive Studio', '/#studio'], ['Curated Templates', '/templates'], ['Morph animation templates', '/morph-animation-templates'], ['AI PPT maker', '/ai-ppt-maker'], ['AI slide maker', '/ai-slide-maker'], ['Gemini PPT maker', '/gemini-ppt-maker'], ['PPT topics', '/ppt-topics'], ['AI pitch deck generator', '/ai-pitch-deck-generator'], ['Alternatives', '/alternatives'], ['SaaS Pricing', '/pricing']] },
  { title: 'Resources', links: [['About SlidesDone', '/about'], ['FAQ', '/faq'], ['Blog', '/blog'], ['Trending', '/trending'], ['How we write the news', '/how-we-write-the-news'], ['Guides: how to use SlidesDone', '/guides'], ['Free tools', '/free-tools'], ['Support', '/support']] },
  { title: 'Formats & Sources', links: [['PDF & PowerPoint input', '/#modalities'], ['Word to PPT', '/free-tools/word-to-ppt'], ['Excel to PPT', '/free-tools/excel-to-ppt'], ['URL to PPT', '/free-tools/url-to-ppt'], ['Image to PPT', '/free-tools/image-to-ppt'], ['Video to PPT', '/free-tools/video-to-ppt'], ['Speaker notes generator', '/free-tools/speaker-notes-generator'], ['PPT summarizer', '/free-tools/ppt-summarizer'], ['Compress PDF', '/free-tools/compress-pdf'], ['PDF to JPG', '/free-tools/pdf-to-jpg']] },
] as const

// the pages a payment provider (Razorpay) checks are all here, in one row: contact, about, pricing, terms, privacy, refunds
const LEGAL_LINKS = [['Contact us', '/support'], ['About us', '/about'], ['Pricing', '/pricing'], ['Terms of Service', '/terms'], ['Privacy Policy', '/privacy'], ['Cancellation & refunds', '/refunds'], ['Shipping & delivery', '/shipping'], ['Cookie notice', '/cookies']] as const

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-white border-t-2 border-foreground px-5 md:px-10 pt-14">
      {/* the name, edge to edge, behind everything in the footer (decoration: the logo above already names the site, so screen readers skip it) */}
      <div aria-hidden className="pointer-events-none select-none absolute inset-x-0 bottom-0 flex justify-center">
        <span className="font-heading font-extrabold whitespace-nowrap leading-none tracking-[-0.045em]"
          style={{ fontSize: '18.2vw', transform: 'translateY(17%)', color: 'transparent', backgroundImage: 'linear-gradient(180deg, #d3dcfa 0%, #e6ecfc 60%, rgba(255,255,255,0) 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>
          SlidesDone
        </span>
      </div>
      <div className="relative max-w-[1200px] mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10 sm:gap-10 pb-12 border-b-2 border-[#f1f5f9]">
          <div className="flex flex-col gap-4 items-start col-span-2 md:col-span-4 lg:col-span-1">
            <Link href="/" aria-label="SlidesDone home" className="pointer-coarse:py-1"><Logo size={32} /></Link>
            <p className="text-xs leading-5 text-[#475569] max-w-[270px]">Vibrant AI presentation maker for venture decks, executive board reviews and fast product storytelling.</p>
            <nav aria-label="SlidesDone on social media">
              <ul className="flex gap-2">
                {SOCIAL_LINKS.map((l) => (
                  <li key={l.name}>
                    <a href={l.url} target="_blank" rel="me noopener noreferrer" aria-label={`SlidesDone on ${l.name}`} title={`SlidesDone on ${l.name}`}
                      className="flex h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11 items-center justify-center rounded-xl border-2 border-foreground bg-white text-foreground hover:bg-[#f8f9fc] hover:text-primary transition-colors">
                      {ICON[l.name]}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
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
        {/* the free template collections are linked from the home page and /ai-ppt-maker (LinkRows), not here: the footer list was too long (owner 2026-12-23) */}
        <nav aria-labelledby="footer-downloads" className="py-8 border-b-2 border-[#f1f5f9]">
          <h5 id="footer-downloads" className="font-heading font-extrabold text-xs uppercase tracking-[0.6px] text-foreground mb-3">Free PPT templates to download, no sign-up</h5>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 pointer-coarse:gap-y-0 max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-4">
            {FREE_DOWNLOAD_LINKS.map(([label, href]) => <li key={href}><Link href={href} className="font-heading font-bold text-xs leading-4 text-[#475569] hover:text-primary transition-colors inline-block pointer-coarse:py-3.5">{label}</Link></li>)}
          </ul>
        </nav>
        <div className="py-8 flex flex-col sm:flex-row items-center justify-between gap-3 font-heading font-bold text-xs text-[#475569]">
          <span>© {new Date().getFullYear()} SlidesDone. All rights reserved.</span>
          {/* the Twelve Tools directory badge (the owner listed SlidesDone there 2026-12-22); the listing goes live once this link is on the page */}
          <a href="https://twelve.tools" target="_blank" rel="noopener" className="inline-block pointer-coarse:py-1">
            {/* eslint-disable-next-line @next/next/no-img-element -- a third-party badge, served as is */}
            <img src="https://twelve.tools/badge2-dark.svg" alt="Featured on Twelve Tools" width="148" height="40" loading="lazy" />
          </a>
          <span className="flex gap-6"><Link href="/pricing" className="text-[#475569] hover:text-primary inline-block pointer-coarse:py-3.5">Pricing</Link><Link href="/templates" className="text-[#475569] hover:text-primary inline-block pointer-coarse:py-3.5">Templates</Link><Link href="/login" className="text-[#475569] hover:text-primary inline-block pointer-coarse:py-3.5">Log in</Link></span>
        </div>
      </div>
    </footer>
  )
}
