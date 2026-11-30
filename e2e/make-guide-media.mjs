// Records the pictures and short videos of the website's Guides (apps/web/public/guide-media), from the REAL app: run it again when the screens change.
//   Needs the local servers (API, editor :3001, website E2E_WEB) and a PAID Gemini key on the API (IS_QA=false): it builds two short decks and asks the AI a few things.
//   node e2e/make-guide-media.mjs            (all)        node e2e/make-guide-media.mjs first-deck chart-data   (some, by name)
// Pictures: 1440×900 screenshots as JPEG. Videos: silent MP4 (H.264, 1280 wide, starts fast) + a poster JPEG of the same name; long waits are sped up.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { EDITOR, launch } from './lib.mjs'
import { person } from './kits-lib.mjs'

const OUT = new URL('../apps/web/public/guide-media/', import.meta.url).pathname
const RAW = join(tmpdir(), 'slidesdone-guide-media')
const FX = new URL('./fixtures/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true }); rmSync(RAW, { recursive: true, force: true }); mkdirSync(RAW, { recursive: true })
const ONLY = process.argv.slice(2)
const want = (n) => !ONLY.length || ONLY.includes(n)
const VIEW = { width: 1440, height: 900 }
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args])
const wait = (p, ms) => p.waitForTimeout(ms)
const failures = []

/** a screenshot as a JPEG in the guide media folder */
async function shot(p, name, o = {}) {
  await wait(p, o.settle ?? 700)
  const png = join(RAW, `${name}.png`)
  await p.screenshot({ path: png, ...(o.clip ? { clip: o.clip } : {}) })
  ff(['-i', png, '-q:v', '3', join(OUT, `${name}.jpg`)])
  console.log(`  picture ${name}.jpg`)
}

/** a video of `fn` in a fresh signed-in window: MP4 + poster (the frame `posterAt` seconds from the end) */
async function record(b, state, name, fn, o = {}) {
  const ctx = await b.newContext({ storageState: state, viewport: VIEW, recordVideo: { dir: RAW, size: VIEW } })
  const p = await ctx.newPage()
  try { await fn(p) } finally { await wait(p, 1200); await ctx.close() }
  const webm = await p.video().path()
  const secs = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', webm]).toString().trim())
  // the first second is the page loading: cut; a long video is sped up so the waiting parts pass quickly
  const speed = secs > 70 ? 2.5 : secs > 40 ? 1.6 : 1
  const mp4 = join(OUT, `${name}.mp4`)
  ff(['-ss', '1', '-i', webm, '-an', '-vf', `setpts=PTS/${speed},scale=1280:-2,fps=24`, '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-crf', '30', '-preset', 'slow', '-movflags', '+faststart', mp4])
  const out = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString().trim())
  ff(['-ss', String(Math.max(0, out - (o.posterAt ?? 1.5))), '-i', mp4, '-frames:v', '1', '-q:v', '3', join(OUT, `${name}.jpg`)])
  console.log(`  video ${name}.mp4 (${Math.round(secs)} s recorded, ${Math.round(out)} s shown)`)
}

async function step(name, fn) {
  if (!want(name)) return
  console.log(`▶ ${name}`)
  try { await fn() } catch (e) { failures.push(`${name}: ${String(e?.message ?? e).split('\n')[0]}`); console.log(`  ✗ ${name}: ${String(e?.message ?? e).split('\n')[0]}`) }
}

