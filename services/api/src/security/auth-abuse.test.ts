import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { env } from '../env.ts'
import { origin, rid } from '../test-utils.ts'
import { setCaptchaVerifier, verifyTurnstile } from './auth-guard.ts'

/**
 * Attack simulations against the real HTTP surface: sign-up floods, alias/disposable farming, credential stuffing, mail-bombing, CSRF,
 * oversized bodies, CAPTCHA. Each scenario uses its own client address (via a trusted X-Forwarded-For) so counters never overlap.
 */
const post = (path: string, body: unknown, ip: string, extra: Record<string, string> = {}) =>
  app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, 'x-forwarded-for': ip, ...extra }, body: typeof body === 'string' ? body : JSON.stringify(body) })
const signUp = (email: string, ip: string, password = 'a-long-password-1') => post('/api/auth/sign-up/email', { email, password, name: 'T' }, ip)
const signIn = (email: string, password: string, ip: string) => post('/api/auth/sign-in/email', { email, password }, ip)
const body = async (r: Response) => (await r.json()) as { code?: string; message?: string }
const ipv4 = () => `198.51.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`

const saved = { ...env }
beforeEach(() => { env.TRUSTED_PROXY_HOPS = 1 })
afterEach(() => { Object.assign(env, saved); setCaptchaVerifier(verifyTurnstile) })

describe('parallel bursts cannot outrun the counters', () => {
  it('30 sign-ups fired at the same instant from one address: no more than the allowance get through', async () => {
    env.AUTH_SIGNUPS_PER_IP_HOUR = 4
    const ip = ipv4()
    const rs = await Promise.all(Array.from({ length: 30 }, () => signUp(`burst-${rid()}@example.com`, ip)))
    expect(rs.filter((r) => r.status === 200).length).toBeLessThanOrEqual(4)
    // a burst this size is turned away whole (everyone in it sees the whole burst in the count): safe, and nobody outside the burst is affected
    expect((await signUp(`after-burst-${rid()}@example.com`, ip)).status).toBe(200)
    expect(rs.every((r) => r.status === 200 || r.status === 429)).toBe(true)
  })
  it('40 password guesses at the same instant against one account: only the first few are even tried, then it is locked', async () => {
    env.AUTH_SIGNIN_FAILS_PER_EMAIL = 5
    const email = `guess-${rid()}@example.com`
    expect((await signUp(email, ipv4())).status).toBe(200)
    const ip = ipv4()
    const rs = await Promise.all(Array.from({ length: 40 }, (_, i) => signIn(email, `Wrong-guess-${i}!`, ip)))
    const tried = rs.filter((r) => r.status === 401 || r.status === 400).length
    expect(tried).toBeLessThanOrEqual(env.AUTH_SIGNIN_FAILS_PER_EMAIL)
    expect(rs.filter((r) => r.status === 429).length).toBeGreaterThanOrEqual(40 - env.AUTH_SIGNIN_FAILS_PER_EMAIL)
    // five sequential wrong guesses then lock the account, even against the right password
    for (let i = 0; i < env.AUTH_SIGNIN_FAILS_PER_EMAIL; i++) await signIn(email, `Wrong-again-${i}!`, ipv4())
    expect((await signIn(email, 'a-long-password-1', ipv4())).status).toBe(429)
  })
  it('a successful sign-in does not count against the account (a real user signing in many times is never locked)', async () => {
    env.AUTH_SIGNIN_FAILS_PER_EMAIL = 3
    const email = `ok-${rid()}@example.com`
    expect((await signUp(email, ipv4())).status).toBe(200)
    for (let i = 0; i < env.AUTH_SIGNIN_FAILS_PER_EMAIL + 1; i++) expect((await signIn(email, 'a-long-password-1', ipv4())).status).toBe(200)
  }, 60_000)
  it('20 reset mails requested at once for one victim: only the hourly allowance is sent', async () => {
    env.AUTH_RESET_PER_EMAIL_HOUR = 3
    env.AUTH_RESET_PER_IP_HOUR = 1000
    const { mailOutbox } = await import('../lib/mailer.ts')
    const email = `victim-${rid()}@example.com`
    expect((await signUp(email, ipv4())).status).toBe(200)
    const before = mailOutbox.length
    const rs = await Promise.all(Array.from({ length: 20 }, () => post('/api/auth/request-password-reset', { email, redirectTo: `${origin}/reset` }, ipv4())))
    expect(rs.filter((r) => r.status === 429).length).toBeGreaterThanOrEqual(20 - env.AUTH_RESET_PER_EMAIL_HOUR)
    expect(mailOutbox.length - before).toBeLessThanOrEqual(env.AUTH_RESET_PER_EMAIL_HOUR)
  })
})

