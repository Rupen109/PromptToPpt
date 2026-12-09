import { assertPublicUrl, OUTBOUND_ENCODING, safeFetch } from '../sources/ssrf.ts'

const UA = 'SlidesDoneNewsDesk/1.0 (+https://slidesdone.app/about)'
export type Getter = (url: string, o?: { maxBytes?: number; timeoutMs?: number; accept?: string }) => Promise<string>

/**
 * One GET for the news desk, through the same guarded fetcher as every other outbound request (public addresses only, redirects checked at each step, compressed
 * answers handled, a size cap, a time cap). Throws on anything but a 200.
 */
export const getText: Getter = async (url, o = {}) => {
  const maxBytes = o.maxBytes ?? 600_000
  let target = url
  for (let hop = 0; hop < 4; hop++) {
    assertPublicUrl(target)
    const res = await safeFetch(target, { redirect: 'manual', signal: AbortSignal.timeout(o.timeoutMs ?? 12_000), headers: { 'User-Agent': UA, Accept: o.accept ?? 'application/rss+xml, application/xml, text/xml, text/html, application/json;q=0.9, */*;q=0.5', 'Accept-Encoding': OUTBOUND_ENCODING } })
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) { target = new URL(res.headers.get('location')!, target).toString(); continue }
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`)
    const reader = res.body?.getReader()
    if (!reader) return ''
    const chunks: Uint8Array[] = []
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      size += value.byteLength
      if (size >= maxBytes) { await reader.cancel().catch(() => {}); break } // a page's <head> is all that is needed: the rest is never downloaded
    }
    return new TextDecoder('utf-8').decode(Buffer.concat(chunks.map((c) => Buffer.from(c))))
  }
  throw new Error('too many redirects')
}
