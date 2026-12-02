import { API, EDITOR, WEB, expect, launch, suite } from '../lib.mjs'
import { api, openDeck, person } from '../kits-lib.mjs'

/**
 * The background engine (apps/editor/src/editor/background.ts) through the editor's Background menu, in a real browser, judged on the SAVED deck. No AI is used.
 * A slide with words gets a picture behind it; then: an overlay goes OVER it (one layer, changed by its slider, never stacked), the picture is shown whole and from the top,
 * one Ctrl+Z takes back exactly one change, a gradient REPLACES the picture (its overlay goes with it), the gradient turns, an overlay goes over the gradient, and "Reset to
 * design background" puts the design's own background back. The words on the slide never move or change, and the screen draws the overlay.
 */
export default async function () {
  const s = suite('125-background-engine')
  const b = await launch()
  try {
    const A = await person(b, 'b125', 'pro')
    const p = A.p
    const id = (await api.post(A, '/presentations', { blank: true })).data.id
    const deck = async () => (await api.get(A, `/presentations/${id}`)).data.document
    const thumb = (i) => p.locator('[data-testid^="thumb-"]').nth(i)
    const bgMenu = async () => { await p.getByTestId('tb-background').click(); await p.getByTestId('bg-remove').waitFor({ timeout: 5000 }) }
    const saved = async () => p.waitForTimeout(2500)
    const words = (sl) => JSON.stringify(sl.elements.filter((e) => e.type === 'text').map((e) => [e.id, e.x, e.y, e.width, e.height, e.paragraphs]))
    let before = ''

    await s.check('a content slide with words, and a picture put behind it', p, async () => {
      await openDeck(p, id)
      await p.getByRole('button', { name: 'Choose a layout' }).click(); await p.getByTestId('layout-content').click(); await saved()
      const cur = (await api.get(A, `/presentations/${id}`)).data
      const d = cur.document
      d.slides[1].background = { type: 'image', value: `${WEB}/template-lab/s-flat.jpg` }; d.slides[1].ownLook = true
      const put = await A.ctx.request.put(`${API}/api/v1/presentations/${id}`, { headers: { origin: EDITOR }, data: { baseRevision: cur.revision, document: d, snapshot: false } })
      expect(put.ok(), `save ${put.status()}`)
      await openDeck(p, id); await thumb(1).click(); await p.waitForTimeout(400)
      const now = await deck()
      expect(now.slides[1].background?.type === 'image' && now.slides[1].elements.some((e) => e.type === 'text'), `slide 2: ${JSON.stringify(now.slides[1].background)}`)
      before = words(now.slides[1])
    })

    await s.check('Overlay "Dark" puts ONE overlay over the picture (the picture stays); the screen draws it', p, async () => {
      await bgMenu()
      expect(await p.getByTestId('bg-overlay-none').getAttribute('aria-pressed') === 'true', 'the menu does not show "no overlay"')
      await p.getByTestId('bg-overlay-dark').click(); await saved()
      const sl = (await deck()).slides[1]
      expect(sl.background.type === 'image' && sl.background.overlay?.color === '#000000' && sl.background.overlay.opacity === 0.45, `background: ${JSON.stringify(sl.background)}`)
      expect(await p.locator('[data-testid="stage"] [data-pt-bg="overlay"]').count() === 1, 'the stage does not draw exactly one overlay')
    })

    await s.check('the Strength slider CHANGES the overlay (70%), never adds a second one; the words stay where they were', p, async () => {
      await p.getByTestId('bg-overlay-strength').fill('70'); await saved()
      const sl = (await deck()).slides[1]
      expect(sl.background.overlay?.opacity === 0.7, `overlay: ${JSON.stringify(sl.background.overlay)}`)
      expect(await p.locator('[data-testid="stage"] [data-pt-bg="overlay"]').count() === 1, 'two overlays drawn')
      expect(words(sl) === before, 'the words moved or changed')
    })

    await s.check('"Whole" and "Top": the picture is shown whole, from its top', p, async () => {
      await p.getByTestId('bg-fit-contain').click(); await p.waitForTimeout(300)
      await p.getByTestId('bg-pos-top').click(); await saved()
      const bg = (await deck()).slides[1].background
      expect(bg.fit === 'contain' && bg.focus?.x === 0.5 && bg.focus?.y === 0, `background: ${JSON.stringify(bg)}`)
    })

    await s.check('one Ctrl+Z takes back only the last change (the position); "Whole" and the overlay stay', p, async () => {
      await p.keyboard.press('Escape')
      await p.locator('[data-testid="stage"]').click({ position: { x: 5, y: 5 } })
      await p.keyboard.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z'); await saved()
      const bg = (await deck()).slides[1].background
      expect(bg.fit === 'contain' && !bg.focus && bg.overlay?.opacity === 0.7, `background: ${JSON.stringify(bg)}`)
    })

    await s.check('a gradient REPLACES the picture: no picture, no overlay left from it; the words unchanged', p, async () => {
      await bgMenu(); await p.getByTestId('bg-grad-ocean').click(); await saved()
      const sl = (await deck()).slides[1]
      expect(sl.background.type === 'gradient' && !sl.background.overlay, `background: ${JSON.stringify(sl.background)}`)
      expect(await p.locator('[data-testid="stage"] [data-pt-bg="overlay"]').count() === 0, 'an overlay is still drawn')
      expect(words(sl) === before, 'the words moved or changed')
    })

    await s.check('the gradient turns (top to bottom) and keeps its colours; an overlay can go over it', p, async () => {
      const was = (await deck()).slides[1].background.gradient
      await bgMenu(); await p.getByTestId('bg-dir-180').click(); await saved()
      let bg = (await deck()).slides[1].background
      expect(bg.gradient.angle === 180 && bg.gradient.from === was.from && bg.gradient.to === was.to, `gradient: ${JSON.stringify(bg.gradient)}`)
      await p.getByTestId('bg-overlay-light').click(); await saved()
      bg = (await deck()).slides[1].background
      expect(bg.type === 'gradient' && bg.overlay?.color === '#FFFFFF', `background: ${JSON.stringify(bg)}`)
    })

    await s.check('"Reset to design background" puts the design\'s own background back (nothing of the slide\'s own look kept); the words unchanged', p, async () => {
      await p.getByTestId('bg-remove').click(); await saved()
      const d = await deck()
      const sl = d.slides[1]
      expect(!sl.ownLook && sl.background?.type === 'color' && !sl.background.overlay, `background: ${JSON.stringify(sl.background)} ownLook ${sl.ownLook}`)
      expect(sl.background.value.toUpperCase() === d.theme.colors.background.toUpperCase(), `colour ${sl.background.value} vs the design's ${d.theme.colors.background}`)
      expect(words(sl) === before, 'the words moved or changed')
    })

    await s.check('on a plain colour there is no overlay to offer (the menu does not show it)', p, async () => {
      await bgMenu()
      expect(await p.getByTestId('bg-overlay-dark').count() === 0, 'an overlay is offered on a plain colour')
      await p.keyboard.press('Escape')
    })
  } finally {
    await b.close()
  }
  return s.done()
}
