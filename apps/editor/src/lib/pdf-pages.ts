/**
 * Pages of a PDF drawn as pictures IN THE BROWSER (pdf.js, loaded only when needed). The file never leaves the person's computer: only the pictures of the pages they chose, and
 * each page's text (so the server can check it is the same document as the source), are sent.
 */
const MAX_BYTES = 10 * 1024 * 1024
const MAX_PICTURE = 7.5 * 1024 * 1024
const WIDTH = 1700

export interface PdfPage { page: number; pages: number; picture: Blob; text: string }

export async function openPdf(file: File) {
  if (file.size > MAX_BYTES) throw new Error('That PDF is larger than 10 MB.')
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const data = new Uint8Array(await file.arrayBuffer())
  if (new TextDecoder('latin1').decode(data.subarray(0, 5)) !== '%PDF-') throw new Error('That file is not a PDF.')
  try { return await pdfjs.getDocument({ data }).promise } catch (e) {
    throw new Error((e as { name?: string }).name === 'PasswordException' ? 'That PDF is password-protected. Remove the password and try again.' : 'Could not read that PDF. It may be damaged.')
  }
}

export async function renderPage(pdf: Awaited<ReturnType<typeof openPdf>>, page: number): Promise<PdfPage> {
  if (page < 1 || page > pdf.numPages) throw new Error(`Page ${page} is not in this file (it has ${pdf.numPages}).`)
  const p = await pdf.getPage(page)
  const base = p.getViewport({ scale: 1 })
  let scale = WIDTH / base.width
  const text = (await p.getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(' ')
  for (let attempt = 0; attempt < 3; attempt++, scale *= 0.7) {
    const vp = p.getViewport({ scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser cannot draw the page.')
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    await p.render({ canvas, canvasContext: ctx, viewport: vp }).promise
    const picture = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
    if (picture && picture.size <= MAX_PICTURE) return { page, pages: pdf.numPages, picture, text }
  }
  throw new Error(`Page ${page} is too detailed to send as a picture.`)
}

/** "9, 12-14" → [9, 12, 13, 14]; at most five pages; null when it cannot be read (the server checks again) */
export function parsePages(text: string, max = 5): number[] | null {
  const out: number[] = []
  for (const part of text.split(/[,;\s]+/).filter(Boolean)) {
    const m = /^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/.exec(part)
    if (!m) return null
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a
    if (a < 1 || b < a || b - a >= max) return null
    for (let n = a; n <= b; n++) if (!out.includes(n)) out.push(n)
  }
  return out.length && out.length <= max ? out : null
}
