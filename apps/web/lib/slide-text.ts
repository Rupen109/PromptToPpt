/**
 * Slide text for the speaker notes generator and the PPT summarizer: pasted text split into slides, the results as plain text, timings, and notes written into a deck.
 * Plain functions with no imports, so `node --test` runs them as they are (lib/slide-text.test.mjs).
 */
export interface SlideText { n: number; text: string }

/** a line that starts a new slide: "Slide 3", "Slide 3:", "SLIDE 3 -", "#3" style markers (and the same word in a few languages) */
const MARKER = /^\s*(?:slide|folie|diapositiva|diapositive|slajd|स्लाइड)\s*#?\s*(\d{1,3})\b\s*[:.)\-–—]?\s*/i
const RULE = /^\s*(?:-{3,}|_{3,}|\*{3,}|={3,})\s*$/

/**
 * Pasted slide text → slides. With "Slide 1", "Slide 2"… markers, each marker starts a slide (its number is kept). Otherwise a line of "---" or an empty line ends a
 * slide, so one paragraph = one slide. Whitespace is tidied; empty slides are dropped; numbers count from 1 when there are no markers.
 */
export function splitSlides(text: string, maxChars = 1500): SlideText[] {
  const lines = text.replace(/\r/g, '').split('\n')
  const out: SlideText[] = []
  const push = (n: number, body: string[]) => { const t = body.join('\n').replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim(); if (t) out.push({ n, text: t.slice(0, maxChars) }) }
  if (lines.some((l) => MARKER.test(l))) {
    let n = 0, body: string[] = [], started = false
    for (const l of lines) {
      const m = MARKER.exec(l)
      if (m) { if (started) push(n, body); n = Number(m[1]); body = [l.replace(MARKER, '')]; started = true }
      else if (!RULE.test(l)) body.push(l)
    }
    if (started) push(n, body)
    // a repeated number (two "Slide 2" lines) would confuse the notes: renumber in order then
    return new Set(out.map((s) => s.n)).size === out.length ? out : out.map((s, i) => ({ ...s, n: i + 1 }))
  }
  let body: string[] = []
  for (const l of lines) {
    if (!l.trim() || RULE.test(l)) { if (body.length) { push(out.length + 1, body); body = [] } }
    else body.push(l)
  }
  if (body.length) push(out.length + 1, body)
  return out
}

/**
 * The slides a summary reads, the same rule as the API (services/api free-tools/ppt-summary.ts slidesToRead): in order, until `maxSlides` slides or `maxChars`
 * characters. Only these are sent, so a long deck never makes a request larger than the API takes.
 */
export function firstSlides(slides: SlideText[], maxChars = 30_000, maxSlides = 60): SlideText[] {
  const out: SlideText[] = []
  let chars = 0
  for (const s of slides) {
    if (out.length >= maxSlides || chars >= maxChars) break
    const room = maxChars - chars
    if (s.text.length > room && out.length > 0) break
    out.push(s.text.length > room ? { ...s, text: s.text.slice(0, room) } : s)
    chars += Math.min(s.text.length, room)
  }
  return out
}

/** "45 s", "1 min 20 s", "12 min" */
export function formatSeconds(s: number): string {
  const sec = Math.max(0, Math.round(s))
  if (sec < 60) return `${sec} s`
  const m = Math.floor(sec / 60), r = sec % 60
  return r && m < 10 ? `${m} min ${r} s` : `${Math.round(sec / 60)} min`
}

/** the notes as plain text for copy and download: each slide's number, its own words (optional) and what to say */
export function notesText(slides: SlideText[], notes: { slide: number; text: string; seconds: number }[], withSlides = true): string {
  return notes.map((x) => {
    const s = slides.find((y) => y.n === x.slide)
    return `Slide ${x.slide} (about ${formatSeconds(x.seconds)})\n${withSlides && s ? `On the slide: ${s.text.replace(/\n/g, ' / ')}\n` : ''}Say: ${x.text}`
  }).join('\n\n')
}

/**
 * Speaker notes written into a deck: note for slide n goes to the deck's n-th slide (the slides of a file keep their numbers; pasted slides count from 1). Returns the
 * new list of slides and which notes found no slide (the deck is shorter). Existing notes are replaced only on the slides that get a note.
 */
export function withSpeakerNotes<S extends { speakerNotes?: string }>(slides: S[], notes: { slide: number; text: string }[]): { slides: S[]; written: number; skipped: number[] } {
  const next = slides.map((s) => ({ ...s }))
  let written = 0
  const skipped: number[] = []
  for (const x of notes) {
    const target = next[x.slide - 1]
    if (!target) { skipped.push(x.slide); continue }
    target.speakerNotes = x.text.slice(0, 5000)
    written++
  }
  return { slides: next, written, skipped }
}

/** a file name from a title: letters, digits, spaces and dashes only */
export const fileNameOf = (title: string, fallback: string) => title.replace(/[^\p{L}\p{N}\- ]+/gu, '').trim().slice(0, 60) || fallback

/** saves text as a .txt download */
export function downloadText(text: string, name: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${name}.txt` })
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
