import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { RESULTS, expect, launch, suite } from '../lib.mjs'
import { api, openDeck, person } from '../kits-lib.mjs'

/**
 * Copy a design from a picture (docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md, part B), in a real browser with the REAL model (the understanding step and ONE
 * vision read of the picture; the layout itself is placed by code):
 *  - Gold: Edit with AI → attach a picture of a slide → "make slide 3 look like this": slide 3 is laid out like the picture, every word it had is still on it,
 *    the other slides are untouched; the chat's Undo puts slide 3 back exactly;
 *  - a later message without attaching it again ("do the same for slide 4") uses the same picture, with no second vision read (the plan is kept with the picture);
 *  - Pro: the same request is refused (Gold and Premium), slide 3 is unchanged.
 * The reference picture is a screenshot of one of OUR template slides, taken in the test (nothing outside the product, nothing generated).
 */
const box = (p) => p.getByLabel('Message to the AI assistant')
const chat = (p) => p.locator('[aria-label="Conversation"]')
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const idle = (p, ms = 150000) => p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: ms })
const send = async (p, text) => { await idle(p, 20000); await box(p).fill(text); await box(p).press('Enter'); await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 }); await idle(p) }
/** the words a slide holds: its content's own text (title, points, labels…), never pictures' prompts, notes or sources */
const contentWords = (c) => {
  const out = []
  const walk = (v, k = '') => {
    if (/image|prompt|alt|notes|sources|layout|url|icon|attribution|photo|style|variant/i.test(k)) return
    if (typeof v === 'string') { if (v.trim().length > 2) out.push(v.trim()) } else if (Array.isArray(v)) v.forEach((x) => walk(x, k)); else if (v && typeof v === 'object') Object.entries(v).forEach(([kk, vv]) => walk(vv, kk))
  }
  walk(c); return out
}
/** every word the slide's objects hold: text boxes, table cells, chart labels (a table or chart moves whole into the new design) */
const slideText = (s) => s.elements.map((e) => (e.type === 'text' ? e.paragraphs.map((x) => x.runs.map((r) => r.text).join('')).join('\n') : JSON.stringify(e))).join('\n')
const canon = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [c]) => a.localeCompare(c))) : x))

async function attach(p, file) {
  const panel = p.getByRole('complementary', { name: 'AI assistant' })
  await panel.getByRole('button', { name: 'Attach a file or link' }).click()
  const dlg = p.getByRole('dialog', { name: 'Add sources' }); await dlg.waitFor()
  await dlg.getByLabel('File', { exact: true }).setInputFiles(file)
  await dlg.getByRole('button', { name: 'Add source' }).click()
  await dlg.waitFor({ state: 'detached', timeout: 120000 })
}

export default async function () {
  const s = suite('161-copy-design')
  const b = await launch()
  const dir = mkdtempSync(join(tmpdir(), 'cd-'))
  try {
    const G = await person(b, 'cdgold', 'gold')
    const p = G.p
    // the reference: slide 2 of another of our templates, as a picture
    const refDeck = (await api.post(G, '/presentations', { title: 'Reference', templateId: 'pitch-seed-round' })).data.id
    await openDeck(p, refDeck)
    await p.locator('[data-testid^="thumb-"]').nth(1).click(); await p.waitForTimeout(800)
    const ref = join(dir, 'reference-slide.png')
    await p.locator('[data-testid="stage"]').screenshot({ path: ref })

    const id = (await api.post(G, '/presentations', { title: 'Copy design deck', templateId: 'pitch-founder-memo' })).data.id
    const doc = async () => (await api.get(G, `/presentations/${id}`)).data.document
    await openDeck(p, id)
    await p.getByRole('button', { name: 'Edit with AI' }).click()
    await box(p).waitFor({ timeout: 15000 })
    const before = await doc()

    await s.check('Gold: attach a slide picture, "make slide 3 look like this": slide 3 laid out like it, every word kept, the other slides untouched', p, async () => {
      await attach(p, ref)
      await send(p, 'make slide 3 look like this'); await saved(p)
      const d = await doc(), s3 = d.slides[2]
      const said = (await chat(p).innerText()).slice(-600)
      expect(s3.manual === true && canon(s3.elements) !== canon(before.slides[2].elements), `slide 3 did not change. The answer: ${said}`)
      const text = slideText(s3)
      const lost = contentWords(before.slides[2].content).filter((w) => !text.includes(w))
      expect(!lost.length, `words lost on slide 3: ${JSON.stringify(lost)}. The answer: ${said}`)
      expect([0, 1, 3].every((i) => canon(d.slides[i].elements) === canon(before.slides[i].elements)), 'another slide changed')
      expect(/Laid out slide 3 like/i.test(said), `the answer: ${said}`)
      await p.locator('[data-testid^="thumb-"]').nth(2).click(); await p.waitForTimeout(600)
      await p.locator('[data-testid="stage"]').screenshot({ path: join(RESULTS, '161-slide3-after.png') })
    })

    await s.check('a later message without attaching it again: "do the same for slide 4" uses the same picture (no second vision read)', p, async () => {
      await send(p, 'do the same for slide 4'); await saved(p)
      const d = await doc(), s4 = d.slides[3]
      const said = (await chat(p).innerText()).slice(-500)
      expect(s4.manual === true && canon(s4.elements) !== canon(before.slides[3].elements), `slide 4 did not change. The answer: ${said}`)
      const lost = contentWords(before.slides[3].content).filter((w) => !slideText(s4).includes(w))
      expect(!lost.length, `words lost on slide 4: ${JSON.stringify(lost)}`)
      await p.locator('[data-testid^="thumb-"]').nth(3).click(); await p.waitForTimeout(600)
      await p.locator('[data-testid="stage"]').screenshot({ path: join(RESULTS, '161-slide4-after.png') })
    })

    await s.check("the chat's Undo under the slide 4 answer puts slide 4 back exactly", p, async () => {
      await chat(p).getByRole('button', { name: 'Undo' }).last().click()
      await p.waitForFunction(() => (document.querySelector('[aria-label="Conversation"]')?.textContent ?? '').includes('Undone'), null, { timeout: 10000 })
      await saved(p)
      const d = await doc()
      expect(canon(d.slides[3].elements) === canon(before.slides[3].elements) && !d.slides[3].manual === !before.slides[3].manual, 'slide 4 is not back as it was')
      expect(d.slides[2].manual === true, 'the slide 3 answer was undone too')
    })

    // Pro: refused, nothing changed
    const P = await person(b, 'cdpro', 'pro')
    const pid = (await api.post(P, '/presentations', { title: 'Pro copy design', templateId: 'pitch-founder-memo' })).data.id
    await openDeck(P.p, pid)
    await P.p.getByRole('button', { name: 'Edit with AI' }).click()
    await box(P.p).waitFor({ timeout: 15000 })
    await s.check('Pro: the same request says it is on Gold and Premium and changes nothing', P.p, async () => {
      const was = (await api.get(P, `/presentations/${pid}`)).data.document.slides[2]
      await attach(P.p, ref)
      await send(P.p, 'make slide 3 look like this')
      await P.p.waitForTimeout(2500)
      const said = await P.p.locator('body').innerText()
      expect(/Gold and Premium/.test(said), `no plan answer: ${(await chat(P.p).innerText()).slice(-400)}`)
      const now = (await api.get(P, `/presentations/${pid}`)).data.document.slides[2]
      expect(canon(now.elements) === canon(was.elements), 'slide 3 changed on Pro')
    })
  } finally {
    await b.close()
    rmSync(dir, { recursive: true, force: true })
  }
  return s.done()
}
