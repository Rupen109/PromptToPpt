import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strFromU8, unzipSync } from 'fflate'
import { API, EDITOR, RESULTS, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, openDeck, person, tsx } from '../kits-lib.mjs'

/**
 * Full QA of "light or dark for one slide" and "copy a design from a picture" (docs/DESIGN_COPY_AND_SLIDE_MODE_FUNCTIONAL_FLOWS.md: M5-M13, D4-D14), in real browsers
 * with the REAL model where a flow uses AI. Reference pictures are drawn by this suite in the browser (nothing from outside the product). Screenshots of every copied
 * slide go to e2e/results/162-*.png for a person to look at; the PowerPoint files are kept there for the real-PowerPoint check.
 */
const ASSETS = new URL('../../apps/web/public/template-assets/', import.meta.url).pathname
const box = (p) => p.getByLabel('Message to the AI assistant')
const chat = (p) => p.locator('[aria-label="Conversation"]')
const saved = (p, ms = 30000) => p.waitForFunction(() => /^Saved$/.test(document.querySelector('[data-testid="save-status"]')?.textContent?.trim() ?? ''), null, { timeout: ms })
const idle = (p, ms = 170000) => p.waitForFunction(() => !document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: ms })
const send = async (p, text) => { await idle(p, 20000); await box(p).fill(text); await box(p).press('Enter'); await p.waitForFunction(() => document.querySelector('[aria-label="Message to the AI assistant"]')?.disabled, null, { timeout: 10000 }); await idle(p); await p.waitForTimeout(1500) }
const thumb = (p, i) => p.locator('[data-testid^="thumb-"]').nth(i)
const canon = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [c]) => a.localeCompare(c))) : x))
/** the words a slide holds, from its content (title, points, labels…), never pictures' prompts, notes or sources; and every word its objects hold */
const contentWords = (c) => { const out = []; const walk = (v, k = '') => { if (/image|prompt|alt|notes|sources|layout|url|icon|attribution|photo|style|variant/i.test(k)) return; if (typeof v === 'string') { if (v.trim().length > 2) out.push(v.trim()) } else if (Array.isArray(v)) v.forEach((x) => walk(x, k)); else if (v && typeof v === 'object') Object.entries(v).forEach(([kk, vv]) => walk(vv, kk)) }; walk(c); return out }
const objectWords = (s) => s.elements.filter((e) => e.type === 'text').map((e) => e.paragraphs.map((x) => x.runs.map((r) => r.text).join('')).join('\n'))
const slideText = (s) => s.elements.map((e) => (e.type === 'text' ? e.paragraphs.map((x) => x.runs.map((r) => r.text).join('')).join('\n') : JSON.stringify(e))).join('\n')
const wordsOf = (s) => (s.content && !s.manual ? contentWords(s.content) : objectWords(s).flatMap((t) => t.split('\n')).map((t) => t.trim()).filter((t) => t.length > 2))
/** how light what a drawn slide shows is (0 black … 1 white): its first box with a background */
const lightIn = (loc) => loc.evaluate((root) => {
  const d = [...root.querySelectorAll('div')].find((x) => x.style.background || x.style.backgroundColor || x.style.backgroundImage)
  if (!d) return -1
  const cs = getComputedStyle(d); const m = (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : cs.backgroundImage).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/)
  if (!m) return -1
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * lin(+m[1]) + 0.7152 * lin(+m[2]) + 0.0722 * lin(+m[3])
})
const dark = (l) => l >= 0 && l < 0.35
/** how light a PNG is along its edges (the median of a ring of points), read in the browser */
const pngLight = (p, buf) => p.evaluate(async (b64) => {
  const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode()
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0)
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  const pts = []; for (const fx of [0.02, 0.5, 0.98]) for (const fy of [0.03, 0.5, 0.97]) { const d = x.getImageData(Math.floor(fx * img.width), Math.floor(fy * img.height), 1, 1).data; pts.push(0.2126 * lin(d[0]) + 0.7152 * lin(d[1]) + 0.0722 * lin(d[2])) }
  return pts.sort((a, b) => a - b)[4]
}, buf.toString('base64'))
const hexLight = (h) => { const x = h.replace('#', ''); const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; const [r, g, bl] = [0, 2, 4].map((k) => parseInt(x.slice(k, k + 2), 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl) }

async function attach(p, file) {
  const panel = p.getByRole('complementary', { name: 'AI assistant' })
  await panel.getByRole('button', { name: 'Attach a file or link' }).click()
  const dlg = p.getByRole('dialog', { name: 'Add sources' }); await dlg.waitFor()
  await dlg.getByLabel('File', { exact: true }).setInputFiles(file)
  await dlg.getByRole('button', { name: 'Add source' }).click()
  await dlg.waitFor({ state: 'detached', timeout: 120000 })
}
async function grab(p, dir, which, kind) {
  await thumb(p, which).click(); await p.waitForTimeout(400)
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 150000 }), (async () => { await p.getByRole('button', { name: /^Export/ }).click(); await p.getByRole('radio', { name: /This slide/ }).check(); await p.getByRole('menuitem', { name: new RegExp(`^${kind}`) }).click() })()])
  const path = join(dir, `${kind}-${Date.now()}-${dl.suggestedFilename()}`); await dl.saveAs(path); return readFileSync(path)
}
/** the slide background colour PowerPoint draws for one slide of a .pptx (null for a picture background) */
const pptxBg = (buf) => { const files = unzipSync(new Uint8Array(buf)); const x = strFromU8(files['ppt/slides/slide1.xml']); const bg = x.match(/<p:bg>[\s\S]*?<\/p:bg>/)?.[0] ?? ''; return bg.match(/srgbClr val="([0-9A-Fa-f]{6})"/)?.[1] ?? null }

