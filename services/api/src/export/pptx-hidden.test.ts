import { describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { elementSchema, type Presentation } from '@prompttoppt/validation'
import { buildPptx } from './pptx.ts'
import { makeDeck, signUp } from '../test-utils.ts'

describe('PowerPoint export and objects switched off in the Selection pane', () => {
  it('leaves a hidden object out of the file and keeps the visible ones', async () => {
    const u = await signUp('hid'); const { doc } = await makeDeck(u.id, 2)
    const text = (id: string, words: string, y: number, hidden?: boolean) => elementSchema.parse({ type: 'text', id, role: 'body', x: 100, y, width: 900, height: 100, fontSize: 40, color: 'textPrimary', align: 'left', valign: 'top', paragraphs: [{ runs: [{ text: words }] }], ...(hidden ? { hidden: true } : {}) })
    const deck: Presentation = { ...doc, slides: [{ ...doc.slides[0]!, elements: [text('a', 'Visible words here', 100), text('b', 'Secret words here', 300, true)] }] }
    const files = unzipSync(new Uint8Array(await buildPptx(deck, async () => null)))
    const xml = strFromU8(files['ppt/slides/slide1.xml']!)
    expect(xml).toContain('Visible words here')
    expect(xml).not.toContain('Secret words here')
  })
})

describe('PowerPoint export and slides hidden in Present', () => {
  it('a hidden slide is in the file and marked hidden (show="0"), as PowerPoint does; the others are not', async () => {
    const u = await signUp('hidslide'); const { doc } = await makeDeck(u.id, 3)
    const deck: Presentation = { ...doc, slides: doc.slides.map((s, i) => (i === 1 ? { ...s, hidden: true } : s)) }
    const files = unzipSync(new Uint8Array(await buildPptx(deck, async () => null)))
    expect(Object.keys(files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))).toHaveLength(3)
    expect(strFromU8(files['ppt/slides/slide2.xml']!)).toMatch(/<p:sld[^>]*show="0"/)
    expect(strFromU8(files['ppt/slides/slide1.xml']!)).not.toMatch(/show="0"/)
  })
})

describe('glowing text (docs/EDIT_WITH_AI_NEXT_FEATURES.md §2)', async () => {
  const { textShadowCss } = await import('@prompttoppt/validation')
  const { planElementChange } = await import('@prompttoppt/theme')
  it('drawn as a halo in its colour on screen, planned from "make the title glow", and written as PowerPoint\'s own glow', async () => {
    expect(textShadowCss('glow', '#FF00AA')).toBe('0 0 6px #FF00AA, 0 0 18px #FF00AA')
    const u = await signUp('glow'); const { doc } = await makeDeck(u.id, 1)
    const title = doc.slides[0]!.elements.find((e) => e.type === 'text')!
    const r = planElementChange(doc, doc.slides[0]!, title, { op: 'text_style', shadow: 'glow', glowColor: '#FF00AA' } as never)
    expect(r.ok && r.change.patch).toMatchObject({ textShadow: 'glow', textGlow: '#FF00AA' })
    const deck: Presentation = { ...doc, slides: [{ ...doc.slides[0]!, elements: doc.slides[0]!.elements.map((e) => (e.id === title.id ? { ...e, textShadow: 'glow', textGlow: '#FF00AA' } : e)) as never }] }
    const xml = strFromU8(unzipSync(new Uint8Array(await buildPptx(deck, async () => null)))['ppt/slides/slide1.xml']!)
    expect(xml).toMatch(/<a:glow[^>]*><a:srgbClr val="FF00AA"/)
  })
})
