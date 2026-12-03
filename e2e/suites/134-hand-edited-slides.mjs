import { API, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, newDeck, openDeck, person } from '../kits-lib.mjs'

/**
 * Hand-arranged and imported slides with Edit with AI (docs/EDIT_WITH_AI_AUDIT.md, pass B), in a real browser with real AI calls:
 *  - an imported slide (text boxes, no layout content) asked for more professional words: they change (offered first if the request was read as a layout change),
 *    every box keeps its place and size, it is said;
 *  - a slide arranged by hand asked for a new layout: asked first (nothing changed), "Yes" re-lays it out, and Undo under the answer puts the hand placement back exactly.
 */
const box = (p) => p.getByLabel('Message to the AI assistant')
const chat = (p) => p.locator('[aria-label="Conversation"]')
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const idle = (p, ms = 150000) => p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: ms })
const send = async (p, text) => { await idle(p, 20000); await box(p).fill(text); await box(p).press('Enter'); await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 }); await idle(p) }
const words = (s) => s.elements.filter((e) => e.type === 'text').map((e) => e.paragraphs.map((x) => x.runs.map((r) => r.text).join('')).join('\n'))
const places = (s) => s.elements.map((e) => [e.id, e.x, e.y, e.width, e.height])

export default async function () {
  const s = suite('134-hand-edited-slides')
  const b = await launch()
  try {
    const A = await person(b, 'handedit', 'pro')
    const p = A.p
    const id = await newDeck(A, 'Hand deck')
    const g = (await api.get(A, `/presentations/${id}`)).data
    const first = g.document.slides[0]
    const title = first.elements.find((e) => e.type === 'text' && e.role === 'title')
    const text = (eid, role, lines, y, size) => ({ ...title, id: eid, role, y, height: role === 'title' ? 140 : 420, fontSize: size, weight: role === 'title' ? 700 : 400, paragraphs: lines.map((t) => ({ runs: [{ text: t }] })) })
    const lines = ['we sell to small shops', 'our app is cheap and easy', 'we grew a lot last year']
    // slide 2: as an imported PowerPoint slide arrives (boxes only, no layout content); slide 3: a composed slide whose boxes the person moved by hand
    const imported = { ...first, id: 'imp2', layoutId: 'blank', manual: true, content: undefined, elements: [text('imp2t', 'title', ['what we do'], 120, 64), text('imp2b', 'body', lines, 320, 32)] }
    const hand = { ...first, id: 'hand3', layoutId: 'title-body', manual: true, content: { layout: 'title-body', title: 'Our three priorities', bullets: ['Win the first 100 customers', 'Ship the mobile app', 'Hire a support lead'], speakerNotes: '', sources: [] }, elements: [text('hand3t', 'title', ['Our three priorities'], 160, 60), text('hand3b', 'body', ['Win the first 100 customers', 'Ship the mobile app', 'Hire a support lead'], 360, 30)] }
    delete imported.content
    const doc = { ...g.document, slides: [first, imported, hand] }
    expect((await A.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document: doc } })).ok(), 'setup')
    await openDeck(p, id)
    await p.getByRole('button', { name: 'Edit with AI' }).click()
    await box(p).waitFor({ timeout: 15000 })

    await s.check('an imported slide asked for more professional words: its words change where they are (every box keeps its place and size), saved, and said', p, async () => {
      // ("make slide 2 more professional" alone can mean words OR looks: that single-slide polish is pass F; read as a layout change, the words are offered, below)
      await send(p, 'Rewrite the words of slide 2 so they sound more professional')
      const offer = chat(p).getByRole('button', { name: 'Yes, change the words' })
      if (await offer.count()) {
        expect(JSON.stringify((await api.get(A, `/presentations/${id}`)).data.document.slides[1]) === JSON.stringify(imported), 'it changed the slide before the person agreed')
        await offer.last().click()
        await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 }).catch(() => {})
        await idle(p)
      }
      await saved(p)
      const now = (await api.get(A, `/presentations/${id}`)).data.document.slides[1]
      expect(JSON.stringify(places(now)) === JSON.stringify(places(imported)), 'a box moved or changed size')
      expect(now.manual === true && now.layoutId === 'blank', 'the slide was re-laid out')
      expect(JSON.stringify(words(now)) !== JSON.stringify(words(imported)), 'the words did not change')
      const said = await chat(p).textContent()
      expect(/where they are/.test(said ?? ''), 'the answer does not say the words were changed in place')
      expect(!/edited by hand, so I left its words alone/.test(said ?? ''), 'it still refused the slide')
    })

    await s.check('a slide arranged by hand asked for a new layout: asked first (nothing changed), "Yes" re-lays it out, Undo puts the hand placement back exactly', p, async () => {
      await send(p, 'Change slide 3 to a timeline layout')
      await chat(p).getByText(/arranged by hand\. A new layout re-places everything/).waitFor({ timeout: 10000 })
      const still = (await api.get(A, `/presentations/${id}`)).data.document.slides[2]
      expect(JSON.stringify(places(still)) === JSON.stringify(places(hand)), 'it changed the slide before the person agreed')
      await chat(p).getByRole('button', { name: 'Yes, new layout' }).click()
      await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 }).catch(() => {})
      await idle(p)
      await saved(p)
      const after = (await api.get(A, `/presentations/${id}`)).data.document.slides[2]
      expect(after.layoutId !== 'title-body' && !after.manual, `the slide was not re-laid out (${after.layoutId})`)
      await chat(p).getByRole('button', { name: 'Undo' }).last().click()
      await p.waitForFunction(() => (document.querySelector('[aria-label="Conversation"]')?.textContent ?? '').includes('Undone'), null, { timeout: 10000 })
      await saved(p)
      const back = (await api.get(A, `/presentations/${id}`)).data.document.slides[2]
      expect(JSON.stringify(places(back)) === JSON.stringify(places(hand)) && back.layoutId === 'title-body' && back.manual === true, 'Undo did not put the hand placement back exactly')
      expect(JSON.stringify(words(back)) === JSON.stringify(words(hand)), 'Undo did not put the words back')
    })
  } finally {
    await b.close()
  }
  return s.done()
}
