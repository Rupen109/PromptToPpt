// Makes the cover pictures of the templates (apps/web/public/template-thumbs/<id>.webp), the list that says what each was made from (lib/template-thumbs.generated.json) and the small
// catalogue the gallery reads (lib/template-catalog.generated.json: names, taglines, categories; so the gallery never imports the template engine).
// Run it after adding or changing a template, or whenever packages/theme/src/templates/thumbs.test.ts says a picture is missing or out of date:
//   pnpm dev            (the website must be running; default http://localhost:3100, or pass --base=...)
//   pnpm templates:thumbs                  makes the missing and out-of-date pictures only
//   pnpm templates:thumbs -- --all         makes every picture again (after raising THUMB_VERSION)
//   pnpm templates:thumbs -- --only=a,b    just these templates
//   pnpm templates:thumbs -- --check       lists what is missing or out of date, changes nothing (exit 1 if anything is)
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CATEGORIES, DESIGNS, DESIGNS_NEWEST_FIRST, THUMB_SIZE, thumbKey } from '@prompttoppt/theme'

const WEB = fileURLToPath(new URL('..', import.meta.url))
const OUT = `${WEB}public/template-thumbs`
const LIST = `${WEB}lib/template-thumbs.generated.json`
const CATALOG = `${WEB}lib/template-catalog.generated.json`
const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3)
const flag = (n: string) => process.argv.includes(`--${n}`)
const BASE = (arg('base') ?? 'http://localhost:3100').replace(/\/$/, '')

const have: Record<string, string> = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : {}
const want = DESIGNS.map((d) => ({ id: d.id, key: thumbKey(d.id)! }))
const only = arg('only')?.split(',')
const todo = want.filter((w) => (only ? only.includes(w.id) : flag('all') || have[w.id] !== w.key || !existsSync(`${OUT}/${w.id}.webp`)))
const orphans = existsSync(OUT) ? readdirSync(OUT).filter((f) => f.endsWith('.webp') && !want.some((w) => `${w.id}.webp` === f)) : []

if (flag('check')) {
  console.log(`${todo.length} of ${want.length} cover pictures are missing or out of date${todo.length ? `: ${todo.slice(0, 12).map((t) => t.id).join(', ')}${todo.length > 12 ? ', …' : ''}` : ''}; ${orphans.length} left over from removed templates`)
  process.exit(todo.length || orphans.length ? 1 : 0)
}

mkdirSync(OUT, { recursive: true })
const catalog = { categories: CATEGORIES.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb })), designs: DESIGNS_NEWEST_FIRST.map((d) => ({ id: d.id, name: d.name, tagline: d.tagline, category: d.category, premium: d.premium })) }
writeFileSync(CATALOG, JSON.stringify(catalog, null, 1) + '\n')
if (!todo.length && !orphans.length) { console.log(`all ${want.length} cover pictures are current; catalogue written`); process.exit(0) }
const web = createRequire(createRequire(import.meta.url).resolve('next/package.json'))
// sharp comes with Next.js (image optimisation); it has no types in this package, so only what is used is described
const sharp = web('sharp') as (input: Buffer) => { resize: (w: number, h: number, o: { fit: string }) => { webp: (o: { quality: number; effort: number }) => { toBuffer: () => Promise<Buffer> } } }
const { chromium } = createRequire(new URL('../../../package.json', import.meta.url))('playwright-core') as typeof import('playwright-core')
const exe = process.env.E2E_CHROMIUM ?? `${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell`
const browser = await chromium.launch({ executablePath: exe })
const ctx = await browser.newContext({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 1 })

let done = 0, bytes = 0
const failed: string[] = []
async function make({ id, key }: { id: string; key: string }) {
  const page = await ctx.newPage()
  try {
    const foreign: string[] = []
    page.on('request', (r) => { const u = r.url(); if (/^https?:\/\/localhost:\d+/.test(u) && !u.startsWith(BASE)) foreign.push(u) })
    await page.goto(`${BASE}/template-thumb/${id}`, { waitUntil: 'networkidle', timeout: 60_000 })
    const stage = page.locator('[data-thumb-stage]')
    await stage.locator('*').first().waitFor({ timeout: 30_000 })
    await page.addStyleTag({ content: '[aria-label="Cookie choice"], nextjs-portal { display: none !important }' })
    // every picture of the slide and every font must be in before the photograph
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = () => r(0) })))) })
    await page.waitForTimeout(350)
    const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src))
    if (broken.length) throw new Error(`a picture did not load: ${broken[0]}`)
    if (foreign.length) throw new Error(`the page asked another server for ${foreign[0]}: set NEXT_PUBLIC_SITE_URL=${BASE} for the website`)
    const png = await stage.screenshot({ type: 'png' })
    const webp = await sharp(png).resize(THUMB_SIZE.width, THUMB_SIZE.height, { fit: 'fill' }).webp({ quality: 78, effort: 5 }).toBuffer()
    writeFileSync(`${OUT}/${id}.webp`, webp)
    have[id] = key; bytes += webp.length; done++
    if (done % 10 === 0 || done === todo.length) console.log(`  ${done}/${todo.length}`)
  } catch (e) { failed.push(`${id}: ${(e as Error).message.split('\n')[0]}`) } finally { await page.close() }
}

console.log(`making ${todo.length} cover pictures from ${BASE} (${want.length} templates)…`)
const queue = [...todo]
await Promise.all(Array.from({ length: 4 }, async () => { for (let t = queue.shift(); t; t = queue.shift()) await make(t) }))
await browser.close()
for (const f of orphans) rmSync(`${OUT}/${f}`)
for (const id of Object.keys(have)) if (!want.some((w) => w.id === id)) delete have[id]
writeFileSync(LIST, JSON.stringify(Object.fromEntries(Object.entries(have).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n')
console.log(`made ${done} pictures (${Math.round(bytes / 1024)} KB, about ${done ? Math.round(bytes / done / 1024) : 0} KB each); ${orphans.length} removed; ${failed.length} failed`)
if (failed.length) { console.error(failed.join('\n')); process.exit(1) }
