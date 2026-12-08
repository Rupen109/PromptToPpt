/**
 * Total revenue across currencies, for the owner's dashboard. Payments are captured in the currency the person paid in: rupees for India, dollars for everywhere else.
 * The owner picks one display currency (the INR / USD switch); every amount is shown in it, the other currency converted at the dashboard's fixed rate
 * (`INR_PER_USD`, the same one the Cost & margin page uses). Amounts are in minor units (paise, cents). A currency that is neither is never guessed: it is left out and named.
 */
export type DisplayCur = 'INR' | 'USD'

/** `minor` of `from`, in minor units of `to`, at `rate` rupees per dollar */
export function convertMinor(minor: number, from: string, to: DisplayCur, rate: number): number {
  if (from === to) return minor
  if (!(rate > 0)) return 0
  if (from === 'INR' && to === 'USD') return minor / rate
  if (from === 'USD' && to === 'INR') return minor * rate
  return 0
}

export interface Split {
  /** everything, in the display currency */
  total: number
  /** paid in rupees (customers in India) */
  india: number
  /** paid in any other currency (customers outside India) */
  outside: number
  /** currencies that could not be converted, left out of the totals */
  ignored: string[]
}

export function split(rows: { currency: string; minor: number }[], to: DisplayCur, rate: number): Split {
  let india = 0, outside = 0
  const ignored = new Set<string>()
  for (const r of rows) {
    if (r.currency !== 'INR' && r.currency !== 'USD') { if (r.minor) ignored.add(r.currency); continue }
    const v = convertMinor(r.minor, r.currency, to, rate)
    if (r.currency === 'INR') india += v
    else outside += v
  }
  return { total: india + outside, india, outside, ignored: [...ignored].sort() }
}

export interface CombinedPoint { t: string; india: number; outside: number }

/** per-currency revenue points → one point per period, India and outside India, in the display currency */
export function combineSeries(points: { t: string; currency: string; revenueMinor: number }[], to: DisplayCur, rate: number): CombinedPoint[] {
  const byT = new Map<string, CombinedPoint>()
  for (const p of points) {
    if (p.currency !== 'INR' && p.currency !== 'USD') continue
    const e = byT.get(p.t) ?? { t: p.t, india: 0, outside: 0 }
    const v = convertMinor(p.revenueMinor, p.currency, to, rate)
    if (p.currency === 'INR') e.india += v
    else e.outside += v
    byT.set(p.t, e)
  }
  return [...byT.values()].sort((a, b) => a.t.localeCompare(b.t))
}
