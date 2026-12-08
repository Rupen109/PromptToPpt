import { describe, expect, it } from 'vitest'
import { combineSeries, convertMinor, split } from './revenue'

describe('revenue across currencies', () => {
  it('converts at the fixed rate, both ways, and leaves the same currency alone', () => {
    expect(convertMinor(8400, 'INR', 'USD', 84)).toBeCloseTo(100) // ₹84 = $1: 8,400 paise = 100 cents
    expect(convertMinor(100, 'USD', 'INR', 84)).toBe(8400)
    expect(convertMinor(500, 'INR', 'INR', 84)).toBe(500)
    expect(convertMinor(500, 'EUR', 'USD', 84)).toBe(0) // never guessed
    expect(convertMinor(500, 'INR', 'USD', 0)).toBe(0) // no rate, no number
  })
  it('splits the total into India (rupees) and outside India (dollars), in the display currency', () => {
    const rows = [{ currency: 'INR', minor: 840000 }, { currency: 'USD', minor: 5000 }]
    const usd = split(rows, 'USD', 84)
    expect(usd.india).toBeCloseTo(10000) // ₹8,400 = $100
    expect(usd.outside).toBe(5000)
    expect(usd.total).toBeCloseTo(15000)
    const inr = split(rows, 'INR', 84)
    expect(inr.india).toBe(840000)
    expect(inr.outside).toBe(420000)
    expect(inr.total).toBe(1260000)
  })
  it('names a currency it cannot convert and leaves it out of the total', () => {
    const s = split([{ currency: 'INR', minor: 100 }, { currency: 'EUR', minor: 900 }], 'INR', 84)
    expect(s.total).toBe(100)
    expect(s.ignored).toEqual(['EUR'])
  })
  it('combines the per-currency points of a period into one, sorted by time', () => {
    const pts = [
      { t: '2026-12-02T00:00:00.000Z', currency: 'USD', revenueMinor: 1000 },
      { t: '2026-12-01T00:00:00.000Z', currency: 'INR', revenueMinor: 84000 },
      { t: '2026-12-02T00:00:00.000Z', currency: 'INR', revenueMinor: 8400 },
    ]
    const out = combineSeries(pts, 'USD', 84)
    expect(out.map((p) => p.t)).toEqual(['2026-12-01T00:00:00.000Z', '2026-12-02T00:00:00.000Z'])
    expect(out[0]).toMatchObject({ india: 1000, outside: 0 })
    expect(out[1]!.india).toBeCloseTo(100)
    expect(out[1]!.outside).toBe(1000)
  })
})
