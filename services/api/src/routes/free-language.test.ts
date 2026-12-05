import { describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { outlinePrompt, pdfPrompt, scriptPrompt } from '../free-tools/prompts.ts'
import { json, origin } from '../test-utils.ts'

/** a one-page PDF with nothing to read on it (what a scan looks like to the text reader) */
function emptyPdf(): Uint8Array {
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R>>', '<</Length 0>>\nstream\n\nendstream']
  let out = '%PDF-1.4\n'; const off: number[] = []
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(out)
}

// (the free-tool burst limit is 6 a minute per visitor and lives in memory: this file makes 4 calls)
describe('free tools: the outline is written in the language picked in the site header', () => {
  it('the prompts name the picked language; without one, the language of what was given', () => {
    expect(outlinePrompt({ topic: 'Solar', kind: 'general', slides: 6, language: 'es' }).system).toContain('Write every title and point in Spanish')
    expect(scriptPrompt({ kind: 'reel', text: 'Hook: solar pays back.', language: 'hi' }).system).toContain('in Hindi')
    expect(pdfPrompt({ mode: 'summary', filename: 'a.pdf', text: 'x', language: 'de' }).system).toContain('in German')
    for (const p of [outlinePrompt({ topic: 'Solar', kind: 'general', slides: 6 }), pdfPrompt({ mode: 'summary', filename: 'a.pdf', text: 'x' })]) expect(p.system).toContain('Write in the language of the data')
  })

  it('the route takes a known language and refuses an unknown one', async () => {
    const post = (b: unknown) => app.request('/api/v1/free-tools/outline', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(b) })
    expect((await post({ topic: 'Rooftop solar for factories', language: 'es' })).status).toBe(200)
    expect((await post({ topic: 'Rooftop solar for factories', language: 'xx-not-a-language' })).status).toBe(400)
  })

  it('a scanned PDF is explained for a visitor: the free OCR converter, never credits', async () => {
    const form = new FormData()
    form.set('file', new File([emptyPdf()], 'scan.pdf', { type: 'application/pdf' }))
    form.set('language', 'es')
    const r = await app.request('/api/v1/free-tools/pdf', { method: 'POST', headers: { Origin: origin }, body: form })
    expect(r.status).toBe(422)
    const e = (await json(r)).error
    expect(e.code).toBe('SCANNED_PDF')
    expect(e.message).toContain('PDF to PPT')
    expect(e.message).not.toMatch(/credit/i)
  })
})
