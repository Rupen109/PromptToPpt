import { freePlanLine, type PlansResponse } from '@prompttoppt/api-client'
import { API_URL } from './env'

/** The public plan list, fetched on the server (cached five minutes). Null when the API cannot be reached: callers then show nothing rather than guess. */
export async function loadPlans(): Promise<PlansResponse | null> {
  try {
    const res = await fetch(`${API_URL}/api/v1/plans`, { next: { revalidate: 300 } })
    if (!res.ok) return null
    return ((await res.json()) as { data: PlansResponse }).data
  } catch {
    return null
  }
}

/** "Free to start: 150 credits a month · …", from the live plan data; null when there is no free plan or the data is not available. */
export async function loadFreePlanLine(): Promise<string | null> {
  const data = await loadPlans()
  return data ? freePlanLine(data.plans) : null
}

/** The same plan list in Indian rupees whoever asks (the "pricing in India" page): a fixed API path, so it never varies by visitor and caches cleanly. Null when the API cannot be reached. */
export async function loadPlansInr(): Promise<PlansResponse | null> {
  try {
    const res = await fetch(`${API_URL}/api/v1/plans/inr`, { next: { revalidate: 300 } })
    if (!res.ok) return null
    return ((await res.json()) as { data: PlansResponse }).data
  } catch {
    return null
  }
}

/** The plan list in US dollars whoever asks (a fixed API path, like the rupee one). Null when the API cannot be reached. */
export async function loadPlansUsd(): Promise<PlansResponse | null> {
  try {
    const res = await fetch(`${API_URL}/api/v1/plans/usd`, { next: { revalidate: 300 } })
    if (!res.ok) return null
    return ((await res.json()) as { data: PlansResponse }).data
  } catch {
    return null
  }
}

/** Both currencies, for pages that show prices: the browser picks one before the first paint (lib/currency-pick.ts), so the price never jumps. */
export async function loadPlansBoth(): Promise<{ INR: PlansResponse | null; USD: PlansResponse | null }> {
  const [INR, USD] = await Promise.all([loadPlansInr(), loadPlansUsd()])
  return { INR, USD }
}
