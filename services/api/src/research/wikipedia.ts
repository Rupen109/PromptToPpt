/**
 * Wikipedia as a free source of facts. The host is built from a validated language code (letters only) and is always *.wikipedia.org, so there is
 * no user-controlled URL here (unlike pasted links, which go through safeFetch). Text comes back as plain extracts, never HTML.
 */
export interface WikiPage { title: string; url: string; text: string }
type FetchLike = (url: string, init: { signal: AbortSignal; headers: Record<string, string> }) => Promise<Response>

const UA = 'SlidesDone/1.0 (https://slidesdone.app; support@slidesdone.app) research'
const MAX_CHARS_PER_PAGE = 9000

/** "pt-BR" → "pt", "EN" → "en"; anything that is not 2–3 letters falls back to English. */
export function wikiLang(language: string | undefined): string {
  const first = (language ?? 'en').toLowerCase().split(/[-_]/)[0] ?? 'en'
  return /^[a-z]{2,3}$/.test(first) ? first : 'en'
}

async function getJson(url: string, f: FetchLike): Promise<any> {
  const res = await f(url, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': UA, Accept: 'application/json' } })
  if (!res.ok) throw new Error(`wikipedia ${res.status}`)
  const text = await res.text()
  if (text.length > 2_000_000) throw new Error('wikipedia answer too large')
  return JSON.parse(text)
}

/** Titles that match one search phrase, plus Wikipedia's own "did you mean" spelling when it has one. */
async function findTitles(host: string, query: string, take: number, f: FetchLike): Promise<{ titles: string[]; suggestion?: string }> {
  const found = await getJson(`${host}?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=${take}&srnamespace=0&srprop=&srinfo=suggestion&format=json&formatversion=2`, f)
  const sug = found?.query?.searchinfo?.suggestion
  return { titles: (found?.query?.search ?? []).map((r: { title: string }) => r.title).slice(0, take), ...(typeof sug === 'string' && sug ? { suggestion: sug } : {}) }
}

/**
 * Wikipedia's search needs EVERY word to match, so a phrase with a typo or a dash ("mukesh ambani - relience industries") finds nothing. Try the phrase as typed, then
 * Wikipedia's own spelling suggestion, then the phrase without punctuation, then each part of it ("mukesh ambani", "relience industries"), then its first words.
 */
export function searchVariants(query: string): string[] {
  const q = query.replace(/\s+/g, ' ').trim()
  const cleaned = q.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()
  const parts = q.split(/\s[-–—:|/&]\s|[,;:|]/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length >= 3)
  const firstWords = cleaned.split(' ').slice(0, 3).join(' ')
  return [...new Set([q, cleaned, ...parts, firstWords].filter((x) => x.length >= 2))].slice(0, 6)
}

async function searchIn(lang: string, query: string, take: number, f: FetchLike): Promise<WikiPage[]> {
  const host = `https://${lang}.wikipedia.org/w/api.php`
  let titles: string[] = []
  const tried = new Set<string>()
  const queue = searchVariants(query)
  for (let i = 0; i < queue.length && titles.length === 0 && i < 6; i++) {
    const v = queue[i]!
    if (tried.has(v.toLowerCase())) continue
    tried.add(v.toLowerCase())
    const r = await findTitles(host, v, take, f)
    titles = r.titles
    if (!titles.length && r.suggestion && !tried.has(r.suggestion.toLowerCase())) queue.splice(i + 1, 0, r.suggestion) // try the corrected spelling next
  }
  const pages = await Promise.all(titles.map(async (title): Promise<WikiPage | null> => {
    try {
      const j = await getJson(`${host}?action=query&prop=extracts|info&inprop=url&explaintext=1&exsectionformat=plain&exchars=${MAX_CHARS_PER_PAGE}&redirects=1&titles=${encodeURIComponent(title)}&format=json&formatversion=2`, f)
      const p = j?.query?.pages?.[0]
      const text = String(p?.extract ?? '').replace(/\n{3,}/g, '\n\n').trim()
      if (!p || p.missing || text.length < 200) return null // stubs and disambiguation pages are not worth a source
      const url = typeof p.fullurl === 'string' && p.fullurl.startsWith(`https://${lang}.wikipedia.org/`) ? p.fullurl : `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(String(p.title).replace(/ /g, '_'))}`
      return { title: String(p.title).slice(0, 200), url, text }
    } catch {
      return null
    }
  }))
  return pages.filter((p): p is WikiPage => p !== null)
}

/** Best pages for a topic: the deck's language first, English when that language has nothing. */
export async function searchWikipedia(query: string, language: string | undefined, take = 3, f: FetchLike = fetch as FetchLike): Promise<WikiPage[]> {
  const lang = wikiLang(language)
  // some language codes have no Wikipedia edition (the host does not exist): that is "nothing found", not an outage
  const first = await searchIn(lang, query, take, f).catch((e) => { if (lang === 'en') throw e; return [] as WikiPage[] })
  if (first.length > 0 || lang === 'en') return first
  return searchIn('en', query, take, f)
}

/** "https://en.wikipedia.org/wiki/Solar_power" (or m., or ?title=) → its language and title; null for any other address. Only the language code (letters) and the title are taken from it. */
export function parseWikipediaLink(raw: string): { lang: string; title: string } | null {
  let u: URL
  try { u = new URL(raw.trim()) } catch { return null }
  const host = /^([a-z]{2,3}(?:-[a-z]{2,8})?)\.(?:m\.)?wikipedia\.org$/i.exec(u.hostname)
  if (!host || host[1]!.toLowerCase() === 'www' || !/^https?:$/.test(u.protocol)) return null
  let title = ''
  try { title = u.pathname.startsWith('/wiki/') ? decodeURIComponent(u.pathname.slice(6)) : u.searchParams.get('title') ?? '' } catch { return null }
  title = title.replace(/_/g, ' ').trim()
  if (!title || title.length > 250 || /^(special|file|category|talk|user|wikipedia|help|template|portal):/i.test(title)) return null
  return { lang: host[1]!.toLowerCase(), title }
}

const ARTICLE_CHARS = 60_000
/** sections that are lists of links and references, never presentation content */
const BACK_MATTER = /^(references|notes|citations|sources|bibliography|external links|see also|further reading|footnotes|works cited|explanatory notes|general and cited references)$/i

/**
 * A pasted Wikipedia link read through Wikipedia's own API as plain text with its section headings (the host is built from the checked language code, so no
 * user-controlled address is fetched). The article's lead is the intro; References, See also and the like are left out.
 */
export async function readWikipediaLink(link: { lang: string; title: string }, f: FetchLike = fetch as FetchLike): Promise<{ title: string; url: string; intro: string; sections: { heading: string; level: number; text: string }[] } | null> {
  const host = `https://${link.lang}.wikipedia.org/w/api.php`
  const j = await getJson(`${host}?action=query&prop=extracts|info&inprop=url&explaintext=1&exsectionformat=wiki&redirects=1&titles=${encodeURIComponent(link.title)}&format=json&formatversion=2`, f)
  const p = j?.query?.pages?.[0]
  const text = String(p?.extract ?? '').slice(0, ARTICLE_CHARS)
  if (!p || p.missing || text.trim().length < 200) return null
  const sections: { heading: string; level: number; text: string }[] = []
  let intro = '', cur: { heading: string; level: number; text: string } | null = null
  for (const line of text.split('\n')) {
    const h = /^(={2,5})\s*(.+?)\s*\1\s*$/.exec(line.trim())
    if (h) { cur = { heading: h[2]!, level: h[1]!.length, text: '' }; sections.push(cur); continue }
    if (cur) cur.text += `${line}\n`; else intro += `${line}\n`
  }
  // a back-matter section and everything under it (its sub-sections) are dropped
  const kept: typeof sections = []
  let skipBelow = 0
  for (const s of sections) {
    if (skipBelow && s.level > skipBelow) continue
    skipBelow = BACK_MATTER.test(s.heading) ? s.level : 0
    if (!skipBelow) kept.push({ ...s, text: s.text.replace(/\n{2,}/g, '\n\n').trim() })
  }
  const url = typeof p.fullurl === 'string' && p.fullurl.startsWith(`https://${link.lang}.wikipedia.org/`) ? p.fullurl : `https://${link.lang}.wikipedia.org/wiki/${encodeURIComponent(String(p.title).replace(/ /g, '_'))}`
  return { title: String(p.title).slice(0, 200), url, intro: intro.trim(), sections: kept.filter((s) => s.text || kept.some((x) => x.level > s.level)) }
}
