import { produce, type Draft } from 'immer'
import { create } from 'zustand'
import type { Presentation } from '@prompttoppt/validation'
import { applyDiff, diffDocs } from '@prompttoppt/validation'

/** One undo step = the deck before and after (they share almost all their memory). The change itself is derived by id on demand, so history survives collaborators' edits. */
interface Entry {
  label: string
  before: Presentation
  after: Presentation
  mergeKey?: string | undefined
  at: number
}

interface DocState {
  doc: Presentation | null
  /** server revision this copy is based on (optimistic-concurrency token for saves) */
  revision: number
  past: Entry[]
  future: Entry[]
  /** bumps on EVERY change incl. undo/redo — autosave subscribes to this */
  seq: number
  /** a VIEWER's copy (they may look, present and comment): every change is refused here, whatever part of the editor asks (the server refuses saves too) */
  readOnly: boolean
  setReadOnly: (v: boolean) => void
  /**
   * The most slides this deck may have (the OWNER's plan: a collaborator edits under it). A change that would take the deck past it is refused here, whatever part of the
   * editor asks (new slide, duplicate, paste, a template layout, an assistant answer), and `onSlideCap` says so; the server refuses such a save too. A deck already over
   * it (the plan changed) keeps every slide and every other change: only adding more is refused.
   */
  slideCap: { max: number; onOver: (max: number) => void } | null
  setSlideCap: (cap: DocState['slideCap']) => void
  load: (doc: Presentation, revision: number) => void
  apply: (label: string, recipe: (d: Draft<Presentation>) => void, opts?: { mergeKey?: string }) => void
  undo: () => void
  redo: () => void
  setRevision: (revision: number) => void
  /**
   * Adds what follows from the last change to that same undo step (a table's frame grown to the rows the change gave it): one undo takes back both. Only right
   * after a change of this copy: never after an undo, a redo or a collaborator's version.
   */
  amend: (recipe: (d: Draft<Presentation>) => void) => void
  /** replace the document without touching history (used when adopting a restored/recovered copy) */
  replaceDoc: (doc: Presentation, revision: number) => void
  /** a collaborator's saved version replaced mine and I had nothing unsaved: not a local change (no seq bump → nothing to autosave), history kept */
  adoptRemote: (doc: Presentation, revision: number) => void
  /** their version merged with my unsaved edits: a local change that still has to be saved on top of their revision */
  mergeRemote: (doc: Presentation, revision: number) => void
}

const MAX_HISTORY = 200
const MERGE_WINDOW_MS = 1000

/**
 * The document store: ONLY serializable document state + its history (spec §9 "separate document state from UI state").
 * Every change is recorded as patches + inverse patches, so undo/redo is exact and cheap (no snapshots of the whole deck).
 * Rapid edits with the same `mergeKey` (typing, nudging) collapse into one undo step.
 */
export const useDoc = create<DocState>((set, get) => ({
  doc: null,
  revision: 1,
  past: [],
  future: [],
  seq: 0,
  readOnly: false,
  slideCap: null,
  setSlideCap: (slideCap) => set({ slideCap }),
  setReadOnly: (readOnly) => set({ readOnly, ...(readOnly ? { past: [], future: [] } : {}) }),
  load: (doc, revision) => set({ doc, revision, past: [], future: [], seq: 0 }),
  replaceDoc: (doc, revision) => set((s) => ({ doc, revision, seq: s.seq + 1 })),
  setRevision: (revision) => set({ revision }),
  adoptRemote: (doc, revision) => set({ doc, revision }),
  mergeRemote: (doc, revision) => set((s) => (s.readOnly ? { doc, revision } : { doc, revision, seq: s.seq + 1 })), // (a viewer has nothing of their own to merge or save)
  apply: (label, recipe, opts) => {
    const { doc, past } = get()
    if (!doc || get().readOnly) return
    const next = produce(doc, recipe)
    if (next === doc) return
    const cap = get().slideCap
    if (cap && next.slides.length > cap.max && next.slides.length > doc.slides.length) { cap.onOver(cap.max); return }
    const now = Date.now()
    const last = past[past.length - 1]
    let nextPast: Entry[]
    if (opts?.mergeKey && last?.mergeKey === opts.mergeKey && now - last.at < MERGE_WINDOW_MS) {
      nextPast = [...past.slice(0, -1), { ...last, after: next, at: now }] // typing / nudging collapses into one step: first "before", latest "after"
    } else {
      nextPast = [...past, { label, before: doc, after: next, mergeKey: opts?.mergeKey, at: now }].slice(-MAX_HISTORY)
    }
    set((s) => ({ doc: next, past: nextPast, future: [], seq: s.seq + 1 }))
  },
  amend: (recipe) => {
    const { doc, past, readOnly } = get()
    const last = past[past.length - 1]
    if (!doc || readOnly || !last || last.after !== doc) return
    const next = produce(doc, recipe)
    if (next === doc) return
    set((s) => ({ doc: next, past: [...past.slice(0, -1), { ...last, after: next }], seq: s.seq + 1 }))
  },
  undo: () => {
    if (get().readOnly) return
    const { doc, past, future } = get()
    const entry = past[past.length - 1]
    if (!doc || !entry) return
    set((s) => ({ doc: applyDiff(doc, diffDocs(entry.before, entry.after), 'backward', true), past: past.slice(0, -1), future: [...future, entry], seq: s.seq + 1 }))
  },
  redo: () => {
    if (get().readOnly) return
    const { doc, past, future } = get()
    const entry = future[future.length - 1]
    if (!doc || !entry) return
    set((s) => ({ doc: applyDiff(doc, diffDocs(entry.before, entry.after), 'forward', true), past: [...past, { ...entry, mergeKey: undefined }], future: future.slice(0, -1), seq: s.seq + 1 }))
  },
}))

export const canUndo = () => useDoc.getState().past.length > 0
export const canRedo = () => useDoc.getState().future.length > 0
export const nextUndoLabel = () => useDoc.getState().past.at(-1)?.label ?? null
