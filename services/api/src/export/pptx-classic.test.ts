import { describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { elementSchema, type Presentation } from '@prompttoppt/validation'
import { DESIGNS, templateSlides } from '@prompttoppt/theme'
import { buildPptx } from './pptx.ts'
import { makeDeck, signUp } from '../test-utils.ts'

/** the Classic Corporate templates in PowerPoint: the ruled table keeps only its row lines, and the title's line, band or bar is there on every slide */
const slidesOf = async (deck: Presentation) => {
  const files = unzipSync(new Uint8Array(await buildPptx(deck, async () => null)))
  return Object.keys(files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0])).map((f) => strFromU8(files[f]!))
}
const edges = (x: string) => {
  const cell = x.match(/<a:tc\b[\s\S]*?<\/a:tc>/)![0]
  return Object.fromEntries(['L', 'R', 'T', 'B'].map((s) => [s, /<a:solidFill>/.test(cell.match(new RegExp(`<a:ln${s}\\b[\\s\\S]*?</a:ln${s}>`))?.[0] ?? '')]))
}

describe('PowerPoint export of the classic templates', () => {
  it('table lines: rows only, or every edge', async () => {
    const u = await signUp('cl'); const { doc } = await makeDeck(u.id, 1)
    const xml = async (o: object) => (await slidesOf({ ...doc, slides: [{ ...doc.slides[0]!, elements: [elementSchema.parse({ type: 'table', id: 't', x: 100, y: 100, width: 1400, height: 500, header: ['A', 'B'], rows: [['1', '2']], borderColor: '#112233', ...o })] }] }))[0]!
    expect(edges(await xml({ borderLines: 'rows' }))).toEqual({ L: false, R: false, T: true, B: true })
    expect(edges(await xml({ borderLines: 'grid' }))).toEqual({ L: true, R: true, T: true, B: true })
    expect(edges(await xml({}))).toEqual({ L: true, R: true, T: true, B: true })
  })

  it('each sample deck exports whole: every slide, its title, its tables as real tables', async () => {
    const u = await signUp('cl'); const { doc } = await makeDeck(u.id, 1)
    for (const d of DESIGNS.filter((x) => x.category === 'classic')) {
      let n = 0
      const t = templateSlides(d.id, '16:9', () => `e${n++}`, 'https://example.test')!
      const xml = await slidesOf({ ...doc, theme: d.theme, slides: t.slides.map((s, i) => ({ ...doc.slides[0]!, ...s, id: `s${i}` })) })
      expect(xml, d.id).toHaveLength(t.slides.length)
      t.slides.forEach((s, i) => {
        const shapes = s.elements.filter((e) => e.type === 'shape').length
        expect((xml[i]!.match(/<p:sp>/g) ?? []).length, `${d.id} slide ${i + 1}`).toBeGreaterThanOrEqual(shapes)
        expect(xml[i]!.includes('<a:tbl>'), `${d.id} slide ${i + 1}`).toBe(s.elements.some((e) => e.type === 'table'))
      })
    }
  })
})
