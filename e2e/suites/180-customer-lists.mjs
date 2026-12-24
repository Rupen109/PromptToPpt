import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { strFromU8, unzipSync } from 'fflate'
import { EDITOR, RESULTS, expect, launch, suite } from '../lib.mjs'
import { api, openDeck, person, saved } from '../kits-lib.mjs'

/** One deck, many customers (docs/CUSTOMER_LISTS.md): a real deck, a real list, the files and the links it makes. No AI is used. */
const axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const LONG = 'The International Association of Extraordinarily Long Company Names and Their Many Regional Subsidiaries '.repeat(4).trim()
const csv = (rows) => Buffer.from(rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n'))
const LIST = [['Company', 'Contact', 'Price'], ['Tata Motors', 'Priya', '₹12,00,000'], ['Beta & Sons', 'Sam', ''], [LONG, 'Lee', '$5']]
const upload = (p, name, rows) => p.getByLabel('Customer list file').setInputFiles({ name, mimeType: 'text/csv', buffer: csv(rows) })
const shot = (p, n) => (process.env.SHOTS ? p.screenshot({ path: join(process.env.SHOTS, `${n}.png`) }) : null)

export default async function () {
  const s = suite('180-customer-lists')
  const b = await launch()
  const G = await person(b, 'cust', 'gold'), p = G.p
  let answer = true
  p.on('dialog', (d) => void (answer ? d.accept() : d.dismiss()))
  const made = (await api.post(G, '/presentations', { title: 'Offer for Acme', templateId: 'sales-proposal-pro' })).data
  const id = made.id ?? made.presentationId
  const deck = (await api.get(G, `/presentations/${id}`)).data
  // the deck a person wrote for one customer: their name in the first two slides
  for (const [i, words] of [[0, 'An offer for Acme'], [1, 'Acme pays {Price}, says {Contact}']]) { const t = deck.document.slides[i].elements.find((e) => e.type === 'text' && e.role === 'title') ?? deck.document.slides[i].elements.find((e) => e.type === 'text'); t.paragraphs = [{ runs: [{ text: words }] }] }
  const put = await G.ctx.request.put(`${process.env.E2E_API ?? 'http://localhost:4000'}/api/v1/presentations/${id}`, { headers: { Origin: process.env.E2E_WEB ?? 'http://localhost:3000', 'Content-Type': 'application/json' }, data: { baseRevision: deck.revision, document: deck.document, snapshot: false } })
  expect(put.ok(), `save ${put.status()}`)
  const dlg = p.getByRole('dialog', { name: 'One deck, many customers' })
  const tab = (n) => dlg.getByRole('tab', { name: n })
  const open = async (page = p) => { await page.getByRole('button', { name: 'Export', exact: true }).click(); await page.getByRole('button', { name: /One for each customer/ }).click(); await page.getByRole('dialog', { name: 'One deck, many customers' }).waitFor({ timeout: 15000 }) }
  let links = []

  await s.check('1 the list is added from the Export menu; a wrong file is refused in plain words', p, async () => {
    await openDeck(p, id); await open(); await shot(p, '1-start')
    await p.getByLabel('Customer list file').setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') })
    await dlg.getByRole('alert').filter({ hasText: 'Excel file' }).waitFor({ timeout: 10000 })
    await upload(p, 'Leads.csv', LIST)
    await dlg.getByText('3 customers added.').waitFor({ timeout: 10000 })
  })
  await s.check('2 words of a finished deck become a gap, in one undo step, and the gaps find their columns', p, async () => {
    await dlg.getByLabel('Words on the slides').fill('Acme')
    await dlg.getByText(/Found 3 times/).waitFor({ timeout: 5000 })
    await dlg.getByRole('button', { name: 'Replace' }).click()
    await dlg.getByText('“Acme” is now {Company} in 3 places.').waitFor({ timeout: 5000 })
    for (const [k, v] of [['company', 'Company'], ['price', 'Price'], ['contact', 'Contact']]) expect((await dlg.locator(`[data-gap=${k}] select`).inputValue()) === v, `${k} is not matched to ${v}`)
    await shot(p, '2-match')
  })
  await s.check('3 a gap can be given another column, or left as text', p, async () => {
    const sel = dlg.locator('[data-gap=contact] select')
    await sel.selectOption({ label: 'Leave this text as it is' }); await dlg.getByText('Not a gap').waitFor({ timeout: 5000 })
    await sel.selectOption('Contact'); await dlg.getByText('Like: Priya, Sam').waitFor({ timeout: 5000 })
  })
  await s.check('4 each customer\'s version is shown; an empty cell and a name that does not fit are pointed out, and corrected here', p, async () => {
    await tab('2. Check').click()
    await dlg.getByRole('list', { name: 'Slides for Tata Motors' }).getByText('An offer for Tata Motors').waitFor({ timeout: 10000 }); await p.waitForTimeout(800); await shot(p, '4-check')
    await dlg.getByRole('button', { name: 'Next customer' }).click()
    await dlg.getByText('Price is empty (slide 2)').waitFor({ timeout: 5000 })
    await dlg.getByRole('textbox', { name: 'Price' }).fill('$900'); await dlg.getByText('Price is empty (slide 2)').waitFor({ state: 'detached', timeout: 5000 })
    await dlg.getByRole('button', { name: 'Save details' }).click()
    await dlg.getByLabel(/^Only the 1 to look at/).check({ timeout: 8000 })
    await dlg.getByText(/Company is too long to fit \(slide/).first().waitFor({ timeout: 5000 }); await shot(p, '4-long')
    await dlg.getByRole('textbox', { name: 'Company' }).fill('IAELCN'); await dlg.getByRole('button', { name: 'Save details' }).click()
    await expectGone(dlg.getByText(/too long to fit/))
  })
  await s.check('5 a PowerPoint file for each customer, in one download, each with their own words', p, async () => {
    await tab('3. Send').click(); await shot(p, '5-send')
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), dlg.getByRole('button', { name: 'Download 3 files' }).click()])
    expect(d.suggestedFilename() === 'Leads.zip', d.suggestedFilename())
    const zip = unzipSync(readFileSync(await d.path()))
    const names = Object.keys(zip)
    expect(names.join() === 'Offer-for-Tata-Motors.pptx,Offer-for-Beta-Sons.pptx,Offer-for-IAELCN.pptx', names.join())
    const text = (n) => Object.entries(unzipSync(zip[n])).filter(([f]) => f.startsWith('ppt/slides/slide')).map(([, x]) => strFromU8(x)).join('')
    expect(/Tata Motors/.test(text(names[0])) && /₹12,00,000/.test(text(names[0])) && !/Beta|\{Company\}/.test(text(names[0])), 'first file has the wrong words')
    expect(/Beta &amp; Sons/.test(text(names[1])) && /\$900/.test(text(names[1])) && !/Tata/.test(text(names[1])), 'second file has the wrong words')
    if (process.env.SHOTS) for (const n of names) (await import('node:fs')).writeFileSync(join(process.env.SHOTS, n), zip[n])
    await dlg.getByText('3 PowerPoint files downloaded.').waitFor({ timeout: 5000 })
  })
  await s.check('6 a link for each customer: it opens only their version, and the owner sees who opened it', p, async () => {
    await dlg.getByRole('button', { name: 'Make 3 links' }).click(); await dlg.getByText('3 links made.').waitFor({ timeout: 10000 }); await shot(p, '6-links')
    links = (await api.get(G, `/presentations/${id}/customers`)).data.list.rows.map((r) => r.link.url)
    const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }), v = await ctx.newPage()
    await v.goto(links[1].replace(/^https?:\/\/[^/]+/, EDITOR), { waitUntil: 'networkidle' })
    await v.getByText('An offer for Beta & Sons').first().waitFor({ timeout: 20000 }); await shot(v, '6-viewer')
    expect(!/Tata|\{Company\}/.test(await v.locator('body').innerText()), 'another customer\'s words, or a gap, on the page')
    expect(/Beta & Sons/.test(await v.title()), `title ${await v.title()}`)
    await v.waitForTimeout(1500); await ctx.close()
    await p.keyboard.press('Escape'); await dlg.waitFor({ state: 'detached' }); await open(); await tab('3. Send').click()
    const views = await dlg.getByTestId('cust-views').allInnerTexts()
    expect(/^Not opened/.test(views[0]) && /^Opened 1 time/.test(views[1]), views.join(' | '))
  })
  await s.check('7 a corrected file keeps the links of the customers who are still in it', p, async () => {
    await dlg.getByRole('button', { name: 'New file' }).click()
    await upload(p, 'Leads v2.csv', [['Contact', 'Company', 'Price'], ['Samira', 'Beta & Sons', '$800'], ['Omar', 'Gamma', '$1']])
    await dlg.getByText('2 customers added. 2 links ended').waitFor({ timeout: 10000 })
    const rows = (await api.get(G, `/presentations/${id}/customers`)).data.list.rows
    expect(rows[0].link?.url === links[1] && rows[1].link === null, 'links did not stay with their customer')
  })
  await s.check('8 closing while files are being made asks first; saying no keeps going', p, async () => {
    await tab('3. Send').click()
    await p.route('**/pptx', async (r) => { await new Promise((x) => setTimeout(x, 1500)); await r.continue() })
    const wait = p.waitForEvent('download', { timeout: 60000 })
    await dlg.getByRole('button', { name: 'Download 2 files' }).click(); await dlg.getByText('0 of 2 made').waitFor({ timeout: 5000 })
    answer = false; await p.keyboard.press('Escape'); await tab('1. Match').click(); answer = true
    await wait; await p.unroute('**/pptx'); expect(await dlg.isVisible(), 'the dialog closed')
  })
  await s.check('9 on a phone: everything fits, nothing scrolls sideways, buttons are big enough', p, async () => {
    await p.setViewportSize({ width: 375, height: 740 })
    for (const [n, name] of [['1. Match', 'match'], ['2. Check', 'check'], ['3. Send', 'send']]) {
      await tab(n).click(); await p.waitForTimeout(500); await shot(p, `9-phone-${name}`)
      const wide = await dlg.evaluate((d) => [...d.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1 && !e.closest('[aria-label^="Slides for"]') && getComputedStyle(e).position !== 'absolute' }).map((e) => e.outerHTML.slice(0, 90)))
      expect(wide.length === 0, `${name} is wider than the phone: ${wide.slice(0, 3).join(' ')}`)
    }
    await p.setViewportSize({ width: 1500, height: 950 })
  })
  await s.check('10 accessible: axe finds nothing serious in any step', p, async () => {
    await p.evaluate(axeSrc)
    for (const n of ['1. Match', '2. Check', '3. Send']) {
      await tab(n).click(); await p.waitForTimeout(300)
      const bad = await p.evaluate(async () => (await window.axe.run(document.querySelector('[aria-label="One deck, many customers"]'), { rules: { 'color-contrast': { enabled: true } } })).violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.filter((x) => !x.target.join().includes('Slides for')).map((x) => x.html.slice(0, 100)).join(' ; ')}`))
      expect(bad.length === 0, `${n}: ${bad.join(' || ')}`)
    }
  })
  await s.check('11 deleting the list ends the links; undo gives the deck its own words back', p, async () => {
    await dlg.getByRole('button', { name: 'Delete list' }).click(); await dlg.getByText('Choose an Excel or CSV file').waitFor({ timeout: 10000 })
    const v = await (await b.newContext()).newPage(); const r = await v.request.get(`${process.env.E2E_API ?? 'http://localhost:4000'}/api/v1/public/share/${links[1].split('/s/')[1]}`)
    expect(r.status() === 404, `link answers ${r.status()}`)
    await p.keyboard.press('Escape'); await p.keyboard.press('ControlOrMeta+z'); await saved(p)
    const words = JSON.stringify((await api.get(G, `/presentations/${id}`)).data.document); expect(words.includes('An offer for Acme') && !words.includes('{Company}'), 'undo did not bring the words back')
  })
  await s.check('12 Pro is shown the plans; nothing is read', p, async () => {
    const P = await person(b, 'cusp', 'pro'); const d2 = (await api.post(P, '/presentations', { title: 'T' })).data
    await openDeck(P.p, d2.id ?? d2.presentationId)
    await P.p.getByRole('button', { name: 'Export', exact: true }).click(); await P.p.getByRole('button', { name: /One for each customer/ }).click()
    await P.p.getByText(/available on Gold and Premium/).waitFor({ timeout: 10000 }); await P.p.getByRole('button', { name: /(Gold|Premium)$/ }).first().waitFor({ timeout: 10000 }); await shot(P.p, '12-pro')
  })
  await b.close()
  return s.done()
}
const expectGone = (l) => l.first().waitFor({ state: 'detached', timeout: 6000 })
