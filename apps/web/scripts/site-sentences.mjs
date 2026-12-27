// Step 1 of `pnpm i18n:sync`: every sentence the website's main pages show, into i18n/sentences.json (the list the catalogues in public/i18n are made from).
//   E2E_WEB=http://localhost:3100 node apps/web/scripts/site-sentences.mjs        (the website must be running)
// It opens the pages with a language chosen and writes down what the page itself asks to have translated (lib/site-translate.ts), so the list can never disagree with the page about
// what a sentence is. Nothing is sent to the real service: the answers are given here.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { SITE_LANGUAGE_CODES } from '../../../packages/validation/src/languages.ts'

const WEB = process.env.E2E_WEB ?? 'http://localhost:3100'
/** the pages a new visitor lands on or reaches from the menu. Articles are not here: they change daily, and the service translates them (routes/i18n.ts). */
export const PAGES = ['/', '/pricing', '/templates', '/free-tools', '/morph-animation-templates', '/ai-ppt-maker', '/faq', '/about', '/support', '/login', '/signup', '/guides']
const LANG = SITE_LANGUAGE_CODES.find((l) => l !== 'en') // any language the picker offers but English

const browser = await chromium.launch(process.env.E2E_CHROMIUM ? { executablePath: process.env.E2E_CHROMIUM } : { channel: 'chrome' })
const found = new Map() // sentence -> on how many pages
const failed = []
async function read(path, viewport) {
  const ctx = await browser.newContext({ viewport })
  const page = await ctx.newPage()
  const mine = new Set()
  let last = Date.now()
  await page.route('**/i18n/*.json*', (r) => r.fulfill({ status: 404, body: '' })) // (as if there were no catalogue: the page asks for everything)
  await page.route('**/api/v1/i18n/translate', async (r) => {
    const { strings } = JSON.parse(r.request().postData())
    strings.forEach((s) => mine.add(s)); last = Date.now()
    await r.fulfill({ json: { success: true, data: { t: strings, pending: [], partial: false } } })
  })
  await page.addInitScript((l) => localStorage.setItem('slidesdone:deck-language', l), LANG)
  const res = await page.goto(WEB + path, { waitUntil: 'load', timeout: 90_000 }).catch(() => null)
  if (!res?.ok()) { failed.push(path); return ctx.close() }
  for (let y = 0; y < 14_000; y += 1400) { await page.mouse.wheel(0, 1400); await page.waitForTimeout(100) }
  while (Date.now() - last < 2000) await page.waitForTimeout(200)
  await ctx.close()
  for (const s of mine) found.set(s, (found.get(s) ?? 0) + 1)
}
const jobs = PAGES.flatMap((p) => [[p, { width: 1280, height: 900 }], [p, { width: 390, height: 844 }]]) // (the phone shows some words of its own)
await Promise.all(Array.from({ length: 4 }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await read(...j) }))
await browser.close()
if (failed.length) { console.error(`These pages did not open: ${[...new Set(failed)].join(', ')}. Nothing was written.`); process.exit(1) }
const list = [...found.keys()].sort()
if (list.length < 100) { console.error(`Only ${list.length} sentences: the pages did not ask for a translation. Nothing was written.`); process.exit(1) }
writeFileSync(new URL('../i18n/sentences.json', import.meta.url), JSON.stringify(list, null, 1) + '\n')
console.log(`${list.length} sentences, ${list.join('').length} characters, from ${PAGES.length} pages`)
