/**
 * Text from a picture, read in the visitor's browser (Image to PPT): Tesseract (tesseract.js, Apache-2.0) in a Web Worker, from our own files under /ocr/<version>/
 * (the same self-hosted engine and models as the PDF tools' text finder, lib/pdf-editor/ocr.ts). Nothing is uploaded and no AI is paid for. Loaded only when a
 * picture is read, so the page itself stays light.
 */
import { OCR_BASE, OCR_LANG_BASE, languageOf } from './pdf-editor/ocr-info'

type TWorker = Awaited<ReturnType<(typeof import('tesseract.js'))['createWorker']>>
let worker: TWorker | null = null
let workerLang = ''
let listener: ((fraction: number) => void) | null = null

async function engine(code: string): Promise<TWorker> {
  if (worker && workerLang === code) return worker
  await stopPictureOcr()
  const { createWorker, OEM } = await import('tesseract.js')
  worker = await createWorker(languageOf(code).models, OEM.LSTM_ONLY, {
    workerPath: `${OCR_BASE}/worker.min.js`, corePath: OCR_BASE, langPath: OCR_LANG_BASE, workerBlobURL: false, gzip: true,
    logger: (m: { status: string; progress: number }) => { if (/recogni/.test(m.status)) listener?.(0.3 + 0.7 * (m.progress || 0)); else if (/load|initializ/.test(m.status)) listener?.(0.3 * (m.progress || 0)) },
  })
  workerLang = code
  return worker
}

export async function stopPictureOcr(): Promise<void> {
  const w = worker; worker = null; workerLang = ''
  try { await w?.terminate() } catch { /* already gone */ }
}

/** the words in one picture, line by line (lines the engine is unsure of are left out); `onProgress` gets 0..1 */
export async function readPictureText(file: Blob, code: string, onProgress?: (fraction: number) => void): Promise<string> {
  listener = onProgress ?? null
  try {
    const w = await engine(code)
    const res = await w.recognize(file, {}, { blocks: true })
    const lines: string[] = []
    for (const b of res.data.blocks ?? []) {
      for (const p of b.paragraphs) {
        for (const l of p.lines) if (l.confidence >= 45 && (l.text.match(/[\p{L}\p{N}]/gu) ?? []).length >= 2) lines.push(l.text.replace(/\s+/g, ' ').trim())
        lines.push('')
      }
    }
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
  } finally { listener = null }
}
