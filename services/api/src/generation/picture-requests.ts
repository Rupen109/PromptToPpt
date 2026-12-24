import type { Outline, PromptAnalysis, SlideContent } from '@prompttoppt/validation'
import type { PictureRequest } from '../pictures/pick.ts'
import { textOf } from './quality.ts'

/**
 * The picture each slide needs (if any). `nth` counts layouts in slide order and decides the alternating shape of big-number slides, so a request for slide N is the same
 * whether it is built from the first N slides (while later ones are still being written) or from the whole deck.
 */
export function pictureRequests(contents: SlideContent[], outline: { slides: readonly Partial<Pick<Outline['slides'][number], 'imageIntent' | 'imageQuery'>>[] }, analysis: Pick<PromptAnalysis, 'topic' | 'category'>): { index: number; req: PictureRequest }[] {
  const wanted: { index: number; req: PictureRequest }[] = []
  const nthOf: Record<string, number> = {}
  contents.forEach((c, index) => {
    const nth = (nthOf[c.layout] = (nthOf[c.layout] ?? -1) + 1)
    const aspect = c.layout === 'quote' ? 'tall' : c.layout === 'big-number' ? (nth % 2 === 0 ? 'square' : null) : c.layout === 'split-image-text' ? 'standard' : ['title', 'thank-you', 'section-divider'].includes(c.layout) ? 'wide' : null
    if (!aspect) return
    const entry = outline.slides[index]
    const intent = entry?.imageIntent || (c.layout === 'split-image-text' ? c.imagePrompt : '') || ('title' in c && c.title ? c.title : analysis.topic)
    wanted.push({ index, req: { slideIndex: index, layout: c.layout, title: ('title' in c && c.title) || analysis.topic, text: textOf(c).join(' ').slice(0, 600), intent: String(intent).slice(0, 200), topic: analysis.topic, category: analysis.category ?? 'strategy', aspect, ...(entry?.imageQuery ? { query: entry.imageQuery } : {}) } })
  })
  return wanted
}
