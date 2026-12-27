import { deckLanguage, isRtlLanguage } from '@prompttoppt/validation/languages' // the language list alone: the package root also holds every Zod schema (about 100 KB) that no page of the website needs
import { API_URL } from './env'
import CATALOGUES from './site-catalogue.generated.json' // language -> the version of its file (small: the sentences themselves are not in the bundle)

/**
 * The website's own text in the language the visitor picked in the header (the same choice is the language of their decks).
 *
 * Where a translation comes from, in this order:
 *  1. THE CATALOGUE: one file per language with the sentences of the main pages, made before a release (`pnpm i18n:sync`) and served with the website (public/i18n). A pick loads one
 *     file, once, and the page changes in one go. Nobody waits for a model.
 *  2. THIS BROWSER: what the service answered earlier (localStorage).
 *  3. OUR SERVICE (routes/i18n.ts), only for sentences the catalogue does not have: a new article, words changed since. It answers at once with what it knows and names what it is
 *     translating behind the request; those are asked for again a little later, each at most TRIES times. The page is usable all the while: such a sentence stays English until then.
 * A page that changes (menus, a new page of the site) is translated as it appears. English is the page as written: switching back puts every text back, instantly (no reload).
 *
 * The language button shows a spinner only while what is ON SCREEN is being fetched, never for work further down the page.
 * Nothing but the visible words is sent (never a form's values, cookies or the account). Only the site's own copy: places that show the person's data (the account menu, the free
 * tools' files and results) are marked translate="no" and skipped, and a text holding an e-mail address is never sent.
 */
const MAX_CHARS = 1500
const CHUNK = { strings: 60, chars: 6000 } // (a request's translation is about as long as its text: kept small so the answer comes back fast, several run side by side)
/** when a sentence the service is still translating is asked for again, after its 1st, 2nd... try; then it stays as written until the next page load */
const AGAIN_AFTER = [1500, 3000, 6000, 12_000] as const
/** the same for a request that failed (offline, busy): not hammered */
const AFTER_FAILURE = 8000
const TRIES = AGAIN_AFTER.length + 1
const STORE = 'slidesdone:i18n:'
const SKIP = 'script,style,noscript,textarea,code,pre,svg,[translate="no"],.notranslate,[contenteditable="true"]'
const ATTRS = ['placeholder', 'title', 'alt', 'aria-label'] as const

/** our language code → true when the site can be shown in it (English is the page as written) */
export const siteLanguageCode = (code: string): string | null => (!code || code === 'en' || !deckLanguage(code) ? null : code)

// ─── what is translated, per language: the catalogue, then what this browser kept ────────────────────────────────────────────────────────────────────
type Words = Map<string, string>
const catalogues = new Map<string, Words>()
const loading = new Map<string, Promise<void>>()
/** loads the language's file (once; a failed load is tried again at the next pick, and the service covers for it meanwhile) */
function loadCatalogue(lang: string): Promise<void> {
  const version = (CATALOGUES as Record<string, string>)[lang]
  if (!version || catalogues.has(lang)) return Promise.resolve()
  let p = loading.get(lang)
  if (!p) {
    p = fetch(`/i18n/${lang}.json?v=${version}`, { signal: AbortSignal.timeout(10_000) })
      .then(async (r) => { if (r.ok) catalogues.set(lang, new Map(Object.entries((await r.json()) as Record<string, string>))) })
      .catch(() => {})
      .finally(() => loading.delete(lang))
    loading.set(lang, p)
  }
  return p
}

const memory = new Map<string, Words>()
/** what the service answered (now or on an earlier visit) */
function answersFor(lang: string): Words {
  let m = memory.get(lang)
  if (m) return m
  m = new Map()
  try { const raw = localStorage.getItem(STORE + lang); if (raw) for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, string>)) m.set(k, v) } catch { /* private mode: kept for this visit only */ }
  memory.set(lang, m)
  return m
}
const translationOf = (lang: string, s: string): string | undefined => catalogues.get(lang)?.get(s) ?? answersFor(lang).get(s)

let saveTimer: ReturnType<typeof setTimeout> | undefined
function persist(lang: string): void {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    const m = answersFor(lang)
    try {
      // bounded: the newest 3,000 sentences (a few hundred KB at most)
      const entries = [...m].slice(-3000)
      localStorage.setItem(STORE + lang, JSON.stringify(Object.fromEntries(entries)))
    } catch { /* storage full or blocked: still fast during this visit */ }
  }, 400)
}

// ─── the text nodes and attributes of the page ──────────────────────────────────────────────────────────────────────────────────────────────────────
type Slot = { kind: 'text'; node: Text; src: string } | { kind: 'attr'; el: Element; attr: string; src: string }
/** what we put on the page (so we can tell our own writing from a change by the page, and put the original back) */
const done = new Map<Text, { src: string; out: string }>()
const doneAttr = new Map<Element, Map<string, { src: string; out: string }>>()

