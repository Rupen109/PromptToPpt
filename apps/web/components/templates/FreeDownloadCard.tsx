import { Download, ExternalLink, Type } from '@prompttoppt/ui/icons'
import { API_URL } from '@/lib/env'
import { cn } from '@/components/ui/cn'

/** The API address that streams a free template's .pptx (services/api routes/free-templates.ts): no login, limited per connection. */
export const freeDownloadUrl = (id: string) => `${API_URL.replace(/\/+$/, '')}/api/v1/free-templates/${encodeURIComponent(id)}/download`
/** A font's page on Google Fonts (every template font is a Google font: packages/theme kits.ts FONT_PAIRS) */
export const googleFontUrl = (family: string) => `https://fonts.google.com/specimen/${family.trim().replace(/\s+/g, '+')}`

/**
 * "Download free .pptx" for a FREE DOWNLOAD template (designs flagged `freeDownload`). A plain link, so it works without JavaScript; `rel=nofollow` keeps crawlers
 * on the page instead of the file. Everything it says is true of the file: no account, the template's slides carry no SlidesDone mark (one separate credit slide at
 * the end says where it came from, and can be deleted), and it is a PowerPoint file. Server component: no client code.
 */
export function FreeDownloadCard({ id, name, fonts, className }: { id: string; name: string; fonts: { heading: string; body: string }; className?: string }) {
  const sameFont = fonts.heading === fonts.body
  return (
    <section aria-label={`Download ${name} free`} className={cn('rounded-3xl border-2 border-foreground bg-white p-6 shadow-[4px_5px_0_0_#181b25]', className)}>
      <p className="font-heading font-extrabold text-xs tracking-wide uppercase text-primary">Free download</p>
      <p className="mt-1 font-heading font-extrabold text-xl text-foreground">{name} PowerPoint template</p>
      <a
        href={freeDownloadUrl(id)}
        rel="nofollow"
        className="group mt-4 inline-flex h-14 max-sm:h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-foreground bg-accent px-6 font-heading text-sm font-extrabold uppercase tracking-[0.6px] text-white shadow-[3px_4px_0_0_#181b25] transition-[transform,box-shadow] duration-200 hover:shadow-[6px_8px_0_0_#181b25] motion-safe:hover:-translate-x-[3px] motion-safe:hover:-translate-y-1 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Download aria-hidden size={18} strokeWidth={2.5} />
        Download free .pptx
      </a>
      <p className="mt-3 text-sm font-semibold text-foreground">Without sign-up or login · No watermark on your slides · Opens in PowerPoint</p>
      <p className="mt-1 text-xs leading-5 font-medium text-[#475569]">The file ends with one separate credit slide saying it was made with SlidesDone. Delete it whenever you like.</p>
      <div className="mt-5 border-t-2 border-dashed border-slate-200 pt-4">
        <p className="flex items-center gap-2 font-heading font-extrabold text-sm text-foreground"><Type aria-hidden size={16} /> {sameFont ? 'Font' : 'Fonts'} (free on Google Fonts)</p>
        <ul className="mt-2 flex flex-col gap-1.5 text-sm font-medium text-[#475569]">
          {(sameFont ? [[fonts.heading, 'headings and text']] : [[fonts.heading, 'headings'], [fonts.body, 'text']]).map(([family, use]) => (
            <li key={`${family}-${use}`}>
              <a href={googleFontUrl(family!)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-2 hover:no-underline">
                {family}<ExternalLink aria-hidden size={12} /><span className="sr-only"> (opens Google Fonts in a new tab)</span>
              </a>{' '}
              <span>for {use}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs leading-5 font-medium text-[#475569]">Install them before you open the file, or PowerPoint shows a similar font instead.</p>
      </div>
    </section>
  )
}
