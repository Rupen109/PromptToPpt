import { deckLanguage } from '@prompttoppt/validation/languages' // the language list alone: the package root also holds every Zod schema (about 100 KB) that no page of the website needs
import { API_URL } from './env'

/**
 * The website's own text in the language the visitor picked in the header (the same choice is the language of their decks).
 *
 * How it stays fast:
 *  - OUR service, no third-party script: the page's text goes to our API (routes/i18n.ts), which answers from a table of earlier translations and asks the model only for sentences nobody
 *    has needed yet. After the first visitor in a language a page is a database read.
 *  - The answers are kept in this browser (localStorage), so a visitor who comes back, or switches back and forth, sees the page translated at once, with no request at all.
 *  - What is on screen goes first: its top 10 sentences (header, heading) in a request of their own, the rest of the screen in a second one beside it, each written the
 *    moment it answers (a sentence nobody has asked for yet takes the model about a second and a half, so the first words appear then, not after the slowest of the screen);
 *    the rest of the page follows. Only one request more than one per chunk: the API allows 90 a minute per visitor. A page that changes (menus, a new page of the site)
 *    is translated as it appears.
 *  - English is the page as written: switching back puts every text back in place, instantly (no reload).
 * Nothing but the visible words is sent (never a form's values, cookies or the account).
 * Only the site's own copy: places that show the person's data (the account menu, the free tools' files and results) are marked translate="no" and skipped, and a text
 * holding an e-mail address is never sent.
 */
const MAX_CHARS = 1500
const CHUNK = { strings: 60, chars: 6000 } // (a request's translation is about as long as its text: kept small so the answer comes back fast, several run side by side)
/** the first on-screen request is this small, so it comes back (and is written) while the rest of the screen is still being translated */
const FIRST_CHUNK = 10
const STORE = 'slidesdone:i18n:'
const SKIP = 'script,style,noscript,textarea,code,pre,svg,[translate="no"],.notranslate,[contenteditable="true"]'
const ATTRS = ['placeholder', 'title', 'alt', 'aria-label'] as const

/** our language code → true when the site can be shown in it (English is the page as written) */
export const siteLanguageCode = (code: string): string | null => (!code || code === 'en' || !deckLanguage(code) ? null : code)

// ─── what is translated, per language: memory first, then this browser's storage ──────────────────────────────────────────────────────────────────────
const memory = new Map<string, Map<string, string>>()
function cacheFor(lang: string): Map<string, string> {
  let m = memory.get(lang)
  if (m) return m
  m = new Map()
  try { const raw = localStorage.getItem(STORE + lang); if (raw) for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, string>)) m.set(k, v) } catch { /* private mode: kept for this visit only */ }
  memory.set(lang, m)
  return m
}
let saveTimer: ReturnType<typeof setTimeout> | undefined
function persist(lang: string): void {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    const m = cacheFor(lang)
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
const inSkipped = (el: Element | null) => !!el?.closest(SKIP) || !!el?.closest('#google_translate_element')

/** every piece of visible text (and the words of placeholders, titles, alt texts) under `root` that is not translated yet, with the English it started as */
function collect(root: ParentNode, lang: string): Slot[] {
  const out: Slot[] = []
  const walker = document.createTreeWalker(root as Node, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (inSkipped(n.parentElement) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) })
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const value = n.nodeValue ?? ''
    const st = done.get(n)
    // our own translation is left alone; if the page changed the text since, the new text is a new original
    const src = st && value === st.out ? st.src : value
    if (st && value === st.out && cacheFor(lang).get(st.src.trim()) === st.out.trim()) continue
    if (worthTranslating(src.trim())) out.push({ kind: 'text', node: n, src })
  }
  const els = (root instanceof Element ? [root, ...root.querySelectorAll('[placeholder],[title],[alt],[aria-label]')] : [...root.querySelectorAll('[placeholder],[title],[alt],[aria-label]')])
  for (const el of els) {
    if (inSkipped(el)) continue
    for (const attr of ATTRS) {
      const v = el.getAttribute(attr)
      if (!v) continue
      const st = doneAttr.get(el)?.get(attr)
      const src = st && v === st.out ? st.src : v
      if (st && v === st.out && cacheFor(lang).get(st.src.trim()) === st.out.trim()) continue
      if (worthTranslating(src.trim())) out.push({ kind: 'attr', el, attr, src })
    }
  }
  return out
}

