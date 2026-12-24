import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { featureFlag, oauthRefreshToken } from '../db/schema.ts'
import { invalidateFlags } from '../flags/flags.ts'
import { api, signUp } from '../test-utils.ts'
import { DECKS_READ, DECKS_WRITE, MCP_URL } from './sign-in.ts'
import { callTool, connect, makeApp, postToken, setFlag } from './test-app.ts'

const list = async (cookie: string) => ((await (await api(cookie, 'GET', '/connected-apps')).json()) as { data: { clientId: string; name: string; scopes: string[]; connectedAt: string; lastUsedAt: string | null }[] }).data
const remove = (cookie: string, clientId: string) => api(cookie, 'DELETE', `/connected-apps?clientId=${encodeURIComponent(clientId)}`)

beforeEach(() => setFlag(true))
afterEach(async () => { await db.delete(featureFlag); invalidateFlags() })

describe('connected apps', () => {
  it('lists the apps this person connected, each once, and nobody else\'s', async () => {
    const u = await signUp('ca'), other = await signUp('cb')
    const a = await makeApp(), b = await makeApp()
    await connect(u.cookie, a); await connect(u.cookie, b, `${DECKS_READ} ${DECKS_WRITE} offline_access`); await connect(u.cookie, b, `${DECKS_READ} ${DECKS_WRITE} offline_access`).catch(() => {}) // (already allowed: it may not be asked again)
    const mine = await list(u.cookie)
    expect(mine.map((x) => x.clientId).sort()).toEqual([a, b].sort())
    expect(mine.find((x) => x.clientId === b)).toMatchObject({ name: 'Test app', scopes: expect.arrayContaining([DECKS_READ, DECKS_WRITE]) })
    expect(mine.every((x) => x.connectedAt && x.lastUsedAt)).toBe(true)
    expect(await list(other.cookie)).toEqual([])
  })
  it('Disconnect ends it at once: the running token, the renewal key and the entry in the list; other people and other apps keep theirs', async () => {
    const u = await signUp('cc'), other = await signUp('cd')
    const a = await makeApp(), b = await makeApp()
    const mine = (await connect(u.cookie, a)).tokens, second = (await connect(u.cookie, b)).tokens, theirs = (await connect(other.cookie, a)).tokens
    expect((await remove(other.cookie, b)).status).toBe(404) // (not theirs to end)
    expect((await remove(u.cookie, a)).status).toBe(200)
    expect((await callTool(mine.access_token, 'list_presentations')).refused).toContain('removed')
    const renew = await postToken({ grant_type: 'refresh_token', refresh_token: mine.refresh_token, client_id: a, resource: MCP_URL })
    expect(renew.status).toBe(400)
    expect((await list(u.cookie)).map((x) => x.clientId)).toEqual([b])
    expect((await callTool(second.access_token, 'list_presentations')).refused).toBeNull()
    expect((await callTool(theirs.access_token, 'list_presentations')).refused).toBeNull()
    expect(await db.select().from(oauthRefreshToken).where(eq(oauthRefreshToken.userId, other.id))).toHaveLength(1)
    expect((await remove(u.cookie, a)).status).toBe(404)
    // connecting again asks again, and works
    const again = await connect(u.cookie, a)
    expect((await callTool(again.tokens.access_token, 'list_presentations')).refused).toBeNull()
  })
  it('works while the feature is switched off, and needs a login', async () => {
    const u = await signUp('ce'); const a = await makeApp()
    await connect(u.cookie, a)
    await setFlag(false)
    expect(await list(u.cookie)).toHaveLength(1)
    expect((await remove(u.cookie, a)).status).toBe(200)
    expect((await api('', 'GET', '/connected-apps')).status).toBe(401)
  })
})