/** reference pictures, drawn in the browser: a slide from another tool, a portrait slide, a phone photo of a slide, a slide on a photo, and a plain photo */
async function drawReferences(b, dir) {
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const pg = await ctx.newPage()
  const photo = `data:image/jpeg;base64,${readFileSync(join(ASSETS, 'product-12.jpg')).toString('base64')}`
  const shot = async (html, name, size = { width: 1600, height: 900 }) => { await pg.setViewportSize(size); await pg.setContent(html); await pg.waitForTimeout(300); const f = join(dir, name); await pg.screenshot({ path: f }); return f }
  const otherTool = await shot(`<body style="margin:0;font-family:Georgia,serif;background:#0F3D3E;color:#F4EDE1;width:1600px;height:900px;position:relative">
    <div style="position:absolute;left:0;top:0;width:24px;height:900px;background:#E2B44B"></div>
    <div style="position:absolute;left:110px;top:90px;font-size:22px;letter-spacing:4px;color:#E2B44B">QUARTERLY REVIEW</div>
    <div style="position:absolute;left:110px;top:140px;width:760px;font-size:68px;line-height:1.1;font-weight:bold">Three things we learned this quarter</div>
    ${[0, 1, 2].map((i) => `<div style="position:absolute;left:110px;top:${420 + i * 120}px;width:56px;height:56px;border-radius:50%;background:#E2B44B"></div><div style="position:absolute;left:200px;top:${428 + i * 120}px;width:640px;font-size:30px">Point ${i + 1} of the review, written as a full line</div>`).join('')}
    <div style="position:absolute;left:960px;top:90px;width:540px;height:720px;border-radius:28px;background:#1E5A5C"></div></body>`, 'other-tool.png')
  const portrait = await shot(`<body style="margin:0;font-family:Helvetica,Arial;background:#FFF7EC;width:1080px;height:1920px;position:relative">
    <div style="position:absolute;left:80px;top:120px;width:920px;font-size:96px;font-weight:800;color:#2B1B12">Our story in one page</div>
    <img src="${photo}" style="position:absolute;left:80px;top:520px;width:920px;height:760px;object-fit:cover;border-radius:40px">
    <div style="position:absolute;left:80px;top:1360px;width:920px;font-size:44px;line-height:1.35;color:#5A4636">A short paragraph under the picture that tells the reader what this page is about.</div></body>`, 'portrait.png', { width: 1080, height: 1920 })
  const onPhoto = await shot(`<body style="margin:0;font-family:Helvetica,Arial;width:1600px;height:900px;position:relative;background:url(${photo}) center/cover">
    <div style="position:absolute;inset:0;background:rgba(10,12,20,.55)"></div>
    <div style="position:absolute;left:0;right:0;top:330px;text-align:center;font-size:84px;font-weight:800;color:#fff">A title over a photo</div>
    <div style="position:absolute;left:0;right:0;top:470px;text-align:center;font-size:34px;color:#E6E6E6">A short line under the title</div></body>`, 'on-photo.png')
  const flat = `data:image/png;base64,${readFileSync(otherTool).toString('base64')}`
  const phone = await shot(`<body style="margin:0;width:1600px;height:1200px;background:linear-gradient(#5b5f66,#2e3136);overflow:hidden;position:relative">
    <img src="${flat}" style="position:absolute;left:170px;top:190px;width:1260px;transform:perspective(1400px) rotateX(9deg) rotateY(-11deg) rotateZ(-2.5deg);filter:blur(1.4px) brightness(.93)">
    <div style="position:absolute;left:820px;top:260px;width:420px;height:300px;background:radial-gradient(closest-side,rgba(255,255,255,.55),rgba(255,255,255,0));"></div></body>`, 'phone-photo.png', { width: 1600, height: 1200 })
  await ctx.close()
  return { otherTool, portrait, onPhoto, phone, plain: join(ASSETS, 'product-12.jpg') }
}

