import { describe, expect, it } from 'vitest'
import { sameUrl } from './same-url.ts'

describe('the same link, written differently', () => {
  it('case, a fragment and a trailing slash do not make a new page; a different path or query does', () => {
    expect(sameUrl('https://V3Cars.com/tata-cars-monthly-sales/#top')).toBe(sameUrl('https://v3cars.com/tata-cars-monthly-sales'))
    expect(sameUrl('https://a.com/x?y=1')).not.toBe(sameUrl('https://a.com/x'))
    expect(sameUrl('https://a.com/x')).not.toBe(sameUrl('https://a.com/y'))
    expect(sameUrl('not a url')).toBe('not a url')
  })
})
