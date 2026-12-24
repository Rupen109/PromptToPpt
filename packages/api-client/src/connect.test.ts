import { describe, expect, it } from 'vitest'
import { afterLoginUrl, askAgainUrl, returnsTo, safeRedirect, signedRequest, vouchedBy, type Query } from './index'

const API = 'https://api.example.com', SITE = 'https://example.com'
const signed = ['ba_iat', 'ba_param', 'client_id', 'exp', 'prompt', 'redirect_uri', 'resource', 'state']
const q: Query = { client_id: 'https://claude.ai/app.json', redirect_uri: 'http://localhost:3118/callback', resource: ['https://a/mcp', 'https://b/mcp'], state: 'a+b/c=', prompt: 'login', exp: '1', ba_iat: '2', ba_param: signed, sig: 'x+y=', added: 'by-a-link' }
const get = (u: string) => new URL(u).searchParams
const names = (p: URLSearchParams) => { const out = new Set<string>(); p.forEach((_, k) => out.add(k)); return [...out].sort() }

describe('asking again after logging in', () => {
  it('keeps the app\'s request and drops this visit\'s signature, "log in again" and anything a link added', () => {
    const p = get(askAgainUrl(q, API)!)
    expect(askAgainUrl(q, API)).toMatch(/^https:\/\/api\.example\.com\/api\/auth\/oauth2\/authorize\?/)
    expect(names(p)).toEqual(['client_id', 'redirect_uri', 'resource', 'state'])
    expect(p.getAll('resource')).toEqual(['https://a/mcp', 'https://b/mcp'])
    expect(p.get('state')).toBe('a+b/c=')
  })
  it('keeps "ask me again" (prompt=consent)', () => expect(get(askAgainUrl({ ...q, prompt: 'consent' }, API)!).get('prompt')).toBe('consent'))
  it('is nothing without an app', () => { expect(askAgainUrl({}, API)).toBeNull(); expect(askAgainUrl({ client_id: 'x' }, API)).toBeNull() })
  it('survives the trip through the login page unchanged', () => {
    const next = afterLoginUrl(q, SITE)
    expect(safeRedirect(next, [SITE], '/')).toBe(next)
    const back: Query = {}
    for (const k of names(get(next))) { const v = get(next).getAll(k); back[k] = v.length > 1 ? v : v[0] }
    expect(back['ready']).toBe('1')
    expect(askAgainUrl(back, API)).toBe(askAgainUrl(q, API))
  })
})
describe('the signed part', () => {
  it('is exactly what the API signed', () => {
    const p = new URLSearchParams(signedRequest(q)!)
    expect(p.has('added')).toBe(false)
    expect(p.get('sig')).toBe('x+y=')
    expect(p.getAll('ba_param')).toEqual(signed)
  })
  it('is nothing for an unsigned address', () => { expect(signedRequest({ client_id: 'x' })).toBeNull(); expect(signedRequest({ ...q, sig: undefined })).toBeNull() })
})
describe('what the person is told', () => {
  it.each([['https://claude.ai/api/mcp/auth_callback', 'claude.ai'], ['http://127.0.0.1:9/cb', 'an app on this computer'], ['cursor://cb', 'an app on this device (cursor)'], ['nonsense', null], [undefined, null]])('%s → %s', (u, out) => expect(returnsTo(u)).toBe(out))
  it('names the website that vouches for the app', () => { expect(vouchedBy('https://claude.ai/x.json')).toBe('claude.ai'); expect(vouchedBy('abc123')).toBeNull() })
})
