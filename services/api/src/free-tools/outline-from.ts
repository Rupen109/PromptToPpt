/**
 * Slide outlines made by CODE, not by a model, from text that already has a shape: a Word document's headings, a ChatGPT answer's Markdown, a web page's sections,
 * notes with headings and bullets. The free "X to PPT" tools show this outline at no cost (no AI call for a stranger), and the editor then builds the deck from the
 * whole stored source. Pure functions (no I/O): the free tools' routes and their tests use them.
 *
 * The outline keeps the writer's own words: a heading becomes a slide title, the bullets under it (or the first sentence of each paragraph) its points. Nothing is
 * invented; text is only shortened at a sentence or word boundary.
 */

export interface OutlineSlide { title: string; points: string[] }
export interface MadeOutline {
  title: string
  slides: OutlineSlide[]
  /** true when the text had headings, numbered sections or "Slide N" lines; false when it was split by paragraph (the page says so) */
  structured: boolean
  /** sections found after the most an outline shows (the deck can still use the whole source) */
  more: number
}

/** the most an outline shows: the free tools' result card edits up to this many slides (apps/web OutlineResult) */
export const OUTLINE_MAX_SLIDES = 14
export const OUTLINE_MAX_POINTS = 5
const TITLE_CHARS = 110
const POINT_CHARS = 180

type Line = { kind: 'bullet' | 'para'; text: string; depth: number }
interface Section { heading: string; level: number; lines: Line[] }

const squash = (s: string) => s.replace(/\s+/g, ' ').trim()

/** shortened at the last sentence end, else the last word, before `max` (an ellipsis marks a cut) */
export function shorten(s: string, max: number): string {
  const t = squash(s)
  if (t.length <= max) return t
  const cut = t.slice(0, max)
  const sentence = cut.search(/[.!?](?=\s[^.!?]*$)/)
  if (sentence > max * 0.5) return cut.slice(0, sentence + 1)
  const word = cut.lastIndexOf(' ')
  return `${(word > max * 0.5 ? cut.slice(0, word) : cut.slice(0, max - 1)).replace(/[,;:\-–—\s]+$/, '')}…`
}

