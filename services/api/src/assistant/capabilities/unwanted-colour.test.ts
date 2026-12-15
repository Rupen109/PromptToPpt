import { describe, expect, it } from 'vitest'
import { makeColors } from '@prompttoppt/theme'
import { awayFrom, familyOf, unwantedFamily } from './unwanted-colour.ts'

/** A colour the person rejects is gone from every deck colour (R26, 2026-12-15: "green color is not good" kept a green accent and said Done). */
describe('a rejected colour', () => {
  it('is read from the message, and a colour asked FOR is not rejected', () => {
    expect(unwantedFamily('green color is not good, update it')).toBe('green')
    expect(unwantedFamily('I don\'t like the red')).toBe('red')
    expect(unwantedFamily('no more orange please')).toBe(null) // ("no more" + colour is not a pattern we guess at)
    expect(unwantedFamily('get rid of the purple')).toBe('purple')
    expect(unwantedFamily('change the green to blue')).toBe('green')
    expect(unwantedFamily('make it blue')).toBe(null)
    expect(unwantedFamily('the blue looks ugly')).toBe('blue')
  })
  it('the colour put instead, and the secondary colour made from it, are out of that family', () => {
    for (const [p, f] of [['#138808', 'green'], ['#1D4ED8', 'blue'], ['#DC2626', 'red'], ['#7C3AED', 'purple']] as const) {
      const a = awayFrom(p, f)
      expect(familyOf(a)).not.toBe(f)
      for (const mode of ['light', 'dark'] as const) expect(familyOf(makeColors({ primary: '#1D4ED8', accent: a, mode }).secondary)).not.toBe(f === 'blue' ? 'blue' : f)
    }
    expect(familyOf('#138808')).toBe('green'); expect(familyOf('#48F48A')).toBe('green'); expect(familyOf('#FFFFFF')).toBe(null)
  })
})