/** an e-mail address is someone's data, never the site's copy: never sent (the server refuses it too, routes/i18n.ts) */
const PERSONAL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/u
const worthTranslating = (s: string) => s.length > 1 && s.length <= MAX_CHARS && /\p{L}/u.test(s) && !PERSONAL.test(s)
/** inside a part that is not translated (a word of ours in such a part says translate="yes") */
const inSkipped = (el: Element | null) => { const near = el?.closest(`${SKIP},#google_translate_element,[translate="yes"]`); return !!near && near.getAttribute('translate') !== 'yes' }

/** every piece of visible text (and the words of placeholders, titles, alt texts) under `root` that is not translated yet, with the English it started as */
function collect(root: ParentNode, lang: string): Slot[] {
  const out: Slot[] = []
  const walker = document.createTreeWalker(root as Node, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (inSkipped(n.parentElement) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) })
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const value = n.nodeValue ?? ''
    const st = done.get(n)
    // our own translation is left alone; if the page changed the text since, the new text is a new original
    const src = st && value === st.out ? st.src : value
    if (st && value === st.out && translationOf(lang, st.src.trim()) === st.out.trim()) continue
    if (worthTranslating(src.trim())) out.push({ kind: 'text', node: n, src })
  }
  const els = (root instanceof Element ? [root, ...root.querySelectorAll('[placeholder],[title],[alt],[aria-label]')] : [...root.querySelectorAll('[placeholder],[title],[alt],[aria-label]')])
  for (const el of els) {
    if (inSkipped(el.tagName === 'TEXTAREA' ? el.parentElement : el)) continue // (what is written in a box is the person's; its hint is ours)
    for (const attr of ATTRS) {
      const v = el.getAttribute(attr)
      if (!v) continue
      const st = doneAttr.get(el)?.get(attr)
      const src = st && v === st.out ? st.src : v
      if (st && v === st.out && translationOf(lang, st.src.trim()) === st.out.trim()) continue
      if (worthTranslating(src.trim())) out.push({ kind: 'attr', el, attr, src })
    }
  }
  return out
}

/** writes the translation of a slot (the page's own spacing around the words is kept) */
function write(slot: Slot, lang: string): boolean {
  const t = translationOf(lang, slot.src.trim())
  if (!t) return false
  const lead = /^\s*/.exec(slot.src)![0], trail = /\s*$/.exec(slot.src)![0]
  const out = `${lead}${t}${trail}`
  if (slot.kind === 'text') { if (!slot.node.isConnected) return false; slot.node.nodeValue = out; done.set(slot.node, { src: slot.src, out }) }
  else { slot.el.setAttribute(slot.attr, out); let m = doneAttr.get(slot.el); if (!m) doneAttr.set(slot.el, (m = new Map())); m.set(slot.attr, { src: slot.src, out }) }
  return true
}

// ─── asking our service for what neither has ────────────────────────────────────────────────────────────────────────────────────────────────────────
/** sentences asked for and not answered yet: how often, and when they may be asked for again (so a page that keeps changing never repeats a request) */
const asked = new Map<string, { tries: number; at: number }>()
const mayAsk = (s: string) => { const a = asked.get(s); return !a || (a.tries < TRIES && Date.now() >= a.at) }