describe('"send the confirmation mail again"', () => {
  const resend = (email: string, ip: string) => post('/api/auth/send-verification-email', { email, callbackURL: `${origin}/verify-email` }, ip)
  it('waits a gap between two mails to one mailbox (429 + Retry-After), also when the requests come from different networks', async () => {
    const email = `resend-${rid()}@example.com`
    expect((await signUp(email, ipv4())).status).toBe(200)
    expect((await resend(email, ipv4())).status).toBe(200)
    const second = await resend(email, ipv4())
    expect(second.status).toBe(429)
    expect(Number(second.headers.get('retry-after'))).toBeGreaterThan(0)
    expect((await body(second)).message).toMatch(/wait a minute/i)
  })
  it('a burst of simultaneous requests sends one mail at most', async () => {
    const { mailOutbox } = await import('../lib/mailer.ts')
    const email = `burst-${rid()}@example.com`
    expect((await signUp(email, ipv4())).status).toBe(200)
    const before = mailOutbox.filter((m) => m.to === email).length
    const rs = await Promise.all(Array.from({ length: 10 }, () => resend(email, ipv4())))
    expect(rs.filter((r) => r.status === 200).length).toBeLessThanOrEqual(1) // requests that all arrive together are counted together: at most one passes (often none: all are asked to wait)
    expect(rs.filter((r) => r.status === 429).length).toBeGreaterThanOrEqual(9)
    expect(mailOutbox.filter((m) => m.to === email).length - before).toBeLessThanOrEqual(1)
  })
  it('has its own counters: asking for a password reset does not use up the resends, nor the other way round', async () => {
    const email = `own-${rid()}@example.com`
    expect((await signUp(email, ipv4())).status).toBe(200)
    expect((await post('/api/auth/request-password-reset', { email, redirectTo: `${origin}/reset` }, ipv4())).status).toBe(200)
    expect((await resend(email, ipv4())).status).toBe(200) // not blocked by the reset just asked for
    expect((await post('/api/auth/request-password-reset', { email, redirectTo: `${origin}/reset` }, ipv4())).status).toBe(200) // and the reset is not blocked by the resend
  })
  it('answers an address that has no account like any other (no way to find out who is registered)', async () => {
    expect((await resend(`nobody-${rid()}@example.com`, ipv4())).status).toBe(200)
  })
})