/** writes the translation of a slot (the page's own spacing around the words is kept) */
function write(slot: Slot, lang: string): boolean {
  const t = cacheFor(lang).get(slot.src.trim())
  if (!t) return false
  const lead = /^\s*/.exec(slot.src)![0], trail = /\s*$/.exec(slot.src)![0]
  const out = `${lead}${t}${trail}`
  if (slot.kind === 'text') { if (!slot.node.isConnected) return false; slot.node.nodeValue = out; done.set(slot.node, { src: slot.src, out }) }
  else { slot.el.setAttribute(slot.attr, out); let m = doneAttr.get(slot.el); if (!m) doneAttr.set(slot.el, (m = new Map())); m.set(slot.attr, { src: slot.src, out }) }
  return true
}

// ─── asking our service for what is not in this browser yet ─────────────────────────────────────────────────────────────────────────────────────────
async function fetchChunk(lang: string, strings: string[]): Promise<boolean> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 25_000)
  try {
    const r = await fetch(`${API_URL}/api/v1/i18n/translate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang, strings }), signal: ctl.signal })
    if (!r.ok) return false
    const j = (await r.json()) as { data?: { t: string[]; partial: boolean } }
    const t = j.data?.t
    if (!t || t.length !== strings.length) return false
    const m = cacheFor(lang)
    // a complete answer is remembered as it is (a word that is the same in the other language too, like "PDF", is an answer); an incomplete one only for what changed, so the next visit asks again for the rest
    const complete = j.data?.partial === false
    if (!complete) incomplete = true
    strings.forEach((s, i) => { if (t[i] && (complete || t[i] !== s)) m.set(s, t[i]!) })
    persist(lang)
    return true
  } catch { return false } finally { clearTimeout(timer) }
}

/** the strings in requests of bounded size */
function chunks(strings: string[], first: number = CHUNK.strings): string[][] {
  const out: string[][] = []
  let cur: string[] = [], chars = 0
  for (const s of strings) {
    if (cur.length && (cur.length >= (out.length ? CHUNK.strings : first) || chars + s.length > CHUNK.chars)) { out.push(cur); cur = []; chars = 0 }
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
let incomplete = false // the service answered only part of a request (busy): the rest is asked again shortly, up to twice
let retries = 0
let failedAt = 0
let running = false
let rerun = false

/** brings the page under `root` into the active language: what is remembered is written at once, the rest is asked for (what is on screen first) */
async function translateTree(root: ParentNode, lang: string): Promise<void> {
  const slots = collect(root, lang)
  if (!slots.length) return
  const cache = cacheFor(lang)
  const missing: Slot[] = []
  for (const s of slots) if (!write(s, lang)) missing.push(s)
  if (!missing.length) return
  if (Date.now() - failedAt < 8000) return // the service just failed: not hammered, the page stays as written for now
  // what the visitor can see first, then the rest
  const top = (s: Slot) => { const el = s.kind === 'text' ? s.node.parentElement : s.el; return el ? el.getBoundingClientRect().top : 1e9 }
  const seen = missing.filter((s) => { const t = top(s); return t > -50 && t < innerHeight * 1.2 })
  const unseen = missing.filter((s) => !seen.includes(s))
  const wanted = (list: Slot[]) => [...new Set(list.map((s) => s.src.trim()))].filter((s) => !cache.has(s))
  const run = async (list: Slot[], first: number) => {
    // each request's sentences are written as soon as it answers (not when the slowest one does)
    const bySrc = new Map<string, Slot[]>()
    for (const s of list) { const k = s.src.trim(); bySrc.set(k, [...(bySrc.get(k) ?? []), s]) }
    const ok = (await Promise.all(chunks(wanted(list), first).map(async (c) => {
      const answered = await fetchChunk(lang, c)
      if (active === lang) for (const k of c) for (const s of bySrc.get(k) ?? []) write(s, lang)
      return answered
    }))).every(Boolean)
    if (!ok) failedAt = Date.now()
    if (active === lang) for (const s of list) write(s, lang) // (also the slots whose sentence was already asked for by another slot)
  }
  setBusy(1)
  try { await run(seen, FIRST_CHUNK); await run(unseen, CHUNK.strings) } finally { setBusy(-1) }
  if (incomplete && retries < 2 && active === lang) { incomplete = false; retries++; setTimeout(() => void pass(), 3500 * retries) }
}

/** translate the whole page now, and again whenever it changes; one run at a time */
async function pass(): Promise<void> {
  if (running) { rerun = true; return }
  running = true
  try {
    do { rerun = false; if (active) await translateTree(document.body, active) } while (rerun)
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
  document.documentElement.lang = lang ?? 'en'
  if (!lang) { active = null; clearTimeout(debounce); watch(false); restoreOriginal(); return }
  if (active && active !== lang) restoreOriginal() // from one language to another: start from the English text
  active = lang
  failedAt = 0; retries = 0; incomplete = false
  watch(true)
  await pass()
}
