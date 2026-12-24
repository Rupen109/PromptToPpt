import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { featureFlag, user } from '../db/schema.ts'
import { invalidateFlags } from '../flags/flags.ts'
import { api, json, signUp } from '../test-utils.ts'
import { DECKS_READ } from './sign-in.ts'
import { callTool, connect, makeApp, rpc, setFlag } from './test-app.ts'

async function person() {
  const u = await signUp('sw')
  const { tokens } = await connect(u.cookie, await makeApp(), `${DECKS_READ} offline_access`)
  return { ...u, token: tokens.access_token, call: (name: string) => callTool(tokens.access_token, name, {}) }
}

beforeEach(() => setFlag(true))
afterEach(async () => { await db.delete(featureFlag); invalidateFlags() })

describe('who it is on for', () => {
  const pub = async () => (await json(await api('', 'GET', '/flags/public'))).data
  it('speaks of the connection only when it is on for everybody', async () => {
    expect(await pub()).toEqual({ connectApps: true })
    await db.update(featureFlag).set({ rolloutPercent: 50 }); invalidateFlags()
    expect(await pub()).toEqual({ connectApps: false })
    await db.update(featureFlag).set({ rolloutPercent: 100, plans: ['gold'] }); invalidateFlags()
    expect(await pub()).toEqual({ connectApps: false })
    await setFlag(false)
    expect(await pub()).toEqual({ connectApps: false })
  })
  it('a try-out works for the owner\'s account and for nobody else', async () => {
    const owner = await person(), other = await person()
    await db.update(user).set({ role: 'admin' }).where(eq(user.id, owner.id))
    await setFlag(true, { adminsOnly: true })
    expect((await owner.call('list_presentations')).out.total).toBe(0)
    expect((await rpc(other.token, 'tools/list')).status).not.toBe(200)
    expect(await pub()).toEqual({ connectApps: false })
    const seen = async (cookie: string) => (await json(await api(cookie, 'GET', '/flags'))).data.mcp_connector
    expect([await seen(owner.cookie), await seen(other.cookie)]).toEqual([true, false])
  })
})
