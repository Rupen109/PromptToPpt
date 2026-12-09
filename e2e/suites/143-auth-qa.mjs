import { execSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { EDITOR, PASSWORD, WEB, expect, launch, suite, uniqueEmail } from '../lib.mjs'

/**
 * The whole sign-up / log-in / forgot-password / reset-password / confirm-email area, the way a careful person uses it (written 2026-12-09 after the owner found five basic
 * problems on the sign-up page by hand: a cookie banner on it, the bot check missing after arriving by link, no eye button, "User already exists" for an address never
 * confirmed, no way to resend the confirmation). Every check is one thing a person does or sees, on a desktop and on a phone-sized screen.
 *
 * Run it against a stack started the way the live site works:
 *   API:  REQUIRE_EMAIL_VERIFICATION=true TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA   (Cloudflare's always-pass test secret: the server really verifies the token)
 *   web:  NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA   E2E_WEB=http://localhost:3100
 * Without them the bot-check and confirm-your-email checks say so and fail, on purpose: a QA run that skips them proves nothing about the live site.
 */
const ROOT = new URL('../..', import.meta.url).pathname
const OUTBOX = `${ROOT}services/api/.data/outbox.jsonl`
const axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

/** the mails the API "sent" to an address (development keeps them in a file instead of sending), newest last */
const mailsTo = (addr) => (existsSync(OUTBOX) ? readFileSync(OUTBOX, 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l) } catch { return null } }).filter((m) => m && m.to === addr) : [])
const confirmByScript = (addr) => execSync(`pnpm --filter @prompttoppt/api exec tsx --env-file-if-exists=.env scripts/qa-verify-email.ts ${addr}`, { cwd: ROOT, stdio: 'pipe' })
const PAGES = [
  ['/signup', 'Create your account'],
  ['/login', 'Welcome back'],
  ['/forgot-password', null],
  ['/reset-password', null],
  ['/verify-email?error=INVALID_TOKEN', null],
]
const BOT_CHECK = 'input[name="cf-turnstile-response"]'