describe('sign-up abuse', () => {
  it('one address cannot create accounts in bulk: the per-hour cap answers 429 with Retry-After', async () => {
    env.AUTH_SIGNUPS_PER_IP_HOUR = 3
    const ip = ipv4()
    for (let i = 0; i < 3; i++) expect((await signUp(`bulk-${rid()}@example.com`, ip)).status).toBe(200)
    const blocked = await signUp(`bulk-${rid()}@example.com`, ip)
    expect(blocked.status).toBe(429)
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0)
    expect((await signUp(`bulk-${rid()}@example.com`, ipv4())).status).toBe(200) // another network is unaffected
  })
  it('a spoofed X-Forwarded-For prefix does not buy a fresh quota (only the trusted hop counts)', async () => {
    env.AUTH_SIGNUPS_PER_IP_HOUR = 2
    const real = ipv4()
    for (let i = 0; i < 2; i++) expect((await signUp(`spoof-${rid()}@example.com`, `${ipv4()}, ${real}`)).status).toBe(200)
    expect((await signUp(`spoof-${rid()}@example.com`, `${ipv4()}, ${real}`)).status).toBe(429)
  })
  it('plus-tags, dots and googlemail do not create extra accounts for the same mailbox', async () => {
    const base = `farm${rid()}${rid()}`
    expect((await signUp(`${base}@gmail.com`, ipv4())).status).toBe(200)
    const aliases = [`${base}+1@gmail.com`, `${base.slice(0, 4)}.${base.slice(4)}@gmail.com`, `${base}@googlemail.com`, `${base.toUpperCase()}+promo@GMAIL.COM`]
    for (const [i, alias] of aliases.entries()) {
      const r = await signUp(alias, ipv4())
      if (i < 2) { expect(r.status, alias).toBe(422); expect((await body(r)).code).toBe('USER_ALREADY_EXISTS') }
      else expect([422, 429], alias).toContain(r.status) // after a few tries the mailbox itself is rate-limited
    }
  })
  it('signing up again with an address whose confirmation was never done sends the confirmation again (no dead end), but a confirmed address is still refused', async () => {
    const { mailOutbox } = await import('../lib/mailer.ts')
    const email = `again-${rid()}@example.com`
    expect((await signUp(email, ipv4())).status).toBe(200) // the first sign-up (tests run with confirmation off: the account exists, unconfirmed)
    env.REQUIRE_EMAIL_VERIFICATION = true // the live setting: now a second sign-up for the same address
    const before = mailOutbox.length
    const again = await signUp(email, ipv4())
    expect(again.status).toBe(200)
    const answer = (await again.json()) as { token?: unknown; hasSession?: boolean }
    expect(answer.token ?? null).toBeNull() // no session: the form shows "check your email"
    expect(answer.hasSession).toBeUndefined()
    const sent = mailOutbox.slice(before).filter((m) => m.to === email)
    expect(sent.length).toBe(1) // one new confirmation mail, to that address
    expect(sent[0]?.text ?? '').toMatch(/verify-email|verify/i)
    // once the address is confirmed, the same request is refused as before
    const { db } = await import('../db/index.ts')
    const { user } = await import('../db/schema.ts')
    const { eq } = await import('drizzle-orm')
    await db.update(user).set({ emailVerified: true }).where(eq(user.email, email))
    const refused = await signUp(email, ipv4())
    expect(refused.status).toBe(422)
    expect((await body(refused)).code).toBe('USER_ALREADY_EXISTS')
  })
  it('a name of only spaces is refused with a plain message and makes no account (the page checks too, but a request can skip the page)', async () => {
    const email = `blank-${rid()}@example.com`
    const r = await post('/api/auth/sign-up/email', { email, password: 'a-long-password-1', name: '   ' }, ipv4())
    expect(r.status).toBe(422)
    expect(await body(r)).toMatchObject({ code: 'NAME_REQUIRED', message: 'Please enter your name.' })
    const { db } = await import('../db/index.ts')
    const { user } = await import('../db/schema.ts')
    const { eq } = await import('drizzle-orm')
    expect(await db.select({ id: user.id }).from(user).where(eq(user.email, email))).toHaveLength(0)
    expect((await post('/api/auth/sign-up/email', { email, password: 'a-long-password-1', name: ' Ann ' }, ipv4())).status).toBe(200) // a real name still works
  })
  it('throwaway-inbox domains are refused', async () => {
    for (const d of ['mailinator.com', 'sub.guerrillamail.com', 'yopmail.com']) {
      const r = await signUp(`x${rid()}@${d}`, ipv4())
      expect(r.status, d).toBe(422)
      expect((await body(r)).code).toBe('INVALID_EMAIL_DOMAIN')
    }
  })
  it('a 100 KB or 100,000-character password body is refused before any hashing happens', async () => {
    expect((await post('/api/auth/sign-up/email', { email: `big-${rid()}@example.com`, password: 'x'.repeat(100_000), name: 'T' }, ipv4())).status).toBe(413)
    expect((await signUp(`long-${rid()}@example.com`, ipv4(), 'x'.repeat(500))).status).toBeGreaterThanOrEqual(400)
    expect((await signUp(`short-${rid()}@example.com`, ipv4(), 'short')).status).toBeGreaterThanOrEqual(400)
  })
  it('CAPTCHA is enforced when configured and fails closed', async () => {
    setCaptchaVerifier(async () => false)
    const r = await signUp(`cap-${rid()}@example.com`, ipv4())
    expect(r.status).toBe(400)
    expect((await body(r)).code).toBe('CAPTCHA_FAILED')
    setCaptchaVerifier(async (t) => t === 'good')
    expect((await post('/api/auth/sign-up/email', { email: `cap-${rid()}@example.com`, password: 'a-long-password-1', name: 'T' }, ipv4(), { 'x-turnstile-token': 'good' })).status).toBe(200)
  })
})

