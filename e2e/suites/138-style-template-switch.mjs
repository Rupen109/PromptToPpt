import { API, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, openDeck, person } from '../kits-lib.mjs'

/**
 * The Style panel's templates, layouts, fonts and light/dark in a real browser (no AI calls):
 *  - words typed on a designed slide keep it designed (its content takes the words);
 *  - choosing another template (Business Case → Ship Log) redraws every designed slide in Ship Log's own layouts with the person's words and pictures, brings in no
 *    words or pictures of Ship Log's sample deck, keeps the slide the person arranged by hand where it was (new colours and fonts only), and offers to redraw it too;
 *  - "Redraw it in Ship Log too" and the template change are each one Undo step, and Undo puts the deck back exactly;
 *  - the Layouts tab lists Ship Log's own layouts and draws the slide's words in them; the New slide gallery offers them with previews;
 *  - fonts and light/dark: saved, and back in the template's own mode the deck gets its own ground again.
 */
const A_ID = 'sales-business-case', B_ID = 'product-ship-log'
/** lines of Ship Log's sample deck (packages/theme templates/r6/product.ts): none may appear in this deck */
const SHIP_LOG_SAMPLE = ['What’s new in Quill 4.0', 'Release notes · Quill Docs', 'This release in numbers', 'Three themes in 4.0', 'Everything that changed', 'Known issues and fixes', 'Turn it on today', 'Questions about 4.0?']
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const settle = (p, ms = 400) => p.waitForTimeout(ms)
const texts = (s) => s.elements.filter((e) => e.type === 'text').flatMap((e) => e.paragraphs.map((x) => x.runs.map((r) => r.text).join('').trim())).filter(Boolean)
const geometry = (s) => s.elements.filter((e) => !e.brand).map((e) => [e.type, Math.round(e.x), Math.round(e.y), Math.round(e.width), Math.round(e.height)].join(',')).join('|')
const pictures = (d) => new Set(d.slides.flatMap((s) => s.elements.filter((e) => e.type === 'image' && e.src && !e.decorative).map((e) => e.src)))

