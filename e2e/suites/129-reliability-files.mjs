import { randomBytes } from 'node:crypto'
import { API, EDITOR, expect, launch, suite } from '../lib.mjs'
import { JSON_HEADERS, api, newDeck, person, tsx } from '../kits-lib.mjs'

/**
 * Files when the connection fails (docs/EDITOR_RELIABILITY.md §2.6, Passes 3 and 5), in a real browser: limits checked before anything is sent; an upload whose
 * answer was lost is asked for again and kept once; a video upload cut off half way continues from where it stopped; an export with a picture that never loads
 * still finishes; a failed export says so with a reference; Duplicate with a lost answer and a double click makes one copy; a refused delete is said. No AI.
 */
const MB = 1024 * 1024
const note = (p, re, ms = 15000) => p.waitForFunction((src) => [...document.querySelectorAll('[data-testid=notifications] > div')].map((e) => e.textContent).find((t) => new RegExp(src).test(t ?? '')), re.source, { timeout: ms }).then((h) => h.jsonValue(), () => '')
const envelope = (status, code, message, headers = {}) => ({ status, contentType: 'application/json', headers, body: JSON.stringify({ success: false, error: { code, message } }) })

export default async function () {
  const s = suite('129-reliability-files')
  const b = await launch()
  try {
    const A = await person(b, 'rfile', 'pro')
    const p = A.p
    const dialog = () => p.getByRole('dialog', { name: 'Add sources' })
    const openSources = async () => { await p.getByRole('button', { name: /Add files/ }).click(); await dialog().waitFor() }
    const addFile = async (f) => { await dialog().locator('input[type=file]').setInputFiles(f); await dialog().getByRole('button', { name: 'Add source' }).click() }
    let sent = 0
    const countUploads = (r) => { if (/\/api\/v1\/sources\/(file|pdf|image|media)$/.test(r.url())) sent++ }

    await s.check('a 12 MB PDF is refused in the browser with the server\'s limit (10 MB); nothing is sent', p, async () => {
      await p.goto(`${EDITOR}/`, { waitUntil: 'networkidle' })
      await openSources()
      p.on('request', countUploads)
      await addFile({ name: 'big-report.pdf', mimeType: 'application/pdf', buffer: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(12 * MB, 32)]) })
      const msg = await dialog().getByRole('alert').innerText({ timeout: 5000 }).catch(() => '')
      expect(/larger than 10 MB/.test(msg) && sent === 0, `${msg}; sent ${sent}`)
    })

    const text = `Field notes ${Date.now()}. Our pilot reached 1,200 schools in the first term and teachers asked for more lessons in maths and science.`
    await s.check('the answer to an upload is lost (the server kept it): the browser asks again by itself; one source, one copy on the server', p, async () => {
      let dropped = 0
      await p.route(/\/api\/v1\/sources\/file$/, async (route) => { if (dropped++ === 0) { await route.fetch().catch(() => {}); return route.abort('internetdisconnected') } return route.continue() })
      await addFile({ name: 'field-notes.txt', mimeType: 'text/plain', buffer: Buffer.from(text) })
      const closed = await dialog().waitFor({ state: 'detached', timeout: 30000 }).then(() => true, () => false)
      await p.unroute(/\/api\/v1\/sources\/file$/)
      const chips = await p.locator('span[title="field-notes"]').count()
      const copies = JSON.parse(tsx(`scripts/qa-sources.ts ${A.email}`)).filter((d) => d.title === 'field-notes').length
      expect(closed && dropped >= 2 && chips === 1 && copies === 1, `asked ${dropped} times, chips ${chips}, server copies ${copies}`)
    })

    await s.check('the same file added again is the same source (still one chip)', p, async () => {
      await openSources()
      await addFile({ name: 'field-notes.txt', mimeType: 'text/plain', buffer: Buffer.from(text) })
      await dialog().waitFor({ state: 'detached', timeout: 30000 }).catch(() => {})
      expect((await p.locator('span[title="field-notes"]').count()) === 1, 'two chips')
      p.off('request', countUploads)
    })

    await s.check('a video upload cut off at part 2 says so plainly; "Add source" again continues and sends only the missing part', p, async () => {
      await p.goto(`${EDITOR}/`, { waitUntil: 'networkidle' })
      await openSources()
      const PART = /\/api\/v1\/media\/uploads\/[^/]+\/parts\/\d+$/
      const parts = []
      let cut = true
      await p.route(PART, async (route) => { const n = Number(route.request().url().split('/').pop()); parts.push(n); if (n === 1 && cut) return route.abort('internetdisconnected'); return route.continue() })
      await addFile({ name: 'lecture.mp4', mimeType: 'video/mp4', buffer: randomBytes(8 * MB + 50_000) }) // two parts (not a real video: the server refuses it at the end, after the upload)
      const msg = await dialog().getByRole('alert').innerText({ timeout: 60000 }).catch(() => '')
      expect(/connection dropped at 50%/.test(msg) && /continue from there/.test(msg), msg)
      cut = false
      parts.length = 0
      await dialog().getByRole('button', { name: 'Add source' }).click()
      await dialog().getByRole('alert').innerText({ timeout: 60000 }).catch(() => '')
      await p.unroute(PART)
      expect(parts.length >= 1 && parts.every((n) => n === 1), `parts sent: ${parts.join(',')}`)
      await p.keyboard.press('Escape')
    })

    const id = await newDeck(A, 'Files reliability deck')
    await s.check('a JPG export finishes although one picture never answers (the wait per picture is capped)', p, async () => {
      const got = await api.get(A, `/presentations/${id}`)
      const doc = got.data.document
      doc.slides[0].elements.push({ id: 'hangpic1', type: 'image', x: 1200, y: 600, width: 400, height: 300, rotation: 0, src: `${API}/never-answers-test.png`, alt: 'never', fit: 'cover', clip: 'none' })
      const put = await A.ctx.request.fetch(`${API}/api/v1/presentations/${id}`, { method: 'PUT', headers: JSON_HEADERS, data: { baseRevision: got.data.revision, document: doc } })
      expect(put.ok(), `setup ${put.status()}`)
      const hangs = []
      await p.route(`${API}/never-answers-test.png`, (route) => { hangs.push(route.request().url()) /* never answered */ })
      await p.goto(`${EDITOR}/edit/${id}`, { waitUntil: 'domcontentloaded' }) // (never "network idle": the picture hangs on purpose)
      await p.locator('[data-testid="stage"]').waitFor({ timeout: 30000 })
      await p.waitForTimeout(1500)
      const t0 = Date.now()
      const download = p.waitForEvent('download', { timeout: 60000 }).catch(() => null)
      await p.getByRole('button', { name: /^Export/ }).click()
      await p.getByRole('menuitem', { name: /JPG/ }).first().click()
      const file = await download
      expect(!!file && Date.now() - t0 < 45000 && hangs.length > 0, `${Math.round((Date.now() - t0) / 1000)} s, ${hangs.length} hanging requests`)
    })

    await s.check('a PPTX export that fails on the server says so with a reference (not just "Export failed")', p, async () => {
      await p.route(/\/api\/v1\/exports$/, (route) => route.fulfill(envelope(500, 'EXPORT_FAILED', 'Export failed. Please try again.', { 'X-Request-Id': 'abcdef12-3456-7890-abcd-ef1234567890' })))
      await p.getByRole('button', { name: /^Export/ }).click()
      await p.getByRole('menuitem', { name: /PPTX/ }).first().click()
      const t = await note(p, /could not be made/)
      await p.unroute(/\/api\/v1\/exports$/)
      expect(/PPTX could not be made on our side.*reference [0-9a-f]{8}/.test(t), t)
    })

    await s.check('Duplicate with the answer lost and a second click meanwhile: exactly one copy, and it opens', p, async () => {
      const before = (await api.get(A, '/presentations')).data.length
      let calls = 0
      await p.route(/\/duplicate$/, async (route) => { if (calls++ === 0) { await route.fetch().catch(() => {}); return route.abort('internetdisconnected') } return route.continue() })
      const dup = async () => { await p.getByRole('button', { name: 'More' }).click(); await p.getByRole('menuitem', { name: 'Duplicate presentation' }).click() }
      await dup()
      await p.waitForTimeout(300)
      await dup().catch(() => {}) // a second click while the first runs: ignored
      await p.waitForURL((u) => /\/edit\//.test(u.pathname) && !u.pathname.endsWith(id), { timeout: 30000 }).catch(() => {})
      await p.unroute(/\/duplicate$/)
      const after = (await api.get(A, '/presentations')).data.length
      expect(after === before + 1 && !p.url().endsWith(id), `decks ${before} → ${after}, calls ${calls}`)
    })

    await s.check('a refused delete is said (it used to fail silently) and the deck stays open; allowed, it goes', p, async () => {
      const copyId = p.url().split('/edit/')[1].split('?')[0]
      const DECK = new RegExp(`/api/v1/presentations/${copyId}$`)
      await p.route(DECK, (route) => (route.request().method() === 'DELETE' ? route.fulfill(envelope(422, 'LOCKED', 'This presentation is locked.')) : route.continue()))
      const del = async () => { p.once('dialog', (d) => d.accept()); await p.getByRole('button', { name: 'More' }).click(); await p.getByRole('menuitem', { name: 'Delete presentation' }).click() }
      await del()
      const t = await note(p, /not deleted/)
      expect(/was not deleted: This presentation is locked/.test(t) && p.url().includes(copyId), t)
      await p.unroute(DECK)
      await del()
      await p.waitForURL((u) => !u.pathname.includes('/edit/'), { timeout: 15000 })
    })
  } finally {
    await b.close()
  }
  return s.done()
}
