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
const legacyKey = (id: string) => `prompttoppt:draft:${id}`

let opening: Promise<IDBDatabase | null> | null = null
function db(): Promise<IDBDatabase | null> {
  if (opening) return opening
  opening = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null)
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' }) }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return opening
}

function tx<T>(d: IDBDatabase, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode)
    const r = run(t.objectStore(STORE))
    t.oncomplete = () => resolve(r.result)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  })
}

/** localStorage: the fallback, and the last-chance write while the page is closing (synchronous) */
export function putDraftSync(d: Draft): boolean {
  try {
    localStorage.setItem(legacyKey(d.id), JSON.stringify({ doc: d.doc, revision: d.revision, savedAt: d.savedAt }))
    return true
  } catch {
    return false
  }
}

/** Stores the draft. true = it is on this device now. */
export async function putDraft(d: Draft): Promise<boolean> {
  const conn = await db()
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
  const conn = await db()
  if (conn) { try { fromDb = (await tx<Draft | undefined>(conn, 'readonly', (s) => s.get(id))) ?? null } catch { fromDb = null } }
  let fromLs: Draft | null = null
  try {
    const raw = localStorage.getItem(legacyKey(id))
    if (raw) { const b = JSON.parse(raw) as { doc: Presentation; revision: number; savedAt?: number }; fromLs = { id, doc: b.doc, revision: b.revision, savedAt: b.savedAt ?? 0 } }
  } catch { fromLs = null }
  if (fromDb && fromLs) return fromLs.savedAt > fromDb.savedAt ? fromLs : fromDb
  return fromDb ?? fromLs
}

/** The server has everything: the draft goes. */
export async function clearDraft(id: string): Promise<void> {
  try { localStorage.removeItem(legacyKey(id)) } catch { /* ignore */ }
  const conn = await db()
  if (conn) { try { await tx(conn, 'readwrite', (s) => s.delete(id)) } catch { /* ignore */ } }
}
