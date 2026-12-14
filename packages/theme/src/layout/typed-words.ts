import { slideContentSchema, type SlideContent, type TextElement } from '@prompttoppt/validation'

/**
 * WORDS TYPED ON A DESIGNED SLIDE go back into the slide's semantic content, so the slide stays designed: a later template, theme or layout change draws it again WITH the
 * person's words instead of keeping the old template's arrangement (or, worse, the words it was generated with).
 *
 * Exact, never a guess: the box's words before the edit must be exactly ONE field of the content (a title, a subtitle, one bullet, a step's detail…), or exactly one whole
 * list (all its items, in order). The new words must make a valid slide. Anything else (a box drawn from several fields, a number the layout formatted, a word made bold
 * or coloured by hand, a line break inside a one-line field) returns null, and the caller treats the edit as hand-editing (the slide keeps its objects).
 */
type Paragraphs = TextElement['paragraphs']
/** fields that are not words on the slide (or that a box never shows as they are) */
const NOT_WORDS = new Set(['layout', 'speakerNotes', 'sources', 'icons', 'imagePrompt', 'imageAlt', 'imageUrl', 'imageAttribution', 'template', 'scene', 'chartType', 'datasetId', 'colors', 'highlight', 'columnWidths', 'unit'])

const lineOf = (p: Paragraphs[number]) => p.runs.map((r) => r.text).join('')
const styleKey = (r: Paragraphs[number]['runs'][number]) => { const rest: Record<string, unknown> = { ...r }; delete rest['text']; return JSON.stringify(Object.keys(rest).sort().map((k) => [k, rest[k]])) }
const paraKey = (p: Paragraphs[number]) => { const rest: Record<string, unknown> = { ...p }; delete rest['runs']; return JSON.stringify(Object.keys(rest).sort().map((k) => [k, rest[k]])) }

type Path = (string | number)[]
/** every string field (path, value) and every list of strings (path, items) the slide shows */
function leaves(x: unknown, path: Path, strings: [Path, string][], lists: [Path, string[]][]) {
  if (typeof x === 'string') strings.push([path, x])
  else if (Array.isArray(x)) {
    if (x.length && x.every((v) => typeof v === 'string')) lists.push([path, x as string[]])
    x.forEach((v, i) => leaves(v, [...path, i], strings, lists))
  } else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (!NOT_WORDS.has(k)) leaves(v, [...path, k], strings, lists)
}

function setAt(root: unknown, path: Path, value: unknown): void {
  let o = root as Record<string | number, unknown>
  for (const k of path.slice(0, -1)) o = o[k] as Record<string | number, unknown>
  o[path[path.length - 1]!] = value
}
const parentList = (root: unknown, path: Path): unknown[] | null => {
  let o = root as Record<string | number, unknown>
  for (const k of path.slice(0, -1)) o = o[k] as Record<string | number, unknown>
  return Array.isArray(o) && o.every((v) => typeof v === 'string') ? (o as unknown[]) : null
}

/** The content with the typed words in it, or null when the edit cannot be put into the content exactly (the caller then marks the slide hand-edited). */
export function syncTypedWords(content: SlideContent, before: Paragraphs, after: Paragraphs): SlideContent | null {
  if (content.layout === 'morph' || content.layout === 'morph-template') return null // a Morph scene's words are tied to its cast of objects
  // only words changed: no new formatting on a run, no new paragraph setting (those are hand-editing, which a redraw would take away)
  const runStyles = new Set(before.flatMap((p) => p.runs.map(styleKey)))
  const paraStyles = new Set(before.map(paraKey))
  if (!after.every((p) => paraStyles.has(paraKey(p)) && p.runs.every((r) => runStyles.has(styleKey(r))))) return null
  const was = before.map(lineOf).map((l) => l.trim())
  const now = after.map(lineOf).map((l) => l.trim()).filter((l) => l !== '')
  if (!was.length || was.some((l) => l === '') || !now.length) return null
  const strings: [Path, string][] = []
  const lists: [Path, string[]][] = []
  leaves(content, [], strings, lists)
  const next = structuredClone(content) as SlideContent
  if (was.length === 1) {
    const hits = strings.filter(([, v]) => v.trim() === was[0])
    if (hits.length !== 1) return null // not found, or drawn from two fields with the same words: not certain which one
    const [path] = hits[0]!
    const list = parentList(next, path)
    if (list) list.splice(path[path.length - 1] as number, 1, ...now) // one bullet of a list can become several (Enter typed inside it)
    else if (now.length === 1) setAt(next, path, now[0])
    else return null // a line break inside a one-line field: the layout cannot show it
  } else {
    const hits = lists.filter(([, items]) => items.length === was.length && items.every((v, i) => v.trim() === was[i]))
    if (hits.length !== 1) return null
    setAt(next, hits[0]![0], now)
  }
  const ok = slideContentSchema.safeParse(next)
  return ok.success ? ok.data : null
}
