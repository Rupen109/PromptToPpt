import { Brain, Check, MessageSquare, RotateCcw, Paperclip, Pencil, SendHorizontal, Sparkles, Square, Target, X } from '@prompttoppt/ui/icons'
import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { DeckSources } from './DeckSources'
import { AiAttention } from './AiAttention'
import { introducedAttention, type Attention } from '@prompttoppt/theme'
import { ApiError, isGateError, type AiAssistResult, type AiContinuation, type AiImageProposal, type ModelOption, type SourceSummary } from '@prompttoppt/api-client'
import { OFFER_FOR_MS, forgetOp, opsFor, recordOp, type AiOp } from '@/editor/ai-journal'
import { useConnectivity } from '@/lib/connectivity'
import { NotSavedError } from '@/editor/autosave'
import { SourcesDialog } from '@/components/SourcesDialog'
import { AskDeck } from '@/components/editor/AskDeck'
import { AiMemory } from '@/components/editor/AiMemory'
import { LAYOUT_IDS, QUICK_EDITS, type QuickEditId, ASSIST_LIMITS, clip, clipConversation, clipRecent, compactSlides, findUrls, type Presentation, type Restructure, type Slide } from '@prompttoppt/validation'
import { applyAssistVerified, type AssistAnswer } from '@/editor/assist-apply'
import { planAnswerUndo, undoIdIn } from '@/editor/assist-undo'
import { notify } from '@/lib/notify'
import * as C from '@/editor/commands'
import { useDoc } from '@/editor/store'
import { api } from '@/lib/api'
import { useEntitlements } from '@/lib/entitlements'
import { aspectFor, placeImage } from '@/lib/images'
import { useUi } from '@/editor/ui'
import { undoHint, undoKeys } from '../../lib/keys'

type Msg =
  | { role: 'user'; text: string }
  | { role: 'ai'; reply: string; applied: string[]; notes: string[]; /** the answer as built (English) when it is shown translated: the assistant's own context stays exact */ original?: { reply: string; applied: string[]; notes: string[] }; upgrade?: string; continueWith?: string; /** a prepared present / export / share: one button, the person's click is the confirmation */ action?: UiAction; credits: number; images?: AiImageProposal[]; askAbout?: string; options?: { label: string; reply: string; confirm?: Restructure }[]; /** a long job done in parts: progress and the button for the next part */ continuation?: AiContinuation; /** what the request did, in the past ("Read your request · Rewrote 3 slides"), from the server */ steps?: string[]; undo?: string; /** the undo record of this answer (kept in memory when too big to save with the chat) */ undoId?: string; revertedUndo?: string[]; /** problems this answer brought into the slides it changed (pass E): shown under it with Show and a certain fix */ attention?: Attention[]; /** parts whose AI call failed: "Try again" sends just them */ retry?: { text: string; slideId?: string }[] }
  | { role: 'error'; text: string }

/** What the assistant changed (newest last), per presentation, kept for the whole page session so closing the panel does not lose it; rebuilt from the saved chat after a reload. */
const UNDO_STACKS = new Map<string, C.AssistUndo[]>()
const MAX_UNDO = 5
/** the most problems kept on one answer (a new design on a big deck can touch every slide) */
const MAX_ATTENTION = 40
/**
 * The request running for each deck on this page, kept OUTSIDE the panel: closing the panel does not stop a request (its answer is still applied), so a panel opened
 * again must know one is running: it sends nothing until it ends, leaves it out of its "earlier requests" check (this page is applying it), and reloads the chat when
 * it ends (the answer was saved there by the panel that sent it).
 */
const useAiRuns = create<{ running: Record<string, string>; /** the Stop pressed on a running request (by request id): being stopped, too late (it had finished), or not reachable */ stops: Record<string, StopState> }>(() => ({ running: {}, stops: {} }))
type StopState = 'stopping' | 'late' | 'unreachable'
const setStop = (requestId: string, v: StopState | undefined) => useAiRuns.setState((s) => { const stops = { ...s.stops }; if (v) stops[requestId] = v; else delete stops[requestId]; return { stops } })
const runStarted = (deckId: string, id: string) => useAiRuns.setState((s) => ({ running: { ...s.running, [deckId]: id } }))
const runEnded = (deckId: string, id: string) => useAiRuns.setState((s) => { if (s.running[deckId] !== id) return s; const rest = { ...s.running }; delete rest[deckId]; return { running: rest } })
const undoStackOf = (deckId: string) => UNDO_STACKS.get(deckId) ?? []
/** the undo record id of an answer: kept on the message, or read from the saved record */
const undoIdOf = (m: Extract<Msg, { role: 'ai' }>) => m.undoId ?? undoIdIn(m.undo)
/** the last save of each deck's chat on this page: a run ends only once its messages are saved */
const LAST_SAVE = new Map<string, Promise<unknown>>()
/** the deck as each answer left it (by undo id; shares its memory with the live deck): lets the chat's Undo tell "nothing changed since" from "changed since" */
const AFTER = new Map<string, Presentation>()
/** the deck right BEFORE each recent answer (memory only, like AFTER): a design change is put back exactly from it on the slides nobody touched since (commands.ts revertAssist) */
const BEFORE = new Map<string, Presentation>()
const exactOf = (id: string) => { const before = BEFORE.get(id), after = AFTER.get(id); return before && after ? { before, after } : undefined }
const MAX_UNDO_JSON = 90_000 // saved with the chat message; bigger than this is kept in memory only

/** The undo records still available, from the saved conversation: every change that was not later put back. */
function rebuildUndo(rows: Msg[]): C.AssistUndo[] {
  let live: C.AssistUndo[] = []
  for (const m of rows) {
    if (m.role !== 'ai') continue
    if (m.revertedUndo?.length) live = live.filter((u) => !m.revertedUndo!.includes(u.id))
    if (m.undo) { try { live.push(JSON.parse(m.undo) as C.AssistUndo) } catch { /* unreadable: skip */ } }
  }
  return live.slice(-MAX_UNDO)
}
/** The last few turns, in words, so "revert it", "again" or "the same for slide 3" can be understood. */
function conversationOf(msgs: Msg[]) {
  // sized by the limits the server uses (ASSIST_LIMITS): the history can never be the reason a new message is refused
  return clipConversation(msgs.filter((m) => m.role !== 'error').map((m) => (m.role === 'user'
    ? { role: 'user' as const, text: m.text }
    : { role: 'assistant' as const, text: [(m.original ?? m).reply, (m.original ?? m).applied.length ? `Changes made: ${(m.original ?? m).applied.join('; ')}` : '', ...(m.original ?? m).notes, m.options?.length ? `Choices offered: ${m.options.map((o) => o.label).join(' | ')}` : ''].filter(Boolean).join(' ') })))
}
/**
 * An answer in the person's language: its reply, change lines, notes and button LABELS (what a button sends stays as it is: it is an instruction to the assistant).
 * The English answer is kept as `original` for the assistant's own context. Any failure or a slow translation (20 s) keeps the English answer.
 */
