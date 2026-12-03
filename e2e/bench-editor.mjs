/**
 * Editor speed bench (docs/EDIT_WITH_AI_AUDIT.md, pass D): how long ONE change takes to show on a big deck, in the real editor.
 * A Premium account, a template deck grown to SLIDES slides (default 60), then 30 nudges of an object (each one change), 10 undos and 20 slide switches.
 * Prints median and p90 per action (each includes two animation frames: compare with "noop") and the long-task time during the nudges.
 *   E2E_WEB=http://localhost:3100 node e2e/bench-editor.mjs        SLIDES=12  PANEL=1 (with Edit with AI open)  TPL=<template id>
 * Pass D numbers (dev build, 60 slides): nudge 139 → 49 ms median, long tasks 4.1 s → 0.16 s.
 */
import { API, launch } from './lib.mjs'
import { api, person, openDeck } from './kits-lib.mjs'

const N = Number(process.env.SLIDES ?? 60)
const b = await launch()
try {
  const A = await person(b, 'bench', process.env.PLAN ?? 'premium')
  const id = (await api.post(A, '/presentations', { title: 'Bench deck', templateId: process.env.TPL ?? 'pitch-launchpad' })).data.id
  const got = (await api.get(A, `/presentations/${id}`)).data
  const doc = got.document
  const base = doc.slides
  const slides = []
  for (let i = 0; slides.length < N; i++) { const s = structuredClone(base[i % base.length]); s.id = `b${i}x${s.id}`.slice(0, 40); s.elements = (s.elements ?? []).map((e) => ({ ...e, id: `${e.id}`.slice(0, 30) + `k${i}` })); slides.push(s) }
  doc.slides = slides
  const put = await A.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: { Origin: process.env.E2E_WEB, 'Content-Type': 'application/json' }, data: { baseRevision: got.latestVersion ?? got.revision ?? got.version, document: doc } })
  if (!put.ok()) throw new Error(`put ${put.status()} ${(await put.text()).slice(0, 300)} keys=${Object.keys(got)}`)
  const p = A.p
  await openDeck(p, id)
  await p.waitForTimeout(3000)
  if (process.env.PANEL) { await p.getByRole('button', { name: 'Edit with AI' }).click(); await p.getByLabel('Message to the AI assistant').waitFor({ timeout: 15000 }); await p.waitForTimeout(1500) }
  await p.evaluate(() => {
    window.__t = async (fn) => { const t0 = performance.now(); fn(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return performance.now() - t0 }
    window.__lt = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt += e.duration }).observe({ type: 'longtask', buffered: false })
  })
  const stats = (a) => { const s = [...a].sort((x, y) => x - y); return { median: Math.round(s[Math.floor(s.length / 2)]), p90: Math.round(s[Math.floor(s.length * 0.9)]), n: s.length } }
  const noop = []; for (let i = 0; i < 10; i++) noop.push(await p.evaluate(() => window.__t(() => {})))
  // select the biggest element on the slide shown, then nudge it
  await p.locator('[data-testid="stage"] [data-testid^="el-"]').first().click({ force: true })
  await p.waitForTimeout(300)
  const nudge = []
  for (let i = 0; i < 30; i++) { nudge.push(await p.evaluate(() => window.__t(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', bubbles: true }))))); await p.waitForTimeout(1100) }
  const ltNudge = await p.evaluate(() => { const v = window.__lt; window.__lt = 0; return Math.round(v) })
  const undo = []
  for (let i = 0; i < 10; i++) { undo.push(await p.evaluate(() => window.__t(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', ctrlKey: true, metaKey: navigator.platform.includes('Mac'), bubbles: true }))))); await p.waitForTimeout(200) }
  const sw = []
  for (let i = 1; i <= 20; i++) sw.push(await p.evaluate((k) => window.__t(() => document.querySelector(`[data-testid="thumb-${k}"]`).click()), (i * 2) % N))
  console.log(JSON.stringify({ slides: N, noop: stats(noop), nudge: stats(nudge), longTaskMsDuring30Nudges: ltNudge, undo: stats(undo), switchSlide: stats(sw) }))
  await api.del(A, `/presentations/${id}`)
} finally { await b.close() }