export default async function () {
  const s = suite('138-style-template-switch')
  const b = await launch()
  try {
    const A = await person(b, 'tplswitch', 'pro')
    const p = A.p
    const created = await api.post(A, '/presentations', { templateId: A_ID, title: 'Template switch deck' })
    expect(created.status === 201, `create ${created.status}`)
    const id = created.data.id
    const g = (await api.get(A, `/presentations/${id}`)).data
    // slide 4 (the comparison) arranged by hand: its first text box moved
    const HAND = 3
    const handSlide = g.document.slides[HAND]
    const moved = handSlide.elements.find((e) => e.type === 'text')
    const slides = g.document.slides.map((sl, i) => (i === HAND ? { ...sl, manual: true, elements: sl.elements.map((e) => (e.id === moved.id ? { ...e, x: e.x + 60, y: e.y + 20 } : e)) } : sl))
    expect((await A.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document: { ...g.document, slides } } })).ok(), 'setup')
    const docNow = async () => (await api.get(A, `/presentations/${id}`)).data.document
    await openDeck(p, id)
    const TL = slides.findIndex((sl) => sl.layoutId === 'timeline')
    expect(TL > 0, 'the template has a timeline slide')
    const TYPED = 'Our plan to go live'

    await s.check('words typed on a designed slide keep it designed: its content takes the words', p, async () => {
      await p.getByTestId(`thumb-${TL}`).click(); await settle(p)
      const sl = (await docNow()).slides[TL]
      const title = sl.elements.find((e) => e.type === 'text' && texts({ elements: [e] }).join(' ') === sl.content.title)
      expect(title, 'no title box on the timeline slide')
      await p.locator(`[data-testid="stage"] [data-element="${title.id}"]`).dblclick()
      await p.getByLabel('Edit text').waitFor({ timeout: 4000 })
      await p.keyboard.press('Meta+a'); await p.keyboard.press('Control+a'); await p.keyboard.type(TYPED); await p.keyboard.press('Escape'); await settle(p, 300)
      await p.mouse.click(5, 500); await saved(p)
      const after = (await docNow()).slides[TL]
      expect(after.content.title === TYPED, `content title: ${after.content.title}`)
      expect(!after.manual, 'typing words made the slide hand-edited')
    })

    let before = null
    await s.check('another template redraws every designed slide in its own layouts, with the same words and pictures and none of its sample words', p, async () => {
      before = await docNow()
      await p.getByRole('button', { name: 'Style' }).click()
      await p.getByRole('tab', { name: 'Templates' }).click()
      await p.getByRole('button', { name: /^Ship Log template/ }).click()
      await saved(p)
      const after = await docNow()
      expect(after.theme.templateId === B_ID, `template ${after.theme.templateId}`)
      expect(JSON.stringify(after.slides.map((x) => x.content)) === JSON.stringify(before.slides.map((x) => x.content)), 'the words (slide content) changed')
      const redrawn = after.slides.filter((x, i) => i !== HAND && geometry(x) !== geometry(before.slides[i]))
      expect(redrawn.length >= 8, `only ${redrawn.length} slides were redrawn`)
      expect(texts(after.slides[TL]).includes(TYPED), 'the typed title is not on the redrawn slide')
      const lines = after.slides.flatMap(texts)
      for (const l of SHIP_LOG_SAMPLE) expect(!lines.includes(l), `Ship Log sample words in the deck: "${l}"`)
      const had = pictures(before)
      for (const src of pictures(after)) expect(had.has(src), `a picture that was not in the deck: ${src}`)
      expect(pictures(after).size === had.size, `pictures ${had.size} → ${pictures(after).size}`)
    })

    await s.check('the slide arranged by hand keeps every object where it was and takes the new fonts; the panel says so and offers to redraw it', p, async () => {
      const after = await docNow()
      expect(geometry(after.slides[HAND]) === geometry(before.slides[HAND]), 'the hand-arranged slide moved')
      expect(after.slides[HAND].manual === true, 'the hand-arranged slide lost its hand flag')
      expect(after.theme.fonts.heading !== before.theme.fonts.heading || after.theme.fonts.body !== before.theme.fonts.body, 'the fonts did not change')
      const note = p.getByTestId('hand-slides-note')
      await note.waitFor({ timeout: 5000 })
      expect(/One slide you arranged by hand kept its arrangement/.test(await note.innerText()), await note.innerText())
      await note.getByRole('button', { name: 'Redraw it in Ship Log too' }).click()
      await saved(p)
      const re = (await docNow()).slides[HAND]
      expect(!re.manual && geometry(re) !== geometry(before.slides[HAND]), 'the slide was not redrawn')
      expect(JSON.stringify(re.content) === JSON.stringify(before.slides[HAND].content), 'redrawing changed its words')
    })

    await s.check('Undo takes the redraw back, a second Undo the template: the deck is exactly as before', p, async () => {
      await p.getByTestId('tb-undo').click(); await saved(p)
      const one = await docNow()
      expect(one.slides[HAND].manual === true && geometry(one.slides[HAND]) === geometry(before.slides[HAND]), 'Undo did not put the hand arrangement back')
      expect(one.theme.templateId === B_ID, 'one Undo took more than the redraw')
      await p.getByTestId('tb-undo').click(); await saved(p)
      const two = await docNow()
      expect(two.theme.templateId === A_ID, `template after Undo: ${two.theme.templateId}`)
      const bare = (d) => JSON.stringify(d.slides.map(({ validation: _v, ...rest }) => rest))
      expect(bare(two) === bare(before), 'the slides are not exactly as before the template change')
    })

    await s.check('the Layouts tab lists the template\'s own layouts and draws this slide\'s words in them; choosing one keeps the words', p, async () => {
      await p.getByRole('tab', { name: 'Templates' }).click()
      await p.getByRole('button', { name: /^Ship Log template/ }).click(); await saved(p)
      await p.getByTestId(`thumb-${TL}`).click(); await settle(p)
      await p.getByRole('tab', { name: 'Layouts' }).click()
      const list = p.getByTestId('template-layouts')
      await list.waitFor({ timeout: 5000 })
      const said = await list.innerText()
      expect(/Ship Log has its own layouts for: .*Timeline/.test(said) && /Chart/.test(said) && /Table/.test(said), said)
      const current = p.getByTestId('layout-choice-timeline')
      expect(await current.isDisabled() && /Current/.test(await current.innerText()), 'the slide\'s own layout is not shown as current')
      const process = p.getByTestId('layout-choice-process')
      expect(await process.count() === 1, 'no Process choice for a timeline slide')
      const details = (await docNow()).slides[TL].content.steps.map((x) => x.detail)
      await process.click(); await saved(p)
      const sl = (await docNow()).slides[TL]
      expect(sl.layoutId === 'process', `layout ${sl.layoutId}`)
      for (const d of details) expect(texts(sl).some((l) => l.includes(d)), `lost "${d}"`)
      await p.getByTestId('tb-undo').click(); await saved(p)
      expect((await docNow()).slides[TL].layoutId === 'timeline', 'Undo did not bring the timeline back')
    })

    await s.check('the New slide gallery offers the template\'s own layouts with previews', p, async () => {
      const n = (await docNow()).slides.length
      await p.getByRole('button', { name: 'Choose a layout' }).click()
      const own = p.getByTestId('template-own-layouts')
      await own.waitFor({ timeout: 5000 })
      expect(/IN SHIP LOG/.test(await own.innerText()), await own.innerText())
      expect(await own.locator('[data-testid="stage"], [data-testid^="own-layout-"]').count() >= 3, 'fewer than three template layouts offered')
      await p.getByTestId('own-layout-timeline').click(); await saved(p)
      const d = await docNow()
      expect(d.slides.length === n + 1 && d.slides.some((x) => x.layoutId === 'timeline' && x.content?.title === 'Timeline'), 'no new timeline slide in the template layout')
    })

    await s.check('fonts and light/dark: saved; back in the template\'s own mode the deck gets its own ground again', p, async () => {
      const tabs = p.locator('aside[aria-label="Style"]')
      if (!(await tabs.isVisible())) await p.getByRole('button', { name: 'Style' }).click()
      await p.getByRole('tab', { name: 'Fonts' }).click()
      await p.getByLabel('heading font').selectOption('Georgia'); await saved(p)
      expect((await docNow()).theme.fonts.heading === 'Georgia', 'the heading font was not saved')
      await p.getByRole('tab', { name: 'Colors' }).click()
      const ground = (await docNow()).theme.colors.background
      await p.getByRole('group', { name: 'Deck mode' }).getByRole('button', { name: 'Dark' }).click(); await saved(p)
      expect((await docNow()).theme.colors.background !== ground, 'Dark did not change the background')
      await p.getByRole('group', { name: 'Deck mode' }).getByRole('button', { name: 'Light' }).click(); await saved(p)
      expect((await docNow()).theme.colors.background === ground, `back to light: ${(await docNow()).theme.colors.background}, the template's ground is ${ground}`)
    })
  } finally { await b.close() }
  return s.done()
}
