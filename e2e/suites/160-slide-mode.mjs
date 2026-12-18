import { EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, openDeck, person } from '../kits-lib.mjs'

/**
 * A slide's OWN light or dark mode (docs/EDIT_WITH_AI_DESIGN_COPY_AND_SLIDE_MODE.md, part A), in a real browser, judged on what the screen draws (the stage, the slide
 * list, Present) and on the SAVED deck:
 *  - Style → Colours → "This slide: Dark" on a light deck: only that slide turns dark, one undo puts it back;
 *  - the slide menu's "Make this slide dark / light"; the pin survives the deck's own mode switch both ways;
 *  - Present draws each slide in its own mode;
 *  - Edit with AI (real model): "make slide 3 dark", "change the theme to dark but keep slide 1 light", "make slide 1 like the other slides".
 */
const box = (p) => p.getByLabel('Message to the AI assistant')
const chat = (p) => p.locator('[aria-label="Conversation"]')
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const idle = (p, ms = 150000) => p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: ms })
const send = async (p, text) => { await idle(p, 20000); await box(p).fill(text); await box(p).press('Enter'); await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 }); await idle(p) }

/** how dark what a drawn slide shows is (0 black … 1 white): the slide canvas's own background, colour or the first colour of a gradient */
const lightnessIn = (loc) => loc.evaluate((root) => {
  // the first box that carries the slide's own background (the editor's stage and the slide canvas draw it on their first such box)
  const d = [...root.querySelectorAll('div')].find((x) => x.style.background || x.style.backgroundColor || x.style.backgroundImage)
  if (!d) return -1
  const cs = getComputedStyle(d)
  const m = (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : cs.backgroundImage).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/)
  if (!m) return -1
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * lin(+m[1]) + 0.7152 * lin(+m[2]) + 0.0722 * lin(+m[3])
})
const dark = (l) => l >= 0 && l < 0.35
const thumb = (p, i) => p.locator('[data-testid^="thumb-"]').nth(i)
const stage = (p) => p.locator('[data-testid="stage"]')

