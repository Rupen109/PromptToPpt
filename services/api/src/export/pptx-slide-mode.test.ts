import { describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { isDark, slideTheme, themeMode } from '@prompttoppt/theme'
import { elementSchema, type Presentation } from '@prompttoppt/validation'
import { buildPptx } from './pptx.ts'
import { makeDeck, signUp } from '../test-utils.ts'

/** a slide's OWN light or dark mode (theme slide-theme.ts): the file draws that slide on its mode's background with its mode's text colours, the others as the deck — the same rule as the screen */
describe('PowerPoint export of a slide with its own light / dark mode', () => {
  it("slide 2 in the other mode gets that mode's background and text colour; slide 1 keeps the deck's", async () => {
    const u = await signUp('sm'); const { doc } = await makeDeck(u.id, 1)
    const deckMode = themeMode(doc.theme), other = deckMode === 'dark' ? 'light' : 'dark'
    const body = (id: string) => elementSchema.parse({ type: 'text', id, role: 'body', x: 100, y: 300, width: 1400, height: 160, fontSize: 32, color: 'textPrimary', paragraphs: [{ runs: [{ text: 'Every word readable' }] }] })
    const s0 = doc.slides[0]!
    const deck: Presentation = { ...doc, slides: [{ ...s0, id: 'a', background: undefined, elements: [body('t1')] }, { ...s0, id: 'b', background: undefined, mode: other, elements: [body('t2')] }] }
    const files = unzipSync(new Uint8Array(await buildPptx(deck, async () => null)))
    const x1 = strFromU8(files['ppt/slides/slide1.xml']!).toUpperCase(), x2 = strFromU8(files['ppt/slides/slide2.xml']!).toUpperCase()
    const own = slideTheme(deck.theme, { mode: other }).colors
    const hex = (c: string) => c.replace('#', '').toUpperCase()
    expect(isDark(own.background)).toBe(other === 'dark')
    expect(x2).toContain(hex(own.background))
    expect(x2).toContain(hex(own.textPrimary))
    expect(x1).toContain(hex(deck.theme.colors.background))
    expect(x1).not.toContain(hex(own.background))
  })
})
