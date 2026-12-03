import { create } from 'zustand'

/**
 * The one place the app tells the person something happened (docs/EDITOR_RELIABILITY.md §2.8). Every page and dialog calls `notify()`; one
 * <Notifications /> at the app root shows them. It replaces the editor's own toast (a newer message was cut short by the older one's timer), the export
 * pill drawn on top of it, and the browser's alert().
 *
 *  - each message has its own timer: a newer one never shortens or hides another
 *  - the same message again (same key, or the same words) is not stacked: it is shown once, its timer starts again and a count says how many times
 *  - errors stay longer than news, and are announced at once to screen readers (role=alert)
 *  - `sticky` stays until it is dismissed by its key (work in progress, e.g. "Exporting…"); the latest few are shown, the oldest go first
 *
 * Not for: the connection (ConnectionBanner), this deck's save problems (the save bar), questions that need an answer (a dialog).
 */
export type Tone = 'info' | 'success' | 'error'
export interface Note {
  id: number
  key: string
  text: string
  tone: Tone
  sticky: boolean
  /** how many times it was asked for (shown as ×N when more than one) */
  count: number
  action?: { label: string; run: () => void } | undefined
}
export interface NotifyOptions {
  tone?: Tone
  /** one message per key: a new one with the same key replaces it (e.g. "Exporting…" then "PDF downloaded.") */
  key?: string
  sticky?: boolean
  /** how long it stays, in ms (default 5 s; errors 9 s) */
  ms?: number
  action?: { label: string; run: () => void }
}

export const SHOWN_AT_ONCE = 3
const MS: Record<Tone, number> = { info: 5000, success: 5000, error: 9000 }

interface State { notes: Note[] }
export const useNotes = create<State>(() => ({ notes: [] }))
const timers = new Map<number, ReturnType<typeof setTimeout>>()
let seq = 0

function drop(id: number) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  useNotes.setState((s) => ({ notes: s.notes.filter((n) => n.id !== id) }))
}

/** Shows a message; returns its key (pass it to `dismiss`). */
export function notify(text: string, o: NotifyOptions = {}): string {
  const tone = o.tone ?? 'info'
  const key = o.key ?? `${tone}:${text}`
  const notes = useNotes.getState().notes
  const same = notes.find((n) => n.key === key)
  const id = same?.id ?? ++seq
  const note: Note = { id, key, text, tone, sticky: !!o.sticky, count: same && same.text === text ? same.count + 1 : 1, ...(o.action ? { action: o.action } : {}) }
  let next = same ? notes.map((n) => (n.id === id ? note : n)) : [...notes, note]
  // the oldest that is not work in progress makes room first
  while (next.length > SHOWN_AT_ONCE) {
    const old = next.find((n) => !n.sticky) ?? next[0]!
    clearTimeout(timers.get(old.id)); timers.delete(old.id)
    next = next.filter((n) => n !== old)
  }
  useNotes.setState({ notes: next })
  clearTimeout(timers.get(id))
  timers.delete(id)
  if (!note.sticky) timers.set(id, setTimeout(() => drop(id), o.ms ?? MS[tone]))
  return key
}

export function dismiss(key: string) {
  const n = useNotes.getState().notes.find((x) => x.key === key)
  if (n) drop(n.id)
}

/** (tests) */
export function clearNotes() {
  for (const t of timers.values()) clearTimeout(t)
  timers.clear()
  useNotes.setState({ notes: [] })
}
