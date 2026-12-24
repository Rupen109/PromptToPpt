import type { Photo } from '@prompttoppt/theme'
import type { SlideContent } from '@prompttoppt/validation'
import { pictureRequests } from '../generation/picture-requests.ts'
import { openPictureSession, type PickerDeps } from '../pictures/pick.ts'

/**
 * Library photos for slides whose words were written outside our own generator. By slide: the photo; null = this slide takes one and none fitted; undefined = it takes none.
 * No model is asked: the writer gave the search words of a picture slide, and `topic` finds the rest.
 */
export async function findPictures(userId: string, contents: SlideContent[], about: { topic: string; category: string }, deps: Partial<PickerDeps> = {}): Promise<(Photo | null | undefined)[]> {
  const picks: (Photo | null | undefined)[] = contents.map(() => undefined)
  const wanted = pictureRequests(contents, { slides: contents.map((c) => (c.layout === 'split-image-text' ? { imageQuery: c.imagePrompt } : { imageIntent: about.topic })) }, { topic: about.topic, category: about.category as never })
  if (!wanted.length) return picks
  const session = await openPictureSession({ userId }, { gateway: null, ...deps })
  try {
    for (const x of wanted) session.add(x.req)
    const found = await Promise.all(wanted.map((x) => session.result(x.index)))
    wanted.forEach((x, k) => { const p = found[k]; picks[x.index] = p ? { src: p.src, alt: p.alt, ...(p.attribution ? { attribution: p.attribution } : {}) } : null })
  } finally {
    session.close()
  }
  return picks
}

/** A picture slide no photo was found for: a plain text slide, never an empty frame. */
export const asTextSlide = (c: Extract<SlideContent, { layout: 'split-image-text' }>): SlideContent => ({ layout: 'title-body', title: c.title, bullets: c.bullets, speakerNotes: c.speakerNotes, sources: [] })
