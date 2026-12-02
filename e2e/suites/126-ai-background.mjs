import { API, EDITOR, WEB, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * REAL MODEL: background requests in Edit with AI, through the background engine (apps/editor/src/editor/background.ts), judged on the SAVED deck. One chat, in this order:
 *  1. "add a dark overlay on the background of slide 2" (a picture): an overlay goes OVER the picture, the picture stays;
 *  2. "make that overlay stronger, around 70%": the same overlay changed, never a second one;
 *  3. "make the gradient on slide 3 go from top to bottom": turned to 180°, its colours kept;
 *  4. "make the background of slide 3 a bit darker": darker in the same colours, still a gradient;
 *  5. "add an overlay to the background of slide 4" (a plain colour): nothing changes, and the reply says why;
 *  6. "reset the background of slide 2 to the template's": the design's own background is back.
 * The words on those slides never change. Costs a few fast-model calls.
 */
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }

export default async function () {
  const s = suite('126-ai-background')
  const b = await launch()
  try {
    const A = await person(b, 'aibg', 'pro')
    const { p } = A
    const id = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const cur = (await api.get(A, `/presentations/${id}`)).data
    const d = cur.document
    d.slides[1].background = { type: 'image', value: `${WEB}/template-lab/s-flat.jpg` }; d.slides[1].ownLook = true
    d.slides[2].background = { type: 'gradient', value: '#2563EB', gradient: { from: '#2563EB', to: '#7C3AED', angle: 90 } }; d.slides[2].ownLook = true
    d.slides[3].background = { type: 'color', value: '#F1F5F9' }; d.slides[3].ownLook = true
    const put = await A.ctx.request.put(`${API}/api/v1/presentations/${id}`, { headers: { origin: EDITOR }, data: { baseRevision: cur.revision, document: d, snapshot: false } })
    expect(put.ok(), `save ${put.status()}`)
    const deck = async () => (await api.get(A, `/presentations/${id}`)).data.document
    const words = (sl) => JSON.stringify(sl.elements.filter((e) => e.type === 'text' && !e.decorative).map((e) => JSON.stringify(e.paragraphs)).sort())
    const start = await deck()
    const said = async () => (await p.getByRole('log', { name: 'Conversation' }).innerText()).slice(-500)
    const ask = async (text) => {
      const box = p.getByLabel('Message to the AI assistant')
      await box.fill(text); await box.press('Enter')
      await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === true, null, { timeout: 20000 }).catch(() => {})
      await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === false, null, { timeout: 180000 })
      await p.waitForTimeout(3500) // (the autosave)
    }

    await s.check('1. "add a dark overlay on the background of slide 2": one dark overlay OVER the picture, the picture stays, the words unchanged', p, async () => {
      await p.goto(`${EDITOR}/edit/${id}`, { waitUntil: 'networkidle' })
      await p.getByRole('button', { name: 'Edit with AI' }).click()
      await ask('add a dark overlay on the background of slide 2')
      const sl = (await deck()).slides[1]
      expect(sl.background?.type === 'image' && sl.background.value.endsWith('s-flat.jpg'), `background: ${JSON.stringify(sl.background)}; said: ${await said()}`)
      expect(sl.background.overlay && lum(sl.background.overlay.color) < 0.2, `overlay: ${JSON.stringify(sl.background.overlay)}; said: ${await said()}`)
      expect(words(sl) === words(start.slides[1]), 'the words changed')
    })

    await s.check('2. "make that overlay stronger, around 70%": the same overlay at ~70%, never a second layer', p, async () => {
      const was = (await deck()).slides[1].background.overlay
      await ask('make that overlay stronger, around 70%')
      const sl = (await deck()).slides[1]
      expect(sl.background?.type === 'image' && sl.background.overlay && sl.background.overlay.opacity > was.opacity && Math.abs(sl.background.overlay.opacity - 0.7) <= 0.1, `overlay: ${JSON.stringify(sl.background?.overlay)}; said: ${await said()}`)
      expect(sl.elements.filter((e) => e.type === 'shape' && e.decorative && e.width >= 1900 && e.height >= 1070 && e.opacity < 1).length === 0, 'a second (element) overlay was stacked')
    })

    await s.check('3. "make the gradient on slide 3 go from top to bottom": turned to 180°, its colours kept', p, async () => {
      await ask('make the gradient on slide 3 go from top to bottom')
      const bg = (await deck()).slides[2].background
      expect(bg?.type === 'gradient' && bg.gradient.angle === 180 && bg.gradient.from.toUpperCase() === '#2563EB' && bg.gradient.to.toUpperCase() === '#7C3AED', `background: ${JSON.stringify(bg)}; said: ${await said()}`)
    })

    await s.check('4. "make the background of slide 3 a bit darker": still a gradient, darker, the words unchanged', p, async () => {
      const was = (await deck()).slides[2].background.gradient
      await ask('make the background of slide 3 a bit darker')
      const sl = (await deck()).slides[2]
      const g = sl.background?.gradient
      const tone = (x) => (lum(x.from) + lum(x.to)) / 2
      expect(sl.background?.type === 'gradient' && g && (tone(g) < tone(was) || (sl.background.overlay && lum(sl.background.overlay.color) < 0.2)), `background: ${JSON.stringify(sl.background)}; said: ${await said()}`)
      expect(words(sl) === words(start.slides[2]), 'the words changed')
    })

    await s.check('5. "add an overlay to the background of slide 4" on a plain colour: nothing changes, and the reply says why', p, async () => {
      const was = JSON.stringify((await deck()).slides[3].background)
      await ask('add an overlay to the background of slide 4')
      const now = JSON.stringify((await deck()).slides[3].background)
      const reply = await said()
      expect(now === was, `slide 4 changed: ${now}`)
      expect(/plain colou?r|nothing under it|picture behind|darker or lighter/i.test(reply), `the reply does not say why: ${reply}`)
    })

    await s.check('6. "reset the background of slide 2 to the template\'s": the design\'s own background is back, no picture, the words unchanged', p, async () => {
      await ask("reset the background of slide 2 to the template's")
      const sl = (await deck()).slides[1]
      expect(!sl.ownLook && sl.background?.type !== 'image' && !sl.background?.overlay, `background: ${JSON.stringify(sl.background)} ownLook ${sl.ownLook}; said: ${await said()}`)
      expect(words(sl) === words(start.slides[1]), 'the words changed')
    })
  } finally {
    await b.close()
  }
  return s.done()
}
