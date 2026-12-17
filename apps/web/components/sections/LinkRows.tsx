import Link from 'next/link'
import { LANDINGS } from '@/lib/template-landing'

/**
 * Two rows of plain links, drawn on the server, for the pages that should pass readers (and search engines) on to the template collections and the "X to PPT" tools:
 * the home page and /ai-ppt-maker linked to none of them in their own content (SEO keyword audit 2026-12-17, G1).
 */

const CHIP = 'inline-flex min-h-11 items-center rounded-full border-2 border-foreground bg-white px-4 py-2 text-sm font-bold text-foreground hover:bg-secondary'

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
  ['AI speaker notes generator', '/free-tools/speaker-notes-generator'],
  ['PPT summarizer', '/free-tools/ppt-summarizer'],
]

export function LinkRow({ title, links, id, className = '' }: { title: string; links: readonly (readonly [string, string])[]; id: string; className?: string }) {
  return (
    <nav aria-labelledby={id} className={className}>
      <h3 id={id} className="font-heading font-extrabold text-lg text-foreground">{title}</h3>
      <ul className="mt-3 flex flex-wrap gap-2.5">
        {links.map(([label, href]) => <li key={href} className="list-none"><Link href={href} className={CHIP}>{label}</Link></li>)}
      </ul>
    </nav>
  )
}