async function inTheirLanguage(deckId: string, m: Extract<Msg, { role: 'ai' }>, lang: string): Promise<Extract<Msg, { role: 'ai' }>> {
  const labels = (m.options ?? []).map((o) => o.label)
  const lines = [m.reply, ...m.applied, ...m.notes, ...labels]
  try {
    const got = await Promise.race([api.translateAnswer(deckId, lang, lines), new Promise<null>((res) => setTimeout(() => res(null), 20_000))])
    if (!got || !got.translated || got.lines.length !== lines.length) return m
    let k = 0
    const next = () => got.lines[k++]!
    const reply = next(), applied = m.applied.map(next), notes = m.notes.map(next), options = m.options?.map((o) => ({ ...o, label: next() }))
    return { ...m, reply, applied, notes, ...(options ? { options } : {}), original: { reply: m.reply, applied: m.applied, notes: m.notes } }
  } catch {
    return m
  }
}
/** an error saved before errors were written for people (a raw list of validation issues) is shown in words */
const errorText = (t: string) => (/^\s*[[{]/.test(t) ? 'Something went wrong with that request, so nothing was changed. Please try again.' : t)
/**
 * Follow what a request is doing (its progress stream) and pass each stage on; returns the way to stop. Best-effort: without the stream (an old
 * browser, a proxy that buffers) the bubble just says "Working on it…".
 */
function followProgress(deckId: string, requestId: string, onStage: (s: { text: string; done?: number; total?: number } | null) => void): () => void {
  if (typeof EventSource === 'undefined') return () => {}
  const es = new EventSource(api.assistProgressUrl(deckId, requestId), { withCredentials: true })
  es.addEventListener('stage', (e) => { try { const s = JSON.parse((e as MessageEvent).data); onStage({ text: String(s.text), ...(s.total ? { done: s.done ?? 0, total: s.total } : {}) }) } catch { /* a stage that does not parse is skipped */ } })
  es.addEventListener('end', () => es.close())
  es.onerror = () => es.close() // no retries: the answer comes with the request itself
  return () => es.close()
}

type Stage = { text: string; done?: number; total?: number }
/** a new stage from the stream: the same stage with new counts replaces itself; a stage said again later is not listed twice */
const withStage = (list: Stage[], s: Stage): Stage[] => (list.at(-1)?.text === s.text ? [...list.slice(0, -1), s] : list.some((x) => x.text === s.text) ? list : [...list, s])

/**
 * The bubble while a request runs: the real stages it went through (each one the server reported), what it is doing now, and Stop (pass C). No running clock: the
 * owner, 2026-12-03, found the seconds counter distracting. "Stopped" is never said here: only the request's own answer says it, once the server stopped it.
 */
function Working({ stages, stop, onStop }: { stages: Stage[]; stop?: StopState | undefined; onStop?: (() => void) | undefined }) {
  const now = stages.at(-1)
  return (
    <div className="mr-4 bg-slate-100 rounded-2xl px-3 py-2 text-sm text-slate-600 space-y-1.5" role="status" aria-live="polite" data-testid="assist-working">
      {stages.length > 1 && (
        <ul className="text-xs text-slate-500 space-y-0.5" aria-label="Done so far" data-testid="assist-stages">
          {stages.slice(0, -1).map((x) => <li key={x.text} className="flex items-start gap-1.5"><Check aria-hidden size={12} className="mt-0.5 shrink-0" />{x.text}</li>)}
        </ul>
      )}
      <div className="flex items-center gap-2">
        <span aria-hidden className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
        <span className="flex-1 min-w-0">
          <span className="block">{stop === 'stopping' ? 'Stopping…' : 'Working on it…'}</span>
          {now && <span className="block text-xs text-slate-500" data-testid="assist-stage">{now.text}{now.total && now.total > 1 ? ` (${now.done ?? 0} of ${now.total} done)` : ''}</span>}
        </span>
        {onStop && !stop && <button type="button" onClick={onStop} data-testid="assist-stop" className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold border border-slate-300 rounded-full px-2.5 py-1 hover:border-slate-500 hover:text-slate-800"><Square aria-hidden size={11} />Stop</button>}
      </div>
      {stop === 'late' && <p className="text-xs text-slate-500" data-testid="assist-stop-late">It had already finished, so its answer is on the way.</p>}
      {stop === 'unreachable' && <p className="text-xs text-slate-500" data-testid="assist-stop-late">Stop could not reach it, so it will finish.</p>}
    </div>
  )
}

/** pasted text longer than a message can be: attached as a source instead (it is read in full), with its first line as the title */
const pastedTitle = (t: string) => clip(t.trim().split('\n')[0]!.trim() || 'Pasted text', 60)

/** A few words that tell slides apart in the "Which slide?" list: the slide's title text. */
const slideLabel = (sl: { elements: { type: string; role?: string; paragraphs?: { runs: { text: string }[] }[] }[] }) => {
  const t = sl.elements.find((e) => e.type === 'text' && (e.role === 'title' || e.role === 'heading')) ?? sl.elements.find((e) => e.type === 'text')
  const text = (t?.paragraphs?.[0]?.runs ?? []).map((r) => r.text).join('').trim()
  return text.length > 28 ? `${text.slice(0, 27)}…` : text
}

/**
 * AI assistant: a chat. You describe what you want ("change the colours, animate every slide, shorten slide 3"), the server turns
 * it into a closed set of validated operations, and the result is applied to the deck LIVE as one undoable step. Anything the
 * AI can't do (e.g. images, for now) is said plainly instead of silently ignored. Pro-or-credit features are enforced server-side.
 */
/** The slides on which a picture is now another picture (a swapped picture of a Morph template changes on many slides): they are kept for the answer's undo. */
const changedPictureSlides = (before: Presentation, after: Presentation): string[] => {
  const srcs = (s: Presentation['slides'][number]) => s.elements.filter((e) => e.type === 'image').map((e) => (e as { src?: string }).src ?? '').join('|')
  return after.slides.filter((s) => { const b = before.slides.find((x) => x.id === s.id); return !!b && srcs(b) !== srcs(s) }).map((s) => s.id)
}

type UiAction = NonNullable<Awaited<ReturnType<typeof api.aiAssist>>['uiAction']>
const actionLabel = (a: UiAction) => (a.kind === 'present' ? `Start presenting from slide ${a.fromSlide}` : a.kind === 'export' ? `Download ${a.slides ? `${a.slides.length === 1 ? 'slide' : 'slides'} ${compactSlides(a.slides)} ` : ''}as ${a.format.toUpperCase()}` : a.email ? `Open Share with ${a.email}` : 'Open Share')

/**
 * Roughly how many separate changes a message asks for, counted the way a person writes them: one per line, bullet or numbered item,
 * and semicolons inside a line. It is only used to warn BEFORE sending (the server decides for real, in understand.ts) — so it errs low:
 * one flowing sentence counts as one, however long.
 */
export function countRequests(text: string): number {
  const parts = text
    .split(/\r?\n|(?:^|\s)[-•*]\s|(?:^|\s)\d{1,2}[.)]\s|;/g)
    .map((x) => x.trim())
    .filter((x) => x.length >= 8)
  return parts.length
}

export function AiPanel({ doc, slide, presentationId, onClose, onBeforeSend, onRewrite, onUiAction }: { doc: Presentation; slide: Slide; presentationId: string; onClose: () => void; onBeforeSend: () => Promise<unknown>; onRewrite: (brief: string, picturesOnly?: boolean) => void; /** runs a prepared present / export / share when the person presses its button */ onUiAction?: ((a: UiAction) => void) | undefined }) {
  const apply = useDoc((s) => s.apply)
  const { ent, refresh, upgrade } = useEntitlements()
  // no "whole deck / this slide" switch: the message says where ("slide 3", "the thank-you page", "every slide"); when it does not, the assistant asks in the chat
  const scope = 'deck' as const
  /** Edit: the assistant changes the deck. Ask: questions about the deck's content (read-only). */
  const [mode, setMode] = useState<'edit' | 'ask'>('edit')
  const [text, setText] = useState('')
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [pending, setPending] = useState(false)
  const [attached, setAttached] = useState<SourceSummary[]>([])
  const [sourcesOpen, setSourcesOpen] = useState(false)
  /** text pasted that is longer than a message can be, waiting for "attach it as a source" */
  const [longPaste, setLongPaste] = useState<string | null>(null)
  /** what the running request has done and is doing now (its progress stream) */
  const [stages, setStages] = useState<Stage[]>([])
  const [attaching, setAttaching] = useState(false)
  const [attachError, setAttachError] = useState<string | null>(null)
  const [historyLoaded, setHistoryLoaded] = useState(false)
  /** answers of earlier requests found after a refresh or a lost connection, offered before anything is applied */
  const [recovered, setRecovered] = useState<{ op: AiOp; result: AiAssistResult }[]>([])
  /** earlier requests the server is still working on */
  const [finishing, setFinishing] = useState<AiOp[]>([])
  /** journal entries being looked at right now (never handled twice at once) */
  const handling = useRef(new Set<string>())
  // the quick actions: asked of the server, which builds them from what the assistant can really do for this person, deck and slide (nothing typed here can be offered by mistake)
  const [chips, setChips] = useState<{ group: string; text: string }[]>([])
  // nothing can be sent while a turn is running or the saved conversation is still being read (it replaces what is on screen: a turn sent in between would vanish from the chat)
  const liveUndo = new Set(undoStackOf(presentationId).map((u) => u.id)) // (answers whose change can still be undone from the chat)
  const runningElsewhere = useAiRuns((s) => s.running[presentationId] !== undefined) && !pending // (sent by this panel before it was closed and opened again)
  const runId = useAiRuns((s) => s.running[presentationId])
  const stopState = useAiRuns((s) => (runId ? s.stops[runId] : undefined))
  const busy = pending || runningElsewhere
  const waiting = busy || !historyLoaded
  const wasElsewhere = useRef(false)
  useEffect(() => {
    if (wasElsewhere.current && !runningElsewhere) api.aiChat(presentationId).then((rows) => setMsgs(rows as unknown as Msg[])).catch(() => {})
    wasElsewhere.current = runningElsewhere
  }, [runningElsewhere, presentationId])
  const endRef = useRef<HTMLDivElement>(null)
  const [memoryOpen, setMemoryOpen] = useState(false)
  const undoStack = () => UNDO_STACKS.get(presentationId) ?? []
  /** the newest few undo records (and the decks they left, only for those) */
  const keepUndo = (next: C.AssistUndo[]) => { const kept = next.slice(-MAX_UNDO); for (const u of next) if (!kept.includes(u)) { AFTER.delete(u.id); BEFORE.delete(u.id) } UNDO_STACKS.set(presentationId, kept) }
  const links = findUrls(text)
  const slideNo = doc.slides.findIndex((s) => s.id === slide.id) + 1

  // the conversation is kept per presentation: reopen the panel (or reload, or switch device) and it is all still here
  useEffect(() => {
    let off = false
    api.aiChat(presentationId).then((rows) => { if (!off) { setMsgs(rows as unknown as Msg[]); if (!UNDO_STACKS.has(presentationId)) UNDO_STACKS.set(presentationId, rebuildUndo(rows as unknown as Msg[])); setHistoryLoaded(true) } }).catch(() => !off && setHistoryLoaded(true))
    return () => { off = true }
  }, [presentationId])
  useEffect(() => {
    let off = false
    api.aiChips(presentationId, slide.id).then((r) => { if (!off) setChips(r) }).catch(() => !off && setChips([]))
    return () => { off = true }
  }, [presentationId, slide.id, slide.layoutId, slide.locked, doc.sources.length, ent?.plan.id])
  /** best-effort: never blocks or fails the conversation. Picture proposals are not saved (they are one-off buttons). */
  const remember = (...m: Msg[]) => void LAST_SAVE.set(presentationId, api.saveAiChat(presentationId, m.map((x) => (x.role === 'ai' ? { ...x, images: undefined } : x)) as unknown as Record<string, unknown>[]).catch(() => {}))
  /** the chat's Undo under one answer: that answer, never the newest step whatever it is (see editor/assist-undo.ts) */
  function undoAnswer(id: string) {
    const rec = undoStack().find((u) => u.id === id)
    const st = useDoc.getState()
    if (!rec || !st.doc || st.readOnly) return
    const how = planAnswerUndo({ doc: st.doc, past: st.past }, rec, AFTER.get(id))
    if (how.kind === 'refuse') { notify(how.why, { tone: 'error', key: 'ai-undo' }); return }
    if (how.kind === 'exact') st.undo()
    else { const exact = exactOf(id); apply('Undo AI change', (d) => C.revertAssist(d, rec, 'all', undefined, exact)) }
    AFTER.delete(id); BEFORE.delete(id)
    keepUndo(undoStack().filter((u) => u.id !== id))
    const said = rec.summary.slice(0, 3).map((t) => t.replace(/[.\s]+$/, '')).join('; ')
    const m: Msg = { role: 'ai', reply: `Undone${said ? `: ${said.replace(/^./, (x) => x.toLowerCase())}${rec.summary.length > 3 ? '…' : '.'}` : '.'}`, applied: [], notes: [], credits: 0, revertedUndo: [id] }
    setMsgs((x) => [...x, m])
    remember(m)
  }
  async function clearChat() {
    if (msgs.length === 0 || !confirm('Clear this conversation? Your slides are not affected, and what the AI remembers stays (see Memory).')) return
    setMsgs([])
    await api.clearAiChat(presentationId).catch(() => {})
  }
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [msgs, pending])

  /** After applying: save, then tell the server. It checks the SAVED deck itself and settles the credits from that (a change that did not land is refunded); what is sent here is only compared. */
  async function reportOutcome(r: { requestId: string; results: { key: string; status: string }[] }) {
    try {
      await onBeforeSend().catch(() => {})
      await api.aiAssistOutcome(presentationId, r.requestId, { results: r.results, savedRevision: useDoc.getState().revision })
      void refresh() // the balance may have changed (a refund)
    } catch { /* the server settles it by itself after a few minutes */ }
  }

  // a quick edit from the toolbar's menu: sent like a message (the chat shows it, its answer, its undo and its credits), on the slide on screen
  const quickEdit = useUi((st) => st.quickEdit)
  const sentQuick = useRef(0)
  useEffect(() => {
    if (!quickEdit || !historyLoaded || busy || sentQuick.current === quickEdit.n) return
    sentQuick.current = quickEdit.n
    useUi.setState({ quickEdit: null })
    void send(`${QUICK_EDITS.find((q) => q.id === quickEdit.id)!.label} (slide ${slideNo})`, undefined, quickEdit.id)
  })

  /**
   * Applies an answer — a fresh one, or one read back by its id after a dropped connection or a refresh — to THE DECK IT WAS ASKED ABOUT, and puts it in the
   * chat. Another deck open now: nothing is applied (the request stays in this device's journal and is offered when that deck is open again).
   * Objects the person changed since the request was sent are kept as they are (assist-apply.ts, `base`).
   */
  function deliver(res: AiAssistResult, op: AiOp, userMsg: Msg, lead?: string): boolean {
    if (useDoc.getState().doc?.id !== op.deckId) return false
    if (res.sources?.length) apply('Attach sources', (d) => C.addSources(d, res.sources!))
    let undoInfo: { undo?: string; undoId?: string; revertedUndo?: string[] } = {}
    // What the chat says comes from the DECK, not from the plan: the answer is applied as one transaction, every promised change is checked on the live deck afterwards, and the message is
    // built from those checks (an answer that changes nothing says so). Answers without changes (a question, a chat reply) keep the server's words.
    let shown = { reply: res.reply, applied: res.applied, notes: res.notes }
    let verifiedReport: { requestId: string; results: { key: string; status: string }[] } | null = null
    // THE CHECK AFTER THE EDIT: what this answer brought into the slides it changed (nothing is changed by the check)
    let attention: Attention[] = []
    let checked = false
    if (res.expect && res.expect.length) {
      const log = undoStack()
      const reverted: string[] = []
      // the design an undo of an earlier change must put back (the last one undone with its design wins), so the check can hold the undo to it
      const revertTheme = (res.reverts ?? []).filter((rv) => rv.part !== 'slide').map((rv) => log[log.length - 1 - rv.change]?.theme ?? null).filter(Boolean).at(-1) ?? null
      const r = applyAssistVerified(res as AssistAnswer, {
        base: op.base, revertTheme,
        notes: res.notes, refused: res.refused ?? [], already: res.already ?? [],
        extra: (d) => { for (const rv of res.reverts ?? []) { const e = log[log.length - 1 - rv.change]; if (e) { C.revertAssist(d, e, rv.part, rv.slideId, exactOf(e.id)); if (rv.part === 'all') reverted.push(e.id) } } },
      })
      shown = { reply: r.composed.reply, applied: r.composed.applied, notes: r.composed.notes }
      if (r.changed) { attention = introducedAttention(r.before, r.after).slice(0, MAX_ATTENTION); checked = true }
      let next = log.filter((u) => !reverted.includes(u.id))
      if (r.changed) {
        const u = C.snapshotAssist(r.before, r.after, !!res.theme, r.composed.applied, undefined, [...C.lookSlideIds(res), ...changedPictureSlides(r.before, r.after)], C.wholeSlideIds(res))
        next = [...next, u]
        AFTER.set(u.id, r.after); BEFORE.set(u.id, r.before)
        const json = JSON.stringify(u)
        undoInfo = json.length <= MAX_UNDO_JSON ? { undo: json, undoId: u.id } : { undoId: u.id }
      }
      if (reverted.length) undoInfo = { ...undoInfo, revertedUndo: reverted }
      keepUndo(next)
      if (res.requestId) verifiedReport = { requestId: res.requestId, results: r.checks.map((c) => ({ key: c.key, status: c.status })) }
    } else if (res.applied.length) {
      // an older answer without promises to check: applied as before (one undo step)
      const before = useDoc.getState().doc
      const log = undoStack()
      const reverted: string[] = []
      apply('AI assistant', (d) => {
        C.applyAssist(d, res)
        for (const r of res.reverts ?? []) { const e = log[log.length - 1 - r.change]; if (e) { C.revertAssist(d, e, r.part, r.slideId, exactOf(e.id)); if (r.part === 'all') reverted.push(e.id) } }
      })
      const after = useDoc.getState().doc
      let next = log.filter((u) => !reverted.includes(u.id))
      if (before && after && before !== after) {
        const u = C.snapshotAssist(before, after, !!res.theme, res.applied, undefined, [...C.lookSlideIds(res), ...changedPictureSlides(before, after)], C.wholeSlideIds(res))
        next = [...next, u]
        AFTER.set(u.id, after); BEFORE.set(u.id, before)
        const json = JSON.stringify(u)
        undoInfo = json.length <= MAX_UNDO_JSON ? { undo: json, undoId: u.id } : { undoId: u.id }
      }
      if (reverted.length) undoInfo = { ...undoInfo, revertedUndo: reverted }
      keepUndo(next)
    }
    const aiMsg: Msg = { role: 'ai', reply: lead ? `${lead} ${shown.reply}` : shown.reply, applied: shown.applied, notes: shown.notes, ...(res.steps?.length || checked ? { steps: [...(res.steps ?? []), checked ? (attention.length ? `Checked the changed slides: ${attention.length} to look at` : 'Checked the changed slides') : ''].filter(Boolean).slice(0, 12) } : {}), ...(attention.length ? { attention } : {}), ...(res.retry?.length ? { retry: res.retry } : {}), ...(res.upgrade ? { upgrade: res.upgrade } : {}), ...(res.continueWith ? { continueWith: res.continueWith } : {}), ...(res.continuation ? { continuation: res.continuation } : {}), ...(res.uiAction ? { action: res.uiAction } : {}), credits: res.creditsCharged, images: res.images, ...(res.ask ? (res.options ? { options: res.options } : { askAbout: op.instruction }) : {}), ...undoInfo }
    setMsgs((m) => [...m, aiMsg])
    // in the person's language (docs/EDIT_WITH_AI_NEXT_FEATURES.md §1): the answer built from the checks is shown, then its translation replaces it; saved once, translated
    // (the person's message is saved at once; the answer when its translation is ready, so a reload meanwhile never loses the message)
    if (res.replyLanguage) { remember(userMsg); void inTheirLanguage(presentationId, aiMsg, res.replyLanguage).then((t) => { setMsgs((m) => m.map((x) => (x === aiMsg ? t : x))); remember(t) }) }
    else remember(userMsg, aiMsg)
    void forgetOp(op.id)
    void refresh()
    if (verifiedReport) void reportOutcome(verifiedReport)
    if (res.rewrite) onRewrite(res.rewrite.brief, res.rewrite.picturesOnly) // the whole deck is rebuilt from the user's details (progress dialog)
    // "select …": go to that slide and select exactly the objects the server found (only ones still on it)
    if (res.selectObjects) { const s0 = useDoc.getState().doc?.slides.find((x) => x.id === res.selectObjects!.slideId); if (s0) { const ids = res.selectObjects.elementIds.filter((id) => s0.elements.some((e) => e.id === id)); useUi.getState().setActiveSlide(s0.id); useUi.getState().select(ids) } }
    return true
  }

  /**
   * "Try again": only the parts that failed, sent as one new message (a new request: charged only for what it does). Each part names the slide it was for by its number NOW
   * (another part may have added a slide since); a part whose slide was deleted is not sent, and that is said.
   */
  function retryParts(parts: { text: string; slideId?: string }[]) {
    const slides = useDoc.getState().doc?.slides ?? []
    const keep = parts.flatMap((p) => { if (!p.slideId) return [p.text]; const n = slides.findIndex((x) => x.id === p.slideId) + 1; return n ? [`${p.text} (slide ${n})`] : [] })
    if (keep.length < parts.length) notify(keep.length ? 'A slide one part was for has been deleted, so that part is left out.' : 'The slide this was for has been deleted, so there is nothing to try again.', { key: 'ai-retry' })
    if (keep.length) void send(keep.join('; '))
  }

  /**
   * Stop the request running for this deck (sent from this panel, or from the panel before it was closed). The answer of that request says "Stopped" once the server
   * stopped it; until then the bubble says "Stopping…". Too late (it had finished) or not reachable: said, and its answer is delivered as it is.
   */
  async function stopRunning() {
    const rid = useAiRuns.getState().running[presentationId]
    if (!rid || useAiRuns.getState().stops[rid]) return
    setStop(rid, 'stopping')
    try {
      const { state } = await api.aiAssistStop(presentationId, rid)
      if (state !== 'stopping') setStop(rid, state === 'finished' ? 'late' : 'unreachable')
    } catch {
      setStop(rid, undefined)
      notify("Couldn't reach SlidesDone to stop it. It is still working: press Stop again, or wait for its answer.", { tone: 'error', key: 'ai-stop' })
    }
  }

  /** what to say for a request that has no answer of its own (yet) */
  const say = (m: Msg, user?: Msg) => { setMsgs((x) => [...x, ...(user ? [user] : []), m]); remember(...(user ? [user] : []), m) }

  /**
   * One request whose answer did not reach this page, read back by its id. `live`: the person is waiting for it in this chat (apply when it comes);
   * `later`: found in the journal after a refresh or a reconnect (an answer is offered, never applied unasked).
   * Returns 'pending' while the server is still working on it or cannot be reached (the entry stays in the journal).
   */
  async function resolveOp(op: AiOp, how: 'live' | 'later', userMsg: Msg): Promise<'done' | 'pending'> {
    let st: Awaited<ReturnType<typeof api.aiAssistState>>
    try { st = await api.aiAssistState(op.deckId, op.id) } catch { return 'pending' }
    const user = how === 'later' ? userMsg : undefined
    if (st.state === 'running') return 'pending'
    if (st.state === 'unknown') {
      void forgetOp(op.id)
      say({ role: 'error', text: `Your message didn't reach SlidesDone (the connection dropped), so nothing was done or charged.${how === 'live' ? ' It is back in the box below: send it again when you are ready.' : ''}` }, user)
      if (how === 'live') setText((t) => t || op.instruction)
      return 'done'
    }
    if (st.state === 'failed') {
      void forgetOp(op.id)
      if (isGateError(st.error)) upgrade.show(st.error.message, st.error.code)
      else say({ role: 'error', text: st.error.message }, user)
      return 'done'
    }
    if (how === 'live') { if (!deliver(st.result, op, userMsg, 'The connection dropped, but your request finished:')) return 'pending'; return 'done' }
    if (Date.now() - op.startedAt > OFFER_FOR_MS) {
      void forgetOp(op.id)
      say({ role: 'error', text: 'This request finished after the page was closed, but too long ago to apply safely now. Nothing was changed from it, and credits for changes that were not applied are returned automatically.' }, user)
      return 'done'
    }
    setRecovered((r) => (r.some((x) => x.op.id === op.id) ? r : [...r, { op, result: st.result }]))
    return 'done'
  }

  /** this deck's requests left in the journal (a refresh, a crash, a lost connection): each is looked up once; ones still running are looked at again */
  async function checkJournal() {
    const ops = (await opsFor(presentationId)).filter((o) => !handling.current.has(o.id) && useAiRuns.getState().running[o.deckId] !== o.id && !recovered.some((r) => r.op.id === o.id))
    for (const op of ops) {
      handling.current.add(op.id)
      const r = await resolveOp(op, 'later', { role: 'user', text: op.shown }).finally(() => handling.current.delete(op.id))
      setFinishing((f) => (r === 'pending' ? (f.some((x) => x.id === op.id) ? f : [...f, op]) : f.filter((x) => x.id !== op.id)))
    }
  }
  const checkRef = useRef(checkJournal)
  checkRef.current = checkJournal
  useEffect(() => {
    if (!historyLoaded) return
    void checkRef.current()
    // back online, or the server answering again: look again; while something is still being finished, every few seconds
    const unsub = useConnectivity.subscribe((n, p) => { if ((n.state === 'online' || n.state === 'unstable') && n.state !== p.state) void checkRef.current() })
    return unsub
  }, [historyLoaded, presentationId])
  // every few seconds for as long as anything is still being finished (keyed on "anything left", not on the list: a check that finds the same request still
  // running leaves the list as it was, and polling keyed on the list stopped after one look: "Finishing your earlier request" forever after a refresh)
  const stillFinishing = finishing.length > 0
  useEffect(() => {
    if (!stillFinishing) return
    const t = setInterval(() => void checkRef.current(), 5000)
    return () => clearInterval(t)
  }, [stillFinishing])

  async function takeRecovered(op: AiOp, result: AiAssistResult, show: boolean) {
    setRecovered((r) => r.filter((x) => x.op.id !== op.id))
    if (!show) { void forgetOp(op.id); return } // not applied: the server's settlement returns the credits of changes that are not in the saved deck
    const userMsg: Msg = { role: 'user', text: op.shown }
    setMsgs((m) => [...m, userMsg])
    deliver(result, op, userMsg, 'Your earlier request:')
  }

  async function send(instruction: string, confirm?: NonNullable<Extract<Msg, { role: 'ai' }>['options']>[number]['confirm'], quick?: QuickEditId) {
    if (!historyLoaded) return
    const t = instruction.trim()
    if (!t || pending || useAiRuns.getState().running[presentationId]) return
    if (!ent?.features.aiEdits) return upgrade.show('AI edits are not part of your plan.')
    const userMsg: Msg = { role: 'user', text: attached.length ? `${t}\nAttached: ${attached.map((a) => a.title).join(', ')}` : t }
    setMsgs((m) => [...m, userMsg])
    setText('')
    setPending(true)
    let stopFollow = () => {}
    let op: AiOp | null = null
    try {
      await onBeforeSend() // the server reads the saved deck: it must hold what is on screen (otherwise this stops with the reason, nothing charged)
      const requestId = crypto.randomUUID()
      // written on this device BEFORE it is sent: if the answer does not come back (a dropped connection, a refresh, a crash) it is asked for by this id
      op = { id: requestId, deckId: presentationId, kind: 'assist', instruction: t, shown: userMsg.text, base: useDoc.getState().doc, startedAt: Date.now() }
      handling.current.add(op.id)
      runStarted(presentationId, op.id)
      await recordOp(op)
      stopFollow = followProgress(presentationId, requestId, (st) => { if (st) setStages((l) => withStage(l, st)) })
      const res = await api.aiAssist(presentationId, { instruction: t, ...(quick ? { scope: 'slide' as const, slideId: slide.id, quick } : { scope }), activeSlideId: slide.id, selection: { slideIds: [slide.id], elementIds: useUi.getState().selection.slice(0, 200) }, requestId, ...(attached.length ? { sourceIds: attached.map((a) => a.id) } : {}), ...(undoStack().length ? { recent: clipRecent([...undoStack()].reverse().map((u) => ({ theme: !!u.theme, slideIds: C.undoSlideIds(u), summary: u.summary }))) } : {}), conversation: conversationOf(msgs), canDraw: [...LAYOUT_IDS, 'el:add-table'], ...(confirm ? { confirm } : {}) })
      setAttached([])
      // Stop pressed but the request had already finished (or Stop could not reach it): its answer stands, and the chat says why it was not stopped
      const late = res.stopped ? undefined : useAiRuns.getState().stops[requestId]
      deliver(res, op, userMsg, late === 'late' ? 'It had already finished when you pressed Stop.' : late === 'unreachable' ? 'Stop could not reach it in time, so it finished.' : undefined)
    } catch (e) {
      if (op && e instanceof ApiError && e.category === 'network') {
        // No answer came back: the request may well have finished (and been charged). Never guess: ask the server for it by its id, for up to two minutes.
        stopFollow()
        setStages((l) => withStage(l, { text: 'The connection dropped. Checking whether your request finished…' }))
        setAttached([])
        const until = Date.now() + 2 * 60_000
        for (let n = 0; Date.now() < until; n++) {
          await new Promise((r) => setTimeout(r, Math.min(15_000, 2000 * 1.6 ** n)))
          if (await resolveOp(op, 'live', userMsg) === 'done') return
        }
        say({ role: 'error', text: "We lost the connection while the AI was working on this. As soon as you're back online we'll check whether it finished and show you the result. Nothing will be applied or charged twice." })
        return
      }
      if (op) void forgetOp(op.id)
      if (isGateError(e)) upgrade.show(e.message, e.code)
      else { const em: Msg = { role: 'error', text: e instanceof ApiError || e instanceof NotSavedError ? e.message : 'Something went wrong on this page. Changes that were not applied are not charged.' }; setMsgs((m) => [...m, em]); remember(userMsg, em) }
    } finally {
      if (op) handling.current.delete(op.id)
      stopFollow(); setStages([])
      setPending(false)
      if (op) { await LAST_SAVE.get(presentationId)?.catch(() => {}); runEnded(presentationId, op.id); setStop(op.id, undefined) } // (ends once its messages are saved: a panel opened meanwhile reloads them)
    }
  }

  return (
    <aside aria-label="AI assistant" className="relative w-[360px] max-lg:fixed max-lg:z-40 max-lg:inset-x-0 max-lg:bottom-0 max-lg:top-auto max-lg:h-[var(--sheet-h,55vh)] max-lg:w-auto max-lg:short:inset-x-auto max-lg:short:right-0 max-lg:short:top-12 max-lg:short:bottom-0 max-lg:short:h-auto max-lg:short:w-[46%] max-lg:short:rounded-none max-lg:short:border-l max-lg:shadow-2xl max-lg:rounded-t-2xl max-lg:border-t max-lg:max-w-full shrink-0 bg-white border-l border-border flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="font-semibold inline-flex items-center gap-1.5"><Sparkles aria-hidden size={16} />AI assistant</h2>
        <div className="flex items-center gap-3"><button onClick={() => setMemoryOpen(true)} className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1" data-testid="ai-memory-open"><Brain aria-hidden size={14} />Memory</button>{msgs.length > 0 && <button onClick={() => void clearChat()} className="text-xs text-slate-500 hover:text-slate-800 underline">Clear chat</button>}<button onClick={onClose} aria-label="Close AI panel" className="text-xl leading-none text-slate-500 hover:text-slate-800"><X aria-hidden size={18} /></button></div>
      </div>

      {memoryOpen && <AiMemory presentationId={presentationId} onClose={() => setMemoryOpen(false)} />}
      <div role="tablist" aria-label="Assistant mode" className="mx-4 mt-3 bg-slate-100 p-1 rounded-lg grid grid-cols-2 text-xs font-semibold">
        {([['edit', Pencil, 'Edit'], ['ask', MessageSquare, 'Ask']] as const).map(([k, Icon, label]) => (
          <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`py-1.5 rounded-md ${mode === k ? 'bg-white shadow-sm' : 'text-slate-500'}`}><span className="inline-flex items-center justify-center gap-1.5"><Icon aria-hidden size={14} />{label}</span></button>
        ))}
      </div>
      {mode === 'ask' ? <AskDeck doc={doc} presentationId={presentationId} slideId={slide.id} onEdit={(t) => { setMode('edit'); void send(t) }} /> : (<>
      <DeckSources presentationId={presentationId} known={doc.sources.map((x) => ({ id: x.id, title: x.title, type: x.type }))} disabled={waiting} onAdd={() => setSourcesOpen(true)} onDetach={(sid) => apply('Detach source', (d) => C.removeSource(d, sid))} onSwap={(from, to) => apply('Use newer source version', (d) => C.swapSource(d, from, to as never))} />
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-3 space-y-3 min-h-0" role="log" aria-live="polite" aria-label="Conversation">
        {historyLoaded && msgs.length === 0 && (
          <div className="text-sm text-slate-600 space-y-3">
            <p>Tell me what to change and I&apos;ll do it right on your slides. Paste a web link and I&apos;ll read that page and use it. I can restyle the whole deck, add animations and rewrite slides. If you don't say which slide, I'll ask.</p>
            {['Edit', 'Design', 'Create', 'Animations'].filter((g) => chips.some((c) => c.group === g)).map((g) => (
              <div key={g} className="space-y-1.5" role="group" aria-label={`${g} actions`}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{g}</p>
                <div className="flex flex-col gap-2">
                  {chips.filter((c) => c.group === g).map((c) => <button key={c.text} onClick={() => void send(c.text)} disabled={waiting} className="text-left text-sm border border-border rounded-lg px-3 py-2 hover:border-primary disabled:opacity-50">{c.text}</button>)}
                </div>
              </div>
            ))}
            <p className="text-xs text-slate-500">Ask me &ldquo;what can you do?&rdquo; for the full list. I&apos;ll tell you plainly when I can&apos;t do something.</p>
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="ml-8 bg-primary text-white rounded-2xl rounded-br-sm px-3 py-2 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</div>
          ) : m.role === 'error' ? (
            <div key={i} role="alert" className="mr-4 bg-red-50 text-red-700 rounded-2xl px-3 py-2 text-sm [overflow-wrap:anywhere]">{errorText(m.text)}</div>
          ) : (
            <div key={i} className="mr-4 bg-slate-100 rounded-2xl rounded-bl-sm px-3 py-2 text-sm space-y-2 [overflow-wrap:anywhere]">
              <p className="whitespace-pre-line">{m.reply}</p>
              {m.applied.length > 0 && (
                <ul className="text-xs text-green-800 space-y-0.5">{m.applied.map((a) => <li key={a} className="flex items-start gap-1.5"><Check aria-hidden size={14} className="mt-0.5 shrink-0" />{a}</li>)}</ul>
              )}
              {m.notes.length > 0 && <ul className="text-xs text-amber-800 space-y-0.5">{m.notes.map((n) => <li key={n}>• {n}</li>)}</ul>}
              {m.attention && m.attention.length > 0 && <AiAttention items={m.attention} />}
              {m.retry && m.retry.length > 0 && !busy && <button data-testid="ai-retry" className="self-start inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md border border-border hover:bg-slate-50" onClick={() => retryParts(m.retry!)}><RotateCcw aria-hidden size={13} />{m.retry.length === 1 ? 'Try again' : `Try these ${m.retry.length} again`}</button>}
              {m.steps && m.steps.length > 0 && <p className="text-[11px] text-slate-500" data-testid="assist-steps" aria-label="What I did">{m.steps.join(' · ')}</p>}
              {m.action && onUiAction && <button data-testid="ai-ui-action" className="self-start text-xs font-semibold px-3 py-1.5 rounded-md bg-primary text-white hover:opacity-90" onClick={() => onUiAction(m.action!)}>{actionLabel(m.action)}</button>}
              {m.continueWith && <button data-testid="ai-continue" className="self-start text-xs font-semibold px-3 py-1.5 rounded-md border border-border hover:bg-slate-50" onClick={() => void send(m.continueWith!)}>Do the next step</button>}
              {m.continuation && (
                <div data-testid="ai-extraction" className="rounded-lg border border-border bg-white p-2.5 text-xs space-y-2" role="group" aria-label={`Adding everything from ${m.continuation.title}`}>
                  <p className="font-semibold">{m.continuation.title}: {m.continuation.done} of {m.continuation.total} {m.continuation.charts + m.continuation.tables > 0 ? '' : 'lines '}added <span className="font-normal text-slate-600">{m.continuation.charts + m.continuation.tables > 0 ? `· ${m.continuation.charts} chart${m.continuation.charts === 1 ? '' : 's'}, ${m.continuation.tables} table${m.continuation.tables === 1 ? '' : 's'} ` : ''}· {m.continuation.remaining} left</span></p>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden" aria-hidden><div className="h-full bg-primary" style={{ width: `${Math.round((m.continuation.done / Math.max(1, m.continuation.total)) * 100)}%` }} /></div>
                  {m.continuation.finished && <p data-testid="ai-extraction-done" className="font-semibold text-emerald-700">{m.continuation.charts + m.continuation.tables > 0 ? 'All charts and tables have been added successfully.' : 'All of it has been added.'}</p>}
                  {!m.continuation.finished && i === msgs.length - 1 && !busy && <button data-testid="ai-part-next" className="text-xs font-semibold px-3 py-1.5 rounded-md bg-primary text-white hover:opacity-90" onClick={() => void send(m.continuation!.reply, m.continuation!.confirm as never)}>{m.continuation.label}</button>}
                </div>
              )}
              {m.upgrade && <button data-testid="ai-upgrade" className="self-start text-xs font-semibold px-3 py-1.5 rounded-md bg-primary text-white" onClick={() => upgrade.show(m.upgrade!)}>See plans</button>}
              {m.options && m.options.length > 0 && i === msgs.length - 1 && !busy && (
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose an answer">
                  {m.options.map((o) => <button key={o.label} onClick={() => void send(o.reply, o.confirm)} className="text-xs border border-border rounded-full px-3 py-1 hover:border-primary text-left">{o.label}</button>)}
                </div>
              )}
              {m.askAbout && i === msgs.length - 1 && !busy && (
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Which slide?">
                  <button onClick={() => void send(`${m.askAbout} (slide ${slideNo})`)} className="text-xs border border-primary text-primary rounded-full px-3 py-1 hover:bg-primary hover:text-white">Slide {slideNo} (this one)</button>
                  <button onClick={() => void send(`${m.askAbout} (on every slide)`)} className="text-xs border border-border rounded-full px-3 py-1 hover:border-primary">All slides</button>
                  <select aria-label="Another slide" value="" onChange={(e) => { if (e.target.value) void send(`${m.askAbout} (slide ${e.target.value})`) }} className="text-xs border border-border rounded-full px-2 py-1 bg-white max-w-[11rem]">
                    <option value="">Another slide…</option>
                    {doc.slides.map((sl, k) => (k + 1 === slideNo ? null : <option key={sl.id} value={k + 1}>{`Slide ${k + 1}${slideLabel(sl) ? ` — ${slideLabel(sl)}` : ''}`}</option>))}
                  </select>
                </div>
              )}
              {m.images?.map((p, k) => <ProposalCard key={k} proposal={p} presentationId={presentationId} />)}
              {m.applied.length > 0 && (
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  {m.applied.length > (m.images?.length ?? 0) && liveUndo.has(undoIdOf(m) ?? '') && <button onClick={() => undoAnswer(undoIdOf(m)!)} className="text-primary font-semibold underline">Undo</button>}
                </div>
              )}
            </div>
          ),
        )}
        {busy && <Working stages={pending ? stages : []} stop={stopState} onStop={runId ? () => void stopRunning() : undefined} />}
        <div ref={endRef} />
      </div>

      <div className="border-t border-border p-3 space-y-2">
        <ContextLine doc={doc} slide={slide} />
        {slide.locked && <p role="alert" className="text-xs text-amber-800">This slide is locked. Unlock it to use AI.</p>}
        {attached.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Attached to this message">
            {attached.map((a) => <li key={a.id} className="inline-flex items-center gap-1 bg-slate-100 rounded-full pl-2.5 pr-1 py-0.5 text-xs max-w-[220px]"><span className="truncate">{a.title}</span><button type="button" aria-label={`Remove ${a.title}`} onClick={() => setAttached((x) => x.filter((y) => y.id !== a.id))} className="w-4 h-4 rounded-full hover:bg-slate-300 leading-none"><X aria-hidden size={16} /></button></li>)}
          </ul>
        )}
        {finishing.length > 0 && (
          <p role="status" data-testid="ai-finishing" className="text-xs text-slate-600">Finishing your earlier request{finishing.length > 1 ? 's' : ''}: “{clip(finishing[0]!.instruction, 80)}”…</p>
        )}
        {recovered.map(({ op, result }) => (
          <div key={op.id} role="group" aria-label="Answer to an earlier request" data-testid="ai-recovered" className="rounded-xl border border-primary/40 bg-primary/5 p-2.5 text-xs space-y-2">
            <p>Your request “{clip(op.instruction, 120)}” finished after this page was reloaded or lost its connection.{result.applied.length ? ' Its changes were not applied yet.' : ''}</p>
            <div className="flex gap-2">
              <button type="button" disabled={waiting} onClick={() => void takeRecovered(op, result, true)} className="bg-primary text-white rounded-lg px-2.5 py-1 font-semibold disabled:opacity-50">{result.applied.length ? 'Apply it' : 'Show the answer'}</button>
              <button type="button" onClick={() => void takeRecovered(op, result, false)} className="border border-border rounded-lg px-2.5 py-1">Dismiss</button>
            </div>
          </div>
        ))}
        {longPaste !== null && (
          // a paste that does not fit a message is never cut off silently: it is offered as a source, read in full
          <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 space-y-2" data-testid="long-paste">
            <p>That text is {longPaste.length.toLocaleString('en')} characters, longer than a message can be ({ASSIST_LIMITS.instruction.toLocaleString('en')}). Write a shorter message with what you want changed (one or two requests at a time works best), or attach this text as a source: it is read in full, then say what to do with it.</p>
            {attachError && <p className="text-red-700">{attachError}</p>}
            <div className="flex gap-2">
              <button type="button" disabled={attaching} onClick={async () => {
                setAttaching(true); setAttachError(null)
                try { const src = await api.addTextSource(longPaste, pastedTitle(longPaste)); setAttached((x) => [...x, src]); setLongPaste(null); if (!text.trim()) setText('Use the attached text to ') }
                catch (e) { setAttachError(e instanceof ApiError ? e.message : 'Could not attach it. Please try again.') }
                finally { setAttaching(false) }
              }} className="bg-primary text-white rounded-lg px-2.5 py-1 font-semibold disabled:opacity-50">{attaching ? 'Attaching…' : 'Attach it as a source'}</button>
              <button type="button" onClick={() => { setLongPaste(null); setAttachError(null) }} className="border border-amber-300 rounded-lg px-2.5 py-1">Cancel</button>
            </div>
          </div>
        )}
        {/* one box: the message, with attaching and sending inside it (a bigger, quieter place to type than a one-line field squeezed between buttons) */}
        <form onSubmit={(e) => { e.preventDefault(); void send(text) }} className={`rounded-2xl border bg-white transition-colors ${waiting ? 'border-border opacity-60' : 'border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15'}`}>
          <textarea
            value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={ASSIST_LIMITS.instruction} aria-label="Message to the AI assistant" disabled={waiting}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData('text')
              const el = e.currentTarget
              if (text.length - (el.selectionEnd - el.selectionStart) + pasted.length > ASSIST_LIMITS.instruction) { e.preventDefault(); setLongPaste(pasted) }
            }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text) } }}
            placeholder={`e.g. make slide ${slideNo} shorter, or add a slide about pricing`}
            className="block w-full min-h-[96px] max-lg:min-h-[60px] max-lg:h-[64px] max-h-56 bg-transparent px-3.5 pt-3 pb-1 text-sm leading-relaxed resize-none focus:outline-none placeholder:text-slate-400"
          />
          <div className="flex items-center gap-2 px-2.5 pb-2.5">
            <button type="button" onClick={() => setSourcesOpen(true)} aria-label="Attach a file or link" title="Attach a PDF, website or notes" disabled={waiting} className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"><Paperclip aria-hidden size={16} /></button>
            <button type="submit" disabled={waiting || !text.trim()} aria-label="Send" className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-40"><SendHorizontal aria-hidden size={15} />Send</button>
          </div>
        </form>
        {countRequests(text) > ASSIST_LIMITS.changesPerMessage && (
          // said before a credit is spent: a very long message is never refused, it is done in order and the rest is listed
          <p data-testid="many-changes" className="text-[11px] text-amber-800" aria-live="polite">That looks like about {countRequests(text)} changes. I do {ASSIST_LIMITS.changesPerMessage} per message, in a sensible order, then list what is left so you can send it next.</p>
        )}
        {text.length > ASSIST_LIMITS.instruction * 0.8 && <p className={`text-[11px] ${text.length >= ASSIST_LIMITS.instruction ? 'text-red-700' : 'text-slate-500'}`} aria-live="polite">{text.length.toLocaleString('en')} / {ASSIST_LIMITS.instruction.toLocaleString('en')} characters{text.length >= ASSIST_LIMITS.instruction ? ' · that is the limit: shorten it, or attach the long text as a source' : ' · a shorter message works best; attach long text as a source'}</p>}
        <p className="text-[11px] text-slate-500"><span className="pointer-coarse:hidden">Enter to send · Shift+Enter for a new line</span>{links.length > 0 && <> (includes reading {links.length === 1 ? 'the linked page' : `${links.length} linked pages`})</>}<span className="pointer-coarse:hidden"> · </span>changes apply live<span className="pointer-coarse:hidden"> ({undoKeys()} to undo)</span></p>
      </div>
      </>)}
      {sourcesOpen && <SourcesDialog count={attached.length + doc.sources.length} onAdd={(src) => setAttached((x) => (x.some((y) => y.id === src.id) ? x : [...x, src]))} onClose={() => setSourcesOpen(false)} />}
    </aside>
  )
}