describe('login abuse', () => {
  it('credential stuffing: 5 wrong passwords lock the ACCOUNT, even for the right password and from other addresses', async () => {
    env.AUTH_SIGNIN_FAILS_PER_EMAIL = 5
    const email = `victim-${rid()}@example.com`
    expect((await signUp(email, ipv4())).status).toBe(200)
    for (let i = 0; i < 5; i++) expect((await signIn(email, `wrong-password-${i}`, ipv4())).status).toBe(401) // every guess from a different IP
    const locked = await signIn(email, 'a-long-password-1', ipv4())
    expect(locked.status).toBe(429)
    expect(Number(locked.headers.get('retry-after'))).toBeGreaterThan(0)
  })
  it('one address guessing across many accounts hits the per-IP failure cap', async () => {
    env.AUTH_SIGNIN_FAILS_PER_IP = 6
    const ip = ipv4()
    for (let i = 0; i < 6; i++) await signIn(`nobody-${rid()}@example.com`, 'whatever-password', ip)
    expect((await signIn(`nobody-${rid()}@example.com`, 'whatever-password', ip)).status).toBe(429)
  })
  it('unknown and known accounts get the same failure answer (no account enumeration on sign-in)', async () => {
    const email = `enum-${rid()}@example.com`
    await signUp(email, ipv4())
    const a = await signIn(email, 'wrong-password-123', ipv4())
    const b = await signIn(`ghost-${rid()}@example.com`, 'wrong-password-123', ipv4())
    expect(a.status).toBe(b.status)
    expect((await body(a)).message).toBe((await body(b)).message)
  })
  it('password-reset / verification mail cannot be used to bomb a victim', async () => {
    env.AUTH_RESET_PER_EMAIL_HOUR = 3
    const victim = `bomb-${rid()}@example.com`
    for (let i = 0; i < 3; i++) expect((await post('/api/auth/request-password-reset', { email: victim, redirectTo: `${origin}/reset` }, ipv4())).status).not.toBe(429)
    expect((await post('/api/auth/request-password-reset', { email: victim, redirectTo: `${origin}/reset` }, ipv4())).status).toBe(429)
  })
})

describe('CSRF and cross-origin writes', () => {
  it('state-changing API calls from a foreign Origin are refused; our own apps and non-browser clients pass', async () => {
    const evil = await app.request('/api/v1/presentations', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: '{}' })
    expect(evil.status).toBe(403)
    const crossSite = await app.request('/api/v1/presentations', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'cross-site' }, body: '{}' })
    expect(crossSite.status).toBe(403)
    const own = await app.request('/api/v1/presentations', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: '{}' })
    expect(own.status).toBe(401) // got past the origin check, stopped by auth
    const evilAuth = await app.request('/api/auth/sign-out', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: '{}' })
    expect(evilAuth.status).toBe(403)
  })
})