const typeSlowly = async (p, locator, text) => { await locator.click(); await p.keyboard.type(text, { delay: 22 }) }
const aiDone = async (p) => {
  await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === true, null, { timeout: 20000 }).catch(() => {})
  await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === false, null, { timeout: 240000 })
}
/** drag the selected-or-first element of a kind so its box sits at (fx of the free width, fy of the free height) of the slide: a person dragging it there */
const moveBox = async (p, testid, fx, fy) => {
  const stage = await p.locator('[data-testid="stage"]').first().boundingBox()
  const el = p.locator(`[data-testid="stage"] [data-testid="${testid}"]`).first()
  const r = await el.boundingBox(); if (!stage || !r) return
  const toX = stage.x + (stage.width - r.width) * fx, toY = stage.y + (stage.height - r.height) * fy
  const gx = r.x + r.width / 2, gy = r.y + Math.min(24, r.height / 2) // grab near the top: a header row, not a cell being typed in
  await p.mouse.move(gx, gy); await p.mouse.down(); await p.mouse.move(gx + (toX - r.x) / 2, gy + (toY - r.y) / 2, { steps: 8 }); await p.mouse.move(gx + toX - r.x, gy + toY - r.y, { steps: 8 }); await p.mouse.up(); await wait(p, 700)
}
/** drag the selected element's right-hand handle until it is `f` of the slide's width wide */
const resizeTo = async (p, testid, f) => {
  const stage = await p.locator('[data-testid="stage"]').first().boundingBox()
  const r = await p.locator(`[data-testid="stage"] [data-testid="${testid}"]`).first().boundingBox()
  const h = await p.locator('[data-testid="handles"] [data-handle="e"]').first().boundingBox()
  if (!stage || !r || !h) return
  const x = h.x + h.width / 2, y = h.y + h.height / 2, dx = stage.width * f - r.width
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y, { steps: 6 }); await p.mouse.move(x + dx, y, { steps: 6 }); await p.mouse.up(); await wait(p, 600)
}
const openSlide = async (p, n) => { await p.getByRole('button', { name: new RegExp(`^Slide ${n}\\b`) }).first().click(); await wait(p, 600) }

const b = await launch()
const A = await person(b, 'guides', 'gold')
const page = A.p
await page.setViewportSize(VIEW)
let deckUrl = existsSync(join(RAW, 'deck.txt')) ? readFileSync(join(RAW, 'deck.txt'), 'utf8') : ''

