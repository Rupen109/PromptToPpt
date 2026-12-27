import { describe, expect, it } from 'vitest'
import { coverSaid } from './footer.ts'

describe('the footer on the title slide: read from the person\'s own words', () => {
  it('every slide, the cover or the title slide too = on the title slide', () => {
    for (const t of ['add a footer with Larkspur Ltd on every slide', 'slide numbers on all slides', 'show the slide numbers on the cover too', 'put the footer on the title slide as well', 'numbers on each slide please']) expect(coverSaid(t), t).toBe(true)
  })
  it('not on the cover, except the title slide, off the cover = not on it', () => {
    for (const t of ['add slide numbers but not on the cover', 'slide numbers on every slide except the title slide', 'take the slide numbers off the cover', 'footer everywhere, skip the first slide']) expect(coverSaid(t), t).toBe(false)
  })
  it('nothing said = left as it is', () => {
    for (const t of ['add slide numbers', 'put Confidential in the footer', 'remove the slide numbers']) expect(coverSaid(t), t).toBeNull()
  })
  it('a message about the logo says nothing about the footer\'s place', () => {
    expect(coverSaid('remove the logo from all slides')).toBeNull()
    expect(coverSaid('put the logo on every slide')).toBeNull()
  })
  it('"including the cover" = on the title slide', () => expect(coverSaid('add slide numbers to every slide, including the cover')).toBe(true))
  it('only the sentences about the footer count', () => {
    expect(coverSaid('Make the titles bold on every slide. Add slide numbers.')).toBeNull()
  })
})
