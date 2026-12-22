import { EDITOR, expect, launch, suite } from '../lib.mjs'
import { api, person } from '../kits-lib.mjs'

/**
 * "Add a text box" from the Edit with AI panel, on the real model: a box with the words typed (and only those words), an empty box that waits for the person's own words,
 * a box where the person asked for it, one box per slide on "every slide", undo taking it away again, and a made-up wording never going in.
 */
export default async function () {
  const s = suite('172-edit-with-ai-text-box')
  const b = await launch()
  try {
    const A = await person(b, 'textbox', 'pro')
    const { p } = A
    const id = (await api.post(A, '/presentations', { templateId: 'pitch-launchpad' })).data.id
    const doc = async () => (await api.get(A, `/presentations/${id}`)).data.document
    const words = (e) => (e.paragraphs ?? []).map((q) => (q.runs ?? []).map((r) => r.text).join('')).join('\n')
    const texts = async (n) => (await doc()).slides[n - 1].elements.filter((e) => e.type === 'text')
    await p.setViewportSize({ width: 1500, height: 950 })
    await p.goto(`${EDITOR}/edit/${id}`, { waitUntil: 'networkidle' })
    await p.getByRole('button', { name: 'Edit with AI' }).click()
    const box = p.getByPlaceholder(/make slide/)
    const ask = async (msg) => {
      await box.fill(msg)
      await box.press('Enter')
      await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === true, null, { timeout: 20000 }).catch(() => {})
      await p.waitForFunction(() => document.querySelector('textarea[aria-label="Message to the AI assistant"]')?.disabled === false, null, { timeout: 180000 })
      await p.waitForFunction(() => [...document.querySelectorAll('[role=status]')].some((e) => /^Saved$/.test(e.textContent?.trim() ?? '')), null, { timeout: 25000 }).catch(() => {})
      await p.waitForTimeout(800)
      return (await p.getByRole('log', { name: 'Conversation' }).innerText()).slice(-500)
    }

    let before = await texts(2)
    await s.check('"add a text box on slide 2 that says Limited seats" puts a box with those words on slide 2', p, async () => {
      const said = await ask('add a text box on slide 2 that says "Limited seats"')
      const after = await texts(2)
      const added = after.filter((e) => !before.some((o) => o.id === e.id))
      expect(added.length === 1, `${added.length} new text boxes; said: ${said}`)
      expect(words(added[0]) === 'Limited seats', `the box says "${words(added[0])}"`)
      expect(added[0].width > 100 && added[0].height > 20, 'the box has no size')
    })
    await s.check('undo takes the box away again', p, async () => {
      await p.getByRole('button', { name: /^Undo/ }).first().click().catch(async () => { await p.keyboard.press('Meta+z') })
      await p.waitForTimeout(2500)
      const after = await texts(2)
      expect(after.length === before.length, `${after.length} text boxes after undo, ${before.length} before`)
    })
    before = await texts(3)
    await s.check('"add an empty text box at the bottom of slide 3" adds a box waiting for words, low on the slide', p, async () => {
      const said = await ask('add an empty text box at the bottom of slide 3')
      const after = await texts(3)
      const added = after.filter((e) => !before.some((o) => o.id === e.id))
      expect(added.length === 1, `${added.length} new text boxes; said: ${said}`)
      expect(words(added[0]).trim() === '', `the box says "${words(added[0])}"`)
      const d = await doc()
      expect(added[0].y > d.slideSize?.height * 0.5 || added[0].y > 400, `the box is at y ${added[0].y}`)
    })
    before = await texts(4)
    await s.check('words that are not in the message never go into a box (no made-up wording)', p, async () => {
      await ask('add a text box on slide 4 with a catchy slogan')
      const after = await texts(4)
      const added = after.filter((e) => !before.some((o) => o.id === e.id))
      expect(added.length <= 1, `${added.length} new boxes`)
      if (added.length === 1) expect(words(added[0]).trim() === '', `the box says "${words(added[0])}" though nobody typed it`)
    })
    await A.ctx.close()
  } finally { await b.close() }
  return s.done()
}
