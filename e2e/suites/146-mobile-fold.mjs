import { expect, launch, suite, WEB } from '../lib.mjs'

/**
 * What a phone sees first, and whether it can be tapped (SEO audit #20, 2026-12-10: on a 375x812 phone the promo bar and header took 184 px, the hero's prompt box started at the very
 * bottom of the screen, the first pricing button was at 1,345 px, and the carousel dots were 20 px wide). No AI is used. Real browser, touch, two common phone sizes.
 *   E2E_WEB=http://localhost:3100 node e2e/run.mjs 146-mobile
 */
const PHONES = [{ name: 'iPhone 375x812', width: 375, height: 812 }, { name: 'phone 390x844', width: 390, height: 844 }]

export default async function () {
  const s = suite('146-mobile-fold')
  const b = await launch()
  const open = async (v) => { const ctx = await b.newContext({ viewport: { width: v.width, height: v.height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); return { ctx, page: await ctx.newPage() } }

  for (const v of PHONES) {
    await s.check(`${v.name}: the promo bar is one slim row, and the prompt box with its labelled "Create deck" button is on the first screen`, null, async () => {
      const { ctx, page } = await open(v)
      try {
        await page.goto(`${WEB}/`, { waitUntil: 'networkidle' })
        const promo = await page.locator('div.bg-secondary.border-b-2').first().boundingBox()
        expect(promo.height <= 64, `the promo bar is ${Math.round(promo.height)} px tall (limit 64)`)
        const header = await page.locator('header').first().boundingBox()
        expect(header.y + header.height <= 140, `promo bar and header take ${Math.round(header.y + header.height)} px (limit 140)`)
        const box = await page.locator('textarea').first().boundingBox()
        expect(box.y + box.height <= v.height, `the prompt box ends at ${Math.round(box.y + box.height)} px, below the ${v.height} px screen`)
        const go = await page.getByRole('button', { name: 'Generate Presentation' }).boundingBox()
        expect(go.y + go.height <= v.height, `the Create deck button ends at ${Math.round(go.y + go.height)} px, below the ${v.height} px screen`)
        expect(go.width >= 120 && go.height >= 44, `the button is ${Math.round(go.width)}x${Math.round(go.height)}: it must be a labelled, 44 px tall button`)
        expect(/create deck/i.test(await page.getByRole('button', { name: 'Generate Presentation' }).innerText()), 'the button has no visible label')
      } finally { await ctx.close() }
    })
    await s.check(`${v.name}: /pricing shows a plan's button on the first screen`, null, async () => {
      const { ctx, page } = await open(v)
      try {
        await page.goto(`${WEB}/pricing`, { waitUntil: 'networkidle' })
        const btn = page.getByRole('link', { name: /^(Get|Start|Manage|Upgrade)/ }).first()
        const box = await btn.boundingBox()
        expect(!!box, 'no plan button was found')
        expect(box.y + box.height <= v.height, `the first plan button ends at ${Math.round(box.y + box.height)} px, below the ${v.height} px screen`)
      } finally { await ctx.close() }
    })
  }

  await s.check('phone: every tap target on the home page and /pricing is at least 24x24 (carousel dots, buttons), and the standalone links are 44 px tall', null, async () => {
    const { ctx, page } = await open(PHONES[0])
    try {
      for (const path of ['/', '/pricing']) {
        await page.goto(`${WEB}${path}`, { waitUntil: 'networkidle' })
        const small = await page.evaluate(() => [...document.querySelectorAll('a,button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 24 || r.width < 24) && !e.closest('p,li,label') && getComputedStyle(e).visibility !== 'hidden' }).map((e) => `${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 28)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`))
        expect(small.length === 0, `${path}: ${small.length} tap targets under 24 px: ${small.slice(0, 4).join(' | ')}`)
        const dots = await page.locator('button[aria-label^="Show card"]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))
        if (path === '/') expect(dots.length > 0, 'no carousel dots were found on the home page')
        expect(dots.every((w) => w >= 24), `${path}: a carousel dot is ${Math.min(...dots)} px wide (minimum 24)`)
      }
      await page.goto(`${WEB}/`, { waitUntil: 'networkidle' })
      const browse = await page.getByRole('link', { name: /Browse all/ }).first().boundingBox()
      expect(browse.height >= 44, `"Browse all ... templates" is ${Math.round(browse.height)} px tall (minimum 44)`)
      // a button must not sit inside a link (two tap targets, one of them 20 px high)
      expect((await page.locator('a button').count()) === 0, 'a button is nested inside a link on the home page')
    } finally { await ctx.close() }
  })

  await s.check('phone: the hero keeps working: files and website link are still reachable by name, and the link box opens', null, async () => {
    const { ctx, page } = await open(PHONES[0])
    try {
      await page.goto(`${WEB}/`, { waitUntil: 'networkidle' })
      expect((await page.getByLabel('Attach files').count()) === 1, 'the file input is not found by its label')
      expect((await page.getByRole('button', { name: 'Attach files' }).count()) === 1, 'the Attach files button has lost its name')
      expect((await page.getByRole('button', { name: /Add website link/ }).count()) === 1, 'the Add website link button has lost its name (or there are two)')
      const attach = await page.getByRole('button', { name: 'Attach files' }).boundingBox()
      expect(attach.width >= 44 && attach.height >= 44, `Attach files is ${Math.round(attach.width)}x${Math.round(attach.height)} (minimum 44x44)`)
      await page.getByRole('button', { name: /Add website link/ }).tap()
      await page.getByLabel('Reference website link').waitFor({ timeout: 5000 }).catch(() => { throw new Error('the website link box did not open') })
    } finally { await ctx.close() }
  })

  await s.check('desktop: the header menu chevrons are at least 24x24', null, async () => {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 800 } }); const page = await ctx.newPage()
    try {
      await page.goto(`${WEB}/`, { waitUntil: 'networkidle' })
      const sizes = await page.locator('header button[aria-label$=" menu"]').evaluateAll((els) => els.map((e) => ({ n: e.getAttribute('aria-label'), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })).filter((x) => x.w > 0))
      expect(sizes.length >= 3, `only ${sizes.length} menu buttons found`)
      for (const x of sizes) expect(x.w >= 24 && x.h >= 24, `${x.n} is ${Math.round(x.w)}x${Math.round(x.h)} (minimum 24x24)`)
    } finally { await ctx.close() }
  })

  await b.close()
  return s.done()
}
