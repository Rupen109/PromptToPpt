import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import * as schema from '../db/schema.ts'
import { env } from '../env.ts'
import { origin, rid } from '../test-utils.ts'

/** A blog call-to-action's ?from= tag is kept on the new account, only in our own shape, and cannot be rewritten later. */
const post = (path: string, body: unknown, ip: string, cookie?: string) =>
  app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, 'x-forwarded-for': ip, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) })
const ip = () => `198.52.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`
const sourceOf = async (email: string) => (await db.select({ s: schema.user.signupSource }).from(schema.user).where(eq(schema.user.email, email)).limit(1))[0]?.s ?? null

const saved = { ...env }
beforeEach(() => { env.TRUSTED_PROXY_HOPS = 1 })
afterEach(() => { Object.assign(env, saved) })

describe('sign-up source', () => {
  it('keeps a valid blog tag from the sign-up body', async () => {
    const email = `src-${rid()}@example.com`
    expect((await post('/api/auth/sign-up/email', { email, password: 'a-long-password-1', name: 'S', signupSource: 'blog-how-to-turn-a-pdf-into-a-presentation' }, ip())).status).toBe(200)
    expect(await sourceOf(email)).toBe('blog-how-to-turn-a-pdf-into-a-presentation')
  })
  it('drops free text, URLs and anything not in our shape', async () => {
    for (const bad of ['https://evil.example/x', 'my secret words', '<b>x</b>', 'news-abc']) {
      const email = `src-${rid()}@example.com`
      expect((await post('/api/auth/sign-up/email', { email, password: 'a-long-password-1', name: 'S', signupSource: bad }, ip())).status).toBe(200)
      expect(await sourceOf(email)).toBeNull()
    }
  })
  it('no tag: null; and a later profile update cannot set or change it', async () => {
    const email = `src-${rid()}@example.com`
    const up = await post('/api/auth/sign-up/email', { email, password: 'a-long-password-1', name: 'S', signupSource: 'blog-one' }, ip())
    expect(up.status).toBe(200)
    const cookie = (up.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ')
    if (cookie) {
      await post('/api/auth/update-user', { signupSource: 'blog-two', name: 'S2' }, ip(), cookie)
      expect(await sourceOf(email)).toBe('blog-one')
    }
    const plain = `src-${rid()}@example.com`
    await post('/api/auth/sign-up/email', { email: plain, password: 'a-long-password-1', name: 'S' }, ip())
    expect(await sourceOf(plain)).toBeNull()
  })
})