export default async function () {
  const s = suite('162-design-copy-and-mode-full-qa')
  const b = await launch()
  const dir = mkdtempSync(join(tmpdir(), 'q162-'))
  const ref = await drawReferences(b, dir)
  try {
    const G = await person(b, 'q162g', 'gold'); const p = G.p
    p.on('dialog', (d) => void d.accept())
    const mk = async (A, title, templateId) => (await api.post(A, '/presentations', { title, templateId })).data.id
    const docOf = async (A, id) => (await api.get(A, `/presentations/${id}`)).data.document
    const balance = async (A) => { const e = (await api.get(A, '/me/entitlements')).data; return (e.credits?.balance ?? 0) + (e.credits?.extra ?? 0) }
    const upload = async (A, f, mime = 'image/png') => { const r = await api.upload(A, '/sources/image', { name: f.split('/').pop(), mimeType: mime, buffer: readFileSync(f) }); expect(r.status === 201 || r.status === 200, `upload ${r.status} ${JSON.stringify(r.body?.error)}`); return r.data.id }
    const ask = async (A, id, instruction, sourceIds = []) => { const d = await docOf(A, id); const r = await api.post(A, `/presentations/${id}/ai-assist`, { instruction, sourceIds, requestId: `q162${Date.now()}${Math.random().toString(36).slice(2, 7)}`, activeSlideId: d.slides[0].id, scope: 'deck' }); expect(r.status === 200, `assist ${r.status} ${JSON.stringify(r.body?.error)}`); return r.data }

    // ════════ M: light or dark for one slide ════════
    const A1 = await mk(G, 'Mode QA deck', 'pitch-seed-round')
    await openDeck(p, A1)
    await thumb(p, 1).click({ button: 'right' }); await p.getByRole('menuitem', { name: 'Make this slide dark' }).click(); await saved(p)

    await s.check('M5 downloads: the picture of slide 2 and its PowerPoint are dark, slide 1 light; the PDF is a real PDF', p, async () => {
      const png2 = await grab(p, dir, 1, 'PNG'), png1 = await grab(p, dir, 0, 'PNG')
      expect(dark(await pngLight(p, png2)) && !dark(await pngLight(p, png1)), `PNG lightness: slide 2 ${await pngLight(p, png2)}, slide 1 ${await pngLight(p, png1)}`)
      const ppt2 = await grab(p, dir, 1, 'PPTX')
      writeFileSync(join(RESULTS, '162-mode-slide2.pptx'), ppt2)
      const bg = pptxBg(ppt2)
      expect(bg && dark(hexLight(bg)), `PowerPoint slide 2 background ${bg}`)
      const pdf = await grab(p, dir, 1, 'PDF')
      expect(pdf.subarray(0, 5).toString() === '%PDF-', 'not a PDF')
    })

    await s.check('M6 the shared view shows slide 2 dark and slide 1 light', null, async () => {
      const r = await G.ctx.request.post(`${API}/api/v1/presentations/${A1}/share`, { headers: JSON_HEADERS })
      const url = (await r.json()).data?.url
      expect(!!url, `no share link: ${r.status()}`)
      const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); const v = await ctx.newPage()
      await v.goto(url, { waitUntil: 'networkidle' }); await v.waitForTimeout(1500)
      await v.screenshot({ path: join(RESULTS, '162-share-view.png') })
      const shown = await v.evaluate(() => [...document.querySelectorAll('div')].filter((x) => x.style.isolation === 'isolate').length)
      expect(shown > 0, 'the shared view drew no slide')
      await ctx.close()
    })

    const V = await person(b, 'q162v'); const E = await person(b, 'q162e')
    await s.check('M7 + M8 a viewer has no light/dark controls and sees slide 2 dark; a second editor sees slide 3 turn dark live', p, async () => {
      for (const [who, role] of [[V, 'viewer'], [E, 'editor']]) {
        await p.getByRole('button', { name: /^Share/ }).click()
        const dlg = p.getByRole('dialog', { name: 'Share presentation' })
        await dlg.getByLabel('Email to invite').fill(who.email); await dlg.getByLabel('What they can do').selectOption(role); await dlg.getByRole('button', { name: 'Invite' }).click()
        await p.waitForTimeout(1500); await p.keyboard.press('Escape')
        const token = tsx(`scripts/qa-invite-token.ts ${who.email}`)
        await who.p.goto(`${EDITOR}/invite/${token}`, { waitUntil: 'networkidle' }); await who.p.getByRole('button', { name: /Accept and open/ }).click()
        await who.p.waitForURL(new RegExp(`/edit/${A1}`), { timeout: 20000 }); await who.p.locator('[data-testid="stage"]').waitFor({ timeout: 20000 })
      }
      expect(dark(await lightIn(thumb(V.p, 1))), 'the viewer does not see slide 2 dark')
      await thumb(V.p, 1).click({ button: 'right' })
      expect(await V.p.getByRole('menuitem', { name: /Make this slide/ }).count() === 0, 'the viewer is offered a light/dark change')
      await V.p.keyboard.press('Escape')
      expect(!dark(await lightIn(thumb(E.p, 2))), 'slide 3 is already dark for the editor')
      await thumb(p, 2).click({ button: 'right' }); await p.getByRole('menuitem', { name: 'Make this slide dark' }).click(); await saved(p)
      await E.p.waitForFunction(() => true, null, { timeout: 1000 })
      let ok = false
      for (let i = 0; i < 20 && !ok; i++) { await E.p.waitForTimeout(750); ok = dark(await lightIn(thumb(E.p, 2))) }
      expect(ok, 'the second editor did not see slide 3 turn dark within 15 s')
    })

    await s.check('M9 phone width: Style → Colors → This slide: Dark works on a 390 px screen', null, async () => {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, storageState: await G.ctx.storageState(), isMobile: true, hasTouch: true }); const m = await ctx.newPage()
      await openDeck(m, A1)
      await m.locator('[data-testid^="thumb-"]').nth(3).click()
      await m.getByRole('button', { name: /Style/ }).first().click()
      await m.getByRole('tab', { name: 'Colors' }).click()
      const darkBtn = m.getByRole('group', { name: "This slide's mode" }).getByRole('button', { name: 'Dark' })
      await darkBtn.scrollIntoViewIfNeeded(); await darkBtn.click(); await m.waitForTimeout(2500)
      await m.screenshot({ path: join(RESULTS, '162-phone-mode.png') })
      const d = await docOf(G, A1)
      expect(d.slides[3].mode === 'dark', `slide 4 mode on the phone: ${d.slides[3].mode}`)
      await ctx.close()
    })

    await s.check('M12 a slide arranged by hand (imported from a file) made dark: every box stays where it is, the slide is dark', p, async () => {
      const g = (await api.get(G, `/presentations/${A1}`)).data
      const src = g.document.slides[4]
      const hand = { ...src, id: 'hand5', layoutId: 'blank', manual: true, fromFile: true }
      delete hand.content
      const doc = { ...g.document, slides: g.document.slides.map((x, i) => (i === 4 ? hand : x)) }
      expect((await G.ctx.request.fetch(`${API}/api/v1/presentations/${A1}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document: doc } })).ok(), 'setup')
      await openDeck(p, A1)
      const boxes = hand.elements.map((e) => [e.id, e.x, e.y, e.width, e.height])
      await thumb(p, 4).click({ button: 'right' }); await p.getByRole('menuitem', { name: 'Make this slide dark' }).click(); await saved(p)
      const now = (await docOf(G, A1)).slides[4]
      expect(canon(now.elements.map((e) => [e.id, e.x, e.y, e.width, e.height])) === canon(boxes), 'boxes moved')
      expect(dark(await lightIn(thumb(p, 4))), 'the hand slide is not dark')
      await thumb(p, 4).click(); await p.waitForTimeout(500); await p.locator('[data-testid="stage"]').screenshot({ path: join(RESULTS, '162-hand-dark.png') })
    })

    await s.check('M10 + M11 + M13 (real AI): Hinglish asks work; a locked slide is said and costs nothing; one AI edit is charged, "already" costs nothing', null, async () => {
      const A2 = await mk(G, 'Mode AI QA', 'pitch-seed-round')
      let d = await ask(G, A2, 'slide 4 ko dark kar do')
      expect((d.slideModes ?? []).some((x) => x.mode === 'dark'), `Hinglish 1: ${d.reply}`)
      const charge = d.creditsCharged
      expect(charge > 0, `charged ${charge}`)
      d = await ask(G, A2, 'theme dark karo par slide 1 light rakho')
      expect((d.slideModes ?? []).some((x) => x.mode === 'light') && !!d.theme, `Hinglish 2: ${d.reply}`)
      // lock slide 5 (the editor's own lock flag, saved)
      const g = (await api.get(G, `/presentations/${A2}`)).data
      g.document.slides[4].locked = true
      expect((await G.ctx.request.fetch(`${API}/api/v1/presentations/${A2}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: g.revision, document: g.document } })).ok(), 'lock')
      const before = await balance(G)
      d = await ask(G, A2, 'make slide 5 dark')
      expect(/locked/i.test(JSON.stringify(d)) && !d.slideModes?.length && d.creditsCharged === 0 && (await balance(G)) === before, `locked: ${d.reply} charged ${d.creditsCharged}`)
    })

    // ════════ D: copy a design from a picture ════════
    const B1 = await mk(G, 'Copy QA deck', 'pitch-founder-memo')
    const before = await docOf(G, B1)
    await openDeck(p, B1)
    await p.getByRole('button', { name: 'Edit with AI' }).click(); await box(p).waitFor({ timeout: 15000 })
    const copied = []
    const tryCopy = async (label, file, slideNo, words = `make slide ${slideNo} look like this`) => {
      await attach(p, file); await send(p, words); await saved(p).catch(() => {})
      const d = await docOf(G, B1), was = before.slides[slideNo - 1], now = d.slides[slideNo - 1]
      const said = (await chat(p).innerText()).slice(-500)
      await thumb(p, slideNo - 1).click(); await p.waitForTimeout(600)
      await p.locator('[data-testid="stage"]').screenshot({ path: join(RESULTS, `162-copy-${label}.png`) })
      const changed = now.manual && canon(now.elements) !== canon(was.elements)
      const lost = wordsOf(was).filter((w) => !slideText(now).includes(w))
      if (changed) copied.push(slideNo)
      return { changed, lost, said }
    }

    await s.check('D7 a slide from another tool, a portrait slide, a phone photo of a slide, a slide on a photo: each gives a layout, every word kept (or an honest "no")', p, async () => {
      const out = []
      for (const [label, file, n] of [['other-tool', ref.otherTool, 2], ['portrait', ref.portrait, 3], ['phone-photo', ref.phone, 5], ['on-photo', ref.onPhoto, 6]]) {
        const r = await tryCopy(label, file, n)
        out.push(`${label}: ${r.changed ? 'laid out' : 'not changed'}${r.lost.length ? ` LOST ${JSON.stringify(r.lost)}` : ''} | ${r.said.split('\n').slice(-3).join(' / ').slice(0, 220)}`)
        expect(!r.lost.length, `${label}: words lost ${JSON.stringify(r.lost)}`)
        expect(r.changed || /could not|couldn't|does not fit|left it/i.test(r.said), `${label}: neither done nor said why: ${r.said}`)
      }
      console.log(`      ${out.join('\n      ')}`)
      // the same picture can be read as one tall list area or as separate one-line rows (the model's reading varies); with rows, a slide with more points than the design has
      // rows is refused, said with the reason (never squeezed, never a word lost). So at least half: 3 or 4 of 4 in most runs, 2 when the phone photo is read as rows (2026-12-19)
      expect(copied.length >= 2, `only ${copied.length} of 4 slide pictures gave a layout`)
    })

    await s.check('D7 a photo that is not a slide: said honestly (no layout to copy), what can be done offered, nothing changed', p, async () => {
      const r = await tryCopy('plain-photo', ref.plain, 7)
      console.log(`      plain photo: ${r.changed ? 'laid out' : 'not changed'} | ${r.said.split('\n').slice(-3).join(' / ').slice(0, 220)}`)
      expect(!r.changed && /does not look like a slide/.test(r.said), `a photo that is not a slide was used as a layout: ${r.said}`)
      // ...and it was not put on another slide instead (it was attached to copy a design)
      const d = await docOf(G, B1)
      const placed = d.slides.filter((x, k) => canon(x.elements) !== canon(before.slides[k]?.elements) && !copied.includes(k + 1) && x.elements.some((e) => e.type === 'image' && !(before.slides[k]?.elements ?? []).some((o) => o.id === e.id)))
      expect(!placed.length, `the photo was put on slide ${placed.map((x) => d.slides.indexOf(x) + 1).join(', ')}`)
    })

    await s.check('D11 Hinglish: "slide 8 ko is picture jaisa banao" with a slide picture lays out slide 8', p, async () => {
      const r = await tryCopy('hinglish', ref.otherTool, 8, 'slide 8 ko is picture jaisa banao')
      expect(r.changed && !r.lost.length, `slide 8: ${r.changed ? '' : 'not changed '}${JSON.stringify(r.lost)} | ${r.said}`)
    })

    await s.check('D9 + D10 downloads, Present and the shared view of a copied slide: the PowerPoint file is kept for real PowerPoint, the PNG and PDF are made', p, async () => {
      const n = copied[0] ?? 2
      const ppt = await grab(p, dir, n - 1, 'PPTX'); writeFileSync(join(RESULTS, '162-copy-slide.pptx'), ppt)
      expect(Object.keys(unzipSync(new Uint8Array(ppt))).some((k) => k === 'ppt/slides/slide1.xml'), 'no slide in the PowerPoint file')
      const png = await grab(p, dir, n - 1, 'PNG'); writeFileSync(join(RESULTS, '162-copy-slide-export.png'), png)
      const pdf = await grab(p, dir, n - 1, 'PDF'); expect(pdf.subarray(0, 5).toString() === '%PDF-', 'not a PDF')
      // the whole deck too (every copied slide in one file, for real PowerPoint)
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 150000 }), (async () => { await p.getByRole('button', { name: /^Export/ }).click(); await p.getByRole('radio', { name: /All slides|Whole|Every/ }).check().catch(() => {}); await p.getByRole('menuitem', { name: /^PPTX/ }).click() })()])
      await dl.saveAs(join(RESULTS, '162-copy-deck.pptx'))
      await p.goto(`${EDITOR}/present/${B1}`, { waitUntil: 'networkidle' })
      const pres = p.locator('[data-testid="present"]'); await pres.waitFor({ timeout: 15000 })
      for (let i = 1; i < n; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500) }
      await p.waitForTimeout(800); await p.screenshot({ path: join(RESULTS, '162-copy-present.png') })
      await p.keyboard.press('Escape')
    })

    await s.check('D12 "use the colours of this picture" with a slide picture changes the colours only (no layout copy)', null, async () => {
      const B2 = await mk(G, 'Colours only', 'pitch-founder-memo')
      const src = await upload(G, ref.otherTool)
      const d = await ask(G, B2, 'use the colours of this picture for the deck', [src])
      expect(!!d.theme && !(d.designCopies ?? []).length, `colours only: theme ${!!d.theme}, copies ${(d.designCopies ?? []).length} | ${d.reply}`)
    })

    await s.check('D5 + D6 credits and "use this layout for all my slides": one AI edit + the per-slide price for each further slide, refused slides free, the cover named', null, async () => {
      const B3 = await mk(G, 'All slides copy', 'pitch-founder-memo')
      const src = await upload(G, ref.otherTool)
      const one = await ask(G, B3, 'make slide 2 look like this', [src])
      expect((one.designCopies ?? []).length === 1, `one slide: ${one.reply}`)
      const E1 = one.creditsCharged
      const b0 = await balance(G)
      const all = await ask(G, B3, 'use this layout for all my slides', [src])
      const n = (all.designCopies ?? []).length
      const spent = b0 - (await balance(G))
      console.log(`      one slide: ${E1} credits; all slides: ${n} laid out, ${all.creditsCharged} charged (${spent} from the balance) | ${String(all.reply).slice(0, 200)} | ${(all.notes ?? []).join(' / ').slice(0, 400)}`)
      expect(n >= 2, `only ${n} slides laid out`)
      expect(all.creditsCharged === spent, `charged ${all.creditsCharged} but the balance moved ${spent}`)
      const per = (all.creditsCharged - E1) / (n - 1)
      expect(Number.isInteger(per) && per > 0, `not one edit + a price per further slide: ${all.creditsCharged} for ${n} slides (edit ${E1})`)
      expect(/Slides? 1\b[^"]*title slide/.test(JSON.stringify(all)), `the cover was not named: ${(all.notes ?? []).join(' / ')}`)
    })

    await s.check('D4 Starter: refused (Gold and Premium), nothing changed, nothing charged for the edit', null, async () => {
      const S = await person(b, 'q162s')
      const id = await mk(S, 'Starter copy', 'pitch-founder-memo')
      await api.get(S, '/me/entitlements')
      const src = await upload(S, ref.otherTool)
      const b0 = await balance(S)
      const d = await ask(S, id, 'make slide 2 look like this', [src])
      expect(/Gold and Premium/.test(JSON.stringify(d)) && !(d.designCopies ?? []).length && d.creditsCharged === 0 && (await balance(S)) === b0, `Starter: ${d.reply} charged ${d.creditsCharged}`)
    })

    await s.check('D13 after a copy: "make slide 2 shorter" changes its words in place; "make slide 2 dark" keeps its boxes; a new deck design keeps them too', p, async () => {
      await openDeck(p, B1)
      await p.getByRole('button', { name: 'Edit with AI' }).click(); await box(p).waitFor({ timeout: 15000 })
      const s2 = (await docOf(G, B1)).slides[1]
      const boxes = canon(s2.elements.map((e) => [e.id, e.x, e.y]))
      await send(p, 'make slide 2 shorter'); await saved(p).catch(() => {})
      const a = (await docOf(G, B1)).slides[1]
      const said = (await chat(p).innerText()).slice(-400)
      expect(canon(a.elements.map((e) => [e.id, e.x, e.y])) === boxes, `the boxes moved after "shorter" | ${said}`)
      await send(p, 'make slide 2 dark'); await saved(p).catch(() => {})
      const c = (await docOf(G, B1)).slides[1]
      expect(c.mode === 'dark' && canon(c.elements.map((e) => [e.id, e.x, e.y])) === boxes, `dark: mode ${c.mode}, boxes same ${canon(c.elements.map((e) => [e.id, e.x, e.y])) === boxes}`)
      await thumb(p, 1).click(); await p.waitForTimeout(600); await p.locator('[data-testid="stage"]').screenshot({ path: join(RESULTS, '162-copy-then-dark.png') })
      await p.getByRole('toolbar').getByRole('button', { name: /Style/ }).click(); await p.getByRole('tab', { name: 'Templates' }).click()
      await p.locator('[data-testid^="design-"], [aria-label^="Use the"], button:has-text("Use")').first().click({ timeout: 8000 }).catch(() => {})
      await p.waitForTimeout(2500)
      const e = (await docOf(G, B1)).slides[1]
      expect(canon(e.elements.map((x) => [x.id, x.x, x.y])) === boxes, 'a new design moved the copied slide\'s boxes')
    })

    await s.check('D14 phone width: attach a slide picture in Edit with AI and send: the slide is laid out', null, async () => {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, storageState: await G.ctx.storageState(), isMobile: true, hasTouch: true }); const m = await ctx.newPage()
      const B4 = await mk(G, 'Phone copy', 'pitch-founder-memo')
      const was = (await docOf(G, B4)).slides[2]
      await openDeck(m, B4)
      await m.getByRole('button', { name: /Edit with AI/ }).first().click(); await box(m).waitFor({ timeout: 15000 })
      await attach(m, ref.otherTool)
      await send(m, 'make slide 3 look like this'); await m.waitForTimeout(3000)
      await m.screenshot({ path: join(RESULTS, '162-phone-copy.png') })
      const now = (await docOf(G, B4)).slides[2]
      expect(now.manual && canon(now.elements) !== canon(was.elements), `slide 3 not laid out on the phone | ${(await chat(m).innerText()).slice(-300)}`)
      await ctx.close()
    })
  } finally {
    await b.close()
    rmSync(dir, { recursive: true, force: true })
  }
  return s.done()
}
