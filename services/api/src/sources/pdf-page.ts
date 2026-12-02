/**
 * Reading the CHARTS of a PDF page that were drawn as pictures. The server does not keep uploaded files, so the person picks the PDF again in the editor; the browser draws the page
 * as a picture (the file itself never leaves their computer) and sends that picture with the page's text. Before a picture is read and charged, it must be the SAME document as the
 * source it is added to: this check compares what the browser read from the page with the text kept for that page, and the page count with the pages the source has.
 */
const WORDS = (t: string) => new Set(t.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [])

export interface StoredPages { pages: Map<number, string>; lastPage: number }

/** the pages of a stored PDF source: its chunks are labelled "p. 4" */
export function storedPages(chunks: { locator: string | null; text: string }[]): StoredPages {
  const pages = new Map<number, string>()
  for (const c of chunks) {
    const m = /^p\. (\d+)$/.exec(c.locator ?? '')
    if (m) pages.set(Number(m[1]), `${pages.get(Number(m[1])) ?? ''} ${c.text}`)
  }
  return { pages, lastPage: Math.max(0, ...pages.keys()) }
}

/** null = it is the same document; otherwise what to tell the person */
export function samePdf(stored: StoredPages, page: number, pageCount: number, pageText: string): string | null {
  if (!Number.isInteger(page) || page < 1 || page > pageCount) return 'That page is not in the file you chose.'
  if (stored.lastPage > pageCount) return `That file has ${pageCount} pages but the source has text from page ${stored.lastPage}: it looks like a different file. Choose the PDF this source was made from.`
  const was = WORDS(stored.pages.get(page) ?? '')
  if (was.size >= 6) {
    const now = WORDS(pageText)
    const shared = [...was].filter((w) => now.has(w)).length
    if (shared / was.size < 0.5) return `Page ${page} of that file does not match page ${page} of this source: it looks like a different file. Choose the PDF this source was made from.`
  }
  return null
}

/** "9, 12-14" → [9, 12, 13, 14]: at most `max` pages, each 1 or more, in order, no repeats; null when it cannot be read */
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