const PLACEMENT_LABEL = { background: 'full-slide background', beside: 'beside the text', floating: 'free-floating' } as const

/**
 * A picture the assistant PROPOSED. Nothing is generated or charged until the user presses Generate, and the price and
 * remaining allowance are shown first — the assistant can never run up image costs on its own.
 */
function ProposalCard({ proposal, presentationId }: { proposal: AiImageProposal; presentationId: string }) {
  const apply = useDoc((s) => s.apply)
  const { refresh, upgrade } = useEntitlements()
  const { openImageDialog, setActiveSlide } = useUi()
  const [models, setModels] = useState<{ list: ModelOption[]; def: string | null } | null>(null)
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [left, setLeft] = useState<string | null>(null)
  const requestId = useRef(crypto.randomUUID())

  useEffect(() => {
    let off = false
    void api.models('image').then((r) => !off && setModels({ list: r.models, def: r.default })).catch(() => {})
    return () => {
      off = true
    }
  }, [])
  const model = models?.list.find((m) => m.id === models.def)

  async function generate() {
    const d = useDoc.getState().doc
    const slide = d?.slides.find((s) => s.id === proposal.slideId)
    if (!d || !slide) return setError('That slide no longer exists.')
    setState('busy')
    setError(null)
    try {
      const placement = (C.imagePlacements(slide).some((p) => p.id === proposal.placement) ? proposal.placement : 'floating')
      const img = await api.generateImage(presentationId, { prompt: proposal.prompt, aspect: aspectFor(placement, d.aspectRatio), requestId: requestId.current }) // (the server picks the picture model for this plan; `model` here only shows its price)
      apply('AI image', (draft) => placeImage(draft, slide, placement, { url: img.url, alt: proposal.alt, prompt: proposal.prompt }))
      setLeft(`${img.usage.deck.max - img.usage.deck.used} left in this presentation`)
      setState('done')
      void refresh()
    } catch (e) {
      requestId.current = crypto.randomUUID()
      if (isGateError(e) && e.code !== 'LIMIT_REACHED') upgrade.show(e.message, e.code)
      else setError(e instanceof ApiError ? e.message : 'Could not create the picture. You were not charged.')
      setState('idle')
    }
  }

  return (
    <div className="bg-white border border-border rounded-xl p-3 space-y-2" aria-label={`Picture proposal for slide ${proposal.slideNumber}`}>
      <div className="text-xs text-slate-500">Slide {proposal.slideNumber} · {PLACEMENT_LABEL[proposal.placement]}</div>
      <p className="text-sm">{proposal.prompt}</p>
      {state === 'done' ? (
        <p className="text-xs text-green-800 flex items-center gap-1"><Check aria-hidden size={14} />Picture added{left ? ` · ${left}` : ''}. {undoHint()}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => void generate()} disabled={state === 'busy' || !model} className="bg-primary text-white rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
            {state === 'busy' ? 'Creating… (10–20 s)' : `Generate${model ? ` · ${model.creditsPerImage} credits` : ''}`}
          </button>
          <button onClick={() => { setActiveSlide(proposal.slideId); openImageDialog({ prompt: proposal.prompt }) }} disabled={state === 'busy'} className="text-xs text-primary font-semibold underline">Customise…</button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </div>
  )
}


/**
 * What the next message will be about, in one line: the slide on screen, or what is selected on it (the assistant uses exactly this, so the person can see it
 * before they type). It follows the live selection and the live slide, so switching either changes the line at once. A message that names a slide or the whole
 * deck still wins over it — that is the assistant's own rule, and the line says so when something is selected.
 */
function ContextLine({ doc, slide }: { doc: Presentation; slide: Slide }) {
  const selection = useUi((s) => s.selection)
  const n = doc.slides.findIndex((s) => s.id === slide.id) + 1
  const picked = slide.elements.filter((e) => selection.includes(e.id))
  const what = picked.length === 0 ? null
    : picked.length > 1 ? `${picked.length} objects`
    : picked[0]!.type === 'text' ? (picked[0] as { role?: string }).role === 'title' ? 'the title' : 'text'
    : picked[0]!.type === 'image' ? 'a picture' : picked[0]!.type === 'chart' ? 'a chart' : picked[0]!.type === 'table' ? 'a table' : picked[0]!.type === 'icon' ? 'an icon' : 'a shape'
  return (
    <p data-testid="ai-context" title="Name a slide, or say &quot;the whole deck&quot;, to change something else" className="flex items-center gap-1.5 truncate text-[11px] text-slate-500" aria-live="polite">
      <Target aria-hidden size={12} className="shrink-0 text-primary" />
      {what ? <span className="truncate">Working on <b className="font-semibold text-slate-700">{what}</b> on slide {n}</span> : <span className="truncate">Working on <b className="font-semibold text-slate-700">slide {n}</b></span>}
    </p>
  )
}