async function fetchChunk(lang: string, strings: string[]): Promise<void> {
  /** the sentences to ask for again, and after how long; one without a next time stays as written until the page is loaded again */
  const later = (s: string, wait: number | undefined) => {
    const tries = (asked.get(s)?.tries ?? 0) + 1
    asked.set(s, wait === undefined ? { tries: TRIES, at: 0 } : { tries, at: Date.now() + wait })
  }
  // (not asked for a second time while the answer is on its way)
  for (const s of strings) asked.set(s, { tries: asked.get(s)?.tries ?? 0, at: Infinity })
  try {
    const r = await fetch(`${API_URL}/api/v1/i18n/translate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang, strings }), signal: AbortSignal.timeout(15_000) })
    const data = r.ok ? ((await r.json()) as { data?: { t: string[]; pending: number[]; partial: boolean } }).data : undefined
    if (active !== lang) return
    if (!data || data.t.length !== strings.length) throw new Error('no answer')
    const m = answersFor(lang)
    const coming = new Set(data.pending)
    strings.forEach((s, i) => {
      if (coming.has(i)) later(s, AGAIN_AFTER[asked.get(s)?.tries ?? 0])
      // a word that is the same in the other language too ("PDF") is an answer when nothing is missing from the request
      else if (data.t[i] && (!data.partial || data.t[i] !== s)) { m.set(s, data.t[i]!); asked.delete(s) }
      else later(s, undefined)
    })
    persist(lang)
  } catch {
    if (active === lang) for (const s of strings) later(s, AFTER_FAILURE)
  }
}

/** the strings in requests of bounded size */
function chunks(strings: string[]): string[][] {
  const out: string[][] = []
  let cur: string[] = [], chars = 0
  for (const s of strings) {
    if (cur.length && (cur.length >= CHUNK.strings || chars + s.length > CHUNK.chars)) { out.push(cur); cur = []; chars = 0 }
    cur.push(s); chars += s.length
  }
  if (cur.length) out.push(cur)
  return out
}

let busyCount = 0
const listeners = new Set<() => void>()
const setBusy = (d: number) => { const was = busyCount > 0; busyCount = Math.max(0, busyCount + d); if (was !== busyCount > 0) listeners.forEach((l) => l()) }
/** true while the page is being translated: the language button shows a spinner */
export const isTranslating = () => busyCount > 0
export const onTranslating = (fn: () => void) => { listeners.add(fn); return () => void listeners.delete(fn) }

let active: string | null = null
let running = false
let rerun = false
let againTimer: ReturnType<typeof setTimeout> | undefined

/** asks for the sentences of these places and writes each request's answer as it arrives */
async function ask(lang: string, slots: Slot[]): Promise<void> {
  const places = new Map<string, Slot[]>()
  for (const s of slots) { const k = s.src.trim(); if (mayAsk(k)) places.set(k, [...(places.get(k) ?? []), s]) }
  await Promise.all(chunks([...places.keys()]).map(async (c) => {
    await fetchChunk(lang, c)
    if (active === lang) for (const k of c) for (const s of places.get(k)!) write(s, lang)
  }))
}

/** brings the page into the active language: what is known is written at once, the rest is asked for (what is on screen first) */
async function translatePage(lang: string): Promise<void> {
  const missing = collect(document.body, lang).filter((s) => !write(s, lang))
  if (!missing.length) return
  const onScreen = (s: Slot) => { const el = s.kind === 'text' ? s.node.parentElement : s.el; const t = el?.getBoundingClientRect().top ?? 1e9; return t > -50 && t < innerHeight * 1.2 }
  const seen = new Set(missing.filter(onScreen))
  if ([...seen].some((s) => mayAsk(s.src.trim()))) { setBusy(1); try { await ask(lang, [...seen]) } finally { setBusy(-1) } }
  await ask(lang, missing.filter((s) => !seen.has(s)))
  // the next look at what the service is still translating
  const next = Math.min(...[...asked.values()].filter((a) => a.tries < TRIES).map((a) => a.at))
  clearTimeout(againTimer)
  if (Number.isFinite(next)) againTimer = setTimeout(() => void pass(), Math.max(200, next - Date.now()))
}

/** translate the whole page now, and again whenever it changes; one run at a time */
async function pass(): Promise<void> {
  if (running) { rerun = true; return }
  running = true
  try {
    do { rerun = false; if (active) await translatePage(active) } while (rerun)
  } finally { running = false }
}

let observer: MutationObserver | null = null
let debounce: ReturnType<typeof setTimeout> | undefined
function watch(on: boolean): void {
  observer?.disconnect(); observer = null
  if (!on) return
  observer = new MutationObserver(() => { clearTimeout(debounce); debounce = setTimeout(() => void pass(), 120) })
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] })
}

/** back to the page as written: every text and attribute we changed gets its original back (no reload) */
function restoreOriginal(): void {
  observer?.disconnect()
  for (const [node, st] of done) { if (node.isConnected && node.nodeValue === st.out) node.nodeValue = st.src }
  done.clear()
  for (const [el, m] of doneAttr) for (const [attr, st] of m) { if (el.isConnected && el.getAttribute(attr) === st.out) el.setAttribute(attr, st.src) }
  doneAttr.clear()
}

/** bring the page in line with the chosen language: translate (and keep translating what appears), or go back to the original */
export async function syncSiteLanguage(code: string): Promise<void> {
  const lang = siteLanguageCode(code)
  if (lang === active) return
  document.documentElement.lang = lang ?? 'en'
  if (!isRtlLanguage(lang)) document.documentElement.dir = 'ltr'
  clearTimeout(debounce); clearTimeout(againTimer); asked.clear()
  // (from one language to another too: start from the English text)
  if (active) { watch(false); restoreOriginal() }
  active = lang
  if (!lang) return
  setBusy(1)
  try { await loadCatalogue(lang) } finally { setBusy(-1) }
  if (active !== lang) return // another language was picked meanwhile
  if (isRtlLanguage(lang)) document.documentElement.dir = 'rtl' // (with the words, not before them: the page turns round once)
  watch(true)
  await pass()
}
