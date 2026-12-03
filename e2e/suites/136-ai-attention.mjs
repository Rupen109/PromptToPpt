import { API, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * The check after every AI edit (docs/EDIT_WITH_AI_AUDIT.md, pass E), in a real browser with real AI calls:
 *  - a hand-arranged slide whose title box is small gets a long title typed by the person (the words go in exactly, the box keeps its size): the answer says
 *    "Needs your attention · Slide 2: words don't fit their box" with "Make it fit"; the fix makes the words fit (one step: the toolbar Undo takes it back),
 *    the item shows as fixed, and after a reload the list is still there and true to the deck;
 *  - an edit that brings in no problem shows no list, and its steps say the changed slides were checked.
 * ("Try again" for a part whose AI call failed cannot be forced against the real model; it is proved offline: services/api assistant.test.ts "pass E".)
 */
const box = (p) => p.getByLabel('Message to the AI assistant')
const chat = (p) => p.locator('[aria-label="Conversation"]')
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const idle = (p, ms = 150000) => p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: ms })
const send = async (p, text) => { await idle(p, 20000); await box(p).fill(text); await box(p).press('Enter'); await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 }); await idle(p) }
const LONG = 'Our spring plan for every region, every store and every partner we work with this year'

export default async function () {
  const s = suite('136-ai-attention')
  const b = await launch()
  try {
    const A = await person(b, 'attention', 'pro')
    const p = A.p
    const id = await newDeck(A, 'Attention deck')
    const g = (await api.get(A, `/presentations/${id}`)).data
    const first = g.document.slides[0]
    const title = first.elements.find((e) => e.type === 'text' && e.role === 'title')
    // slide 2: arranged by hand, a small title box and one body box
    const t = (eid, role, words, y, h, size) => ({ ...title, id: eid, role, x: 120, y, width: 900, height: h, fontSize: size, weight: role === 'title' ? 700 : 400, paragraphs: [{ runs: [{ text: words }] }] })
    const hand = { ...first, id: 'hand2', layoutId: 'blank', manual: true, elements: [t('h2t', 'title', 'Spring plan', 120, 110, 64), t('h2b', 'body', 'Three things matter this season.', 320, 300, 32)] }
    delete hand.content
    expect((await A.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document: { ...g.document, slides: [first, hand] } } })).ok(), 'setup')
    await openDeck(p, id)
    await p.getByRole('button', { name: 'Edit with AI' }).click()
    await box(p).waitFor({ timeout: 15000 })
    const titleNow = async () => (await api.get(A, `/presentations/${id}`)).data.document.slides[1].elements.find((e) => e.id === 'h2t')

    await s.check('a long title typed into a small box on a hand-arranged slide: "Needs your attention" names it, "Make it fit" fixes it, the item shows as fixed, Undo takes the fix back', p, async () => {
      await send(p, `Change the title of slide 2 to exactly "${LONG}"`)
      await saved(p)
      const now = await titleNow()
      expect(now.paragraphs.map((x) => x.runs.map((r) => r.text).join('')).join(' ').includes(LONG), `the title was not written as typed: ${JSON.stringify(now.paragraphs).slice(0, 200)}`)
      expect(now.height === 110 && now.fontSize === 64, `the box or its size changed: ${now.height} ${now.fontSize}`)
      const list = chat(p).getByTestId('ai-attention').last()
      await list.waitFor({ timeout: 10000 })
      const item = list.locator('[data-testid="ai-attention-item"][data-code="overflow"]')
      expect(await item.count() === 1, 'no "words don\'t fit" item')
      expect(/Slide 2: words don't fit their box/.test(await item.innerText()), `item text: ${await item.innerText()}`)
      expect(/Checked the changed slides: 1 to look at/.test(await chat(p).getByTestId('assist-steps').last().innerText()), 'the steps do not say the slides were checked')
      // Show: goes to slide 2
      await item.getByRole('button', { name: 'Show' }).click()
      await p.waitForFunction(() => document.querySelector('[data-testid="thumb-1"]')?.getAttribute('aria-current') === 'true', null, { timeout: 5000 })
      await item.getByTestId('ai-attention-fix').click()
      await saved(p)
      const fixed = await titleNow()
      expect(fixed.fontSize < 64 && fixed.fontSize >= 22, `font size after the fix: ${fixed.fontSize}`)
      expect(fixed.height === 110 && fixed.x === 120 && fixed.y === 120, 'the fix moved or resized the box')
      await p.waitForFunction(() => document.querySelector('[data-testid="ai-attention-clear"]') || document.querySelector('[data-testid="ai-attention-item"][data-open="no"]'), null, { timeout: 5000 })
      // one step: the toolbar Undo takes the fix back, and the item is open again
      await p.getByTestId('tb-undo').click()
      await saved(p)
      expect((await titleNow()).fontSize === 64, 'Undo did not take the fix back')
      await p.waitForFunction(() => document.querySelector('[data-testid="ai-attention-item"][data-code="overflow"]')?.getAttribute('data-open') === 'yes', null, { timeout: 5000 })
    })

    await s.check('after a reload the list is still under the answer and true to the deck (still open, the fix still works)', p, async () => {
      await p.reload()
      await p.getByRole('button', { name: 'Edit with AI' }).click()
      const item = chat(p).locator('[data-testid="ai-attention-item"][data-code="overflow"]').last()
      await item.waitFor({ timeout: 15000 })
      expect(await item.getAttribute('data-open') === 'yes', 'the item is not open after the reload')
      await item.getByTestId('ai-attention-fix').click()
      await saved(p)
      expect((await titleNow()).fontSize < 64, 'the fix did not work after the reload')
    })

    await s.check('an edit that brings in no problem: no list, and the steps say the changed slides were checked', p, async () => {
      const lists = await chat(p).getByTestId('ai-attention').count()
      await send(p, 'Change the title of slide 1 to exactly "Hello team"')
      await saved(p)
      const t1 = (await api.get(A, `/presentations/${id}`)).data.document.slides[0].elements.find((e) => e.role === 'title')
      expect(t1.paragraphs.map((x) => x.runs.map((r) => r.text).join('')).join(' ').includes('Hello team'), 'the title did not change')
      expect(await chat(p).getByTestId('ai-attention').count() === lists, 'a list was shown for an edit without problems')
      expect(/^.*Checked the changed slides$/.test((await chat(p).getByTestId('assist-steps').last().innerText()).trim()), 'the steps do not say the slides were checked')
    })
  } finally { await b.close() }
  return s.done()
}
