import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * Pricing currency on a site with no CDN in front: the country comes from the visitor's IP as OUR proxy recorded it, looked up in the local
 * country database (src/lib/geo.ts, mocked here: CI has no copy of the file). India → ₹ (and so UPI), anywhere else → $; nothing the visitor
 * sends can choose the cheaper price.
 */
const KNOWN: Record<string, string> = { '49.36.128.1': 'IN', '8.8.8.8': 'US', '81.2.69.142': 'GB' }
vi.mock('./geo.ts', () => ({ countryForIp: (ip: string | null) => (ip ? KNOWN[ip] ?? null : null), resetGeo: () => {} }))

const load = async (env: Record<string, string>) => {
  vi.resetModules()
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v)
  const { detectCurrency } = await import('../routes/billing.ts')
  return (h: Record<string, string>) => detectCurrency(new Headers(h))
}
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules() })

describe('the visitor\'s currency without a CDN', () => {
  it('India pays in ₹, the US and the UK in $ — from the address our proxy recorded', async () => {
    const currency = await load({ TRUSTED_PROXY_HOPS: '1', BILLING_FORCE_CURRENCY: '', APP_ENV: 'staging' })
    expect(currency({ 'x-forwarded-for': '49.36.128.1' })).toEqual({ country: 'IN', currency: 'INR' })
    expect(currency({ 'x-forwarded-for': '8.8.8.8' })).toEqual({ country: 'US', currency: 'USD' })
    expect(currency({ 'x-forwarded-for': '81.2.69.142' })).toEqual({ country: 'GB', currency: 'USD' })
  })

  it('a visitor cannot pick the India price: a faked country header, or a faked earlier address, is ignored', async () => {
    const currency = await load({ TRUSTED_PROXY_HOPS: '1', BILLING_FORCE_CURRENCY: '', APP_ENV: 'staging' })
    // a US visitor who sends "I am in India" headers: no edge secret, so the headers are not trusted
    expect(currency({ 'x-forwarded-for': '8.8.8.8', 'cloudfront-viewer-country': 'IN', 'cf-ipcountry': 'IN', 'x-debug-country': 'IN' }).currency).toBe('USD')
    // ...or who puts an Indian address FIRST in X-Forwarded-For: only the entry our own proxy appended (the last one) counts
    expect(currency({ 'x-forwarded-for': '49.36.128.1, 8.8.8.8' }).currency).toBe('USD')
  })

  it('an unknown or private address shows $, and BILLING_FORCE_CURRENCY still overrides everything', async () => {
    const currency = await load({ TRUSTED_PROXY_HOPS: '1', BILLING_FORCE_CURRENCY: '', APP_ENV: 'staging' })
    expect(currency({ 'x-forwarded-for': '10.0.0.1' }).currency).toBe('USD')
    const forced = await load({ TRUSTED_PROXY_HOPS: '1', BILLING_FORCE_CURRENCY: 'INR', APP_ENV: 'staging' })
    expect(forced({ 'x-forwarded-for': '8.8.8.8' }).currency).toBe('INR')
  })
})
