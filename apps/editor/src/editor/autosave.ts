import { useCallback, useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { ApiError, isGateError } from '@prompttoppt/api-client'
import type { GateCode, Presentation } from '@prompttoppt/validation'
import { api } from '@/lib/api'
import { mergeDocs } from '@prompttoppt/validation'
import { useLive, othersOf } from './live'
import { useDoc } from './store'
import { clearDraft, putDraft, putDraftSync } from './local-drafts'
import { useConnectivity } from '@/lib/connectivity'

/**
 * saved     the server has every change
 * dirty     changes waiting for the next save (a second or two)
 * saving    a save is on its way
 * offline   no connection: retried with backoff and when the connection returns
 * retrying  the server failed or asked us to slow down: retried after its wait
 * auth      the session ended: retried once the person has signed in again
 * conflict  the deck keeps changing elsewhere and merging did not settle: the person chooses
 * error     the server refused this deck as it is (too large, invalid, over the plan): not retried until the next edit
 */
export type SaveStatus = 'saved' | 'dirty' | 'saving' | 'offline' | 'retrying' | 'auth' | 'conflict' | 'error'
/** the copy on this device: none needed, written for the latest edit, or the write failed (then nothing but this tab holds the edits) */
export type LocalCopy = 'none' | 'written' | 'failed'

/** The open deck's save state for the rest of the editor (the connection banner words "your changes are saved on this device" from it). */
export const useSaveState = create<{ deckId: string | null; status: SaveStatus; local: LocalCopy; unsaved: boolean }>(() => ({ deckId: null, status: 'saved', local: 'none', unsaved: false }))

/** What the header says (short) and how it is coloured. Only true statements: "Saved" = the server confirmed; "on this device" = the local write worked. */
export function saveStatusText(status: SaveStatus, local: LocalCopy): { text: string; tone: 'ok' | 'busy' | 'warn' | 'bad' } {
  switch (status) {
    case 'saved': return { text: 'Saved', tone: 'ok' }
    case 'dirty': return { text: 'Unsaved changes…', tone: 'busy' }
    case 'saving': return { text: 'Saving…', tone: 'busy' }
    case 'offline': return local === 'written' ? { text: 'Offline · saved on this device', tone: 'warn' } : { text: 'Offline · not saved', tone: 'bad' }
    case 'retrying': return { text: local === 'written' ? 'Sync pending · saved on this device' : 'Sync pending', tone: 'warn' }
    case 'auth': return { text: 'Sign in to sync', tone: 'bad' }
    case 'conflict': return { text: 'Conflict', tone: 'bad' }
    case 'error': return { text: 'Not saved', tone: 'bad' }
  }
}

/** The longer sentence for the banner under the header (null = nothing to say). */
export function saveStatusMessage(status: SaveStatus, local: LocalCopy, detail: string | null): string | null {
  const kept = local === 'written' ? 'Your changes are saved on this device' : 'Keep this tab open: your latest changes are only in this tab'
  switch (status) {
    case 'offline': return `You're offline. ${kept} and will sync when you're back online.`
    case 'retrying': return `We couldn't sync your latest changes yet. ${kept}; we'll keep trying.`
    case 'auth': return `Your session has ended. Sign in again in another tab to keep syncing. ${kept}.`
    case 'conflict': return 'This presentation keeps changing in another tab or device.'
    case 'error': return `${detail ?? 'The server could not save this version.'} ${kept}.`
    default: return null
  }
}

/** thrown by `requireSaved` when the server does not have the person's latest edits: the caller (AI, export, copy) stops and shows the sentence */
export class NotSavedError extends Error {
  constructor(message: string) { super(message); this.name = 'NotSavedError' }
}
const notSavedText = (status: SaveStatus, detail: string | null): string => {
  if (status === 'offline') return "You're offline, so this could not start. Nothing was charged. Try again once you're back online."
  if (status === 'auth') return 'Your session has ended. Sign in again, then try once more. Nothing was charged.'
  if (status === 'conflict') return 'This presentation was changed elsewhere. Choose which version to keep first (the bar above the slides).'
  if (status === 'error') return `Your latest changes are not saved, so this would use an older version. ${detail ?? ''}`.trim()
  return "Your latest changes could not be saved yet, so this would use an older version. Try again in a moment. Nothing was charged."
}

const DEBOUNCE_MS = 1500
const LIVE_DEBOUNCE_MS = 700 // somebody is watching: publish sooner (still under the 120 saves/min limit)
const LOCAL_MS = 300 // the copy on this device follows every edit within a moment
const MAX_REBASES = 8
const backoff = (n: number) => Math.min(30_000, 2000 * 2 ** n) + Math.round(Math.random() * 400)

/**
 * Debounced, conflict-safe autosave.
 *  - saves ~1.5 s after the last change, at once when the tab is hidden, and on demand (Ctrl/Cmd+S → a version)
 *  - every edit is also written to this device (local-drafts.ts) until the server has it; the result of that write is what the person is told
 *  - sends the revision it is based on; a 409 merges the other copy with my edits (three-way) and saves again
 *  - each failure has its own rule: no connection / server failure → backoff; 429 → the server's Retry-After; 401 → wait for sign-in; 4xx refusal → stop and say why
 *  - tells other tabs about each save (BroadcastChannel) so an idle tab adopts it and a dirty tab merges early
 */
export function useAutosave(id: string, onAdopt: (doc: Presentation, revision: number) => void, onGate?: (e: ApiError & { code: GateCode }) => void) {
  const [status, setStatus] = useState<SaveStatus>('saved')
  const [detail, setDetail] = useState<string | null>(null)
  const [local, setLocal] = useState<LocalCopy>('none')
  const savedSeq = useRef(useDoc.getState().seq)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const localTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inflight = useRef<Promise<void> | null>(null)
  /** per deck id: the revision the server last confirmed and the last edit count it holds — read when leaving a deck (the editor has cleared the store by then, and this hook is reused when you move to another deck) */
  const deckState = useRef(new Map<string, { revision: number; savedSeq: number }>())
  const failures = useRef(0)
  const statusRef = useRef<SaveStatus>('saved')
  const detailRef = useRef<string | null>(null)
  const localRef = useRef<LocalCopy>('none')
  const channel = useRef<BroadcastChannel | null>(null)
  const scheduleRef = useRef<(ms?: number) => void>(() => {})
  /** the deck exactly as the server last confirmed it (loaded or saved): the common ancestor for three-way merges with collaborators */
  const synced = useRef<Presentation | null>(useDoc.getState().doc)
  const pulling = useRef(false)
  const pullAgain = useRef(false)
  const pullRef = useRef<(force?: boolean) => Promise<void>>(async () => {})
  const rebases = useRef(0)
  const adopt = useRef(onAdopt)
  const gate = useRef(onGate)
  useEffect(() => {
    adopt.current = onAdopt
    gate.current = onGate
  })
  const publish = () => useSaveState.setState({ deckId: id, status: statusRef.current, local: localRef.current, unsaved: useDoc.getState().seq !== savedSeq.current })
  const set = (s: SaveStatus, d: string | null = null) => {
    statusRef.current = s
    setStatus(s)
    setDetail(d)
    detailRef.current = d
    publish()
  }
  const setLocalCopy = (l: LocalCopy) => { localRef.current = l; setLocal(l); publish() }

  /** writes the latest edits to this device (debounced); `now` = at once (the tab is being hidden) */
  const keepLocal = useCallback((now = false) => {
    if (localTimer.current) clearTimeout(localTimer.current)
    const write = async () => {
      localTimer.current = null
      const { doc, revision, seq } = useDoc.getState()
      if (!doc || seq === savedSeq.current) return
      const ok = await putDraft({ id, doc, revision, base: synced.current, savedAt: Date.now() })
      if (useDoc.getState().seq !== savedSeq.current) setLocalCopy(ok ? 'written' : 'failed')
    }
    if (now) void write()
    else localTimer.current = setTimeout(() => void write(), LOCAL_MS)
  }, [id])

  const run = useCallback(
    async (snapshot: boolean, keepPrevious = false): Promise<void> => {
      if (statusRef.current === 'conflict') return
      const { doc, revision, seq } = useDoc.getState()
      if (!doc || (seq === savedSeq.current && !snapshot)) return
      set('saving')
      try {
        const res = await api.savePresentation(id, revision, doc, snapshot, keepPrevious)
        failures.current = 0
        useDoc.getState().setRevision(res.revision)
        deckState.current.set(id, { revision: res.revision, savedSeq: seq })
        synced.current = doc
        rebases.current = 0
        savedSeq.current = seq
        channel.current?.postMessage({ type: 'saved', revision: res.revision })
        if (useDoc.getState().seq !== seq) {
          set('dirty')
          scheduleRef.current(300)
        } else {
          void clearDraft(id)
          setLocalCopy('none')
          set('saved')
        }
      } catch (e) {
        const err = e instanceof ApiError ? e : null
        if (err?.code === 'CONFLICT') {
          // someone saved first: merge their version with my unsaved edits and save again; only ask the user if that keeps failing
          if (++rebases.current > MAX_REBASES) set('conflict')
          else { set('dirty'); void pullRef.current(true) }
        } else if (err && isGateError(err)) {
          set('error', err.message) // e.g. slide cap / premium theme: the server said no — edits kept, the person is offered the plan
          gate.current?.(err)
        } else if (err?.category === 'auth') {
          set('auth')
          scheduleRef.current(60_000) // and on focus (below): once signed in again it goes through
        } else if (err?.category === 'limit') {
          failures.current++
          set('retrying')
          scheduleRef.current(err.retryAfterMs ?? backoff(failures.current))
        } else if (err && err.category !== 'network' && err.category !== 'server' && err.status !== 0) {
          // refused as it is (too large, invalid, gone): trying the same again cannot work; the next edit tries again
          console.warn(`[save] refused: ${err.code} ${err.message} (reference ${err.requestId?.slice(0, 8) ?? 'none'})`) // the exact reason, for support; the person gets a plain sentence
          set('error', err.code === 'TOO_LARGE' ? 'This presentation is too large to save (over 3 MB): remove some pictures or slides.' : err.code === 'INVALID_DOCUMENT' ? 'This version of the presentation could not be saved (the server found a problem in it).' : err.message)
        } else {
          failures.current++
          set(err?.category === 'network' ? 'offline' : 'retrying')
          scheduleRef.current(backoff(failures.current))
        }
        keepLocal(true)
      }
    },
    [id, keepLocal],
  )

  /** one save at a time: a second call while one is on its way waits for it, then saves whatever is newer */
  const save = useCallback(async (snapshot = false, keepPrevious = false): Promise<void> => {
    while (inflight.current) await inflight.current
    const p = run(snapshot, keepPrevious).finally(() => {
      inflight.current = null
      if (pullAgain.current) { pullAgain.current = false; void pullRef.current() }
    })
    inflight.current = p
    await p
  }, [run])

  /**
   * A collaborator (or another tab) saved a newer revision. Nothing unsaved here → just adopt it. Unsaved edits here → three-way merge
   * (their version + what I changed since my last sync) and save the result on top. History is kept: undo only ever reverts MY changes.
   */
  const pull = useCallback(async (force = false) => {
    if (pulling.current || inflight.current) { pullAgain.current = true; return }
    pulling.current = true
    try {
      const known = useDoc.getState().revision
      // asking "only if changed" keeps a deck being written (or edited by others) cheap: the common answer is a few bytes
      const got = force ? await api.getPresentation(id) : await api.getPresentationIfChanged(id, known)
      if ('unchanged' in got) return
      const latest = got
      const st = useDoc.getState()
      if (!st.doc || (!force && latest.revision <= st.revision)) return
      const dirty = st.seq !== savedSeq.current
      if (!dirty) {
        useDoc.getState().adoptRemote(latest.document, latest.revision)
        synced.current = latest.document
        savedSeq.current = useDoc.getState().seq
        if (statusRef.current !== 'conflict') set('saved')
        return
      }
      const merged = mergeDocs(synced.current ?? latest.document, st.doc, latest.document)
      synced.current = latest.document
      useDoc.getState().mergeRemote(merged, latest.revision) // bumps seq: the merged deck still has to be saved
      if (statusRef.current === 'conflict') set('dirty')
      scheduleRef.current(150)
    } catch {
      /* offline or transient: the next event or save retries */
    } finally {
      pulling.current = false
      if (pullAgain.current && !inflight.current) { pullAgain.current = false; void pullRef.current() }
    }
  }, [id])
  useEffect(() => { pullRef.current = pull }, [pull])

  useEffect(() => {
    const schedule = (ms = DEBOUNCE_MS) => {
      if (timer.current) clearTimeout(timer.current)
      const live = othersOf(useLive.getState().peers, useLive.getState().you?.userId).length > 0
      timer.current = setTimeout(() => void save(), live ? Math.min(ms, LIVE_DEBOUNCE_MS) : ms)
    }
    scheduleRef.current = schedule
    savedSeq.current = useDoc.getState().seq
    publish()
    const ch = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(`prompttoppt:deck:${id}`) : null
    channel.current = ch
    if (ch) {
      ch.onmessage = (ev: MessageEvent<{ type: string; revision: number }>) => {
        if (ev.data?.type === 'saved' && ev.data.revision > useDoc.getState().revision) void pullRef.current() // another tab of mine saved: merge it in
      }
    }

    const last: { doc: Presentation | null; revision: number; seq: number } = { doc: useDoc.getState().doc, revision: useDoc.getState().revision, seq: useDoc.getState().seq }
    const unsub = useDoc.subscribe((s, prev) => {
      if (s.doc) {
        last.doc = s.doc; last.revision = s.revision; last.seq = s.seq
        const known = deckState.current.get(id)
        deckState.current.set(id, { revision: s.revision, savedSeq: s.seq === 0 ? 0 : (known?.savedSeq ?? 0) })
      }
      if (s.doc && s.doc !== prev.doc && s.seq === 0) {
        // a fresh load (another deck, or a reload): this is exactly what the server holds, and the edit counter starts again at 0.
        // The saved-edit marker must restart too: left over from the previous deck it made the first edit here look "already saved",
        // so the edit was never sent and the status stayed "Unsaved changes…" forever.
        synced.current = s.doc
        savedSeq.current = 0
        return
      }
      if (s.seq === prev.seq || !s.doc) return
      // a waiting state (offline, retrying, signed out, refused) stays until a save changes it: the edit is kept on this device meanwhile
      if (statusRef.current === 'saved' || statusRef.current === 'dirty') set('dirty')
      else publish()
      keepLocal()
      // after a refusal, an edit is a new attempt; while waiting for the connection, the scheduled retry stays as it is
      if (statusRef.current === 'dirty' || statusRef.current === 'error') schedule()
    })
    const anyUnsaved = () => useDoc.getState().doc !== null && useDoc.getState().seq !== savedSeq.current
    const flush = () => {
      if (!anyUnsaved()) return
      keepLocal(true)
      if (statusRef.current !== 'conflict') void save()
    }
    const onHide = () => document.visibilityState === 'hidden' && flush()
    const onFocus = () => { if (statusRef.current === 'auth' || statusRef.current === 'offline' || statusRef.current === 'retrying') void save() }
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!anyUnsaved()) return
      // the page is going: the asynchronous copy may not finish, so the last edits are also written synchronously, then the person is asked
      const { doc, revision } = useDoc.getState()
      if (doc) putDraftSync({ id, doc, revision, base: synced.current, savedAt: Date.now() })
      flush()
      e.preventDefault()
    }
    const onOnline = () => void save()
    // the connection monitor saw the API answer again (after an outage, or the server coming back): send what waited, without waiting for the backoff
    const unsubNet = useConnectivity.subscribe((n, p) => {
      const good = (x: string) => x === 'online' || x === 'unstable'
      if (good(n.state) && !good(p.state) && (statusRef.current === 'offline' || statusRef.current === 'retrying')) void save()
    })
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('focus', onFocus)
    window.addEventListener('beforeunload', onUnload)
    window.addEventListener('online', onOnline)
    return () => {
      unsub()
      unsubNet()
      // Leaving this deck (another deck, Home, Back) with an edit still waiting for the debounce: send it instead of dropping it.
      // By now the editor has already cleared the open deck from the store, so the last state seen here is what gets saved.
      const snap = { ...last }
      const unsent = statusRef.current !== 'saved' && statusRef.current !== 'conflict' && snap.doc && snap.seq !== (deckState.current.get(id)?.savedSeq ?? 0)
      if (unsent && snap.doc) {
        void putDraft({ id, doc: snap.doc, revision: snap.revision, base: synced.current, savedAt: Date.now() })
        void (async () => {
          while (inflight.current) await inflight.current.catch(() => {}) // a save is already on its way: let it land first
          const st = deckState.current.get(id)
          if (!snap.doc || snap.seq === (st?.savedSeq ?? 0)) return // that save already carried this edit
          try { await api.savePresentation(id, st?.revision ?? snap.revision, snap.doc, false); void clearDraft(id) } catch { /* the copy on this device keeps the edit; it is offered when the deck is opened again */ }
        })()
      }
      if (timer.current) clearTimeout(timer.current)
      if (localTimer.current) clearTimeout(localTimer.current)
      useSaveState.setState({ deckId: null, status: 'saved', local: 'none', unsaved: false })
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('beforeunload', onUnload)
      window.removeEventListener('online', onOnline)
      ch?.close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, save, keepLocal])

  /**
   * Conflict resolution, never throwing either version away:
   *  `reload`    the other copy becomes current; MY version is kept in Version history (saved as a version first, then theirs restored on top)
   *  `overwrite` my version becomes current; THEIR version is kept in Version history
   * Returns a sentence for the person, or throws (no connection): the conflict stays and nothing is lost.
   */
  const resolve = useCallback(
    async (how: 'reload' | 'overwrite'): Promise<string> => {
      const latest = await api.getPresentation(id)
      const mine = useDoc.getState().doc
      if (how === 'overwrite' || !mine) {
        useDoc.getState().setRevision(latest.revision)
        statusRef.current = 'dirty'
        await save(true, true)
        return 'Your version is saved. The other version is kept in Version history.'
      }
      // mine first, as a version of its own; then their copy is restored on top (it becomes the current version again)
      const kept = await api.savePresentation(id, latest.revision, mine, true, true)
      const restored = await api.restoreVersion(id, kept.version - 1, kept.revision)
      useDoc.getState().load(restored.document, restored.revision)
      synced.current = restored.document
      savedSeq.current = 0
      void clearDraft(id)
      setLocalCopy('none')
      adopt.current(restored.document, restored.revision)
      set('saved')
      return 'Loaded the latest version. Your version is kept in Version history.'
    },
    [id, save],
  )

  /**
   * Save now and say whether the server has everything. Waits for a save already on its way. Callers that need the server's copy to be the
   * person's (export, AI, duplicate) stop when this is false and say so, instead of working from an older version.
   */
  const saveNow = useCallback(async (snapshot = false): Promise<boolean> => {
    await save(snapshot)
    return statusRef.current === 'saved' && useDoc.getState().seq === savedSeq.current
  }, [save])

  /** saveNow for callers that must not work from an older copy: throws NotSavedError (with the sentence to show) when the server lacks the latest edits */
  const requireSaved = useCallback(async (): Promise<void> => {
    if (!(await saveNow(false))) throw new NotSavedError(notSavedText(statusRef.current, detailRef.current))
  }, [saveNow])

  /** a recovered copy (docdiff.ts recoverDocs) is saved with the server's copy kept in history first */
  const saveRecovered = useCallback(async () => { await save(true, true) }, [save])

  return { status, detail, local, saveNow, requireSaved, saveRecovered, resolve, pull: useCallback(() => void pullRef.current(), []), text: saveStatusText(status, local), message: saveStatusMessage(status, local, detail) }
}
