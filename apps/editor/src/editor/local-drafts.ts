import type { Presentation } from '@prompttoppt/validation'

/**
 * THE COPY ON THIS DEVICE of a deck's unsaved edits: what survives a lost connection, a closed tab, a crash or a restart until the server has them.
 *
 * Kept in IndexedDB (room for large decks, written off the main thread's string building), with localStorage as the fallback where IndexedDB is
 * blocked (some private windows). Every write says whether it WORKED: the editor tells the person their changes are "saved on this device" only
 * when this returned true for the latest edit.
 *
 * A draft carries the document, the server revision it started from and that revision's document (`base`): when the server has moved on by the time
 * the draft is found, the two can be merged (docdiff.ts recoverDocs) instead of one throwing the other away.
 */
export interface Draft {
  id: string
  doc: Presentation
  /** the server revision the edits started from */
  revision: number
  /** the deck as the server held it at `revision` (absent in the localStorage fallback and in drafts written before 2026-12-03) */
  base?: Presentation | null | undefined
  savedAt: number
}

const DB = 'slidesdone-drafts'
const STORE = 'drafts'
/** the stores of this device's database: drafts (here) and the AI request journal (ai-journal.ts) */
const STORES = [STORE, 'ai-ops'] as const
const legacyKey = (id: string) => `prompttoppt:draft:${id}`

let opening: Promise<IDBDatabase | null> | null = null
/** this device's database (null where IndexedDB is unavailable): shared by the drafts and the AI request journal */
export function deviceDb(): Promise<IDBDatabase | null> {
  if (opening) return opening
  opening = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null)
      const req = indexedDB.open(DB, 2)
      req.onupgradeneeded = () => { for (const name of STORES) if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, { keyPath: 'id' }) }
      // a newer version of the page asking to upgrade this database: this tab steps aside (closes) instead of blocking it; its next write opens again
      req.onsuccess = () => { const d = req.result; d.onversionchange = () => { d.close(); opening = null }; resolve(d) }
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return opening
}

export function tx<T>(d: IDBDatabase, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>, store: (typeof STORES)[number] = STORE): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode)
    const r = run(t.objectStore(store))
    t.oncomplete = () => resolve(r.result)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  })
}

/** localStorage: the fallback, and the last-chance write while the page is closing (synchronous) */
export function putDraftSync(d: Draft): boolean {
  // with its starting point (`base`) when it fits, so a server that moved on can still be merged with; without it when the space is short (the edits matter most)
  for (const copy of [{ doc: d.doc, revision: d.revision, savedAt: d.savedAt, ...(d.base ? { base: d.base } : {}) }, { doc: d.doc, revision: d.revision, savedAt: d.savedAt }]) {
    try { localStorage.setItem(legacyKey(d.id), JSON.stringify(copy)); return true } catch { /* quota: try the smaller copy */ }
  }
  return false
}

/** Stores the draft. true = it is on this device now. */
export async function putDraft(d: Draft): Promise<boolean> {
  const conn = await deviceDb()
  if (conn) {
    try {
      await tx(conn, 'readwrite', (s) => s.put(d))
      try { localStorage.removeItem(legacyKey(d.id)) } catch { /* the older copy is only a fallback */ }
      return true
    } catch { /* quota or a closed database: fall through to localStorage */ }
  }
  return putDraftSync(d)
}

/** The newest draft of a deck (IndexedDB or the localStorage copy, whichever is newer), or null. */
export async function getDraft(id: string): Promise<Draft | null> {
  let fromDb: Draft | null = null
  const conn = await deviceDb()
  if (conn) { try { fromDb = (await tx<Draft | undefined>(conn, 'readonly', (s) => s.get(id))) ?? null } catch { fromDb = null } }
  let fromLs: Draft | null = null
  try {
    const raw = localStorage.getItem(legacyKey(id))
    if (raw) { const b = JSON.parse(raw) as { doc: Presentation; revision: number; savedAt?: number; base?: Presentation | null }; fromLs = { id, doc: b.doc, revision: b.revision, savedAt: b.savedAt ?? 0, ...(b.base ? { base: b.base } : {}) } }
  } catch { fromLs = null }
  // the page-closing copy is newer; when it had no room for its starting point, the device copy of the SAME revision has it (both started from that server version)
  if (fromDb && fromLs) return fromLs.savedAt > fromDb.savedAt ? { ...fromLs, base: fromLs.base ?? (fromDb.revision === fromLs.revision ? fromDb.base : undefined) } : fromDb
  return fromDb ?? fromLs
}

/** The server has everything: the draft goes. */
export async function clearDraft(id: string): Promise<void> {
  try { localStorage.removeItem(legacyKey(id)) } catch { /* ignore */ }
  const conn = await deviceDb()
  if (conn) { try { await tx(conn, 'readwrite', (s) => s.delete(id)) } catch { /* ignore */ } }
}
