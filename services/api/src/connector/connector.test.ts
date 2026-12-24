import { and, eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { auth } from '../auth.ts'
import { db } from '../db/index.ts'
import { featureFlag, jwks, oauthConsent, presentation } from '../db/schema.ts'
import { env } from '../env.ts'
import { invalidateFlags } from '../flags/flags.ts'
import { makeDeck, origin, signUp } from '../test-utils.ts'
import { DECKS_READ, DECKS_WRITE, MCP_URL } from './sign-in.ts'
import { REDIRECT, answer, at, authorizeUrl, connect, consent, makeApp, postToken, rpc, setFlag } from './test-app.ts'

const list = async (token: string) => (await answer(await rpc(token, 'tools/call', { name: 'list_presentations', arguments: {} }))).result.structuredContent.presentations as { id: string; title: string; slides: number; url: string }[]

beforeEach(() => setFlag(true))
afterEach(async () => { await db.delete(featureFlag).where(eq(featureFlag.key, 'mcp_connector')); invalidateFlags() })

describe('how an app finds the sign-in', () => {
  it('an unsigned call is refused and told where to sign in', async () => {
    const r = await rpc(null, 'tools/list')
    expect(r.status).toBe(401)
    expect(r.headers.get('www-authenticate')).toContain(`resource_metadata="${env.API_URL}/.well-known/oauth-protected-resource/mcp"`)
    const doc = (await (await at('/.well-known/oauth-protected-resource/mcp')).json()) as any
    expect(doc.resource).toBe(MCP_URL)
    expect(doc.authorization_servers).toEqual([`${env.API_URL}/api/auth`])
  })
  it('the sign-in document has what Claude and ChatGPT need', async () => {
    const doc = (await (await at('/.well-known/oauth-authorization-server/api/auth')).json()) as any
    expect(doc.issuer).toBe(`${env.API_URL}/api/auth`)
    expect(doc.client_id_metadata_document_supported).toBe(true)
    expect(doc.token_endpoint_auth_methods_supported).toContain('none')
    expect(doc.code_challenge_methods_supported).toEqual(['S256'])
    expect(doc.authorization_response_iss_parameter_supported).toBe(true)
    expect(doc.registration_endpoint).toBeUndefined() // nobody registers an app by hand
    expect(doc.scopes_supported).toEqual([DECKS_READ, DECKS_WRITE, 'offline_access'])
  })
})

describe('connecting', () => {
  it('Allow gives a token that lists this person\'s decks and nobody else\'s, in both protocol versions', async () => {
    const a = await signUp('ca'); const b = await signUp('cb')
    const mine = await makeDeck(a.id, 4); const theirs = await makeDeck(b.id)
    const gone = await makeDeck(a.id); await db.update(presentation).set({ deletedAt: new Date() }).where(eq(presentation.id, gone.id))
    const clientId = await makeApp()
    const { back, res, tokens } = await connect(a.cookie, clientId)
    expect(back.origin + back.pathname).toBe(REDIRECT)
    expect(back.searchParams.get('state')).toBe('st4te')
    expect(back.searchParams.get('iss')).toBe(`${env.API_URL}/api/auth`)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(tokens.refresh_token).toBeTruthy()
    expect(tokens.expires_in).toBe(900)
    const decks = await list(tokens.access_token)
    expect(decks).toEqual([expect.objectContaining({ id: mine.id, title: 'Test deck', slides: 4, url: `${env.EDITOR_URL}/edit/${mine.id}` })])
    expect(JSON.stringify(decks)).not.toContain(theirs.id)
    const init = await answer(await rpc(tokens.access_token, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } }))
    expect(init.result.serverInfo.name).toBe('slidesdone')
    const tools = (await answer(await rpc(tokens.access_token, 'tools/list'))).result.tools
    for (const t of tools) expect(t).toMatchObject({ title: expect.any(String), description: expect.any(String), annotations: { readOnlyHint: expect.any(Boolean), destructiveHint: expect.any(Boolean) } })
    const modern = await answer(await rpc(tokens.access_token, 'tools/call', { name: 'list_presentations', arguments: {}, _meta: { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientInfo': { name: 't', version: '1' }, 'io.modelcontextprotocol/clientCapabilities': {} } }, { 'MCP-Protocol-Version': '2026-07-28', 'Mcp-Method': 'tools/call', 'Mcp-Name': 'list_presentations' }))
    expect(modern.result?.structuredContent?.presentations?.[0]?.id, JSON.stringify(modern)).toBe(mine.id)
  })
  it('someone not logged in goes to our website first', async () => {
    const clientId = await makeApp()
    const to = new URL((await at(authorizeUrl(clientId, 'x'.repeat(43)))).headers.get('location')!)
    expect(to.origin + to.pathname).toBe(`${env.WEB_URL}/connect`)
    expect(to.searchParams.get('client_id')).toBe(clientId)
  })
  it('saying no gives the app nothing', async () => {
    const u = await signUp('cn'); const clientId = await makeApp()
    const allow = new URL((await at(authorizeUrl(clientId, 'x'.repeat(43)), { headers: { Cookie: u.cookie } })).headers.get('location')!)
    const back = new URL(((await (await consent(u.cookie, allow.search.slice(1), false)).json()) as { url: string }).url)
    expect(back.searchParams.get('error')).toBe('access_denied')
    expect(back.searchParams.get('code')).toBeNull()
    expect(await db.select().from(oauthConsent).where(eq(oauthConsent.userId, u.id))).toHaveLength(0)
  })
  it('a code works once, and the answer to a renewal is a new token', async () => {
    const u = await signUp('cr'); const clientId = await makeApp()
    const { tokens } = await connect(u.cookie, clientId)
    const renewed = await postToken({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token, client_id: clientId, resource: MCP_URL })
    expect(renewed.status).toBe(200)
    expect(await list(((await renewed.json()) as { access_token: string }).access_token)).toEqual([])
    const bad = await postToken({ grant_type: 'refresh_token', refresh_token: 'nope', client_id: clientId })
    expect([bad.status, ((await bad.json()) as { error: string }).error]).toEqual([400, 'invalid_grant'])
    const second = await connect(u.cookie, await makeApp())
    expect((await postToken(second.swap)).status).toBeGreaterThanOrEqual(400)
  })
})

describe('what is refused', () => {
  it('a website login, an edited token, a token for something else, and an expired one', async () => {
    const u = await signUp('cx'); const clientId = await makeApp()
    expect((await rpc(null, 'tools/list', {}, { Cookie: u.cookie })).status).toBe(401)
    const { tokens } = await connect(u.cookie, clientId)
    const [h, p, s] = tokens.access_token.split('.') as [string, string, string]
    const claims = JSON.parse(Buffer.from(p, 'base64url').toString()) as Record<string, unknown>
    expect(claims).toMatchObject({ sub: u.id, azp: clientId, aud: MCP_URL })
    expect(JSON.stringify(claims)).not.toContain('@example.com') // the app is not told who the person is
    const forged = `${h}.${Buffer.from(JSON.stringify({ ...claims, sub: 'someone-else' })).toString('base64url')}.${s}`
    expect((await rpc(forged, 'tools/list')).status).toBe(401)
    // signed with our real key, but for another address / already over: made through the library, so only that one claim is wrong
    const sign = async (over: Record<string, unknown>) => ((await (auth.api as any).signJWT({ body: { payload: { ...claims, ...over } } })) as { token: string }).token
    expect((await rpc(await sign({}), 'tools/list')).status).toBe(200) // the control: the same token, untouched, is accepted
    expect((await rpc(await sign({ aud: `${env.API_URL}/other` }), 'tools/list')).status).toBe(401)
    expect((await rpc(await sign({ iat: 1_700_000_000, exp: 1_700_000_900 }), 'tools/list')).status).toBe(401)
    expect((await rpc(await sign({ scope: 'offline_access' }), 'tools/list')).status).toBe(403)
  })
  it('taking the permission back works at once, not when the token runs out', async () => {
    const u = await signUp('cd'); const clientId = await makeApp()
    const { tokens } = await connect(u.cookie, clientId)
    expect((await rpc(tokens.access_token, 'tools/list')).status).toBe(200)
    await db.delete(oauthConsent).where(and(eq(oauthConsent.userId, u.id), eq(oauthConsent.clientId, clientId)))
    expect((await rpc(tokens.access_token, 'tools/list')).status).toBe(403)
  })
  it('a login cannot be turned into a token, and nobody can create an app by hand', async () => {
    const u = await signUp('ch')
    expect((await at('/api/auth/token', { headers: { Cookie: u.cookie } })).status).toBe(404)
    for (const p of ['create-client', 'register', 'get-clients', 'userinfo', 'introspect', 'delete-client', 'token/', '../oauth2/create-client']) {
      const r = await at(`/api/auth/oauth2/${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: u.cookie }, body: JSON.stringify({ redirect_uris: [REDIRECT], client_name: 'x' }) })
      expect(r.status, p).toBe(404)
    }
  })
  it('an unknown address to return to is never used', async () => {
    const u = await signUp('ce'); const clientId = await makeApp()
    const r = await at(authorizeUrl(clientId, 'x'.repeat(43), { redirect_uri: 'https://evil.example.com/cb' }), { headers: { Cookie: u.cookie } })
    expect(r.headers.get('location') ?? '').not.toMatch(/^https:\/\/evil/)
  })
})

describe('the switch', () => {
  it('off: none of the addresses exist, and the normal login still works', async () => {
    await setFlag(false)
    for (const p of ['/mcp', '/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp', '/.well-known/oauth-authorization-server/api/auth', '/api/auth/oauth2/authorize']) expect((await at(p)).status, p).toBe(404)
    expect((await signUp('co')).id).toBeTruthy()
  })
  it('on for some people only: the others are refused with a valid token', async () => {
    const u = await signUp('cp'); const clientId = await makeApp()
    const { tokens } = await connect(u.cookie, clientId)
    await db.update(featureFlag).set({ plans: ['gold'] }).where(eq(featureFlag.key, 'mcp_connector')); invalidateFlags()
    expect((await rpc(tokens.access_token, 'tools/list')).status).toBe(403)
  })
  it('the signing key is stored encrypted', async () => {
    const [k] = await db.select().from(jwks).limit(1)
    expect(k!.privateKey).not.toMatch(/"d"\s*:/)
  })
})