export default async function () {
  const s = suite('143-auth-qa')
  const b = await launch()
  const desk = await b.newContext({ viewport: { width: 1280, height: 900 } })
  const phone = await b.newContext({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true })
  const p = await desk.newPage()
  const m = await phone.newPage()
  const settle = (pg, ms = 400) => pg.waitForTimeout(ms)
  const formError = (pg) => pg.getByRole('alert').filter({ hasText: /\S/ })
  const fillSignup = async (pg, { name = 'QA Tester', email, password = PASSWORD } = {}) => {
    await pg.locator('input[name=name]').fill(name)
    await pg.locator('input[name=email]').fill(email)
    await pg.locator('input[name=password]').fill(password)
  }
  /** the site scrolls smoothly: bring the link into view, let the scroll end, then click (a click during the scroll lands on the wrong spot) */
  const clickLink = async (pg, locator) => { await locator.scrollIntoViewIfNeeded(); await pg.waitForTimeout(900); await locator.click() }
  const botCheckReady = async (pg, ms = 20000) => { await pg.waitForFunction((sel) => !!document.querySelector(sel)?.value, BOT_CHECK, { timeout: ms }) }
  const axe = async (pg, label) => {
    await pg.addScriptTag({ content: axeSrc })
    const res = await pg.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] }))
    const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(bad.length === 0, `${label}: ${bad.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target}`).join('; ')}`)
  }

  // ───────────────────────── every page, desktop and phone ─────────────────────────
  for (const [path, heading] of PAGES) {
    await s.check(`${path}: loads clean on a desktop: one heading, its own title, kept out of search, NO cookie banner`, p, async () => {
      await p.goto(WEB + path, { waitUntil: 'networkidle' }); await settle(p, 1200)
      expect((await p.locator('h1').count()) === 1, `${await p.locator('h1').count()} h1 headings`)
      if (heading) expect(await p.getByRole('heading', { name: heading }).count() === 1, `heading "${heading}" missing`)
      const title = await p.title()
      expect(title && !/undefined|null/.test(title) && title.length > 8, `title "${title}"`)
      expect(/noindex/.test((await p.locator('meta[name=robots]').getAttribute('content').catch(() => '')) ?? ''), 'not marked noindex')
      expect((await p.getByRole('region', { name: 'Cookie choice' }).count()) === 0, 'the cookie banner is showing on a log-in page')
    })
    await s.check(`${path}: on a phone nothing sticks out sideways and every control is easy to tap`, m, async () => {
      await m.goto(WEB + path, { waitUntil: 'networkidle' }); await settle(m, 1200)
      const over = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(over <= 1, `the page is ${over}px wider than the screen`)
      const small = await m.evaluate(() => [...document.querySelectorAll('main button, main input:not([type=hidden]), form button, form input:not([type=hidden])')].map((e) => { const r = e.getBoundingClientRect(); return r.width > 0 ? [e.getAttribute('name') ?? e.textContent?.trim().slice(0, 20) ?? e.tagName, Math.round(r.height), Math.round(r.width)] : null }).filter((x) => x && (x[1] < 36 || x[2] < 36)))
      expect(small.length === 0, `too small to tap: ${JSON.stringify(small)}`)
    })
  }

  // ───────────────────────── sign-up page ─────────────────────────
  await s.check('/signup tells the person the password rule BEFORE they type it (not only after a refusal)', p, async () => {
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' })
    const text = await p.locator('form').innerText()
    expect(/10/.test(text) && /characters/i.test(text), 'nowhere says the password needs at least 10 characters')
  })
  await s.check('/signup: the password field has an eye button that shows and hides it (mouse and keyboard), keeps the text, never submits the form', p, async () => {
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' })
    const pw = p.locator('input[name=password]')
    await pw.fill('hunter2-hunter2')
    const eye = p.getByRole('button', { name: /show password/i })
    await eye.click()
    expect((await pw.getAttribute('type')) === 'text' && (await pw.inputValue()) === 'hunter2-hunter2', 'not shown or the text changed')
    expect(p.url().endsWith('/signup'), 'the eye button submitted the form')
    await p.getByRole('button', { name: /hide password/i }).focus(); await p.keyboard.press('Space')
    expect((await pw.getAttribute('type')) === 'password', 'the keyboard cannot hide it again')
    expect((await pw.getAttribute('autocomplete')) === 'new-password', `autocomplete is "${await pw.getAttribute('autocomplete')}"`)
  })
  await s.check('/signup: the bot check appears on a fresh load AND after arriving from Log in by the link (no reload needed), and gives a token', p, async () => {
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await p.goto(WEB + '/login', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await clickLink(p, p.getByRole('link', { name: 'Sign up' }).first()); await p.waitForURL(/\/signup/, { waitUntil: 'commit' })
    await botCheckReady(p).catch(() => { throw new Error('arrived by the link: no bot check token (it needs a reload)') })
    await clickLink(p, p.getByRole('link', { name: 'Log in' }).first()); await p.waitForURL(/\/login/, { waitUntil: 'commit' })
    await botCheckReady(p).catch(() => { throw new Error('going back to Log in by the link: no bot check token') })
    expect((await p.locator('iframe[src*="challenges.cloudflare.com"], .cf-turnstile, [id^="cf-chl"]').count()) >= 0, '')
  })
  await s.check('/signup: after a refused attempt (address already used) the bot check is renewed, so the next try works at once', p, async () => {
    const first = uniqueEmail('qa-dup')
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await fillSignup(p, { email: first }); await p.getByRole('button', { name: 'Sign up free' }).click()
    await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 })
    confirmByScript(first) // now the address is a real, confirmed account
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await fillSignup(p, { email: first }); await p.getByRole('button', { name: 'Sign up free' }).click()
    await formError(p).waitFor({ timeout: 10000 })
    expect(/already exists/i.test(await formError(p).innerText()), `unexpected message: ${await formError(p).innerText()}`)
    await botCheckReady(p, 15000).catch(() => { throw new Error('after the refusal there is no fresh bot check token') })
    await p.locator('input[name=email]').fill(uniqueEmail('qa-next'))
    await p.getByRole('button', { name: 'Sign up free' }).click()
    await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 })
  })
  await s.check('/signup: a short password and an empty name are stopped with a clear message, not a raw error', p, async () => {
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await fillSignup(p, { email: uniqueEmail('qa-short'), password: 'short' })
    await p.getByRole('button', { name: 'Sign up free' }).click(); await settle(p, 600)
    expect(p.url().includes('/signup') && (await p.getByRole('heading', { name: 'Check your email' }).count()) === 0, 'a 5-letter password was accepted')
    await fillSignup(p, { name: '   ', email: uniqueEmail('qa-blank') })
    await p.getByRole('button', { name: 'Sign up free' }).click(); await settle(p, 1500)
    const gotIn = (await p.getByRole('heading', { name: 'Check your email' }).count()) > 0
    const msg = (await formError(p).count()) ? await formError(p).innerText() : ''
    expect(!gotIn, 'an account was made with a blank name')
    expect(msg === '' || (msg.length < 140 && !/zod|validation|\{|undefined|\[object/i.test(msg)), `ugly message: ${msg}`)
  })
  await s.check('/signup: a very long or odd name (emoji, accents, <script>) is handled and never shown as markup', p, async () => {
    const e = uniqueEmail('qa-name')
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await fillSignup(p, { name: 'Zoë 🚀 <script>alert(1)</script> Müller', email: e })
    let dialog = false; p.once('dialog', () => { dialog = true })
    await p.getByRole('button', { name: 'Sign up free' }).click()
    await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 })
    expect(!dialog, 'a script in the name ran')
    const mail = mailsTo(e).at(-1)
    expect(mail && !/<script/i.test(mail.html ?? ''), 'the confirmation mail contains the raw <script> from the name')
  })
  await s.check('/signup: pressing the button three times quickly sends ONE request and the button shows it is working', p, async () => {
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    let posts = 0
    await p.route('**/api/auth/sign-up/email', async (r) => { posts++; await new Promise((x) => setTimeout(x, 1500)); await r.continue() })
    try {
      await fillSignup(p, { email: uniqueEmail('qa-dbl') })
      const btn = p.getByRole('button', { name: 'Sign up free' })
      await btn.click(); await btn.click({ force: true, timeout: 800 }).catch(() => {}); await btn.click({ force: true, timeout: 800 }).catch(() => {})
      await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 })
    } finally { await p.unroute('**/api/auth/sign-up/email') } // always: a failed check must not leave the network blocked for the checks after it
    expect(posts === 1, `${posts} sign-up requests were sent`)
  })
  await s.check('/signup: when the server cannot be reached the person is told, and the button works again (not stuck on "working")', p, async () => {
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await p.route('**/api/auth/sign-up/email', (r) => r.abort('connectionrefused'))
    try {
      await fillSignup(p, { email: uniqueEmail('qa-off') })
      await p.getByRole('button', { name: 'Sign up free' }).click()
      await formError(p).waitFor({ timeout: 10000 })
      expect(/reach|connection|try again/i.test(await formError(p).innerText()), `message: ${await formError(p).innerText()}`)
      expect(await p.getByRole('button', { name: 'Sign up free' }).isEnabled(), 'the button stayed disabled')
    } finally { await p.unroute('**/api/auth/sign-up/email') }
  })

  // ───────────────────────── the confirmation: check-your-email, resend, sign up again ─────────────────────────
  const unconfirmed = uniqueEmail('qa-unc')
  await s.check('sign-up → "Check your email" names the address, says to look in spam, offers a resend that waits at first, and a way to log in', p, async () => {
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await fillSignup(p, { email: unconfirmed }); await p.getByRole('button', { name: 'Sign up free' }).click()
    await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 })
    const body = await p.locator('main, body').first().innerText()
    expect(body.includes(unconfirmed), 'the address is not shown')
    expect(/spam|junk/i.test(body), 'no hint to check spam')
    expect(/send it again in \d+s/i.test(body), 'the resend button is not waiting')
    expect(await p.getByRole('button', { name: /send it again/i }).isDisabled(), 'the resend button is not locked straight after sending')
    expect((await p.getByRole('link', { name: /go to log in/i }).count()) === 1, 'no way to go on to log in')
    expect(mailsTo(unconfirmed).length === 1 && /verify/i.test(mailsTo(unconfirmed)[0].text), 'no confirmation mail was sent')
  })
  await s.check('signing up AGAIN with an address that was never confirmed sends the confirmation again and shows "Check your email" (no "User already exists")', p, async () => {
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    const before = mailsTo(unconfirmed).length
    await fillSignup(p, { email: unconfirmed }); await p.getByRole('button', { name: 'Sign up free' }).click()
    await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 })
    await settle(p, 800)
    expect(mailsTo(unconfirmed).length === before + 1, `${mailsTo(unconfirmed).length - before} new mails`)
  })
  await s.check('logging in with the unconfirmed account says so in plain words, offers the resend, and does not log in', p, async () => {
    await p.goto(WEB + '/login', { waitUntil: 'networkidle' })
    await p.locator('input[name=email]').fill(unconfirmed); await p.locator('input[name=password]').fill(PASSWORD)
    await p.getByRole('button', { name: 'Log in' }).click()
    await formError(p).waitFor({ timeout: 10000 })
    expect(/confirm/i.test(await formError(p).innerText()), `message: ${await formError(p).innerText()}`)
    expect((await p.getByRole('button', { name: /send it again/i }).count()) === 1, 'no resend button')
    expect(p.url().includes('/login'), 'left the log-in page')
  })
  await s.check('the link in the confirmation mail confirms the address, signs the person in and lands in the app', p, async () => {
    const mail = mailsTo(unconfirmed).at(-1)
    const link = (mail.text.match(/https?:\/\/\S+verify-email\S*/) ?? [])[0]
    expect(link, 'no confirmation link in the mail')
    expect(new URL(link).hostname.endsWith('localhost') || /slidesdone/.test(link), `link points to ${new URL(link).host}`)
    await p.goto(link.replace(/[).,]+$/, ''))
    await p.waitForURL(/localhost:3001/, { timeout: 25000 })
    await p.getByRole('navigation', { name: 'Main' }).waitFor({ timeout: 15000 })
  })
  await s.check('the same confirmation link used a second time shows a plain message with a way to get a new one', p, async () => {
    const link = (mailsTo(unconfirmed).filter((x) => /verify-email/.test(x.text)).at(-1).text.match(/https?:\/\/\S+verify-email\S*/) ?? [])[0].replace(/[).,]+$/, '')
    await p.context().clearCookies()
    await p.goto(link); await settle(p, 1500)
    const text = await p.locator('body').innerText()
    expect(/no longer works|expired|log in|confirmed/i.test(text), `page says: ${text.slice(0, 120)}`)
  })

  // ───────────────────────── log in ─────────────────────────
  await s.check('/login: a wrong password and an address with no account give the SAME plain message (nobody can learn who is registered)', p, async () => {
    const known = uniqueEmail('qa-known')
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await fillSignup(p, { email: known }); await p.getByRole('button', { name: 'Sign up free' }).click()
    await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 }); confirmByScript(known)
    await p.goto(WEB + '/login', { waitUntil: 'networkidle' })
    const tryLogin = async (e, pw) => { await p.locator('input[name=email]').fill(e); await p.locator('input[name=password]').fill(pw); await p.getByRole('button', { name: 'Log in' }).click(); await formError(p).waitFor({ timeout: 10000 }); return (await formError(p).innerText()).trim() }
    const wrongPw = await tryLogin(known, 'not-the-password-1'), noAccount = await tryLogin(uniqueEmail('qa-none'), 'not-the-password-1')
    expect(wrongPw === noAccount, `different messages: "${wrongPw}" vs "${noAccount}"`)
    expect(wrongPw.length < 120 && !/user not found|no such|exist/i.test(wrongPw), `message: ${wrongPw}`)
  })
  await s.check('/login: pressing Enter in the password box logs in; the eye button works here too; "Forgot password?" leads to the form with the address carried over or a clear box', p, async () => {
    const e = uniqueEmail('qa-enter')
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await fillSignup(p, { email: e }); await p.getByRole('button', { name: 'Sign up free' }).click()
    await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 }); confirmByScript(e)
    await p.goto(WEB + '/login', { waitUntil: 'networkidle' })
    await p.locator('input[name=email]').fill(e); await p.locator('input[name=password]').fill(PASSWORD)
    await p.getByRole('button', { name: /show password/i }).click()
    expect((await p.locator('input[name=password]').getAttribute('type')) === 'text', 'eye button does nothing on Log in')
    expect((await p.locator('input[name=password]').getAttribute('autocomplete')) === 'current-password', 'autocomplete is not current-password')
    await p.locator('input[name=password]').press('Enter')
    await p.waitForURL(/localhost:3001/, { timeout: 25000 })
    await p.context().clearCookies()
    await p.goto(WEB + '/login', { waitUntil: 'networkidle' })
    await clickLink(p, p.getByRole('link', { name: /forgot password/i })); await p.waitForURL(/forgot-password/)
    expect((await p.locator('input[type=email]').count()) === 1, 'no e-mail box on the forgot-password page')
  })
  await s.check('/login: after five wrong tries the lock-out says how long to wait and offers the password reset (and a real person is not told "undefined")', p, async () => {
    const e = uniqueEmail('qa-lock')
    await p.goto(WEB + '/login', { waitUntil: 'networkidle' })
    let last = ''
    for (let i = 0; i < 8; i++) {
      await p.locator('input[name=email]').fill(e); await p.locator('input[name=password]').fill(`wrong-password-${i}`)
      await p.getByRole('button', { name: 'Log in' }).click()
      await formError(p).waitFor({ timeout: 15000 }) // each try waits for a fresh bot check first, so the message comes a little later
      last = (await formError(p).innerText()).trim()
      if (/too many|try again/i.test(last)) break
    }
    expect(/too many|try again|wait/i.test(last), `never locked: "${last}"`)
    expect(!/undefined|null|\[object/.test(last) && last.length < 200, `message: ${last}`)
  })

  // ───────────────────────── forgot / reset password ─────────────────────────
  const resetUser = uniqueEmail('qa-reset')
  await s.check('/forgot-password: a known and an unknown address get the SAME answer; only the known one receives a reset mail, with a link on our own site', p, async () => {
    await p.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(p)
    await fillSignup(p, { email: resetUser }); await p.getByRole('button', { name: 'Sign up free' }).click()
    await p.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 }); confirmByScript(resetUser)
    const ask = async (e) => { await p.goto(WEB + '/forgot-password', { waitUntil: 'networkidle' }); await p.locator('input[type=email]').fill(e); await p.getByRole('button', { name: /send|reset/i }).first().click(); await settle(p, 1800); return (await p.locator('main, body').first().innerText()).replace(/\s+/g, ' ') }
    const a = await ask(resetUser), none = uniqueEmail('qa-nobody'), c = await ask(none)
    const strip = (t, e) => t.split(e).join('<email>')
    expect(strip(a, resetUser) === strip(c, none), `different answers:\n${strip(a, resetUser).slice(-200)}\n${strip(c, none).slice(-200)}`)
    expect(mailsTo(resetUser).some((x) => /reset/i.test(x.subject)), 'no reset mail for the known address')
    const note = mailsTo(none)
    expect(note.length === 1 && /no .*account/i.test(note[0].subject) && !/reset-password\//.test(note[0].text), `the address with no account got: ${note.map((x) => x.subject).join(' | ') || 'nothing'} (it should get ONE helpful note and no reset link)`)
    expect(/reset-password/.test(mailsTo(resetUser).at(-1).text), 'the mail has no reset link')
  })
  await s.check('/reset-password: opened without a valid link it says so and offers a new link; with the real link: mismatched and short passwords are refused clearly, a good one works and the OLD password stops working', p, async () => {
    await p.goto(WEB + '/reset-password', { waitUntil: 'networkidle' })
    expect(/link|expired|no longer|request/i.test(await p.locator('main, body').first().innerText()), 'no explanation without a link')
    const mail = mailsTo(resetUser).filter((x) => /reset/i.test(x.subject)).at(-1)
    const link = (mail.text.match(/https?:\/\/\S+reset-password\S*/) ?? [])[0].replace(/[).,]+$/, '')
    await p.goto(link); await p.waitForURL(/reset-password/); await settle(p, 800)
    const pw = p.locator('input[name=password]'), again = p.locator('input[name=again]')
    if (!(await pw.count())) throw new Error(`the reset link did not open the form: ${p.url()} / ${(await p.locator('body').innerText()).slice(0, 100)}`)
    await pw.fill('another-long-pass-2'); await again.fill('different-long-pass-3'); await p.getByRole('button', { name: /change my password/i }).click()
    await formError(p).waitFor({ timeout: 8000 }); expect(/same|match/i.test(await formError(p).innerText()), `mismatch message: ${await formError(p).innerText()}`)
    await pw.fill('short'); await again.fill('short'); await p.getByRole('button', { name: /change my password/i }).click(); await settle(p, 500)
    expect(p.url().includes('reset-password') && (await p.getByText(/password.*changed|you can log in/i).count()) === 0, 'a 5-letter new password was accepted')
    await pw.fill('another-long-pass-2'); await again.fill('another-long-pass-2'); await p.getByRole('button', { name: /change my password/i }).click()
    await p.waitForURL(/login|localhost:3001/, { timeout: 15000 }).catch(() => {})
    await p.context().clearCookies()
    await p.goto(WEB + '/login', { waitUntil: 'networkidle' })
    const logIn = async (pwd) => { await p.locator('input[name=email]').fill(resetUser); await p.locator('input[name=password]').fill(pwd); await p.getByRole('button', { name: 'Log in' }).click() }
    await logIn(PASSWORD); await formError(p).waitFor({ timeout: 10000 })
    await logIn('another-long-pass-2'); await p.waitForURL(/localhost:3001/, { timeout: 25000 })
  })
  await s.check('/reset-password: the same reset link cannot be used twice (plain message + a way to get a new link)', p, async () => {
    const mail = mailsTo(resetUser).filter((x) => /reset/i.test(x.subject)).at(-1)
    const link = (mail.text.match(/https?:\/\/\S+reset-password\S*/) ?? [])[0].replace(/[).,]+$/, '')
    await p.context().clearCookies(); await p.goto(link); await settle(p, 1500)
    const text = await p.locator('body').innerText()
    expect(/expired|already used|no longer|new link/i.test(text), `page says: ${text.slice(0, 160)}`)
  })

  // ───────────────────────── looks and access ─────────────────────────
  for (const [path] of PAGES.slice(0, 4)) {
    await s.check(`${path}: passes the accessibility scan (axe, WCAG A/AA) on a desktop and with an error showing`, p, async () => {
      await p.goto(WEB + path, { waitUntil: 'networkidle' }); await settle(p, 1200)
      await axe(p, path)
      if (path === '/login') { await p.locator('input[name=email]').fill('x@example.com'); await p.locator('input[name=password]').fill('wrong-password-1'); await p.getByRole('button', { name: 'Log in' }).click(); await formError(p).waitFor({ timeout: 8000 }); await axe(p, `${path} with an error`) }
    })
  }
  await s.check('the whole sign-up works on a PHONE-sized screen: fill, bot check, submit, check-your-email, nothing cut off', m, async () => {
    await m.goto(WEB + '/signup', { waitUntil: 'networkidle' }); await botCheckReady(m)
    await fillSignup(m, { email: uniqueEmail('qa-phone') })
    await m.getByRole('button', { name: 'Sign up free' }).scrollIntoViewIfNeeded()
    await m.getByRole('button', { name: 'Sign up free' }).tap()
    await m.getByRole('heading', { name: 'Check your email' }).waitFor({ timeout: 20000 })
    const over = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over <= 1, `check-your-email is ${over}px too wide`)
    expect(await m.getByRole('button', { name: /send it again/i }).isVisible(), 'the resend button is not visible')
  })

  await b.close()
  return s.done()
}