export default async function () {
  const s = suite('160-slide-mode')
  const b = await launch()
  try {
    const A = await person(b, 'smode', 'pro')
    const p = A.p
    // a LIGHT template with a ground of its own (warm paper): what a light slide in a dark deck must get back
    const id = (await api.post(A, '/presentations', { title: 'Slide mode deck', templateId: 'pitch-seed-round' })).data.id
    const doc = async () => (await api.get(A, `/presentations/${id}`)).data.document
    const modes = async () => (await doc()).slides.map((x) => x.mode ?? '-').join(',')
    await openDeck(p, id)
    const n = await p.locator('[data-testid^="thumb-"]').count()
    expect(n >= 4, `the deck has ${n} slides`)
    const thumbs = async () => Promise.all([...Array(n).keys()].map(async (i) => dark(await lightnessIn(thumb(p, i)))))

    await s.check('Style → Colours → This slide: Dark makes only slide 2 dark (stage and slide list); one undo puts it back', p, async () => {
      expect((await thumbs()).every((x) => !x), `the deck is not light to begin with: ${await thumbs()}`)
      await thumb(p, 1).click()
      await p.getByRole('toolbar').getByRole('button', { name: /Style/ }).click()
      await p.getByRole('tab', { name: 'Colors' }).click()
      await p.getByRole('group', { name: "This slide's mode" }).getByRole('button', { name: 'Dark' }).click()
      await saved(p)
      expect(dark(await lightnessIn(stage(p))), 'the slide on the stage is not dark')
      const t = await thumbs()
      expect(t[1] && t.filter(Boolean).length === 1, `only slide 2 should be dark in the slide list: ${t}`)
      expect(await modes() === ['-', 'dark', ...Array(n - 2).fill('-')].join(','), `saved modes: ${await modes()}`)
      await p.keyboard.press('ControlOrMeta+z'); await saved(p)
      expect(!(await thumbs()).some(Boolean), `undo did not put slide 2 back: ${await thumbs()}`)
      expect(!(await modes()).includes('dark'), `undo left a mode: ${await modes()}`)
      await p.keyboard.press('ControlOrMeta+Shift+z'); await saved(p)
      expect((await thumbs())[1], 'redo did not make slide 2 dark again')
    })

    await s.check('the slide menu: "Make this slide dark" on slide 3; the deck goes dark and slide 1 is made light from its menu; back to a light deck, the pinned slides keep their modes', p, async () => {
      await thumb(p, 2).click({ button: 'right' })
      await p.getByRole('menuitem', { name: 'Make this slide dark' }).click(); await saved(p)
      expect((await thumbs())[2], 'slide 3 is not dark')
      await p.getByRole('group', { name: 'Deck mode' }).getByRole('button', { name: /Dark/ }).click(); await saved(p)
      expect((await thumbs()).every(Boolean), `the deck did not go dark everywhere: ${await thumbs()}`)
      await thumb(p, 0).click({ button: 'right' })
      await p.getByRole('menuitem', { name: 'Make this slide light' }).click(); await saved(p)
      let t = await thumbs()
      expect(!t[0] && t.slice(1).every(Boolean), `only slide 1 should be light: ${t}`)
      await p.getByRole('group', { name: 'Deck mode' }).getByRole('button', { name: /Light/ }).click(); await saved(p)
      t = await thumbs()
      expect(!t[0] && t[1] && t[2] && t.slice(3).every((x) => !x), `after the deck went light again: ${t} (modes ${await modes()})`)
      // slide 3's menu now offers going back to the deck
      await thumb(p, 2).click({ button: 'right' })
      await p.getByRole('menuitem', { name: 'Make this slide light again, like the deck' }).click(); await saved(p)
      expect(!(await thumbs())[2], 'slide 3 did not follow the deck again')
    })

    await s.check('Present draws each slide in its own mode (slide 1 light, slide 2 dark)', p, async () => {
      await p.goto(`${EDITOR}/present/${id}`, { waitUntil: 'networkidle' })
      const pres = p.locator('[data-testid="present"]')
      await pres.waitFor({ timeout: 15000 }); await p.waitForTimeout(800)
      expect(!dark(await lightnessIn(pres)), 'slide 1 is dark in Present')
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1200)
      expect(dark(await lightnessIn(pres)), 'slide 2 is not dark in Present')
      await p.keyboard.press('Escape')
    })

    // Edit with AI, real model, on a fresh light deck
    const id2 = (await api.post(A, '/presentations', { title: 'Slide mode AI deck', templateId: 'pitch-seed-round' })).data.id
    const doc2 = async () => (await api.get(A, `/presentations/${id2}`)).data.document
    await openDeck(p, id2)
    await p.getByRole('button', { name: 'Edit with AI' }).click()
    await box(p).waitFor({ timeout: 15000 })

    await s.check('Edit with AI: "make slide 3 dark" makes slide 3 dark and says the rest stays light', p, async () => {
      await send(p, 'make slide 3 dark'); await saved(p)
      const d = await doc2()
      expect(d.slides[2].mode === 'dark' && d.slides.filter((x) => x.mode).length === 1, `modes: ${d.slides.map((x) => x.mode ?? '-')}; the answer: ${(await chat(p).innerText()).slice(-400)}`)
      expect(/slide 3 dark \(the rest of the deck stays light\)/i.test(await chat(p).innerText()), `the answer: ${(await chat(p).innerText()).slice(-400)}`)
      expect((await thumbs())[2] && !(await thumbs())[0], `the slide list: ${await thumbs()}`)
    })

    await s.check('Edit with AI: "change the theme to dark but keep slide 1 light": the deck is dark, slide 1 stays light', p, async () => {
      await send(p, 'change the theme to dark but keep slide 1 light'); await saved(p)
      const d = await doc2()
      expect(d.slides[0].mode === 'light', `slide 1 mode: ${d.slides[0].mode}; the answer: ${(await chat(p).innerText()).slice(-400)}`)
      const t = await thumbs()
      expect(!t[0] && t.slice(1).every(Boolean), `the slide list: ${t}; the answer: ${(await chat(p).innerText()).slice(-400)}`)
    })

    await s.check('Edit with AI: "make slide 1 like the other slides" puts it back in the deck\'s dark mode', p, async () => {
      await send(p, 'make slide 1 like the other slides'); await saved(p)
      const d = await doc2()
      expect(!d.slides[0].mode, `slide 1 mode: ${d.slides[0].mode}; the answer: ${(await chat(p).innerText()).slice(-400)}`)
      expect((await thumbs())[0], `slide 1 is not dark: ${await thumbs()}`)
    })
  } finally {
    await b.close()
  }
  return s.done()
}
