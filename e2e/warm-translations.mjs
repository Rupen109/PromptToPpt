// Fills the server's translation table (ui_translation) for the website's main pages, so the first real visitor in a language gets the page from the table, not from the model.
//   E2E_WEB=https://slidesdone.app node e2e/warm-translations.mjs [languages…]      (default: all 13)      Run after a deploy that changed the site's text.
// It opens each page with the language chosen (as a visitor would), scrolls to the end so lazy parts appear, and waits until translating has finished. Costs a few cents of the fast model once.
import { launch } from './lib.mjs'

const WEB = process.env.E2E_WEB
if (!WEB) { console.error('Set E2E_WEB to the website to warm, e.g. https://slidesdone.app'); process.exit(1) }
const LANGS = process.argv.slice(2).length ? process.argv.slice(2) : ['ar', 'de', 'es', 'fr', 'hi', 'id', 'it', 'zh', 'pl', 'pt', 'vi', 'hu', 'sv']
const PAGES = ['/', '/pricing', '/templates', '/guides', '/support', '/about', '/login', '/signup', '/terms', '/privacy', '/refunds', '/blog']
const b = await launch()
for (const lang of LANGS) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } })
  await ctx.addInitScript((l) => { try { localStorage.setItem('slidesdone:deck-language', l) } catch { /* ignore */ } }, lang)
  const p = await ctx.newPage()
  let asked = 0; p.on('request', (r) => { if (r.url().includes('/i18n/translate')) asked++ })
  const t0 = Date.now()
  for (const path of PAGES) {
    await p.goto(WEB + path, { waitUntil: 'networkidle' }).catch(() => {})
    for (let y = 0; y < 12000; y += 1000) { await p.mouse.wheel(0, 1000); await p.waitForTimeout(120) }
    await p.waitForFunction(() => document.querySelector('header label')?.getAttribute('aria-busy') !== 'true', null, { timeout: 60000 }).catch(() => {})
    await p.waitForTimeout(800)
  }
  console.log(`${lang}: ${PAGES.length} pages, ${asked} requests, ${Math.round((Date.now() - t0) / 1000)} s`)
  await ctx.close()
}
await b.close()
