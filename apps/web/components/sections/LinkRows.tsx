import Link from 'next/link'
import { ChevronRight } from '@prompttoppt/ui/icons'
import { ShowAllLinks } from './ShowAllLinks'
import { LANDINGS } from '@/lib/template-landing'

/**
 * Two rows of plain links, drawn on the server, for the pages that should pass readers (and search engines) on to the template collections and the "X to PPT" tools:
 * the home page and /ai-ppt-maker linked to none of them in their own content (SEO keyword audit 2026-12-17, G1).
 */

// desktops: a row of ink pills. Phones and tablets: light tiles in a tidy grid (phones: two columns when every label is short; tablets: two or three), the first few shown and the rest one tap away
// (a wall of 15-20 stacked pills took two screens). Every link is in the page's HTML either way, so readers and search engines get the same links.
const CHIP = 'inline-flex min-h-11 items-center rounded-full border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-foreground hover:bg-secondary max-lg:w-full max-lg:justify-between max-lg:gap-2 max-lg:rounded-xl max-lg:border max-lg:border-slate-200 max-lg:px-3.5 max-lg:py-2.5 max-lg:text-[13px] max-lg:font-semibold max-lg:leading-snug max-lg:shadow-[0_1px_0_0_rgba(15,23,42,0.04)]'

/** every free template collection, the free-download templates and the Morph templates */
export const COLLECTION_LINKS: readonly (readonly [string, string])[] = [
  ['Free PPT templates to download', '/free-ppt-templates'],
  ...LANDINGS.map((l) => [`Free ${l.keyword}`, `/free-templates/${l.slug}`] as const),
  ['Free Morph PowerPoint templates', '/morph-animation-templates'],
]

/** the tools that turn something into a PPT, named the way people search for them (KEYWORDS.md §3) */
export const MAKE_FROM_LINKS: readonly (readonly [string, string])[] = [
  ['Text to PPT', '/free-tools/text-to-ppt'],
  ['PDF to PPT with AI', '/free-tools/pdf-to-presentation'],
  ['Word to PPT', '/free-tools/word-to-ppt'],
  ['Excel to PPT', '/free-tools/excel-to-ppt'],
  ['ChatGPT to PPT', '/free-tools/chatgpt-to-ppt'],
  ['Notes to PPT', '/free-tools/notes-to-ppt'],
  ['Image to PPT', '/free-tools/image-to-ppt'],
  ['URL to PPT', '/free-tools/url-to-ppt'],
  ['YouTube to PPT', '/free-tools/youtube-to-ppt'],
  ['Video to PPT', '/free-tools/video-to-ppt'],
  ['PDF to PPT converter', '/free-tools/pdf-to-ppt'],
  ['Presentation outline generator', '/free-tools/presentation-outline-generator'],
  ['Presentation topic generator', '/free-tools/presentation-topic-generator'],
  ['PPT topic lists', '/ppt-topics'],
  ['AI speaker notes generator', '/free-tools/speaker-notes-generator'],
  ['PPT summarizer', '/free-tools/ppt-summarizer'],
]

export function LinkRow({ title, links, id, className = '' }: { title: string; links: readonly (readonly [string, string])[]; id: string; className?: string }) {
  const twoCols = links.every(([label]) => label.length <= 22)
  const first = twoCols ? 12 : 8 // what a phone or tablet shows before "Show all" (whole rows: 6 × 2 or 4 × 3; 8 × 1 or 4 × 2)
  const folds = links.length - first > 1
  return (
    <nav aria-labelledby={id} className={className}>
      <h3 id={id} className="font-heading font-extrabold text-lg text-foreground">{title}</h3>
      {/* drawn on the server (the link data never goes to the browser); "Show all" only sets data-all on the list */}
      <ul id={`${id}-list`} className={`group mt-3 flex flex-wrap gap-2.5 max-lg:grid max-lg:gap-2 ${twoCols ? 'max-sm:grid-cols-2 sm:max-lg:grid-cols-3' : 'max-sm:grid-cols-1 sm:max-lg:grid-cols-2'}`}>
        {links.map(([label, href], i) => (
          <li key={href} className={`list-none ${folds && i >= first ? 'max-lg:hidden max-lg:group-data-[all]:block' : ''}`}>
            <Link href={href} className={CHIP}>{label}<ChevronRight aria-hidden size={16} className="shrink-0 text-slate-400 lg:hidden" /></Link>
          </li>
        ))}
      </ul>
      {folds && <ShowAllLinks list={`${id}-list`} count={links.length} />}
    </nav>
  )
}
