import { describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { composeSlide, designById, SAMPLES } from '@prompttoppt/theme'
import type { Presentation } from '@prompttoppt/validation'
import { buildPptx } from './pptx.ts'

/** The category slide types export as they are drawn: a funnel's stages are trapezoids (not rectangles), and a knowledge check's answer still appears on a click. */
const deckOf = (layout: string): Presentation => {
  const d = designById('strategy-keystone')!
  let n = 0
  const slide = composeSlide(SAMPLES.find((s) => s.layout === layout)!, d.theme, '16:9', () => `e${n++}`)
  return { schemaVersion: 1, id: 'p', title: 'T', aspectRatio: '16:9', language: 'en', theme: d.theme, sources: [], slides: [{ id: 's1', locked: false, validation: { status: 'passed', issues: [] }, ...slide }] } as Presentation
}
const slideXml = async (deck: Presentation) => strFromU8(unzipSync(new Uint8Array(await buildPptx(deck, async () => null)))['ppt/slides/slide1.xml']!)

describe('PowerPoint export of the category slide types', () => {
  it('a funnel exports its stages as free-form trapezoids, one per stage', async () => {
    const xml = await slideXml(deckOf('funnel'))
    expect((xml.match(/<a:custGeom>/g) ?? []).length).toBeGreaterThanOrEqual(5)
  })
  it('a knowledge check exports with its click animation (the answer appears on a click)', async () => {
    const xml = await slideXml(deckOf('quiz'))
    expect(xml).toContain('<p:timing>')
    expect(xml).toMatch(/nodeType="clickEffect"/)
  })
})
