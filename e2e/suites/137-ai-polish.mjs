import { API, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * Polish one slide (docs/EDIT_WITH_AI_AUDIT.md, pass F), in a real browser with a real AI call (the understanding step only: the polish itself is code):
 *  - a hand-arranged, slightly messy slide ("make slide 2 more professional"): its boxes are lined up on one left edge, the title stands out, every word is kept
 *    exactly, the answer says what was done and offers the words as the next step ("Do the next step"); one Undo puts the slide back exactly;
 *  - a slide its design laid out ("tidy slide 1"): nothing is moved, and the answer says it already follows its design.
 */
const box = (p) => p.getByLabel('Message to the AI assistant')
const chat = (p) => p.locator('[aria-label="Conversation"]')
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const idle = (p, ms = 150000) => p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: ms })
const send = async (p, text) => { await idle(p, 20000); await box(p).fill(text); await box(p).press('Enter'); await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 }); await idle(p) }
const words = (s) => s.elements.filter((e) => e.type === 'text').map((e) => [e.id, e.paragraphs.map((x) => x.runs.map((r) => r.text).join('')).join('\n')])

export default async function () {
  const s = suite('137-ai-polish')
  const b = await launch()
  try {
    const A = await person(b, 'polish', 'pro')
    const p = A.p
    const id = await newDeck(A, 'Polish deck')
    const g = (await api.get(A, `/presentations/${id}`)).data
    const first = g.document.slides[0]
    const title = first.elements.find((e) => e.type === 'text' && e.role === 'title')
    // slide 2: arranged by hand, left edges a few pixels apart, a title no bigger than its points, uneven gaps
    const t = (eid, role, text, x, y, size) => ({ ...title, id: eid, role, x, y, width: 1000, height: 90, fontSize: size, weight: role === 'title' ? 700 : 400, paragraphs: [{ runs: [{ text }] }] })
    const hand = { ...first, id: 'hand2', layoutId: 'blank', manual: true, elements: [t('p2t', 'title', 'Spring plan', 104, 80, 34), t('p2a', 'body', 'Open two stores in the north', 118, 260, 30), t('p2b', 'body', 'Hire a regional lead', 96, 380, 32), t('p2c', 'body', 'Launch the loyalty card', 110, 610, 32)] }
    delete hand.content
    expect((await A.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document: { ...g.document, slides: [first, hand] } } })).ok(), 'setup')
    await openDeck(p, id)
    await p.getByRole('button', { name: 'Edit with AI' }).click()
    await box(p).waitFor({ timeout: 15000 })
    const slide = async (i) => (await api.get(A, `/presentations/${id}`)).data.document.slides[i]

    await s.check('"make slide 2 more professional" on a messy hand-arranged slide: lined up, the title stands out, every word kept, the words offered next, one Undo puts it back', p, async () => {
      const before = await slide(1)
      await send(p, 'make slide 2 more professional')
      await saved(p)
      const after = await slide(1)
      expect(JSON.stringify(words(after)) === JSON.stringify(words(before)), `the words changed: ${JSON.stringify(words(after)).slice(0, 300)}`)
      const xs = new Set(after.elements.map((e) => e.x))
      expect(xs.size === 1, `the left edges are not lined up: ${[...xs].join(', ')}; the answer: ${(await chat(p).innerText()).slice(-500)}`)
      const ttl = after.elements.find((e) => e.id === 'p2t'), body = after.elements.find((e) => e.id === 'p2b')
      expect(ttl.fontSize > body.fontSize * 1.2, `the title does not stand out: ${ttl.fontSize} vs ${body.fontSize}`)
      const answer = await chat(p).innerText()
      expect(/lined up/.test(answer) && /Every word is kept/.test(answer), `the answer does not say what was done: ${answer.slice(0, 400)}`)
      expect(await chat(p).getByTestId('ai-continue').last().isVisible(), 'the words are not offered as the next step')
      await p.getByTestId('tb-undo').click()
      await saved(p)
      const back = await slide(1)
      expect(JSON.stringify(back.elements.map((e) => [e.x, e.y, e.fontSize])) === JSON.stringify(before.elements.map((e) => [e.x, e.y, e.fontSize])), 'one Undo did not put the slide back exactly')
    })

    await s.check('"tidy slide 1" on a slide its design laid out: nothing moved, and the answer says it already follows its design', p, async () => {
      const before = await slide(0)
      await send(p, 'tidy slide 1')
      await saved(p, 10000).catch(() => {})
      const after = await slide(0)
      expect(JSON.stringify(after.elements.map((e) => [e.id, e.x, e.y, e.fontSize])) === JSON.stringify(before.elements.map((e) => [e.id, e.x, e.y, e.fontSize])), 'a designed slide was moved')
      const text = await chat(p).innerText()
      expect(/already follows its design/.test(text), `no "already follows its design": ${text.slice(-400)}`)
    })
  } finally { await b.close() }
  return s.done()
}