/** the first sentence of a paragraph (the whole paragraph when it is one sentence) */
export function firstSentence(s: string): string {
  const t = squash(s)
  const m = /^(.{20,}?[.!?])(?:\s+(?=[A-Z0-9"“(\p{Lu}])|$)/u.exec(t)
  return m ? m[1]! : t
}

/** inline Markdown and chat noise out of one line: emphasis, code ticks, links (their words stay), pictures, citation marks, emoji */
export function plainInline(s: string): string {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // pictures
    .replace(/\[([^\]]+)\]\((?:https?:|mailto:|\/|#)[^)]*\)/g, '$1') // links keep their words
    .replace(/【[^】]{0,40}】|\[\^?\d{1,3}\]|\[(?:source|citation)[^\]]{0,30}\]/gi, '') // citation marks
    .replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/(^|[\s(])[*_]([^*_\n]+?)[*_](?=[\s).,;:!?]|$)/g, '$1$2') // bold, italic
    .replace(/`([^`]+)`/g, '$1')
    .replace(/<\/?[a-z][^>]{0,200}>/gi, '') // stray HTML tags
    .replace(/\p{Extended_Pictographic}️?/gu, '')
    .replace(/[ \t]+/g, ' ')
    .trim()
}

/** an AI assistant's opening and closing chatter, never slide content */
const CHAT_OPENER = /^(sure|certainly|absolutely|of course|great( question)?|okay|ok|here('s| is| are)|below (is|are)|i('ve| have) (created|prepared|put together|made))\b/i
const CHAT_CLOSER = /^(let me know|would you like|do you want|if you('d| would)? (like|want|need)|i hope|hope this|feel free|want me to|shall i|need (any|more)|happy to help)\b/i
/** lines in AI slide outlines that are directions to a designer, not content ("Visual: a photo of…", "Speaker notes: …") */
const DIRECTION = /^(visuals?|images?|graphics?|design|layout|background|icons?|speaker notes?|presenter notes?|notes for (the )?speaker|suggested (visual|image)s?|(visual|image|design) (suggestion|idea)s?)\s*[:\-–]/i

/**
 * A pasted AI chat answer (ChatGPT, Gemini, Claude, Copilot…) cleaned for slides: the "Sure! Here is…" opener and "Let me know if…" closer go, and so do rules, code
 * fences' markers, designer directions ("Visual: …"), citation marks and emoji. Headings, lists and paragraphs stay as they are.
 */
export function cleanChatText(text: string): string {
  const lines = text.replace(/\r/g, '').split('\n')
  // a "You said: / ChatGPT said:" transcript of a whole chat: keep the answers only
  const said = lines.findIndex((l) => /^(chatgpt|gemini|claude|copilot|assistant)( said)?:\s*$/i.test(l.trim()))
  const body = said >= 0 ? lines.slice(said + 1).filter((l) => !/^(you said|you|user|chatgpt said|chatgpt|assistant):\s*$/i.test(l.trim())) : lines
  const out: string[] = []
  for (const raw of body) {
    const l = raw.trim()
    if (/^```/.test(l)) continue
    if (/^([-*_]\s?){3,}$/.test(l)) { out.push(''); continue }
    if (DIRECTION.test(plainInline(l.replace(/^[-*+•]\s+/, '')))) continue
    out.push(raw.replace(/\s+$/, ''))
  }
  // opener: the first non-empty line, when it is chatter and something follows; closers: trailing chatter lines
  const first = out.findIndex((l) => l.trim())
  if (first >= 0 && CHAT_OPENER.test(plainInline(out[first]!.replace(/^#+\s*/, ''))) && !/^#/.test(out[first]!.trim()) && out.slice(first + 1).some((l) => l.trim())) out.splice(first, 1)
  for (let i = out.length - 1; i >= 0; i--) {
    const l = plainInline(out[i]!.trim())
    if (!l) continue
    if (CHAT_CLOSER.test(l)) { out.splice(i, 1); continue }
    break
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

const HEADING_MD = /^(#{1,6})\s+(.+?)\s*#*\s*$/
const SLIDE_LINE = /^(?:\*\*|__)?\s*(?:slide|section|part|step)\s*(\d{1,2})\s*(?:[:.\-–—)]\s*(.*?))?\s*(?:\*\*|__)?\s*$/i
const BOLD_LINE = /^(?:\*\*|__)([^*_]{2,120})(?:\*\*|__)\s*:?\s*$/
const BULLET = /^(\s*)(?:[-*+•▪◦●○–]|\d{1,2}[.)]|[a-z][.)])\s+(.*)$/
const TABLE_RULE = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/

/** strips "Slide 3:" / "Section 2 -" from a title ("Slide 3: Market size" → "Market size") */
const bareTitle = (t: string) => plainInline(t).replace(/^(?:slide|section|part|step)\s*\d{1,2}\s*[:.\-–—)]\s*/i, '').replace(/:\s*$/, '').trim()

/** Markdown-ish text → sections (heading + its lines). A text with no headings is one section with no heading. */
function sectionsOf(text: string): Section[] {
  const out: Section[] = [{ heading: '', level: 0, lines: [] }]
  let para: string[] = []
  const cur = () => out[out.length - 1]!
  const flushPara = () => { const t = plainInline(para.join(' ')); if (t) cur().lines.push({ kind: 'para', text: t, depth: 0 }); para = [] }
  const open = (heading: string, level: number) => { flushPara(); const h = bareTitle(heading); if (h) out.push({ heading: h, level, lines: [] }) }
  const all = text.replace(/\r/g, '').split('\n')
  /** the next line with something on it */
  const nextFilled = (i: number) => { for (let k = i + 1; k < all.length; k++) if (all[k]!.trim()) return all[k]!; return '' }
  for (let i = 0; i < all.length; i++) {
    const line = all[i]!.replace(/\t/g, '    ')
    const t = line.trim()
    if (!t) { flushPara(); continue }
    let m: RegExpExecArray | null
    if ((m = HEADING_MD.exec(t))) { open(m[2]!, m[1]!.length); continue }
    if ((m = SLIDE_LINE.exec(t))) { open(m[2]?.trim() ? m[2] : `Slide ${m[1]}`, 2); continue }
    if ((m = BOLD_LINE.exec(t))) { open(m[1]!, 3); continue }
    // a short line with no full stop, right above a list ("Cells" or "Organelles:" in notes), heads that list
    if (!BULLET.test(line) && para.length === 0 && t.length <= 70 && t.split(/\s+/).length <= 9 && !/[.,;!?]$/.test(t) && BULLET.test(nextFilled(i).replace(/\t/g, '    ')) && !/^\s/.test(nextFilled(i)) === !/^\s/.test(line)) { open(t, 5); continue }
    if (TABLE_RULE.test(t)) continue
    if (/^\|.*\|$/.test(t) || /\S \| \S/.test(t)) { // a table row (Markdown, or the "a | b" lines the readers write): its cells as one point
      flushPara()
      const cells = t.replace(/^\||\|$/g, '').split('|').map((c) => plainInline(c)).filter(Boolean)
      if (cells.length) cur().lines.push({ kind: 'bullet', text: cells.join(' — '), depth: 0 })
      continue
    }
    if ((m = BULLET.exec(line))) {
      flushPara()
      const depth = Math.min(3, Math.floor(m[1]!.length / 2))
      const body = m[2]!.trim()
      // "1. **Market size**: India's…" at the top level reads as a section with its own text
      const lead = /^(?:\*\*|__)(.{2,90}?)(?:\*\*|__)\s*[:\-–—]?\s*(.*)$/.exec(body)
      if (depth === 0 && lead && /^\d/.test(line.trim())) {
        open(lead[1]!, 4)
        if (lead[2]!.trim()) cur().lines.push({ kind: 'para', text: plainInline(lead[2]!), depth: 0 })
        continue
      }
      const text = plainInline(body)
      if (text) cur().lines.push({ kind: 'bullet', text, depth })
      continue
    }
    para.push(t)
  }
  flushPara()
  return out.filter((s, i) => i > 0 || s.lines.length)
}

/** the points a slide shows: its bullets (top level first), else the first sentence of each paragraph */
function pointsOf(lines: Line[]): string[] {
  const bullets = lines.filter((l) => l.kind === 'bullet')
  const top = bullets.filter((l) => l.depth === 0)
  const pick = bullets.length ? (top.length >= 2 ? top : bullets) : lines.map((l) => ({ ...l, text: firstSentence(l.text) }))
  const seen = new Set<string>()
  const out: string[] = []
  for (const l of pick) {
    const p = shorten(l.text, POINT_CHARS)
    const k = p.toLowerCase()
    if (p.length < 2 || seen.has(k)) continue
    seen.add(k); out.push(p)
    if (out.length >= OUTLINE_MAX_POINTS) break
  }
  return out
}

/** a title for a run of text with no heading: its first sentence, cut short */
const titleFromText = (s: string) => shorten(firstSentence(s).replace(/[.!?]$/, ''), 70)

/**
 * Sections → slides. The deck title is a lone top heading (one level-1 heading above the rest), else `fallbackTitle`. Slides are cut at the shallowest heading
 * level that gives at least 3 slides; deeper headings become points of their slide. Text with no headings at all becomes one slide per paragraph (or per
 * 4 bullets) and is marked `structured: false`.
 */
export function outlineFromMarkdown(text: string, fallbackTitle: string): MadeOutline {
  let sections = sectionsOf(text)
  let title = ''
  const headed = sections.filter((s) => s.heading)
  if (headed.length >= 2 && headed[0]!.level === Math.min(...headed.map((s) => s.level)) && headed.filter((s) => s.level === headed[0]!.level).length === 1) {
    title = headed[0]!.heading
    const i = sections.indexOf(headed[0]!)
    const intro = headed[0]!.lines
    sections = [...sections.slice(0, i), ...(intro.length ? [{ heading: '', level: 0, lines: intro }] : []), ...sections.slice(i + 1)]
  }
  // one short line above everything else ("Biology lecture 4: cells") is the deck's title, not a slide
  const lead = sections[0]
  if (!title && lead && !lead.heading && lead.lines.length === 1 && lead.lines[0]!.kind === 'para' && lead.lines[0]!.text.length <= 90 && sections.length > 1) { title = lead.lines[0]!.text.replace(/[.:]$/, ''); sections = sections.slice(1) }
  const levels = [...new Set(sections.filter((s) => s.heading).map((s) => s.level))].sort((a, b) => a - b)
  if (!levels.length) return unstructured(sections.flatMap((s) => s.lines), title || fallbackTitle)

  let cut = levels[levels.length - 1]!
  for (const l of levels) if (sections.filter((s) => s.heading && s.level <= l).length >= 3) { cut = l; break }
  const slides: OutlineSlide[] = []
  let at: { title: string; lines: Line[] } | null = null
  const push = () => { if (at) { const points = pointsOf(at.lines); if (at.title || points.length) slides.push({ title: at.title || titleFromText(points[0] ?? ''), points }) } }
  for (const s of sections) {
    if (!s.heading) { // text before the first heading: an opening slide when there is something to say
      if (s.lines.length) { push(); at = { title: title ? `About ${shorten(title, TITLE_CHARS - 6)}` : titleFromText(s.lines[0]!.text), lines: s.lines } }
      continue
    }
    if (s.level <= cut) { push(); at = { title: shorten(s.heading, TITLE_CHARS), lines: [...s.lines] } }
    else if (at) { // a sub-heading: a point of its own (with its first sentence), its bullets under it
      const para = s.lines.find((l) => l.kind === 'para')
      at.lines.push({ kind: 'bullet', text: para ? `${s.heading}: ${firstSentence(para.text)}` : s.heading, depth: 0 }, ...s.lines.filter((l) => l.kind === 'bullet').map((l) => ({ ...l, depth: l.depth + 1 })))
    }
    else at = { title: shorten(s.heading, TITLE_CHARS), lines: [...s.lines] }
  }
  push()
  const kept = slides.filter((s) => s.title)
  return { title: shorten(title || fallbackTitle, 140), slides: kept.slice(0, OUTLINE_MAX_SLIDES), structured: true, more: Math.max(0, kept.length - OUTLINE_MAX_SLIDES) }
}

/** no headings: one slide per paragraph; a long list is split into slides of 4 */
function unstructured(lines: Line[], title: string): MadeOutline {
  const slides: OutlineSlide[] = []
  let bullets: Line[] = []
  const flush = () => { while (bullets.length) { const part = bullets.splice(0, 4); slides.push({ title: titleFromText(part[0]!.text), points: pointsOf(part) }) } }
  for (const l of lines) {
    if (l.kind === 'bullet') { bullets.push(l); continue }
    flush()
    const sentences = squash(l.text).split(/(?<=[.!?])\s+(?=[A-Z0-9"“(\p{Lu}])/u).filter(Boolean)
    if (sentences.length <= 1) { slides.push({ title: titleFromText(l.text), points: [] }); continue }
    slides.push({ title: titleFromText(sentences[0]!), points: sentences.slice(1, 1 + OUTLINE_MAX_POINTS - 1).map((x) => shorten(x, POINT_CHARS)) })
  }
  flush()
  // a one-line paragraph with no points reads as the heading of what follows
  const merged: OutlineSlide[] = []
  for (const s of slides) {
    const prev = merged[merged.length - 1]
    if (prev && prev.points.length === 0 && s.points.length) { prev.points = s.points.length ? [s.title, ...s.points].slice(0, OUTLINE_MAX_POINTS) : prev.points; continue }
    merged.push(s)
  }
  const kept = merged.filter((s) => s.title)
  return { title: shorten(title, 140), slides: kept.slice(0, OUTLINE_MAX_SLIDES), structured: false, more: Math.max(0, kept.length - OUTLINE_MAX_SLIDES) }
}

/**
 * A read document (Word, a web page, Wikipedia) → the same outline. Each part's locator is its section's heading; a part whose first line repeats the locator
 * (how the Word reader writes it) is not read twice. "## Sub" lines inside a part are its sub-headings.
 */
export function outlineFromParts(parts: { locator: string | null; text: string }[], title: string): MadeOutline {
  const md = parts.filter((p) => !/^Notes$/.test(p.locator ?? '')).map((p) => {
    if (!p.locator) return p.text
    // the Word reader starts a section with its heading (and the first section with the document's title line): not read twice
    const lines = p.text.split('\n')
    const same = (l: string, x: string) => l.trim().slice(0, 80) === x.trim().slice(0, 80)
    let i = 0
    while (i < Math.min(lines.length, 6) && (!lines[i]!.trim() || same(lines[i]!, p.locator) || same(lines[i]!, title))) i++
    const body = lines.slice(i).join('\n')
    return `# ${p.locator}\n${body}`
  }).join('\n\n')
  return outlineFromMarkdown(md, title)
}

/** a web page's own headings and the text under each (Readability's main content), for the URL tool's preview */
export interface PageSection { heading: string; level: number; text: string }

/** sections that are lists of sources and links, never presentation content (a web page's or a Wikipedia article's) */
export const BACK_MATTER = /^(references|notes|citations|sources|bibliography|external links|see also|further reading|footnotes|works cited|explanatory notes|related (posts|articles)|comments|share this)$/i

export function outlineFromPageSections(all: PageSection[], title: string, intro = ''): MadeOutline {
  const sections: PageSection[] = []
  let skipBelow = 0 // a back-matter heading and the sub-headings under it are left out
  for (const s of all) {
    if (skipBelow && s.level > skipBelow) continue
    skipBelow = BACK_MATTER.test(s.heading.trim()) ? s.level : 0
    if (!skipBelow) sections.push(s)
  }
  const md = [`# ${title}`, intro, ...sections.map((s) => `${'#'.repeat(Math.min(6, Math.max(2, s.level)))} ${s.heading}\n${s.text}`)].filter(Boolean).join('\n\n')
  return outlineFromMarkdown(md, title)
}

/** words in a text (for the "about N words" line) */
export const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length
