import { join } from 'node:path'
import { EDITOR, RESULTS, expect, launch, startBuild, suite } from '../lib.mjs'
import { api, newDeck, person } from '../kits-lib.mjs'

/**
 * "Add charts" must never be ignored (owner bug report 2026-12-19, docs/CHARTS_NEED_REAL_FIGURES.md). With the REAL model, in real browsers:
 *  - create screen: a request that asks for charts gets real figures from Wikipedia (free, every plan), shown before the build with where they came from; the deck has them
 *    on slides with their source and says where;
 *  - figures nobody published: Gold/Premium see a web search at its price (runs only on their click); Pro/Starter are told how to add them; the deck says which chart is left out;
 *  - Edit with AI: "add a chart of …" looks on Wikipedia when the deck and sources have nothing; Gold is ASKED before the paid web search; Pro is told plainly; nothing invented.
 */
const ZOMATO = 'Create a concise presentation on Zomato’s (Eternal Ltd.) latest financial year revenue, profit and loss breakdown, and Blinkit growth with clear charts'
const NOBODY = 'A short presentation on Aroma Coffee Roasters (a small family coffee roastery in Pune) with charts of its monthly coffee sales in 2025'
/** the slide kinds this editor draws (an answer adding a kind the page cannot draw is refused, as for a page left open across an update) */
const DRAWS = ['title', 'title-body', 'split-image-text', 'chart', 'table', 'metrics', 'big-number', 'data', 'thank-you']
// ONLY=F5,F6,F7 runs just those checks (the web search on the free keys needs a quiet minute; the deck builds before it keep every key busy)
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null
const balance = async (A) => { const e = (await api.get(A, '/me/entitlements')).data; return (e.credits?.balance ?? 0) + (e.credits?.extra ?? 0) }
const toChoices = async (p, prompt) => {
  await p.goto(EDITOR + '/', { waitUntil: 'networkidle' })
  await p.getByLabel('Presentation prompt').fill(prompt)
  await p.getByRole('button', { name: 'Create Presentation' }).click(); await p.waitForURL(/\/create/, { timeout: 15000 })
}
const panelDone = (p) => p.waitForFunction(() => { const x = document.querySelector('[data-testid="figures-panel"]'); return !!x && !/Finding real figures/.test(x.textContent ?? '') }, null, { timeout: 120000 })
const docOf = async (A, id) => (await api.get(A, `/presentations/${id}`)).data.document
const ask = async (A, id, instruction, extra = {}) => {
  const d = await docOf(A, id)
  const r = await api.post(A, `/presentations/${id}/ai-assist`, { instruction, sourceIds: [], requestId: `q164${Date.now()}${Math.random().toString(36).slice(2, 7)}`, activeSlideId: d.slides.at(-1).id, scope: 'deck', canDraw: DRAWS, ...extra })
  expect(r.status === 200, `assist ${r.status} ${JSON.stringify(r.body?.error)}`)
  return r.data
}
const said = (r) => [r.reply, ...(r.notes ?? []), ...(r.applied ?? [])].join(' | ')
const figuresOn = (d) => d.slides.map((s, i) => ({ n: i + 1, layout: s.content?.layout, text: JSON.stringify(s.content ?? s.elements) })).filter((x) => ['chart', 'metrics', 'big-number', 'data'].includes(x.layout) || /"type":"chart"/.test(x.text))

