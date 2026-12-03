import { randomUUID } from 'node:crypto'
import { API, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, newDeck, openDeck, person, plan, saved, tsx } from '../kits-lib.mjs'

/**
 * Editor edge cases and the one notification centre (docs/EDITOR_RELIABILITY.md §2.8, Pass 4), in a real browser: repeats counted not piled; a locked slide says
 * why and is never deleted; the plan's slide limit before adding (and a deck already over it still saves); a viewer and a collaborator offered only what they may
 * do; one-slice and all-zero pies; a table that grows to its rows in the same undo step. No AI.
 */
const id12 = () => randomUUID().replace(/-/g, '').slice(0, 12)
const notes = (p) => p.locator('[data-testid="notifications"] > div').allInnerTexts()
const waitNote = (p, re, timeout = 8000) => p.waitForFunction((src) => [...document.querySelectorAll('[data-testid="notifications"] > div')].some((e) => new RegExp(src).test(e.textContent ?? '')), re.source, { timeout }).then(() => true, () => false)
const get = async (P, id) => (await api.get(P, `/presentations/${id}`)).data
const put = async (P, id, document) => { const g = await get(P, id); return (await P.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document } })).status() }
const withSlides = (doc, n) => ({ ...doc, slides: Array.from({ length: n }, (_, i) => doc.slides[i] ?? { ...structuredClone(doc.slides[0]), id: id12() }) })
const invite = async (owner, P, id, role) => {
  const r = await api.post(owner, `/presentations/${id}/members`, { email: P.email, role })
  expect(r.status < 300, `invite ${r.status}`)
  const a = await api.post(P, `/invites/${tsx(`scripts/qa-invite-token.ts ${P.email}`)}/accept`)
  expect(a.status < 300, `accept ${a.status}`)
}

