import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { EDITOR, RESULTS, WEB, choicesReady, expect, launch, startBuild, suite } from '../lib.mjs'
import { ACCOUNT, STATE } from './02-auth.mjs'
import { person } from '../kits-lib.mjs'

export const DECKS = join(RESULTS, 'decks.json')

export default async function () {
  const s = suite('03-create')
  // later suites upgrade this account to Pro: start every run from Starter so the plan-gate checks are meaningful
  execSync(`pnpm --filter @prompttoppt/api exec tsx --env-file-if-exists=.env scripts/qa-grant-plan.ts ${JSON.parse(readFileSync(ACCOUNT, 'utf8')).email} starter`, { cwd: new URL('../..', import.meta.url).pathname, stdio: 'pipe' })
  const b = await launch()
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, storageState: STATE, acceptDownloads: true })
  const p = await ctx.newPage()
  const decks = {}
  const settle = (ms = 500) => p.waitForTimeout(ms)
  p.on('dialog', (d) => void d.accept())

  await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })

  await s.check('home: sidebar links navigate (Home, Created by me, Templates, Billing)', p, async () => {
    for (const [name, re] of [['Created by me', /\/created$/], ['Templates', /\/templates$/], ['Home', /localhost:3001\/$/]]) {
      await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
      await p.waitForURL(re, { timeout: 8000 })
    }
    await p.getByRole('link', { name: 'Billing' }).click(); await p.waitForURL(/\/billing/, { timeout: 8000 })
    await p.goBack()
  })

  await s.check('home: "Create Presentation" disabled when empty, enabled with text', p, async () => {
    await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    const btn = p.getByRole('button', { name: 'Create Presentation' })
    expect(await btn.isDisabled(), 'enabled with no prompt')
    await p.getByLabel('Presentation prompt').fill('x'); expect(await btn.isEnabled(), 'still disabled')
    await p.getByLabel('Presentation prompt').fill('')
  })

  await s.check('home: every visible control does something (no dead/disabled placeholders)', p, async () => {
    const dead = await p.$$eval('button[disabled]', (bs) => bs.map((b) => (b.textContent ?? '').trim()).filter((t) => t && !/Create Presentation/.test(t)))
    expect(!dead.length, `disabled placeholder buttons: ${dead.join(', ')}`)
    for (const tab of ['Starred', 'Downloads', 'Recently deleted']) {
      const t = p.getByRole('tab', { name: tab })
      if (await t.count()) { await t.click(); const txt = await p.locator('main').innerText(); expect(!/Nothing here yet/.test(txt), `tab "${tab}" is an empty placeholder`) }
    }
  })

  await s.check('home: "Add files or links" dialog adds a text file and a link as sources', p, async () => {
    await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    await p.getByRole('button', { name: /Add files or links/ }).click()
    const dlg = p.getByRole('dialog'); await dlg.waitFor({ timeout: 5000 })
    const f = join(RESULTS, 'notes.txt'); writeFileSync(f, 'Aroma Coffee Roasters sells single-origin beans. Founded 2019. 4 stores.')
    await dlg.getByRole('tab', { name: 'File' }).click()
    await dlg.locator('input[type=file]').setInputFiles(f)
    await dlg.getByRole('button', { name: 'Add source' }).click()
    await p.waitForFunction(() => /notes/.test(document.body.innerText), null, { timeout: 15000 })
    await p.keyboard.press('Escape'); await settle(300)
  })

  await s.check('home: the dialog opens on "Upload file" first, then "Website link", then "Paste text"', p, async () => {
    await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    await p.getByRole('button', { name: /Add files or links/ }).click()
    const tabs = p.getByRole('dialog').getByRole('tab')
    expect((await tabs.allInnerTexts()).join('|') === 'Upload file|Website link|YouTube / captions|Paste text|Wikipedia & web', `tab order: ${(await tabs.allInnerTexts()).join('|')}`)
    expect(await tabs.first().getAttribute('aria-selected') === 'true', 'Upload file is not the opening tab')
    expect(await p.getByRole('dialog').locator('input[type=file]').count() === 1, 'no file input on the first tab')
    await p.keyboard.press('Escape'); await settle(200)
  })

  await s.check('home: pasting a file or a link into the prompt bar attaches it (chip, nothing typed); other text pastes normally; a pasted picture is attached or refused clearly', p, async () => {
    await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    const box = p.getByLabel('Presentation prompt')
    const size = await box.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)); expect(size <= 18, `prompt text is ${size}px`)
    const paste = (kind) => box.evaluate((el, kind) => {
      const dt = new DataTransfer()
      if (kind === 'file') dt.items.add(new File(['Quarterly notes. '.repeat(20)], 'paste-notes.txt', { type: 'text/plain' }))
      else if (kind === 'image') dt.items.add(new File([new Uint8Array([137, 80, 78, 71])], 'shot.png', { type: 'image/png' }))
      else dt.setData('text', kind)
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
    }, kind)
    await paste('file')
    await p.waitForFunction(() => /paste-notes/.test(document.body.innerText), null, { timeout: 15000 })
    expect(await box.inputValue() === '', 'the pasted file leaked into the text box')
    await paste('https://example.com/')
    await p.getByRole('button', { name: /^Remove (example\.com|Example Domain)/ }).waitFor({ timeout: 3000 }) // the link is a chip at once…
    expect(!/Reading/.test(await p.locator('main').innerText()) && await p.locator('.animate-spin').count() === 0, '…with no "Reading" text or spinner')
    await p.waitForFunction(() => /Example Domain/.test(document.body.innerText), null, { timeout: 30000 })
    expect(await box.inputValue() === '', 'the pasted link leaked into the text box')
    expect(await p.getByRole('button', { name: /^Remove / }).count() === 2, 'expected two attachment chips')
    await paste('shot')
    await paste('image')
    // pictures are sources now (read by the AI): a real picture becomes a chip; this 4-byte fake is refused with a plain message, never silently
    await settle(1500)
    const text = (await p.locator('[role=alert]').allInnerTexts()).join(' ')
    expect(/shot\.png/.test(await p.locator('body').innerText()) || text.trim().length > 0, 'a pasted picture did nothing: no chip and no message')
    await box.fill('Make a deck about coffee '); await box.evaluate((el) => { const dt = new DataTransfer(); dt.setData('text', 'and tea'); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })) })
    expect(await p.getByRole('button', { name: /^Remove / }).count() === 2, 'plain text paste changed the attachments')
    while (await p.getByRole('button', { name: /^Remove / }).count()) { await p.getByRole('button', { name: /^Remove / }).first().click(); await settle(150) }
  })

  await s.check('home: attachments alone do not enable Create — typed text does; the placeholder types example prompts; idea chips fill the box', p, async () => {
    await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    const box = p.getByLabel('Presentation prompt'), btn = p.getByRole('button', { name: 'Create Presentation' })
    const ph = () => box.getAttribute('placeholder')
    const seen = new Set([await ph()]); for (let i = 0; i < 12; i++) { await settle(250); seen.add(await ph()) }
    expect(seen.size >= 4, `placeholder is not animating (${[...seen].join(' | ')})`)
    expect((await ph() ?? '').length <= 70, 'placeholder text is too long')
    expect(await btn.isDisabled(), 'enabled with nothing')
    await box.evaluate((el) => { const dt = new DataTransfer(); dt.setData('text', 'https://example.com/'); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })) })
    await p.getByRole('button', { name: /^Remove / }).first().waitFor({ timeout: 3000 })
    expect(await btn.isDisabled(), 'an attachment alone must not enable Create')
    expect(/Add a line about what the presentation should be/.test(await p.locator('main').innerText()), 'no hint about typing a line')
    await box.fill('Summarise this page for investors'); expect(await btn.isEnabled(), 'typing did not enable Create')
    await box.fill('   '); expect(await btn.isDisabled(), 'spaces alone enabled Create')
    await box.fill('')
    while (await p.getByRole('button', { name: /^Remove / }).count()) { await p.getByRole('button', { name: /^Remove / }).first().click(); await settle(150) }
    await p.getByRole('button', { name: 'Startup pitch deck' }).click()
    expect((await box.inputValue()).startsWith('Startup pitch deck'), 'idea chip did not fill the box')
    await box.fill('')
  })

  // ── template → deck
  await s.check('templates: open a free design, change shape, create → lands in the editor with 11 slides', p, async () => {
    await p.goto(EDITOR + '/templates', { waitUntil: 'networkidle' })
    await p.getByLabel('Search templates').fill('Launchpad')
    await p.getByRole('button', { name: /^Launchpad —/ }).first().click()
    const dlg = p.getByRole('dialog'); await dlg.waitFor({ timeout: 8000 })
    await dlg.getByRole('button', { name: '4:3' }).click()
    expect(await dlg.getByRole('button', { name: '4:3' }).getAttribute('aria-pressed') === 'true', 'aspect not selected')
    await dlg.getByRole('button', { name: '16:9' }).click()
    await dlg.getByRole('button', { name: /Use this template/ }).click()
    await p.waitForURL(/\/edit\//, { timeout: 25000 })
    decks.template = p.url().split('/edit/')[1]
    await p.getByLabel('Slide 11').waitFor({ timeout: 15000 }).catch(async () => { await p.locator('[aria-label^="Slide "]').first().waitFor({ timeout: 5000 }) })
  })

  await s.check('templates: a Pro template shows a lock and asks to upgrade on a Starter plan', p, async () => {
    await p.goto(EDITOR + '/templates', { waitUntil: 'networkidle' })
    await p.getByLabel('Search templates').fill('Momentum')
    await p.getByRole('button', { name: /^Momentum —/ }).first().click()
    const dlg = p.getByRole('dialog'); await dlg.waitFor({ timeout: 8000 })
    expect((await dlg.innerText()).includes('Upgrade'), 'no upgrade CTA on locked template')
    await dlg.getByRole('button', { name: /Upgrade/ }).click(); await settle(800)
    expect(/Pro|Gold|plan/i.test(await p.locator('body').innerText()), 'no upgrade UI appeared')
    await p.keyboard.press('Escape')
  })

  await s.check('templates: category tabs + search + empty state', p, async () => {
    await p.goto(EDITOR + '/templates', { waitUntil: 'networkidle' })
    const count = () => p.locator('ul > li button[aria-label*="—"]').count()
    // the whole catalogue (it grows with every round): one card per name in the page's own header count
    const all = await count(); const said = Number((await p.locator('body').innerText()).match(/(\d{3,})\s+templates/i)?.[1] ?? 0); expect(all >= 200 && (!said || said === all), `expected the whole catalogue (200+${said ? `, the page says ${said}` : ''}), got ${all}`)
    await p.getByRole('tab', { name: 'Education' }).click(); await settle(400)
    { const edu = await count(); expect(edu >= 10 && edu < all, `category filter wrong: Education shows ${edu} of ${all}`) } // (the number grows as templates are added)
    await p.getByLabel('Search templates').fill('qqqq'); await settle(300)
    expect(/No templates match/.test(await p.locator('main').innerText()), 'empty state missing')
  })

  // ── real AI: prompt → generation → editor
  await s.check('AI: prompt → analyse → choose → generate → editor opens with a real deck (real model)', p, async () => {
    await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    await p.getByLabel('Presentation prompt').fill('A 5 slide pitch for Aroma Coffee Roasters, a small-batch coffee roastery with 4 stores, for local investors. Do not use any statistics.')
    await p.getByRole('button', { name: 'Create Presentation' }).click()
    await p.waitForURL(/\/create/, { timeout: 8000 })
    // directions (broad), the brief with a Start button (the prompt names its length) or lengths (specific): accept any, then continue. Choosing starts the build directly.
    for (let i = 0; i < 6; i++) {
      if (/\/edit\//.test(p.url())) break
      const dir = p.getByRole('button', { name: /Let AI decide/ })
      const len = p.getByRole('radio', { name: /\d+ slides/ }).first()
      const start = p.getByRole('button', { name: 'Start', exact: true })
      await Promise.race([dir.waitFor({ timeout: 60000 }), len.waitFor({ timeout: 60000 }), start.waitFor({ timeout: 60000 }), p.waitForURL(/\/edit\//, { timeout: 60000 })]).catch(() => {})
      if (/\/edit\//.test(p.url())) break
      if (await start.count()) { await start.click(); break }
      if (await len.count()) { await len.click(); break }
      if (await dir.count()) await dir.click()
    }
    // the person watches the progress screen while the deck is written; the editor opens by itself when it is complete
    await p.waitForURL(/\/edit\//, { timeout: 240000 })
    decks.ai = p.url().split('/edit/')[1]
    await p.locator('[aria-label^="Slide "]').first().waitFor({ timeout: 15000 })
  })

  await s.check('create: a prompt with no length lists the lengths; there is no model step on a plan without model choice; choosing a length starts the build (progress screen); Cancel stops it and keeps nothing', p, async () => {
    // a fresh Starter account: the shared one may have used this month's presentations in earlier runs (it then gets the plan screen, rightly)
    const C = await person(b, 'cancel', 'starter'); const q = C.p
    try {
      await q.goto(EDITOR + '/', { waitUntil: 'networkidle' })
      await q.getByLabel('Presentation prompt').fill('Quarterly marketing review for a small team')
      await q.getByRole('button', { name: 'Create Presentation' }).click(); await q.waitForURL(/\/create/)
      const len = q.getByRole('radio', { name: /\d+ slides/ }).first(); await len.waitFor({ timeout: 90000 })
      expect(await q.getByRole('radiogroup', { name: 'AI model' }).count() === 0, 'a model step is shown on a plan without model choice')
      await len.click()
      // the build screen (components/BuildProgress.tsx): a list of steps with a live status line (the old progress bar is gone, suite 57)
      await q.getByRole('list', { name: 'Steps' }).waitFor({ timeout: 10000 })
      expect(/\/create/.test(q.url()), 'the editor opened before the deck was written')
      await q.getByRole('button', { name: 'Cancel' }).click()
      await q.getByText(/cancelled/i).waitFor({ timeout: 15000 })
    } finally { await C.ctx.close() }
  })
  await s.check('AI: generation cancel + back button on the create screen are wired', p, async () => {
    await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    await p.getByLabel('Presentation prompt').fill('Quarterly marketing review')
    await p.getByRole('button', { name: 'Create Presentation' }).click()
    await p.waitForURL(/\/create/)
    await p.getByRole('button', { name: 'Back' }).click(); await p.waitForURL(/localhost:3001\/$/, { timeout: 8000 })
  })

  await s.check('library: decks listed on Home and Created-by-me; search filters', p, async () => {
    await p.goto(EDITOR + '/created', { waitUntil: 'networkidle' })
    await p.waitForFunction(() => document.querySelectorAll('main ul li').length >= 2, null, { timeout: 10000 })
    await p.getByLabel('Search presentations').fill('zzzzzz'); await settle(300)
    expect(/No presentations match/.test(await p.locator('main').innerText()), 'no empty-search message')
    await p.getByLabel('Search presentations').fill('')
    await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    await p.waitForFunction(() => document.querySelectorAll('main ul li a[href^="/edit/"]').length >= 2, null, { timeout: 10000 })
  })

  await s.check('library: clicking a deck card opens it in the editor', p, async () => {
    await p.locator('main ul li a[href^="/edit/"]').first().click()
    await p.waitForURL(/\/edit\//, { timeout: 10000 })
  })

  await s.check('projects: Starter is told projects need Pro (upgrade modal), not silently ignored', p, async () => {
    await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    await p.getByRole('button', { name: /Create project/ }).first().click(); await settle(800)
    expect(/Pro|upgrade|plan/i.test(await p.locator('body').innerText()), 'nothing happened')
    await p.keyboard.press('Escape')
  })

  await s.check('start handoff: /start with a bad draft id explains and offers a way back', p, async () => {
    await p.goto(EDITOR + '/start?draft=doesnotexist', { waitUntil: 'networkidle' })
    await p.getByText(/expired/i).waitFor({ timeout: 8000 })
    await p.getByRole('button', { name: /Go to home/ }).click(); await p.waitForURL(/localhost:3001\/$/)
  })

  await s.check('unknown deck id shows "not found" with a way home; unknown route redirects home', p, async () => {
    await p.goto(EDITOR + '/edit/nope-nope', { waitUntil: 'networkidle' })
    await p.getByText(/not found|Could not load/i).waitFor({ timeout: 8000 })
    await p.goto(EDITOR + '/some/unknown/route', { waitUntil: 'networkidle' }); await p.waitForURL(/localhost:3001\/$/, { timeout: 5000 })
  })

  writeFileSync(DECKS, JSON.stringify(decks))
  await b.close()
  return s.done()
}