try {
  // ── the welcome question a new person answers once
  await step('welcome', async () => {
    // a brand-new free account, as a real sign-up sees it (the cards are a radio group)
    const N = await person(b, 'guideswelcome', null)
    try {
      await N.p.setViewportSize(VIEW); await N.p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
      // (launch() answers this question by itself on any locator action, so this picture uses the DOM and the mouse only)
      await N.p.waitForFunction(() => !!document.getElementById('persona-business'), null, { timeout: 15000 })
      const r = await N.p.evaluate(() => { const b = document.getElementById('persona-business').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })
      await N.p.mouse.click(r.x, r.y); await shot(N.p, 'welcome-question')
    } finally { await N.ctx.close() }
  })
  await page.goto(EDITOR + '/', { waitUntil: 'networkidle' })
  await page.getByLabel('Presentation prompt').waitFor({ timeout: 15000 }) // (launch()'s handler answers the welcome question)
  const state = await A.ctx.storageState()

  // ── 1. the first deck, from a prompt (also the deck the editor recordings use)
  await step('first-deck', async () => {
    await record(b, state, 'first-deck', async (p) => {
      await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
      await wait(p, 800)
      await typeSlowly(p, p.getByLabel('Presentation prompt'), 'A 7 slide presentation for a coffee shop owner on how to grow a local coffee brand with social media')
      await shot(p, 'home-prompt')
      await p.getByRole('button', { name: 'Create Presentation' }).click(); await p.waitForURL(/\/create/)
      await p.getByRole('button', { name: 'Start', exact: true }).waitFor({ timeout: 120000 })
      await shot(p, 'create-understood')
      await wait(p, 1500)
      await p.getByRole('button', { name: 'Start', exact: true }).click()
      await wait(p, 6000); await shot(p, 'create-building', { settle: 200 })
      await p.waitForURL(/\/edit\//, { timeout: 300000 }); await p.waitForLoadState('networkidle'); await wait(p, 2500)
      deckUrl = p.url(); writeFileSync(join(RAW, 'deck.txt'), deckUrl)
      await shot(p, 'editor-overview')
    }, { posterAt: 1 })
  })
  if (!deckUrl) throw new Error('no deck to record the editor with (run first-deck)')

  // ── 2. a deck from a file
  await step('from-file', async () => {
    await page.goto(EDITOR + '/', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /Add files or links/ }).click()
    const dlg = page.getByRole('dialog', { name: 'Add sources' }); await dlg.waitFor()
    await shot(page, 'sources-dialog')
    await page.keyboard.press('Escape')
    await record(b, state, 'from-file', async (p) => {
      await p.goto(EDITOR + '/', { waitUntil: 'networkidle' }); await wait(p, 600)
      await p.getByRole('button', { name: /Add files or links/ }).click()
      const d = p.getByRole('dialog', { name: 'Add sources' }); await d.waitFor(); await wait(p, 800)
      await d.getByLabel('File').setInputFiles(join(FX, 'sources/lighthouse-plan.docx')); await wait(p, 800)
      await d.getByRole('button', { name: 'Add source' }).click()
      await d.waitFor({ state: 'detached', timeout: 90000 }); await wait(p, 1200)
      await shot(p, 'home-with-file')
      await typeSlowly(p, p.getByLabel('Presentation prompt'), 'Make a 6 slide project update from this plan')
      await p.getByRole('button', { name: 'Create Presentation' }).click(); await p.waitForURL(/\/create/)
      await p.getByRole('button', { name: 'Start', exact: true }).waitFor({ timeout: 120000 }); await wait(p, 1500)
      await p.getByRole('button', { name: 'Start', exact: true }).click()
      await p.waitForURL(/\/edit\//, { timeout: 300000 }); await p.waitForLoadState('networkidle'); await wait(p, 2500)
    }, { posterAt: 1 })
  })

  // ── 3. the editor without AI: words, a table, a chart and its figures
  await step('editor-basics', async () => {
    await record(b, state, 'editor-basics', async (p) => {
      await p.goto(deckUrl, { waitUntil: 'networkidle' }); await wait(p, 1500)
      await p.getByRole('button', { name: 'Choose a layout' }).click(); await wait(p, 900)
      await p.getByTestId('layout-title-only').click(); await wait(p, 1200)
      await p.locator('[data-testid="stage"] [data-testid="el-text"]').first().dblclick(); await wait(p, 300)
      await p.keyboard.type('Sales by quarter', { delay: 60 }); await p.keyboard.press('Escape'); await wait(p, 800)
      await p.getByRole('button', { name: 'Table' }).click(); await wait(p, 700)
      await p.getByRole('gridcell', { name: '4 rows by 3 columns' }).hover(); await wait(p, 700)
      await p.getByRole('gridcell', { name: '4 rows by 3 columns' }).click(); await wait(p, 1500)
      await resizeTo(p, 'el-table', 0.44); await moveBox(p, 'el-table', 0.95, 0.62)
      await p.getByRole('button', { name: 'Chart' }).click(); await wait(p, 700)
      await p.getByRole('menuitem', { name: 'Bar chart' }).click(); await wait(p, 1500)
      await resizeTo(p, 'el-chart', 0.46); await moveBox(p, 'el-chart', 0.05, 0.75)
      await p.locator('[data-testid="stage"] [data-testid="el-chart"]').first().dblclick()
      const dialog = p.getByTestId('chart-dialog'); await dialog.waitFor({ timeout: 10000 }); await wait(p, 1200)
      await shot(p, 'chart-dialog')
      const v1 = dialog.getByRole('textbox', { name: 'Series 1 value 1', exact: true })
      await v1.click(); await v1.fill(''); await p.keyboard.type('30', { delay: 80 }); await wait(p, 900)
      await dialog.getByTestId('chart-dialog-done').click(); await wait(p, 1800)
      await shot(p, 'editor-table-chart')
    })
  })

  // ── 4. Edit with AI, and the Ask tab
  await step('edit-with-ai', async () => {
    await record(b, state, 'edit-with-ai', async (p) => {
      await p.goto(deckUrl, { waitUntil: 'networkidle' }); await wait(p, 1200)
      await openSlide(p, 3)
      await p.getByRole('button', { name: 'Edit with AI' }).click(); await wait(p, 1200)
      await shot(p, 'ai-panel')
      await typeSlowly(p, p.getByLabel('Message to the AI assistant'), 'make slide 3 shorter and more punchy')
      await p.keyboard.press('Enter')
      await aiDone(p); await wait(p, 2500)
      await shot(p, 'ai-panel-done')
    }, { posterAt: 1 })
  })
  await step('ask', async () => {
    await page.goto(deckUrl, { waitUntil: 'networkidle' }); await wait(page, 1200)
    await page.getByRole('button', { name: 'Edit with AI' }).click(); await wait(page, 800)
    await page.getByRole('tab', { name: 'Ask' }).click(); await wait(page, 800)
    const box = page.getByRole('complementary', { name: 'AI assistant' }).getByRole('textbox').first()
    await box.fill('What is the main message of this deck, in one sentence?'); await page.keyboard.press('Enter')
    await page.waitForFunction(() => /\.\s*$/m.test(document.querySelector('[role=log]')?.textContent ?? ''), null, { timeout: 90000 }).catch(() => {})
    await wait(page, 4000)
    await shot(page, 'ask-answer')
  })

  // ── 5. charts and tables from data
  await step('chart-data', async () => {
    await record(b, state, 'chart-data', async (p) => {
      await p.goto(deckUrl, { waitUntil: 'networkidle' }); await wait(p, 1200)
      await openSlide(p, 6)
      await p.getByRole('button', { name: 'Edit with AI' }).click(); await wait(p, 1000)
      await typeSlowly(p, p.getByLabel('Message to the AI assistant'), 'Add a slide with a bar chart and a table of our weekly visitors: Mon 120, Tue 95, Wed 130, Thu 160, Fri 210')
      await p.keyboard.press('Enter')
      await aiDone(p); await wait(p, 1500)
      await openSlide(p, 7); await wait(p, 2500)
      await shot(p, 'chart-data-result')
    }, { posterAt: 1 })
  })

  // ── 6. look and design
  await step('design', async () => {
    await page.goto(deckUrl, { waitUntil: 'networkidle' }); await wait(page, 1500)
    await page.getByRole('button', { name: 'Style', exact: true }).click(); await wait(page, 1200)
    await shot(page, 'style-templates')
    await page.getByRole('button', { name: /Color palette/ }).click(); await wait(page, 700)
    await shot(page, 'style-palettes'); await page.keyboard.press('Escape')
    const brand = page.getByRole('tab', { name: 'Brand' })
    if (await brand.count()) { await brand.click(); await wait(page, 1000); await shot(page, 'style-brand') }
    await page.getByRole('button', { name: 'Close style panel' }).click().catch(() => {})
    await page.locator('[data-testid="stage"] [data-testid="el-image"]').first().click({ timeout: 5000 }).catch(() => {}); await wait(page, 500)
    await page.getByRole('button', { name: 'Animations' }).click(); await wait(page, 1000); await shot(page, 'animations-panel'); await page.getByRole('button', { name: 'Animations' }).click(); await wait(page, 500)
    await page.getByRole('button', { name: 'Transitions' }).click(); await wait(page, 1000); await shot(page, 'transitions-panel'); await page.getByRole('button', { name: 'Transitions' }).click(); await wait(page, 500)
    await page.goto(deckUrl, { waitUntil: 'networkidle' }); await wait(page, 1500)
    await page.getByRole('button', { name: 'Quick edits' }).click(); await wait(page, 700); await shot(page, 'quick-edits'); await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'History' }).click(); await wait(page, 1200); await shot(page, 'history'); await page.keyboard.press('Escape')
    await page.goto(EDITOR + '/templates', { waitUntil: 'networkidle' }); await wait(page, 1500); await shot(page, 'templates-page')
  })

  // ── 7. present, share, export, comments, plan
  await step('share-export', async () => {
    await record(b, state, 'share-export', async (p) => {
      await p.goto(deckUrl, { waitUntil: 'networkidle' }); await wait(p, 1200)
      await p.getByRole('button', { name: /^Share/ }).click(); await wait(p, 1800)
      await shot(p, 'share-dialog')
      await p.keyboard.press('Escape'); await wait(p, 600)
      await p.getByRole('button', { name: /^Export/ }).click(); await wait(p, 1800)
      await shot(p, 'export-menu')
      await p.keyboard.press('Escape'); await wait(p, 600)
      await p.getByRole('button', { name: 'Comments' }).click(); await wait(p, 1500)
      await shot(p, 'comments-panel')
    })
    // Present opens the slideshow in the same tab (/present/:id)
    await page.goto(deckUrl, { waitUntil: 'networkidle' }); await page.getByRole('button', { name: /^Present/ }).click()
    await page.waitForURL(/\/present\//); await page.waitForLoadState('networkidle'); await wait(page, 2500)
    await page.mouse.move(700, 450); await page.mouse.move(720, 800); await wait(page, 600) // the controls show while the mouse moves
    await shot(page, 'present-mode', { settle: 200 })
    await page.goto(EDITOR + '/billing', { waitUntil: 'networkidle' }); await wait(page, 1500)
    // the test-payment notices only exist on a test server: the picture shows the page as customers see it
    await page.evaluate(() => { document.querySelector('[aria-label="Test payment tools"]')?.remove(); for (const el of document.querySelectorAll('main p, main div')) if (/^Test payments are on/.test(el.textContent?.trim() ?? '') && el.children.length === 0) el.remove() })
    await shot(page, 'billing-page')
  })
} finally {
  await A.ctx.close().catch(() => {})
  await b.close()
}
console.log(failures.length ? `\n${failures.length} step(s) failed:\n${failures.join('\n')}` : '\nall media recorded')