export default async function () {
  const s0 = suite('164-charts-need-real-figures')
  const s = { ...s0, check: (title, page, fn) => (!ONLY || ONLY.has(title.split(' ')[0]) ? s0.check(title, page, fn) : Promise.resolve()), done: () => s0.done() }
  const b = await launch()
  const errors = []
  try {
    const S = await person(b, 'q164s'), P = await person(b, 'q164p', 'pro'), G = await person(b, 'q164g', 'gold')
    for (const A of [S, P, G]) { A.p.on('pageerror', (e) => errors.push(`${A.email}: ${e.message}`)); await api.get(A, '/me/entitlements') }

    let zomatoDeck = null
    await s.check('F1 Gold, the owner\'s exact Zomato prompt: the create screen shows the figures found on Wikipedia and where; the deck has them on slides with the source; the deck says where', G.p, async () => {
      await toChoices(G.p, ZOMATO)
      await panelDone(G.p)
      const found = await G.p.getByTestId('figures-found').innerText()
      await G.p.screenshot({ path: join(RESULTS, '164-gold-figures-panel.png'), fullPage: true })
      expect(/20,243/.test(found) && /527/.test(found) && /5,206/.test(found), `found: ${found}`)
      expect(/Eternal/.test(found) && /Blinkit/.test(found), `sources named: ${found}`)
      await startBuild(G.p)
      await G.p.waitForURL(/\/edit\//, { timeout: 720000 })
      zomatoDeck = G.p.url().match(/\/edit\/([^/?#]+)/)[1]
      await G.p.getByText(/are on slide \d+, with their source/).first().waitFor({ timeout: 60000 })
      const d = await docOf(G, zomatoDeck)
      const figs = figuresOn(d)
      await G.p.screenshot({ path: join(RESULTS, '164-gold-deck.png') })
      expect(figs.length >= 2, `figure slides: ${JSON.stringify(figs.map((f) => f.layout))}`)
      const all = figs.map((f) => f.text).join(' ')
      expect(/697/.test(all) && /527/.test(all), 'the profit figures are not on a slide')
      expect(/5,?206/.test(all), 'Blinkit\'s revenue is not on a slide')
      expect(/Wikipedia/.test(all), 'no source said on the figure slides')
    })

    await s.check('F2 Starter: the free lookup works on Starter too (no web search offered)', null, async () => {
      const an = await api.post(S, '/generation/analyze', { prompt: ZOMATO })
      expect(an.status === 200 && an.data.analysis.figures?.charts, `analysis: ${an.status} ${JSON.stringify(an.data?.analysis?.figures)}`)
      const f = await api.post(S, '/generation/figures', { prompt: ZOMATO, analysis: an.data.analysis })
      expect(f.status === 200 && f.data.found.length >= 2, `figures: ${f.status} ${JSON.stringify(f.data ?? f.body)}`.slice(0, 600))
      expect(f.data.web === null, 'Starter was offered the web search')
    })

    await s.check('F3 Pro, figures nobody published: the panel says what was not found and how to add it, no web search; the deck says the chart is left out', P.p, async () => {
      await toChoices(P.p, NOBODY)
      await panelDone(P.p)
      const panel = await P.p.getByTestId('figures-panel').innerText()
      await P.p.screenshot({ path: join(RESULTS, '164-pro-not-found.png'), fullPage: true })
      expect(/Not found:/.test(panel) && /Attach a file or paste the figures/.test(panel), `panel: ${panel}`)
      expect(!(await P.p.getByTestId('figures-web').count()), 'Pro was offered the web search')
      await startBuild(P.p)
      await P.p.waitForURL(/\/edit\//, { timeout: 720000 })
      await P.p.getByText(/No chart for .*no published figures were found/).first().waitFor({ timeout: 60000 })
      const d = await docOf(P, P.p.url().match(/\/edit\/([^/?#]+)/)[1])
      const all = figuresOn(d).map((f) => f.text).join(' ')
      expect(!/\d{3,}/.test(all.replace(/"(id|x|y|w|h|width|height|size|fontSize)":\d+/g, '')), `figures appeared from nowhere: ${all.slice(0, 300)}`)
    })

    await s.check('F4 Gold, figures nobody published: the web search is offered at its price and runs ONLY on the click (charged once); nothing invented', G.p, async () => {
      await toChoices(G.p, NOBODY)
      await panelDone(G.p)
      const btn = G.p.getByTestId('figures-web')
      await btn.waitFor({ timeout: 5000 })
      const label = await btn.innerText()
      expect(/Search the web for the rest \(60 credits\)/.test(label), `button: ${label}`)
      const before = await balance(G)
      await G.p.waitForTimeout(1500)
      expect((await balance(G)) === before, 'charged before the click')
      // (the free test keys rest a minute when busy: a "could not finish" is retried once after that; it charges nothing)
      for (let k = 0; k < 2; k++) {
        await G.p.getByTestId('figures-web').click()
        await G.p.waitForFunction(() => !/Searching the web/.test(document.querySelector('[data-testid="figures-panel"]')?.textContent ?? ''), null, { timeout: 150000 })
        if (!(await G.p.getByRole('alert').filter({ hasText: /busy|could not finish|try again/i }).count())) break
        expect((await balance(G)) === before, 'charged for a web search that could not finish')
        await G.p.waitForTimeout(65000)
      }
      await G.p.screenshot({ path: join(RESULTS, '164-gold-after-web.png'), fullPage: true })
      const after = await balance(G)
      expect(before - after === 60, `the web search took ${before - after} credits`)
    })

    await s.check('F5 Edit with AI (Gold): "add a chart of …" with nothing in the deck: the figures come from Wikipedia, free, said in the reply', null, async () => {
      const id = zomatoDeck ?? await newDeck(G)
      const before = await balance(G)
      const r = await ask(G, id, 'Add a bar chart comparing Eternal Limited\'s revenue, operating income and net income for 2025')
      const t = said(r)
      expect(/Wikipedia/.test(t), `reply: ${t.slice(0, 500)}`)
      const d = await docOf(G, id)
      const added = (r.additions ?? []).map((a) => JSON.stringify(a.content)).join(' ')
      expect(/20243|20,243/.test(added) && /527/.test(added), `chart figures: ${added.slice(0, 400)}`)
      expect(before - (await balance(G)) < 60, 'the free lookup was charged like a web search')
      expect(d.slides.length > 0)
    })

    let gAsk = null, gDeck = null
    await s.check('F6 Edit with AI (Gold), figures nobody published: ASKED before the paid web search, at its price; nothing searched or charged yet', null, async () => {
      gDeck = await newDeck(G)
      const before = await balance(G)
      const r = await ask(G, gDeck, 'Add a chart of Aroma Coffee Roasters\' monthly coffee sales in 2025')
      expect(r.ask && /Wikipedia/.test(r.reply) && /60 credits/.test(r.reply), `reply: ${said(r).slice(0, 500)}`)
      const yes = (r.options ?? []).find((o) => /Search the web/.test(o.label))
      expect(yes?.confirm?.kind === 'proceed', `options: ${JSON.stringify(r.options).slice(0, 400)}`)
      expect((r.options ?? []).some((o) => /No, leave it/.test(o.label)), 'no way to say no')
      expect(before - (await balance(G)) < 60, 'charged for a search that did not run')
      gAsk = yes
    })

    await s.check('F7 Edit with AI (Gold) says yes: the web search runs once, its price is said, and no figure is made up', null, async () => {
      expect(!!gAsk, 'F6 gave no button')
      const before = await balance(G)
      let r = await ask(G, gDeck, gAsk.reply, { confirm: gAsk.confirm })
      if (/could not finish/.test(said(r))) { expect((await balance(G)) === before, 'charged for a web search that could not finish'); await new Promise((x) => setTimeout(x, 65000)); r = await ask(G, gDeck, gAsk.reply, { confirm: gAsk.confirm }) }
      const t = said(r)
      const spent = before - (await balance(G))
      expect(spent >= 60, `the web search took ${spent} credits`)
      expect((r.additions ?? []).length === 0 ? /web search found no published figures|could not finish/.test(t) : /web search you asked for \(60 credits\)/.test(t), `reply: ${t.slice(0, 500)}`)
    })

    await s.check('F8 Edit with AI (Pro), figures nobody published: told plainly (Wikipedia looked at, never made up); no web search offered', null, async () => {
      const id = await newDeck(P)
      const r = await ask(P, id, 'Add a chart of Aroma Coffee Roasters\' monthly coffee sales in 2025')
      const t = said(r)
      expect(!r.ask && /never make up figures/.test(t) && /Wikipedia/.test(t), `reply: ${t.slice(0, 500)}`)
      expect(!(r.additions ?? []).length, 'a chart was added')
    })

    await s.check('F9 no page errors anywhere', null, async () => { expect(!errors.length, errors.join(' | ').slice(0, 600)) })
  } finally {
    await b.close()
  }
  return s.done()
}
