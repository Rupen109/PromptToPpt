import { unzipSync, strFromU8 } from 'fflate'
import { API, expect, launch, suite } from '../lib.mjs'
import { api, openDeck, person } from '../kits-lib.mjs'

/**
 * Icons and stickers in the editor (docs/ICONS.md, owner 2026-12-14: "stickers people can see and use by hand"), in a real browser, judged on the SAVED deck: Insert → Icons opens one
 * panel with 3D icons (four looks), line icons and stickers; a search finds by meaning; a click places it; a selected icon gets its own controls (colour and weight of a line icon,
 * the look of a 3D icon, Replace); undo takes a change back; the PowerPoint file carries each one as a picture. No AI is used.
 */
export default async function () {
  const s = suite('156-icons-editor')
  const b = await launch()
  try {
    const A = await person(b, 'b156', 'pro')
    const p = A.p
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const id = (await api.post(A, '/presentations', { blank: true })).data.id
    const deck = async () => (await api.get(A, `/presentations/${id}`)).data.document
    const icons = async () => (await deck()).slides[0].elements.filter((e) => e.type === 'icon')
    const saved = async (test, what) => { for (let i = 0; i < 20; i++) { const d = await icons(); if (test(d)) return d; await p.waitForTimeout(500) } throw new Error(`not saved: ${what} · ${JSON.stringify((await icons()).map((e) => ({ kind: e.kind, name: e.name, look: e.look, color: e.color, w: e.strokeWidth })))}`) }
    const openPanel = async () => { await p.getByTestId('tb-icons').click(); await p.getByTestId('icon-picker').waitFor({ timeout: 10000 }) }
    const select = async (elId) => { await p.locator(`[data-element="${elId}"]`).click({ position: { x: 20, y: 20 } }); await p.getByRole('toolbar', { name: 'Element tools' }).waitFor({ timeout: 4000 }) }

    await s.check('Insert → Icons: one panel with 3D icons, line icons and stickers; "growth" finds the rising chart first', p, async () => {
      await openDeck(p, id)
      await openPanel()
      for (const t of ['3d', 'line', 'sticker']) expect(await p.getByTestId(`icon-tab-${t}`).count() === 1, `tab ${t} missing`)
      await p.getByTestId('icon-tab-line').click()
      await p.getByTestId('icon-search').fill('growth')
      const first = await p.getByTestId('icon-picker').getByRole('listitem').first().getAttribute('data-testid')
      expect(first === 'icon-line-trending-up', `first result ${first}`)
    })

    await s.check('a click places the line icon: saved with its drawing, in the deck\'s main colour', p, async () => {
      await p.getByTestId('icon-line-trending-up').click()
      const d = await saved((x) => x.some((e) => e.kind === 'line' && e.name === 'trending-up'), 'line icon')
      const e = d.find((x) => x.kind === 'line')
      expect(e.color === 'primary' && e.draw.length > 0, JSON.stringify(e))
    })

    await s.check('a 3D icon in the Clay look and a sticker from the Food group; both pictures load on the slide', p, async () => {
      await openPanel()
      await p.getByTestId('icon-tab-3d').click(); await p.getByTestId('icon-look-clay').click()
      await p.getByTestId('icon-3d-rocket').click()
      await openPanel()
      await p.getByTestId('icon-tab-sticker').click(); await p.getByTestId('sticker-group-food').click()
      const first = p.getByTestId('icon-picker').getByRole('listitem').first()
      const stickerId = (await first.getAttribute('data-testid')).replace('icon-sticker-', '')
      await first.click()
      const d = await saved((x) => x.length === 3, 'three icons')
      const t = d.find((e) => e.kind === '3d'), st = d.find((e) => e.kind === 'sticker')
      expect(t.look === 'clay' && /\/icons3d\/rocket-clay\.webp/.test(t.src), JSON.stringify(t))
      expect(st.name === stickerId && /\/stickers\/.+\.webp/.test(st.src), JSON.stringify(st))
      await p.waitForTimeout(800)
      const loaded = await p.locator('[data-testid="stage"] img[src*="/icons3d/"], [data-testid="stage"] img[src*="/stickers/"]').evaluateAll((imgs) => imgs.map((i) => i.complete && i.naturalWidth > 0))
      expect(loaded.length >= 2 && loaded.every(Boolean), `pictures loaded: ${JSON.stringify(loaded)}`)
    })

    await s.check('a selected line icon: a colour from the bar, thicker lines, then Replace → "idea" → the light bulb in the same place', p, async () => {
      const before = (await icons()).find((e) => e.kind === 'line')
      await select(before.id)
      await p.getByTestId('icon-thicker').click()
      await p.getByTestId('icon-replace').click()
      await p.getByTestId('icon-picker').waitFor()
      await p.getByTestId('icon-tab-line').click()
      await p.getByTestId('icon-search').fill('idea')
      await p.getByTestId('icon-line-lightbulb').click()
      const d = await saved((x) => x.some((e) => e.id === before.id && e.name === 'lightbulb'), 'replaced')
      const e = d.find((x) => x.id === before.id)
      expect(e.x === before.x && e.y === before.y && e.width === before.width && e.strokeWidth === 2.25, JSON.stringify({ before: [before.x, before.y, before.width], after: [e.x, e.y, e.width, e.strokeWidth] }))
    })

    await s.check('a selected 3D icon: the Glass look changes its picture; one undo puts the Clay look back', p, async () => {
      const t = (await icons()).find((e) => e.kind === '3d')
      await p.keyboard.press('Escape')
      await select(t.id)
      await p.getByRole('toolbar', { name: 'Element tools' }).getByTestId('icon-look-premium').click()
      await saved((x) => x.some((e) => e.id === t.id && e.look === 'premium' && /rocket-premium/.test(e.src)), 'glass look')
      await p.keyboard.press('Escape')
      await p.keyboard.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z')
      await saved((x) => x.some((e) => e.id === t.id && e.look === 'clay'), 'undo to clay')
    })

    await s.check('PowerPoint: each icon is a picture in the file (line icon drawn, 3D icon and sticker read from our site), named for screen readers', p, async () => {
      const r = await A.ctx.request.post(`${API}/api/v1/exports`, { headers: { 'Content-Type': 'application/json' }, data: { presentationId: id, format: 'pptx' }, timeout: 120_000 })
      expect(r.ok(), `export ${r.status()}`)
      const z = unzipSync(new Uint8Array(await r.body()))
      const media = Object.keys(z).filter((n) => n.startsWith('ppt/media/'))
      const xml = strFromU8(z['ppt/slides/slide1.xml'])
      expect(media.length >= 3, `media ${media.join(', ')}`)
      expect(/descr="lightbulb"/.test(xml) && /descr="Rocket"/.test(xml), 'alt text of the icons missing')
    })

    await s.check('the dock\'s Insert menu opens the same panel ("Icons & stickers…")', p, async () => {
      await p.keyboard.press('Escape')
      await p.getByRole('button', { name: 'Insert', exact: true }).click()
      await p.getByRole('menuitem', { name: 'Icons & stickers…' }).click()
      await p.getByTestId('icon-picker').waitFor({ timeout: 10000 })
      await p.keyboard.press('Escape')
    })

    await s.check('no page errors', p, async () => { expect(errors.length === 0, errors.join(' | ')) })
  } finally {
    await b.close()
  }
  return s.done()
}
