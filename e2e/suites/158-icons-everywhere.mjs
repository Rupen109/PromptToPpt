import { readFileSync } from 'node:fs'
import { unzipSync } from 'fflate'
import { EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, openDeck, person } from '../kits-lib.mjs'

/**
 * Icons and stickers wherever a deck is seen (docs/ICONS.md), in a real browser, no AI: a line icon, a 3D icon and a sticker placed from Insert → Icons are drawn in the PNG and
 * PDF downloads (made in the browser: the pictures come from our website, which must allow it), in Present, and on a shared view-only link opened by someone signed out on a phone.
 */
export default async function () {
  const s = suite('158-icons-everywhere')
  const b = await launch()
  try {
    const A = await person(b, 'b158', 'gold') // (picture and PDF downloads are on the paid plans that have them: Gold has every format)
    const p = A.p
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const id = (await api.post(A, '/presentations', { blank: true })).data.id
    const deck = async () => (await api.get(A, `/presentations/${id}`)).data.document
    const icons = async () => (await deck()).slides[0].elements.filter((e) => e.type === 'icon')
    const add = async (tab, testId, search) => {
      await p.getByTestId('tb-icons').click(); await p.getByTestId('icon-picker').waitFor({ timeout: 10000 })
      await p.getByTestId(`icon-tab-${tab}`).click()
      if (search) await p.getByTestId('icon-search').fill(search)
      await p.getByTestId(testId).click(); await p.keyboard.press('Escape')
    }
    /** how different a box of a slide picture is from the slide's background (0 = nothing drawn there) */
    const inkAt = (png, box) => p.evaluate(async ({ b64, box }) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode()
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0)
      const bg = g.getImageData(5, img.height - 5, 1, 1).data
      const d = g.getImageData(box.x, box.y, box.width, box.height).data
      let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 60) n++
      return n / (d.length / 4)
    }, { b64: Buffer.from(png).toString('base64'), box })
    const download = async (label) => {
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), (async () => { await p.getByRole('button', { name: /^Export/ }).click(); await p.getByRole('menuitem', { name: new RegExp(`^${label}`) }).click() })()])
      return readFileSync(await dl.path())
    }

    await s.check('a line icon, a 3D icon and a sticker placed from Insert → Icons, saved', p, async () => {
      await openDeck(p, id)
      await add('line', 'icon-line-rocket', 'rocket')
      await add('3d', 'icon-3d-target', 'target')
      await add('sticker', 'icon-sticker-party-popper', 'party')
      for (let i = 0; i < 20 && (await icons()).length < 3; i++) await p.waitForTimeout(500)
      const ic = await icons()
      expect(ic.length === 3 && new Set(ic.map((e) => e.kind)).size === 3, JSON.stringify(ic.map((e) => [e.kind, e.name])))
    })

    await s.check('PNG download (made in the browser): every icon is drawn where it is on the slide', p, async () => {
      const raw = await download('PNG')
      const png = raw.toString('ascii', 1, 4) === 'PNG' ? raw : (() => { const z = unzipSync(new Uint8Array(raw)); return z[Object.keys(z)[0]] })() // (one slide: the picture itself; more: a zip)
      for (const e of await icons()) { const r = await inkAt(png, { x: e.x, y: e.y, width: e.width, height: e.height }); expect(r > 0.08, `${e.kind} ${e.name}: ${Math.round(r * 100)}% drawn`) }
    })

    await s.check('PDF download: one page holding the slide as drawn (the same drawing the PNG check above reads)', p, async () => {
      const pdf = (await download('PDF')).toString('latin1')
      expect((pdf.match(/\/Type\s*\/Page[^s]/g) ?? []).length === 1, 'not one page')
      expect(/\/Subtype\s*\/Image/.test(pdf), 'no slide picture in the PDF')
    })

    await s.check('Present: the line icon is drawn and both pictures load', p, async () => {
      await p.goto(`${EDITOR}/present/${id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500)
      expect(await p.locator('svg[role="img"][aria-label="rocket"]').count() >= 1, 'line icon not drawn')
      const pics = await p.locator('img[src*="/icons3d/"], img[src*="/stickers/"]').evaluateAll((xs) => xs.map((i) => i.complete && i.naturalWidth > 0))
      expect(pics.length >= 2 && pics.every(Boolean), `pictures ${JSON.stringify(pics)}`)
      await p.keyboard.press('Escape')
    })

    await s.check('a view-only link opened signed out on a phone: the icons are there and load', p, async () => {
      const token = /\/s\/([^/?#]+)/.exec((await api.post(A, `/presentations/${id}/share`, {})).data?.url ?? '')?.[1]
      expect(!!token, 'no share link')
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
      const v = await ctx.newPage(); const vErr = []; v.on('pageerror', (e) => vErr.push(e.message))
      await v.goto(`${EDITOR}/s/${token}`, { waitUntil: 'networkidle' }); await v.waitForTimeout(1500)
      expect(await v.locator('svg[role="img"][aria-label="rocket"]').count() >= 1, 'line icon not drawn on the shared link')
      const pics = await v.locator('img[src*="/icons3d/"], img[src*="/stickers/"]').evaluateAll((xs) => xs.map((i) => i.complete && i.naturalWidth > 0))
      expect(pics.length >= 2 && pics.every(Boolean), `pictures ${JSON.stringify(pics)}`)
      expect(!vErr.length, vErr.join(' | '))
      await ctx.close()
    })

    await s.check('no page errors', p, async () => { expect(errors.length === 0, errors.join(' | ')) })
  } finally {
    await b.close()
  }
  return s.done()
}
