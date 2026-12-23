import { EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, newDeck, person, stage } from '../kits-lib.mjs'

/**
 * The editor on a phone and a tablet (owner, 2026-12-24: "users can make a presentation easily from mobile"). No AI is called.
 * - no "works best on a tablet or computer" note; no speaker notes on a phone (still there on a computer)
 * - the slide strip: the number and ⋯ sit UNDER each thumbnail, never on it
 * - Edit with AI / Style open as a sheet UNDER the slide: the slide keeps the screen's width, the ribbon and dock step aside
 * - the floating dock never covers the slide (computer, tablet, phone held sideways)
 */
const box = (l) => l.boundingBox()
const sideScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth)

export default async function () {
  const s = suite('178-editor-phone')
  const b = await launch()
  try {
    const A = await person(b, 'phoneedit', 'pro')
    const id = await newDeck(A, 'Phone editing')
    const state = await A.ctx.storageState()
    const at = async (width, height) => {
      const ctx = await b.newContext({ storageState: state, viewport: { width, height }, isMobile: width < 1024, hasTouch: width < 1024 })
      const p = await ctx.newPage()
      await p.goto(`${EDITOR}/edit/${id}`, { waitUntil: 'networkidle' })
      await stage(p).waitFor({ timeout: 20000 })
      return { ctx, p }
    }
    const sheetCheck = async (p, button, panel, minShare) => {
      await p.getByRole('toolbar', { name: 'Editor toolbar' }).getByRole('button', { name: button }).click()
      const aside = p.getByRole('complementary', { name: panel })
      await aside.waitFor({ timeout: 8000 })
      await p.waitForTimeout(400)
      const [st, sh] = [await box(stage(p)), await box(aside)]
      const vw = p.viewportSize().width
      expect(st.width >= vw * minShare, `${panel}: the slide is ${Math.round(st.width)} px wide on a ${vw} px screen (wanted at least ${Math.round(minShare * 100)}%)`)
      expect(st.y + st.height <= sh.y + 2, `${panel}: the sheet covers the slide (slide ends at ${Math.round(st.y + st.height)}, sheet starts at ${Math.round(sh.y)})`)
      expect(!(await p.getByTestId('top-toolbar').isVisible()), `${panel}: the ribbon still takes room while the sheet is open`)
      await aside.getByRole('button', { name: /^close/i }).first().click()
      await aside.waitFor({ state: 'detached', timeout: 5000 })
      expect(await p.getByTestId('top-toolbar').isVisible(), 'the ribbon is back when the sheet closes')
    }

    const phone = await at(390, 844)
    const { p } = phone
    await s.check('phone: no "works best on a tablet or computer" note, no speaker notes, nothing scrolls sideways', p, async () => {
      expect(await p.getByText(/works best on a tablet or computer/i).count() === 0, 'the phone note is still there')
      expect(await p.getByRole('button', { name: 'Speaker notes' }).count() === 0, 'the speaker notes toggle shows on a phone')
      expect(await sideScroll(p) <= 0, 'the page scrolls sideways')
    })
    await s.check('phone: a new slide from the strip; each number and ⋯ sit under the thumbnail, not on it', p, async () => {
      await p.getByRole('button', { name: '+ New slide' }).click()
      await p.getByTestId('thumb-1').waitFor({ timeout: 8000 })
      for (const i of [0, 1]) {
        const [t, o] = [await box(p.getByTestId(`thumb-${i}`)), await box(p.getByRole('button', { name: `Slide ${i + 1} options` }))]
        expect(o.y >= t.y + t.height - 1, `slide ${i + 1}: ⋯ sits on the thumbnail`)
        expect(o.height >= 32 && o.width >= 36, `slide ${i + 1}: ⋯ is too small to tap (${o.width}×${o.height})`)
      }
      expect(await sideScroll(p) <= 0, 'the page scrolls sideways')
    })
    await s.check('phone: the More menu and a slide menu offer no speaker notes', p, async () => {
      await p.getByRole('toolbar', { name: 'Editor toolbar' }).getByRole('button', { name: 'More' }).click()
      await p.getByRole('menu').waitFor({ timeout: 5000 })
      expect(await p.getByRole('menuitem', { name: 'Speaker notes' }).count() === 0, 'More offers speaker notes')
      await p.keyboard.press('Escape')
      await p.getByRole('button', { name: 'Slide 1 options' }).click()
      await p.getByRole('menuitem', { name: 'Duplicate slide' }).waitFor({ timeout: 5000 })
      expect(await p.getByRole('menuitem', { name: 'Speaker notes' }).count() === 0, 'the slide menu offers speaker notes')
      await p.keyboard.press('Escape')
    })
    await s.check('phone: Style opens under the slide; the slide keeps the full width', p, async () => { await sheetCheck(p, 'Style', 'Style', 0.9) })
    await s.check('phone: Edit with AI opens under the slide; the slide keeps the full width', p, async () => { await sheetCheck(p, 'Edit with AI', 'AI assistant', 0.9) })
    await phone.ctx.close()

    const tablet = await at(768, 1024)
    await s.check('tablet upright: Style and Edit with AI open under a big slide', tablet.p, async () => {
      await sheetCheck(tablet.p, 'Style', 'Style', 0.6)
      await sheetCheck(tablet.p, 'Edit with AI', 'AI assistant', 0.6)
    })
    await tablet.ctx.close()

    for (const [w, h, name] of [[844, 390, 'phone held sideways'], [1440, 900, 'computer']]) {
      const v = await at(w, h)
      await s.check(`${name}: the floating dock does not cover the slide${w > 1000 ? '; speaker notes are there' : ''}`, v.p, async () => {
        const [st, dock] = [await box(stage(v.p)), await box(v.p.getByRole('toolbar', { name: 'Editor toolbar' }))]
        expect(st.y + st.height <= dock.y + 1, `the dock covers the slide (slide ends at ${Math.round(st.y + st.height)}, dock starts at ${Math.round(dock.y)})`)
        expect(st.width >= 300, `the slide is only ${Math.round(st.width)} px wide`)
        if (w > 1000) expect(await v.p.getByRole('button', { name: 'Speaker notes' }).count() === 1, 'no speaker notes on a computer')
      })
      await v.ctx.close()
    }
    await api.del(A, `/presentations/${id}`)
  } finally {
    await b.close()
  }
  return s.done()
}
