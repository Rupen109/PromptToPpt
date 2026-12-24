import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { connectedAppsUse } from '../admin/connected-apps.ts'
import { db } from '../db/index.ts'
import { connectorUse, featureFlag, oauthRefreshToken } from '../db/schema.ts'
import { invalidateFlags } from '../flags/flags.ts'
import { setPlan, signUp } from '../test-utils.ts'
import { purgeConnectorKeys } from './purge.ts'
import { DECKS_READ, DECKS_WRITE } from './sign-in.ts'
import { callTool, connect, makeApp, setFlag } from './test-app.ts'

const bullets = (title: string, n = 2, long = '') => ({ layout: 'title-body', title, bullets: Array.from({ length: n }, (_, i) => `Point ${i + 1}${long}`) })
const DECK = { title: 'Harbour plan 2027', about: 'harbour planning', category: 'strategy', slides: [{ layout: 'title', title: 'Harbour plan' }, bullets('Where we are'), bullets('Where we go'), { layout: 'thank-you', title: 'Thank you' }] }

async function person(plan: 'starter' | 'pro' | 'gold' = 'starter') {
  const u = await signUp('gv'); await setPlan(u.id, plan)
  const { tokens } = await connect(u.cookie, await makeApp(), `${DECKS_READ} ${DECKS_WRITE} offline_access`)
  const call = (name: string, args: object = {}) => callTool(tokens.access_token, name, args)
  return { ...u, token: tokens.access_token, call }
}
const withDeck = async (plan: 'starter' | 'pro' | 'gold' = 'starter') => { const p = await person(plan); return { ...p, deckId: (await p.call('create_presentation', DECK)).out.id as string } }

beforeEach(() => setFlag(true))
afterEach(async () => { await db.delete(featureFlag); invalidateFlags() })

describe('running it', () => {
  it('the owner sees calls and what stopped them, without any person or words', async () => {
    await db.delete(connectorUse)
    const p = await withDeck()
    await p.call('draw_presentation', { presentationId: p.deckId })
    await p.call('download_presentation', { presentationId: p.deckId })
    await expect.poll(async () => (await db.select().from(connectorUse)).length).toBe(2) // (create ok, download refused; the card's own reading is not a use)
    const use = await connectedAppsUse({})
    expect(use.totals).toMatchObject({ calls: 2, worked: 1, broke: 0 })
    expect(use.stopped).toEqual([{ tool: 'download_presentation', result: 'UPGRADE_REQUIRED', calls: 1 }])
    expect(use.totals.connected).toBeGreaterThan(0)
  })
  it('keys that stopped working a week ago are cleared out; the others stay', async () => {
    const p = await person()
    const mine = () => db.select().from(oauthRefreshToken).where(eq(oauthRefreshToken.userId, p.id))
    const [row] = await mine()
    const old = new Date(Date.now() - 8 * 86_400_000)
    await db.insert(oauthRefreshToken).values([{ ...row!, id: nanoid(), token: nanoid(), revoked: old }, { ...row!, id: nanoid(), token: nanoid(), expiresAt: old }, { ...row!, id: nanoid(), token: nanoid(), revoked: new Date() }])
    await purgeConnectorKeys()
    expect(await mine()).toHaveLength(2)
  })
})
