import { isNewMorphTemplate, type MorphTemplate } from '@prompttoppt/theme/morph-templates'
import { previewSlides } from '@/lib/morph-demos'
import { NewTag } from '@/components/morph/NewTag'
import { MorphPreviewLazy } from '@/components/morph/MorphPreviewLazy'
import { EDITOR_URL } from '@/lib/env'

/**
 * The previews of some Morph templates, each with what it is best for and its scenes. Server side: the page carries each template's still and scene titles only; the
 * composed scenes are fetched when the preview is about to be used (MorphPreviewLazy), so a family page is no longer megabytes of preview data.
 */
export function TemplateShowcase({ templates, headingLevel = 3 }: { templates: readonly MorphTemplate[]; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as 'h2' | 'h3'
  return (
    <div className="flex flex-col gap-16">
      {templates.map((tpl) => {
        const { titles } = previewSlides(tpl.id)
        return (
          <article key={tpl.id} id={tpl.id} aria-labelledby={`${tpl.id}-h`} className="grid gap-6 lg:grid-cols-[1.45fr_1fr] items-start scroll-mt-24">
            <MorphPreviewLazy id={tpl.id} name={`${tpl.name} template`} titles={titles} background={tpl.background} />
            <div>
              <H id={`${tpl.id}-h`} className="font-heading font-extrabold text-2xl text-foreground">{tpl.name} Morph template</H>
              {isNewMorphTemplate(tpl) && <p className="mt-2"><NewTag /></p>}
              <p className="mt-1 font-semibold text-primary">{tpl.tagline}</p>
              <p className="mt-3 text-[#475569] leading-6">{tpl.description}</p>
              <h4 className="mt-5 font-heading font-extrabold text-sm uppercase tracking-wide text-foreground">Best for</h4>
              {tpl.audience && <p className="mt-2 text-sm text-[#475569] leading-6">{tpl.audience}</p>}
              <ul className="mt-3 flex flex-wrap gap-2">{tpl.topics.slice(0, 10).map((t) => <li key={t} className="rounded-full border-2 border-foreground bg-white px-3 py-1 text-sm font-semibold capitalize">{t}</li>)}</ul>
              <h4 className="mt-5 font-heading font-extrabold text-sm uppercase tracking-wide text-foreground">{tpl.scenes.length} scenes</h4>
              <p className="mt-2 text-sm text-[#475569] leading-6">{[...new Set(tpl.scenes.map((s) => s.title))].join(' · ')}</p>
              <a href={`${EDITOR_URL}/?morphTemplate=${encodeURIComponent(tpl.id)}`} data-testid="use-template" className="mt-6 inline-flex items-center gap-2 bg-primary text-white font-heading font-extrabold px-6 py-3 rounded-xl border-2 border-foreground shadow-[3px_3px_0_0_#0f172a]">Use this template<span className="sr-only"> ({tpl.name})</span></a>
              <p className="mt-2 text-xs text-[#475569]">Gold and Premium plans. Tell us your topic and the AI writes the words; the layout, pictures and movement are the template&apos;s.</p>
            </div>
          </article>
        )
      })}
    </div>
  )
}
