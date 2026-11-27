import { timingSafeEqual } from 'node:crypto'
import { isIP } from 'node:net'
import { env } from '../env.ts'
import { countryForIp } from './geo.ts'

/** True when the request provably came through our own edge: it carries the secret the CDN adds to every request it forwards (X-Origin-Verify). */
export function fromOurEdge(headers: Headers): boolean {
  if (!env.EDGE_SHARED_SECRET) return env.APP_ENV === 'development' // no secret configured: only local development trusts these headers
  const got = Buffer.from(headers.get('x-origin-verify') ?? '')
  const want = Buffer.from(env.EDGE_SHARED_SECRET)
  return got.length === want.length && timingSafeEqual(got, want)
}

/**
 * Country from a header our own edge sets (CloudFront-Viewer-Country / Cloudflare), never from client-supplied data.
 * In development only, `x-debug-country` lets us exercise India pricing and country analytics locally.
 * Used for DISPLAY and ANALYTICS; payment authorisation must re-derive it server-side.
 */
export function countryFromHeaders(headers: Headers): string | null {
  if (!fromOurEdge(headers)) return null // a client talking to the origin directly can write any header it likes: the country (and so the cheaper India price) cannot be chosen that way
  const raw = headers.get('cloudfront-viewer-country') ?? headers.get('cf-ipcountry') ?? (env.APP_ENV === 'development' ? headers.get('x-debug-country') : null)
  const c = raw?.trim().toUpperCase()
  return c && /^[A-Z]{2}$/.test(c) && c !== 'XX' && c !== 'T1' ? c : null
}

/**
 * The visitor's IP from `CloudFront-Viewer-Address` ("198.51.100.10:46532", or an IPv6 address followed by ":port"), under the same trust rule as the country.
 * Behind CloudFront and Caddy, X-Forwarded-For ends with CloudFront's own address (Caddy replaces what an untrusted sender forwarded), so without this
 * every visitor would share one IP and one rate limit.
 */
export function viewerIpFromHeaders(headers: Headers): string | null {
  if (!fromOurEdge(headers)) return null
  const raw = headers.get('cloudfront-viewer-address')?.trim()
  if (!raw) return null
  const ip = raw.slice(0, raw.lastIndexOf(':')).replace(/^\[|\]$/g, '')
  return isIP(ip) ? ip : null
}

/**
 * The visitor's IP as our own proxy recorded it (the same trust rule as the rate limiter's clientIp): the edge's viewer address, or the
 * X-Forwarded-For entry TRUSTED_PROXY_HOPS from the right — the hops before it are client-controlled and never used.
 */
export function trustedIpFromHeaders(headers: Headers): string | null {
  const viewer = viewerIpFromHeaders(headers)
  if (viewer) return viewer
  if (env.TRUSTED_PROXY_HOPS <= 0) return null
  const parts = (headers.get('x-forwarded-for') ?? '').split(',').map((p) => p.trim()).filter(Boolean)
  const ip = parts[parts.length - env.TRUSTED_PROXY_HOPS]
  return ip && isIP(ip) ? ip : null
}

/**
 * The visitor's country: our edge's header when there is one, otherwise the trusted IP looked up in the local country database (src/lib/geo.ts).
 * Neither can be chosen by the visitor, so the cheaper India price cannot be picked by sending a header.
 */
export function visitorCountry(headers: Headers): string | null {
  return countryFromHeaders(headers) ?? countryForIp(trustedIpFromHeaders(headers))
}
