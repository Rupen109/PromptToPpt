import { createHash, randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { expect } from 'vitest'
import { app } from '../app.ts'
import { auth } from '../auth.ts'
import { db } from '../db/index.ts'
import { featureFlag, oauthClient, oauthClientResource } from '../db/schema.ts'
import { env } from '../env.ts'
import { invalidateFlags } from '../flags/flags.ts'
import { origin } from '../test-utils.ts'
import { DECKS_READ, DECKS_WRITE, MCP_URL } from './sign-in.ts'

export const REDIRECT = 'http://localhost:3118/callback'
export const at = (path: string, init: RequestInit = {}) => app.request(`${env.API_URL}${path}`, init)
export const setFlag = async (enabled: boolean, extra: { rolloutPercent?: number; adminsOnly?: boolean } = {}) => {
  await db.delete(featureFlag).where(eq(featureFlag.key, 'mcp_connector'))
  await db.insert(featureFlag).values({ key: 'mcp_connector', enabled, ...extra })
  invalidateFlags()
}

/** An app as it stands in the database after its description was fetched (the fetch itself needs a public https address: checked with the real Claude, see docs/MCP_PLAN.md step 0). */
export async function makeApp() {
  const clientId = `https://app-${nanoid(6).toLowerCase().replace(/[^a-z0-9]/g, 'x')}.example.com/client.json`
  await db.insert(oauthClient).values({ id: nanoid(), clientId, name: 'Test app', redirectUris: [REDIRECT], tokenEndpointAuthMethod: 'none', applicationType: 'native', grantTypes: ['authorization_code', 'refresh_token'], responseTypes: ['code'], scopes: [DECKS_READ, DECKS_WRITE, 'offline_access'], createdAt: new Date(), updatedAt: new Date() })
  await auth.$context // (our own address is written to the database when the auth library starts)
  await db.insert(oauthClientResource).values({ id: nanoid(), clientId, resourceId: MCP_URL, createdAt: new Date() })
  return clientId
}

export const authorizeUrl = (clientId: string, challenge: string, extra: Record<string, string> = {}) => `/api/auth/oauth2/authorize?${new URLSearchParams({
  response_type: 'code', client_id: clientId, redirect_uri: REDIRECT, scope: `${DECKS_READ} offline_access`, state: 'st4te', code_challenge: challenge, code_challenge_method: 'S256', resource: MCP_URL, ...extra })}`
export const postToken = (body: Record<string, string>) => at('/api/auth/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body).toString() })
export const consent = (cookie: string, search: string, accept: boolean) => at('/api/auth/oauth2/consent', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookie }, body: JSON.stringify({ accept, oauth_query: search }) })

/** The whole journey a person makes: the app sends them, they press Allow, the app swaps the code for tokens. */
export async function connect(cookie: string, clientId: string, scope = `${DECKS_READ} offline_access`) {
  const verifier = randomBytes(32).toString('base64url')
  const go = await at(authorizeUrl(clientId, createHash('sha256').update(verifier).digest('base64url'), { scope }), { headers: { Cookie: cookie } })
  const allow = new URL(go.headers.get('location')!)
  expect(allow.origin + allow.pathname).toBe(`${env.WEB_URL}/connect/allow`)
  const yes = (await (await consent(cookie, allow.search.slice(1), true)).json()) as { url: string }
  const back = new URL(yes.url)
  const swap = { grant_type: 'authorization_code', code: back.searchParams.get('code')!, redirect_uri: REDIRECT, client_id: clientId, code_verifier: verifier, resource: MCP_URL }
  const res = await postToken(swap)
  return { back, swap, res, tokens: (await res.json()) as { access_token: string; refresh_token: string; expires_in: number; scope: string } }
}

export const rpc = (token: string | null, method: string, params: object = {}, headers: Record<string, string> = {}) => at('/mcp', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })
/** the older protocol may answer as one event in a stream: read either */
export const answer = async (r: Response) => { const t = await r.text(); return JSON.parse(t.startsWith('{') ? t : t.split('\n').find((l) => l.startsWith('data:'))!.slice(5)) as any }
/** One tool call by an app: what it got back, or the refusal it was given. */
export async function callTool(token: string, name: string, args: object = {}) {
  const { result, error } = await answer(await rpc(token, 'tools/call', { name, arguments: args }))
  return { out: result?.structuredContent as any, refused: error ? String(error.message) : result?.isError ? (result.content[0].text as string) : null }
}
