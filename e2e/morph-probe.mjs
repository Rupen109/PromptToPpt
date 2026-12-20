/**
 * Measures every move of every Morph template on the live preview page (website on :3100): two different words visible together, a transform scaled unevenly, an arriving object half outside the slide.
 * Writes one JSON report to $OUT. Matched words crossing paths in flight are normal and are not flagged. See docs/OBJECT_ANIMATIONS.md "All 28 templates measured".
 */
import { launch } from './lib.mjs'
import { writeFileSync } from 'node:fs'
const BASE = process.env.BASE || 'http://localhost:3100'
const FAM = (process.env.FAM || 'business-strategy,pitch-investor,marketing-campaigns,product-launch,technology,education').split(',')
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null
const OUT = process.env.OUT

// runs inside the page: samples the Morph layer every frame for `ms` and returns the samples
const SAMPLER = (ms) => new Promise((resolve) => {
  const stage = document.querySelector('[data-probe-stage]')
  const sr = stage.getBoundingClientRect()
  const eff = (el) => { let o = 1; for (let n = el; n && n !== stage; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o }
  const samples = []
  const t0 = performance.now()
  const tick = () => {
    const t = performance.now() - t0
    const layer = stage.querySelector('[data-morph-side]')
    if (layer) {
      const texts = [], scales = [], outs = []
      for (const el of stage.querySelectorAll('[data-morph-side] [data-pt-el]')) {
        if (el.querySelector('[data-pt-el]')) continue
        const side = el.closest('[data-morph-side]').dataset.morphSide
        const o = eff(el)
        const m = new DOMMatrix(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform)
        const sx = Math.hypot(m.a, m.b), sy = Math.hypot(m.c, m.d)
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim()
        const r = el.getBoundingClientRect()
        const isTxt = txt.length > 0 && !el.querySelector('img,svg')
        if (isTxt) {
          const range = document.createRange(); range.selectNodeContents(el)
          const rects = [...range.getClientRects()].filter((q) => q.width > 2 && q.height > 2).map((q) => [q.left - sr.left, q.top - sr.top, q.width, q.height])
          texts.push({ id: el.dataset.ptEl, side, txt: txt.slice(0, 24), o, rects })
          const vis = Math.max(0, Math.min(r.right, sr.right) - Math.max(r.left, sr.left)) * Math.max(0, Math.min(r.bottom, sr.bottom) - Math.max(r.top, sr.top))
          if (o > 0.35 && r.width * r.height > 0 && vis / (r.width * r.height) < 0.7) outs.push({ id: el.dataset.ptEl, side, kind: 'text', txt: txt.slice(0, 24), vis: +(vis / (r.width * r.height)).toFixed(2) })
        } else if (o > 0.35 && r.width * r.height > 0) {
          const vis = Math.max(0, Math.min(r.right, sr.right) - Math.max(r.left, sr.left)) * Math.max(0, Math.min(r.bottom, sr.bottom) - Math.max(r.top, sr.top))
          if (vis / (r.width * r.height) < 0.5 && r.width * r.height > 200) outs.push({ id: el.dataset.ptEl, side, kind: 'object', vis: +(vis / (r.width * r.height)).toFixed(2), w: Math.round(r.width), h: Math.round(r.height) })
        }
        if (o > 0.2 && sy > 0 && Math.abs(sx / sy - 1) > 0.08 && r.width * r.height > 400) scales.push({ id: el.dataset.ptEl, side, sx: +sx.toFixed(2), sy: +sy.toFixed(2), o: +o.toFixed(2) })
      }
      samples.push({ t: Math.round(t), texts, scales, outs })
    }
    if (t < ms) requestAnimationFrame(tick); else resolve(samples)
  }
  requestAnimationFrame(tick)
})

const inter = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]))
const analyse = (samples) => {
  const res = { overlap: null, stretch: null, edge: null }
  for (const s of samples) {
    const to = new Map(s.texts.filter((x) => x.side === 'to').map((x) => [x.id, x]))
    // a "twin" is the old copy of an element whose new copy says the same: the new one covers it, nothing is garbled
    const from = s.texts.filter((x) => x.side === 'from' && !(to.get(x.id) && to.get(x.id).txt === x.txt))
    const tov = s.texts.filter((x) => x.side === 'to')
    for (const a of from) for (const b of tov) {
      if (a.o < 0.35 || b.o < 0.35 || !a.rects.length || !b.rects.length || a.txt === b.txt) continue
      let worst = 0
      for (const ra of a.rects) for (const rb of b.rects) { const ov = inter(ra, rb) / Math.min(ra[2] * ra[3], rb[2] * rb[3]); if (ov > worst) worst = ov }
      const score = worst * Math.min(a.o, b.o)
      if (worst > 0.3 && (!res.overlap || score > res.overlap.score)) res.overlap = { t: s.t, score: +score.toFixed(2), a: `${a.txt}@${a.o.toFixed(2)}`, b: `${b.txt}@${b.o.toFixed(2)}`, ov: +worst.toFixed(2) }
    }
    for (const q of s.scales) if (!res.stretch || Math.abs(q.sx / q.sy - 1) > Math.abs(res.stretch.sx / res.stretch.sy - 1)) res.stretch = { t: s.t, ...q }
    for (const q of s.outs) if (q.vis > 0.02 && (!res.edge || q.vis < res.edge.vis)) res.edge = { t: s.t, ...q }
  }
  return res
}

const b = await launch()
const report = {}
for (const fam of FAM) {
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 } })
  await p.goto(`${BASE}/morph-animation-templates/${fam}`, { waitUntil: 'networkidle', timeout: 180000 })
  const ids = await p.$$eval('article[id]', (as) => as.map((a) => a.id))
  for (const id of ids) {
    if (ONLY && !ONLY.includes(id)) continue
    try {
      const art = p.locator('#' + id); await art.scrollIntoViewIfNeeded()
      await art.getByRole('button', { name: /Pause the/ }).click({ timeout: 90000 }); await art.getByRole('button', { name: /Play the/ }).waitFor({ timeout: 10000 })
      await p.waitForTimeout(2500)
      const status = () => art.locator('p[aria-live]').innerText()
      const stage = art.locator('[role=group]'), next = art.getByRole('button', { name: 'Next scene' })
      await stage.evaluate((n) => n.setAttribute('data-probe-stage', '1'))
      for (let i = 0; i < 20 && !/· 1 \//.test(await status()); i++) { await next.click(); await p.waitForTimeout(2600) }
      const total = Number((await status()).match(/\/ (\d+)/)[1])
      report[id] = {}
      for (let k = 1; k <= total; k++) {
        const run = p.evaluate(SAMPLER, 1800)
        await next.click()
        const samples = await run
        report[id][`${k}->${k % total + 1}`] = analyse(samples)
        await p.waitForTimeout(1200)
      }
      await stage.evaluate((n) => n.removeAttribute('data-probe-stage'))
      console.log('done', fam, id, total)
    } catch (e) { console.log('FAIL', fam, id, e.message.split('\n')[0]) }
  }
  await p.close()
}
writeFileSync(OUT, JSON.stringify(report, null, 1))
await b.close()