export default async function () {
  const s = suite('130-reliability-editor-edges')
  const b = await launch()
  try {
    const A = await person(b, 'redge', 'pro')
    const p = A.p
    let dialogs = 0
    p.on('dialog', (d) => { dialogs++; void d.dismiss() })
    const thumbs = () => p.locator('[data-testid^="thumb-"]').count()
    const id = await newDeck(A, 'Edge cases deck')

    await s.check('the editor is sent the plan\'s slide limit with the deck; Ctrl+S three times is ONE "Version saved." with ×3, no browser alert()', p, async () => {
      expect((await get(A, id)).maxSlides === 15, 'no limit sent (Pro: 15)')
      await openDeck(p, id)
      await p.locator('[data-testid="stage"]').click({ position: { x: 5, y: 5 } })
      await p.keyboard.press('Control+s')
      expect(await waitNote(p, /Version saved\./), 'not said')
      await p.keyboard.press('Control+s'); await p.waitForTimeout(400); await p.keyboard.press('Control+s'); await p.waitForTimeout(800)
      const n = await notes(p)
      expect(n.filter((t) => /Version saved/.test(t)).length === 1 && /×3/.test(n.join(' ')) && dialogs === 0, JSON.stringify(n))
    })

    await s.check('a locked slide: Delete slide is not offered ("Unlock first"); deleting its objects says why and deletes nothing', p, async () => {
      await p.getByRole('button', { name: 'More' }).click()
      await p.getByRole('menuitem', { name: 'Lock slide' }).click()
      await p.getByRole('button', { name: 'Slide 1 options' }).click()
      const del = p.getByRole('menuitem', { name: /Delete slide/ })
      expect((await del.isDisabled()) && /Unlock first/.test(await del.innerText()), await del.innerText())
      await p.keyboard.press('Escape')
      const n0 = (await get(A, id)).document.slides[0].elements.length
      await p.locator('[data-testid="stage"]').click({ position: { x: 5, y: 5 } })
      await p.keyboard.press('Control+a'); await p.keyboard.press('Delete')
      expect(await waitNote(p, /This slide is locked\. Unlock it from the More menu/), 'not said')
      await saved(p).catch(() => {})
      expect((await get(A, id)).document.slides[0].elements.length === n0, 'something was deleted')
      await p.getByRole('button', { name: 'More' }).click()
      await p.getByRole('menuitem', { name: 'Unlock slide' }).click()
      await saved(p)
    })

    await s.check('at the plan\'s limit, "+ New slide" opens the upgrade window with the limit: no 16th slide, no failed save', p, async () => {
      expect((await put(A, id, withSlides((await get(A, id)).document, 15))) === 200, 'setup')
      await openDeck(p, id)
      await p.getByRole('button', { name: '+ New slide' }).click()
      expect(await p.getByRole('dialog').filter({ hasText: /allows up to 15 slides/ }).isVisible({ timeout: 5000 }).catch(() => false), 'no upgrade window')
      expect((await thumbs()) === 15 && (await p.locator('[data-testid="save-alert"]').count()) === 0, `thumbs ${await thumbs()}`)
      await p.keyboard.press('Escape')
    })

    await s.check('a deck over the limit after a plan change (Starter, 10) still saves edits and deletions; adding is refused with the limit', p, async () => {
      plan(A.email, 'starter')
      await openDeck(p, id)
      const title = p.getByLabel('Presentation title')
      await title.fill('Over the limit, still editable'); await title.press('Enter')
      await saved(p)
      expect((await p.locator('[data-testid="save-alert"]').count()) === 0 && (await get(A, id)).title === 'Over the limit, still editable', 'the rename was refused')
      await p.getByRole('button', { name: 'Slide 1 options' }).click()
      await p.getByRole('menuitem', { name: 'Delete slide' }).click()
      await saved(p).catch(() => {})
      await p.getByRole('button', { name: '+ New slide' }).click()
      const upg = await p.getByRole('dialog').filter({ hasText: /allows up to 10 slides/ }).isVisible({ timeout: 5000 }).catch(() => false)
      expect((await get(A, id)).document.slides.length === 14 && upg, `slides ${(await get(A, id)).document.slides.length}, upgrade ${upg}`)
      await p.keyboard.press('Escape')
      plan(A.email, 'pro')
      await put(A, id, withSlides((await get(A, id)).document, 4))
    })

    const V = await person(b, 'redgev')
    const E = await person(b, 'redgee', 'pro')
    await invite(A, V, id, 'viewer')
    await invite(A, E, id, 'editor')
    await s.check('a viewer is offered nothing they cannot do: no New slide, no slide options, nothing to drag, menus = Speaker notes; Ctrl+S does nothing', V.p, async () => {
      const vp = V.p
      let vDialogs = 0
      vp.on('dialog', (d) => { vDialogs++; void d.dismiss() })
      await openDeck(vp, id)
      const seen = { newSlide: await vp.getByRole('button', { name: '+ New slide' }).count(), options: await vp.getByRole('button', { name: /Slide 1 options/ }).count(), draggable: await vp.locator('[data-testid="thumb-0"]').getAttribute('draggable') }
      await vp.getByRole('button', { name: 'More' }).click()
      const menu = (await vp.getByRole('menuitem').allInnerTexts()).map((t) => t.trim())
      await vp.keyboard.press('Escape')
      await vp.locator('[data-testid="thumb-0"]').click({ button: 'right' })
      const rail = (await vp.getByRole('menuitem').allInnerTexts()).map((t) => t.trim())
      await vp.keyboard.press('Escape')
      expect(seen.newSlide === 0 && seen.options === 0 && seen.draggable === 'false' && JSON.stringify(menu) === '["Speaker notes"]' && JSON.stringify(rail) === '["Speaker notes"]', JSON.stringify({ ...seen, menu, rail }))
      await vp.locator('[data-testid="stage"]').click({ position: { x: 5, y: 5 } })
      await vp.keyboard.press('Control+s'); await vp.waitForTimeout(1200)
      expect((await notes(vp)).length === 0 && vDialogs === 0, JSON.stringify(await notes(vp)))
    })

    await s.check('a collaborator (editor) can lock and save versions, and is not offered Delete / Duplicate presentation (owner only)', E.p, async () => {
      await openDeck(E.p, id)
      await E.p.getByRole('button', { name: 'More' }).click()
      const menu = (await E.p.getByRole('menuitem').allInnerTexts()).map((t) => t.trim())
      await E.p.keyboard.press('Escape')
      expect(menu.includes('Lock slide') && menu.some((t) => /^Save version/.test(t)) && !menu.includes('Delete presentation') && !menu.includes('Duplicate presentation'), JSON.stringify(menu))
    })

    await s.check('a one-slice pie is a whole circle (it used to be blank); a pie with nothing above zero says so', p, async () => {
      const d = (await get(A, id)).document
      const chart = (cid, x, values, labels) => ({ id: cid, type: 'chart', chartType: 'pie', x, y: 300, width: 600, height: 500, rotation: 0, locked: false, zIndex: 50, opacity: 1, labels, series: [{ name: 'Share', values }] })
      d.slides[1].elements.push(chart('pie1', 100, [42], ['Only one']), chart('pie0', 1000, [0, 0], ['A', 'B']))
      expect((await put(A, id, d)) === 200, 'setup')
      await openDeck(p, id)
      await p.locator('[data-testid="thumb-1"]').click()
      await p.waitForTimeout(600)
      const pie = await p.evaluate(() => { const svg = [...document.querySelectorAll('[data-testid="stage"] svg')].find((x) => x.querySelector('path') && x.textContent?.includes('Only one')); const path = svg?.querySelector('path'); const r = path?.getBoundingClientRect(); return path ? { arcs: (path.getAttribute('d')?.match(/ A /g) ?? []).length, w: Math.round(r.width), h: Math.round(r.height) } : null })
      expect(!!pie && pie.arcs === 2 && pie.w > 50 && Math.abs(pie.w - pie.h) < 4, JSON.stringify(pie))
      expect((await p.locator('[data-testid="stage"] svg[data-empty-chart]').filter({ hasText: 'No figures above zero to show' }).count()) === 1, 'the empty pie says nothing')
    })

    await s.check('a table grows to its rows and a long address wraps inside its cell; one undo takes back both the words and the taller box', p, async () => {
      const d = (await get(A, id)).document
      d.slides[2].elements.push({ id: 'tbl1', type: 'table', x: 200, y: 200, width: 700, height: 160, rotation: 0, locked: false, zIndex: 60, opacity: 1, header: ['Item', 'Detail'], rows: [['A', 'short']], fontSize: 30 })
      expect((await put(A, id, d)) === 200, 'setup')
      await openDeck(p, id)
      await p.locator('[data-testid="thumb-2"]').click()
      await p.waitForTimeout(400)
      await p.locator('[data-testid="stage"] [data-element="tbl1"]').dblclick()
      const cell = p.getByLabel('Row 1 column 2')
      await cell.fill('The pilot reached twelve hundred schools in its first term, and teachers asked for more lessons in maths, science and reading at https://example.org/a-very-long-address-without-any-spaces-at-all-to-break-on')
      await cell.press('Enter')
      await p.getByRole('dialog', { name: 'Edit table' }).getByRole('button', { name: 'Close' }).click()
      await saved(p).catch(() => {})
      const t = (await get(A, id)).document.slides[2].elements.find((e) => e.id === 'tbl1')
      const drawn = await p.evaluate(() => { const x = document.querySelector('[data-testid="stage"] [data-table="tbl1"] table'); return x ? { h: x.offsetHeight, w: x.offsetWidth } : null })
      expect(!!drawn && t.height > 160 && Math.abs(t.height - drawn.h) <= 2, `box ${t.height}, drawn ${JSON.stringify(drawn)}`)
      expect(drawn.w <= 701, `table ${drawn.w} wide in a 700 box`)
      await p.locator('[data-testid="stage"]').click({ position: { x: 5, y: 5 } })
      await p.keyboard.press('Control+z')
      await saved(p).catch(() => {})
      const u = (await get(A, id)).document.slides[2].elements.find((e) => e.id === 'tbl1')
      expect(u.height === 160 && u.rows[0][1] === 'short', `${u.height} ${u.rows[0][1]}`)
      expect(dialogs === 0, `${dialogs} browser dialogs`)
    })
  } finally {
    await b.close()
  }
  return s.done()
}
