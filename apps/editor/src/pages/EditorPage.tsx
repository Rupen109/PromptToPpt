import { AccountButton } from '@/components/AccountButton'
import { AlertTriangle, Ban, ChevronDown, ChevronRight, Home, Lock, MessageSquare, MoreVertical, Palette, Play, Plus, Sparkles, Users } from '@prompttoppt/ui/icons'
import { useMedia, usePhone } from '@/lib/device'
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ApiError, isGateError } from '@prompttoppt/api-client'
import { CANVAS, describeSlides, type ExportFormat, type Presentation, type SlideContent } from '@prompttoppt/validation'
import { undrawn } from '@prompttoppt/theme'
import { ExportMenu } from '@/components/editor/ExportMenu'
import { QuickEditsButton } from '@/components/editor/QuickEditsMenu'
import { AiPanel } from '@/components/editor/AiPanel'
import { CommentsPanel } from '@/components/editor/CommentsPanel'
import { ImageDialog } from '@/components/editor/ImageDialog'
import { backgroundRemovalProvider } from '@/lib/bgremoval/providers'
import { ContextMenu, type MenuItem } from '@/components/editor/ContextMenu'
import { DeckRewriteDialog } from '@/components/editor/DeckRewriteDialog'
import { EditorCanvas, roomUnderSlide } from '@/components/editor/EditorCanvas'
import { PeerAvatars } from '@/components/editor/PeerAvatars'
import { RemixDialog } from '@/components/editor/RemixDialog'
import { ShareDialog } from '@/components/editor/ShareDialog'
import { SlideRail } from '@/components/editor/SlideRail'
import { StyleDrawer } from '@/components/editor/StyleDrawer'
import { lostEffects } from '@/editor/effect-commands'
import { AnimationPane } from '@/components/editor/animation/AnimationPane'
import { AnimationsRibbon } from '@/components/editor/animation/AnimationsRibbon'
import { MorphPanel } from '@/components/editor/animation/MorphPanel'
import { SelectionPane } from '@/components/editor/animation/SelectionPane'
import { TransitionsRibbon } from '@/components/editor/animation/TransitionsRibbon'
import { VersionsDialog } from '@/components/editor/VersionsDialog'
import { TopToolbar } from '@/components/editor/toolbar/TopToolbar'
import { TableDialog } from '@/components/editor/toolbar/TableDialog'
import { ChartDialog } from '@/components/editor/toolbar/ChartDialog'
import { CropDialog } from '@/components/editor/toolbar/CropDialog'
import { NotSavedError, useAutosave, useSaveState } from '@/editor/autosave'
import { clearDraft, getDraft, type Draft } from '@/editor/local-drafts'
import { opsFor } from '@/editor/ai-journal'
import { recoverDocs } from '@prompttoppt/validation'
import * as C from '@/editor/commands'
import * as T from '@/editor/toolbar-commands'
import * as A from '@/editor/object-actions'
import { openCount, unreadCount, useComments } from '@/editor/comments'
import { useLive, useLiveSync } from '@/editor/live'
import { useDoc } from '@/editor/store'
import { useUi } from '@/editor/ui'
import { useGrid } from '@/editor/grid'
import { api } from '@/lib/api'
import { useDeckBuild } from '@/lib/useDeckBuild'
import { PRESENT_LOCKED, useEntitlements } from '@/lib/entitlements'
import { useFlag } from '@/lib/flags'
import { ExportError, download, exportClient, type ClientFormat } from '@/lib/export'
import { wordsToGap } from '@prompttoppt/deck-edit'
import { stableKey, untilAnswered } from '@/lib/stable-key'
import { dismiss, notify } from '@/lib/notify'

/** one id per "Duplicate presentation" of a deck: a retry after a lost answer gets the copy already made */
const dupKey = stableKey()
import { SlideLoader } from '../components/SlideLoader'

/** Development only: the background removal dialog is not even part of a production build (`import.meta.env.DEV` is false there and the branch is dropped). */
const CustomersDialog = lazy(() => import('@/components/editor/customers/CustomersDialog').then((m) => ({ default: m.CustomersDialog })))
const BackgroundRemovalDialog = import.meta.env.DEV ? lazy(() => import('@/components/editor/bgremoval/BackgroundRemovalDialog').then((m) => ({ default: m.BackgroundRemovalDialog }))) : null

const TONE = { ok: 'text-green-700', busy: 'text-slate-500', warn: 'text-amber-700', bad: 'text-red-700' } as const
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
const tb = 'h-10 sm:h-9 pointer-coarse:h-11 px-3 shrink-0 whitespace-nowrap rounded-lg text-sm font-medium hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent flex items-center gap-1.5'

export function EditorPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { ent, upgrade } = useEntitlements()
  const maintenance = useFlag('maintenance_mode')
  const aiAvailable = useFlag('ai_assistant') && !maintenance
  const doc = useDoc((s) => s.doc)
  const revision = useDoc((s) => s.revision)
  const apply = useDoc((s) => s.apply)
  const { activeSlideId, setActiveSlide, select, edit, drawer, ribbon, setDrawer, notesOpen, toggleNotes, imageDialog, openImageDialog, closeImageDialog, bgRemoval, closeBgRemoval, tableEditId, editTable, chartEditId, editChart, cropId, openCrop } = useUi()
  const [load, setLoad] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  /** edits from an earlier session that cannot be merged on their own (an old copy without its starting point): the person chooses */
  const [orphanDraft, setOrphanDraft] = useState<Draft | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; kind: 'insert' | 'more' } | null>(null)
  const [remix, setRemix] = useState(false)
  const [versions, setVersions] = useState(false)
  const exportMenu = useUi((u) => u.exportMenu)
  const setExportMenu = (open: boolean) => useUi.getState().openExport(open ? 'all' : null)
  const [role, setRole] = useState<'owner' | 'editor' | 'viewer'>('owner')
  const viewer = role === 'viewer'
  const [shareOpen, setShareOpen] = useState(false)
  const [customersOpen, setCustomersOpen] = useState(false)
  const [shareEmail, setShareEmail] = useState<string | undefined>(undefined)
  const [shareRole, setShareRole] = useState<'editor' | 'viewer'>('editor')
  const [searchParams, setSearchParams] = useSearchParams()
  const pdfAsked = useRef(false)
  // `?new=1` (just created from a template) opens the "tell me what to put in your slides" dialog once; the assistant can also request a full rewrite
  const [rewrite, setRewrite] = useState<{ brief?: string; picturesOnly?: boolean; resumeJobId?: string } | null>(() => (searchParams.get('new') === '1' ? {} : null))
  const [exporting, setExporting] = useState<string | null>(null)

  // the export menu closes on Escape and on any click outside it
  useEffect(() => {
    if (!exportMenu) return
    const close = () => useUi.getState().openExport(null)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const onDown = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest?.('[data-export-menu]')) close() }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onDown) }
  }, [exportMenu])

  /** the upgrade window (a stable function: the slide limit's callback keeps it) */
  const showUpgrade = upgrade.show
  /** a copy or a delete of this deck is on its way: a second click waits for it */
  const fileBusy = useRef(false)
  const fail = (t: string) => notify(t, { tone: 'error' })

  // A re-layout, a design swap or an AI rewrite draws a slide again: animations follow their objects where the new slide has a successor (effect-commands remapEffects); say so when some could not.
  useEffect(() => {
    let prev = useDoc.getState()
    return useDoc.subscribe((st) => {
      if (st.past.length > prev.past.length && st.doc && prev.doc && st.doc !== prev.doc) {
        const n = lostEffects(prev.doc, st.doc)
        if (n > 0) notify(`${n} animation${n > 1 ? 's' : ''} could not be kept: the slide was redrawn and the object ${n > 1 ? 'they were' : 'it was'} on is gone. Undo (Ctrl+Z) brings ${n > 1 ? 'them' : 'it'} back.`)
      }
      prev = st
    })
  }, [])

  // ── the owner changed what I may do (edit ↔ view and comment): read my access again. Becoming a viewer drops unsaved changes (the server would refuse them) and says so.
  const accessSeq = useLive((s) => s.accessSeq)
  useEffect(() => {
    if (!accessSeq) return
    let off = false
    api.getPresentation(id).then((p) => {
      if (off) return
      const nowViewer = p.role === 'viewer'
      setRole(p.role ?? 'owner')
      if (nowViewer) { useDoc.getState().setReadOnly(true); useDoc.getState().adoptRemote(p.document, p.revision); notify('The owner changed your access: you can now view and comment. Changes you had not saved yet were not kept.') }
      else { useDoc.getState().setReadOnly(false); notify('The owner gave you edit access: you can now change this presentation.') }
    }).catch(() => {})
    return () => { off = true }
  }, [accessSeq, id])

  const autosave = useAutosave(id, (d, r) => useDoc.getState().load(d, r), (e) => upgrade.show(e.message, e.code))
  const { saveRecovered, saveNow } = autosave
  /**
   * Edits from an earlier session (offline, a closed tab, a crash) that the server never got:
   *  same revision           the server has not moved: they are simply put back (and saved)
   *  the server moved on     merged with the newer copy (my changes on top of theirs); the server's copy is kept in Version history first
   *  no starting point kept  (copies written before 2026-12-03) cannot be merged safely: the person chooses, nothing is dropped silently
   */
  const recoverDraft = useCallback((draft: Draft, server: Presentation, revision: number) => {
    if (JSON.stringify(draft.doc) === JSON.stringify(server)) { void clearDraft(id); return }
    if (draft.revision === revision) {
      useDoc.getState().replaceDoc(draft.doc, revision)
      notify('Recovered unsaved changes from your last session.')
      return
    }
    if (draft.revision < revision && draft.base) {
      const r = recoverDocs(draft.base, draft.doc, server)
      if (!r.changed) { void clearDraft(id); return }
      useDoc.getState().replaceDoc(r.doc, revision)
      void saveRecovered()
      notify(`Recovered your unsaved changes from your last session and added them to the newer version${r.conflicts ? ` (${r.conflicts} slide${r.conflicts > 1 ? 's' : ''} changed on both sides: yours were kept)` : ''}. The version before is kept in Version history.`)
      return
    }
    setOrphanDraft(draft)
  }, [id, saveRecovered])
  async function keepOrphan(keep: boolean) {
    const d = orphanDraft
    setOrphanDraft(null)
    if (!d) return
    if (!keep) { await clearDraft(id); notify('The older unsaved changes were discarded.'); return }
    useDoc.getState().replaceDoc(d.doc, useDoc.getState().revision)
    await saveRecovered()
    notify('Your earlier changes are back. The version they replaced is kept in Version history.')
  }
  /** Ctrl/Cmd+S and "Save version": says saved only when the server confirmed it */
  const saveVersion = useCallback(async () => {
    const ok = await saveNow(true)
    notify(ok ? 'Version saved.' : useSaveState.getState().local === 'written' ? 'Not saved to the server yet: your changes are kept on this device and will sync.' : 'Not saved yet. We will keep trying.', { key: 'save-version', tone: ok ? 'success' : 'info' })
  }, [saveNow])

  // ── load (+ recover edits from an earlier session that never reached the server: recoverDraft above)
  useEffect(() => {
    let off = false
    api.getPresentation(id).then(async (p) => {
      if (off) return
      setRole(p.role ?? 'owner')
      useUi.setState({ canExport: (p.role ?? 'owner') === 'owner' }) // only the owner exports (the slide menu offers "Download this slide" to the owner only)
      useDoc.getState().load(p.document, p.revision)
      // the plan's slide limit (the OWNER's plan): adding past it is refused in the editor, with the plan offered to the owner (a collaborator cannot change the owner's plan)
      useDoc.getState().setSlideCap(p.maxSlides ? {
        max: p.maxSlides,
        onOver: (max) => (p.role ?? 'owner') === 'owner'
          ? showUpgrade(`Your plan allows up to ${max} slides per presentation. Delete slides you don't need, or move to a bigger plan.`, 'UPGRADE_REQUIRED')
          : notify(`This presentation can have up to ${max} slides (its owner's plan). Delete a slide first to add another.`, { tone: 'error', key: 'slide-cap' }),
      } : null)
      // a slide that holds its content but was drawn blank (a page left open across an update could not draw its kind, and saved it so) is drawn again from its content
      const blank = p.role === 'viewer' ? [] : p.document.slides.filter((s) => s.content && undrawn(s))
      if (blank.length) useDoc.getState().apply('Redraw slides', (d) => { for (const s of blank) C.replaceContent(d, s.id, s.content as SlideContent, true) })
      // ?open=share / ?open=export: the slideshow's Share and Download buttons land here with that window open (the owner's only, like the buttons themselves);
      // ?open=pdf: a PDF link given in a chat (services/api/src/connector) makes the PDF at once
      const open = new URLSearchParams(window.location.search).get('open')
      if ((p.role ?? 'owner') === 'owner' && (open === 'share' || open === 'export' || open === 'pdf')) {
        if (open === 'share') setShareOpen(true); else if (open === 'pdf') pdfAsked.current = true; else useUi.getState().openExport('all')
        const u = new URL(window.location.href); u.searchParams.delete('open'); window.history.replaceState(window.history.state, '', u)
      }
      // a viewer's copy refuses every change (the server refuses their saves too); they look, present and comment
      useDoc.getState().setReadOnly(p.role === 'viewer')
      const draft = p.role === 'viewer' ? null : await getDraft(id)
      if (off) return
      if (draft) recoverDraft(draft, p.document, p.revision)
      setActiveSlide(useDoc.getState().doc!.slides[0]!.id)
      setLoad('ready')
      // AI requests this device sent for this deck and never saw finish (a refresh, a crash, a lost connection): the assistant panel opens and looks them up
      if (p.role !== 'viewer') void opsFor(id).then((ops) => { if (!off && ops.length) useUi.setState({ drawer: 'ai' }) })
      // a rewrite of this deck still running (the page was refreshed while it ran): its progress is shown again
      if ((p.role ?? 'owner') === 'owner') void api.runningRewrite(id).then((j) => { if (!off && j) setRewrite({ resumeJobId: j.jobId, ...(j.picturesOnly ? { picturesOnly: true } : {}) }) }).catch(() => {})
    }).catch((e) => !off && setLoad(e instanceof ApiError && e.status === 404 ? 'missing' : 'error'))
    return () => {
      off = true
      useDoc.setState({ doc: null, past: [], future: [], slideCap: null })
    }
  }, [id, setActiveSlide, recoverDraft, showUpgrade])

  // live editing: presence + "someone saved" nudges. Works for the owner too, whenever anyone else is in the deck.
  useLiveSync(id, load === 'ready', autosave.pull)
  // a deck that is still being written: its slides arrive one after another; this follows the job until the last one lands
  const writing = doc ? doc.slides.filter((s) => s.writing).length : 0
  useDeckBuild(id, load === 'ready' ? writing : 0, autosave.pull)
  const liveEnded = useLive((s) => s.ended)
  // comments: read when the deck opens and when the tab regains focus. While the live channel is connected it announces every change instantly,
  // so the once-a-minute fallback read only runs while that channel is down
  useEffect(() => {
    if (load !== 'ready') return
    useComments.getState().start(id)
    const again = () => useComments.getState().refresh()
    const iv = setInterval(() => { if (!useLive.getState().connected) again() }, 60_000); window.addEventListener('focus', again)
    return () => { clearInterval(iv); window.removeEventListener('focus', again); useComments.getState().stop() }
  }, [id, load])
  const cThreads = useComments((s) => s.threads)
  const cSeen = useComments((s) => s.seenAt)
  useEffect(() => useLive.subscribe((s) => { if (s.notice) { notify(s.notice); useLive.setState({ notice: null }) } }), [])
  // after a collaborator's version is merged in, drop selection / text editing of things that no longer exist
  useEffect(() => {
    const unsub = useDoc.subscribe((s, prev) => {
      if (s.doc === prev.doc || !s.doc) return
      const ui = useUi.getState()
      const sl = s.doc.slides.find((x) => x.id === ui.activeSlideId)
      if (!sl) return
      const ids = new Set(sl.elements.map((e) => e.id))
      if (ui.editingId && !ids.has(ui.editingId)) useUi.getState().edit(null)
      if (ui.selection.some((x) => !ids.has(x))) useUi.getState().select(ui.selection.filter((x) => ids.has(x)))
    })
    return unsub
  }, [])

  const slide = useMemo(() => doc?.slides.find((s) => s.id === activeSlideId) ?? doc?.slides[0] ?? null, [doc, activeSlideId])
  const phone = usePhone()
  // a phone held sideways: little height, so less padding round the slide and the dock closer to the edge (chosen here: Tailwind puts sm: after any custom variant)
  const sideways = useMedia('(max-height: 520px)')
  const sheetOpen = !!drawer // every panel is a bottom sheet below lg (index: the panels' own `max-lg:` classes)
  // the slide gets the room: the top bar (title, Present, Share, Export) is folded into a thin strip with a small arrow tab, and slides down over the toolbar when the pointer
  // reaches the top or a key moves into it; it stays down while its menus are open and folds again a moment after the pointer leaves. Only where there is a pointer that hovers:
  // on a touch screen it stays where it is (owner, 2026-12-25: on the Animations and Transitions ribbons; 2026-12-27: always)
  const [canHover] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches)
  const [peek, setPeekNow] = useState(false)
  const unpeek = useRef<ReturnType<typeof setTimeout> | null>(null)
  // shown at once; folded a moment after the pointer leaves (a pointer passing on its way to a menu does not make it flicker)
  const setPeek = useCallback((on: boolean) => { if (unpeek.current) { clearTimeout(unpeek.current); unpeek.current = null } if (on) setPeekNow(true); else unpeek.current = setTimeout(() => setPeekNow(false), 300) }, [])
  useEffect(() => () => { if (unpeek.current) clearTimeout(unpeek.current) }, [])
  const tuck = canHover
  const shown = !tuck || peek || !!exportMenu || shareOpen
  // Below lg a side panel (Edit with AI, Style, Comments…) is a sheet from the bottom. The slide keeps the full width of the screen and the
  // sheet takes the room left under it (never under 42% or over 72% of the height): the sheet's height is worked out from the slide's, not the other way round.
  const rowRef = useRef<HTMLDivElement>(null), mainRef = useRef<HTMLElement>(null)
  const [sheetH, setSheetH] = useState<number | null>(null)
  const aspect = doc?.aspectRatio
  useLayoutEffect(() => {
    const row = rowRef.current, main = mainRef.current
    if (!drawer || !aspect || !row || !main) { setSheetH(null); return }
    const measure = () => {
      const vw = window.innerWidth, vh = window.innerHeight
      if (vw >= 1024 || vh <= 520) { setSheetH(null); return } // a wide screen has the panel at the side; a phone held sideways has it on the right
      const pad = vw >= 640 ? 24 : 12, { width: W, height: H } = CANVAS[aspect]
      const slideH = ((main.clientWidth - 2 * pad) * H) / W
      const room = vh - row.getBoundingClientRect().top - slideH - 2 * pad - roomUnderSlide(phone, notesOpen)
      setSheetH(Math.round(Math.min(vh * 0.72, Math.max(vh * 0.42, room))))
    }
    measure()
    const ro = new ResizeObserver(measure); ro.observe(row)
    window.addEventListener('resize', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure) }
  }, [drawer, aspect, load, phone, notesOpen])
  useEffect(() => {
    if (slide && slide.id !== activeSlideId) setActiveSlide(slide.id)
  }, [slide, activeSlideId, setActiveSlide])

  const watermark = ent?.features.watermark ?? false
  const requireAdvanced = useCallback(() => {
    if (ent?.features.advancedEditor) return true
    upgrade.show('Moving, resizing and formatting objects is part of the Advanced editor on the Pro plan. You can still edit text, reorder slides and change themes.')
    return false
  }, [ent, upgrade])

  // ── keyboard shortcuts
  useEffect(() => {
    if (load !== 'ready') return
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      // (a viewer's copy has nothing to save: the browser's own "Save page" is kept out of the way and nothing else happens)
      if (mod && k === 's') { e.preventDefault(); if (!useDoc.getState().readOnly) void saveVersion(); return }
      // the grid on / off (PowerPoint's Shift+F9)
      if (e.shiftKey && e.key === 'F9') { e.preventDefault(); const g = useGrid.getState(); g.set({ show: !g.show }); return }
      // the Animation pane, Selection pane and effect gallery use the arrow and Delete keys themselves; only undo and redo still reach the deck from there
      const own = e.target instanceof HTMLElement && !!e.target.closest('[data-own-keys]')
      if (own && !(mod && (k === 'z' || k === 'y'))) return
      if (typing(e.target)) return
      const st = useDoc.getState()
      const ui = useUi.getState()
      const sl = st.doc?.slides.find((s) => s.id === ui.activeSlideId)
      if (!sl) return
      const els = sl.elements.filter((x) => ui.selection.includes(x.id))
      if (mod && k === 'z') { e.preventDefault(); if (e.shiftKey) st.redo(); else st.undo(); return }
      if (mod && k === 'y') { e.preventDefault(); st.redo(); return }
      // the same actions as the right-click menu (editor/object-actions.ts): one implementation each
      if (mod && k === 'c' && els.length) { e.preventDefault(); A.copySelection(); return }
      if (mod && k === 'x' && els.length) { e.preventDefault(); A.cut(requireAdvanced); return }
      if (mod && k === 'v' && ui.clipboard.length) { e.preventDefault(); A.paste(requireAdvanced); return }
      if (mod && k === 'd' && els.length) { e.preventDefault(); A.duplicate(requireAdvanced); return }
      if (mod && k === 'a') { e.preventDefault(); A.selectAll(); return }
      if (mod && k === 'g' && els.length) { e.preventDefault(); if (e.shiftKey) A.ungroup(requireAdvanced); else A.group(requireAdvanced); return }
      if ((e.key === 'Delete' || e.key === 'Backspace') && els.length) { e.preventDefault(); A.remove(requireAdvanced); return }
      // order: Ctrl+] / Ctrl+[ one step, with Shift all the way (PowerPoint's keys; e.code, so Shift turning ] into } does not matter)
      if (mod && (e.code === 'BracketRight' || e.code === 'BracketLeft') && els.length) { e.preventDefault(); A.layer(e.code === 'BracketRight' ? (e.shiftKey ? 'front' : 'up') : (e.shiftKey ? 'back' : 'down'), requireAdvanced); return }
      // turn: Alt+Left / Alt+Right by 15°, with Shift by 1° (PowerPoint's keys)
      if (e.altKey && !mod && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && els.length) { e.preventDefault(); const r = A.rotate({ by: (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 15) }, requireAdvanced); if (!r.ok && r.why) notify(r.why); return }
      if (e.key.startsWith('Arrow') && els.length) {
        e.preventDefault()
        if (!requireAdvanced()) return
        const n = e.shiftKey ? 10 : 1
        const [dx, dy] = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key] ?? [0, 0]
        st.apply('Nudge', (d) => C.moveElements(d, sl.id, els.map((x) => x.id), dx!, dy!), { mergeKey: 'nudge' })
        return
      }
      if (e.key === 'Enter' && els.length === 1 && els[0]!.type === 'text' && !els[0]!.locked && !sl.locked) { e.preventDefault(); edit(els[0]!.id); return }
      if (e.key === 'Escape') { select([]); return }
      if (e.key === 'PageDown' || e.key === 'PageUp') {
        const i = st.doc!.slides.findIndex((s) => s.id === sl.id)
        const next = st.doc!.slides[i + (e.key === 'PageDown' ? 1 : -1)]
        if (next) { e.preventDefault(); setActiveSlide(next.id) }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [load, saveVersion, requireAdvanced, select, edit, setActiveSlide])

  // a PDF asked for by the address the page was opened with: made once the deck is here
  useEffect(() => {
    if (load !== 'ready' || !pdfAsked.current) return
    pdfAsked.current = false
    void doExport('pdf')
  }, [load]) // eslint-disable-line react-hooks/exhaustive-deps

  if (load === 'loading') return <SlideLoader fullScreen size="lg" label="Opening your presentation" />
  if (load !== 'ready' || !doc || !slide) {
    return <div className="min-h-screen grid place-items-center text-center"><div><p className="font-bold mb-3">{load === 'missing' ? 'Presentation not found.' : 'Could not load the presentation.'}</p><Link to="/" className="text-primary font-semibold">Back to home</Link></div></div>
  }

  // the same commands as the top toolbar (one way to insert: the free spot nearest the middle, an empty text box with an editor-only prompt)
  const insert = (label: string, make: (d: C.D) => string | null, thenEdit = false) => { if (!requireAdvanced()) return; let id: string | null = null; apply(label, (d) => { id = make(d) }); if (id) { select([id]); if (thenEdit) edit(id) } }
  const insertItems: MenuItem[] = [
    { label: 'Text box', onClick: () => insert('Add text', (d) => T.addTextBox(d, slide.id), true) },
    { label: 'Rectangle', onClick: () => insert('Add shape', (d) => T.addShape(d, slide.id, 'rect')) },
    { label: 'Circle', onClick: () => insert('Add shape', (d) => T.addShape(d, slide.id, 'ellipse')) },
    { label: 'Icons & stickers…', onClick: () => { if (requireAdvanced()) useUi.getState().openIconPanel() } },
    { label: 'AI image…', onClick: () => openImageDialog() },
    { label: 'Image (set URL after)', onClick: () => insert('Insert', (d) => T.addImageFrame(d, slide.id)) },
  ]
  // what each role is offered: a viewer only reads (notes) and looks back (history, read-only); an editor changes the deck; only the owner copies, remixes or deletes it (the server refuses the rest anyway)
  // speaker notes are not offered on a phone (nobody writes them there; they are still in the deck and in Present)
  const notesItem: MenuItem[] = phone ? [] : [{ label: 'Speaker notes', onClick: () => toggleNotes(true) }]
  const moreItems: MenuItem[] = viewer ? notesItem : [
    { label: slide.locked ? 'Unlock slide' : 'Lock slide', onClick: () => apply('Lock slide', (d) => C.setSlideLocked(d, slide.id, !slide.locked)) },
    ...notesItem,
    { type: 'divider' },
    { label: 'Save version', hint: '⌘S', onClick: () => void saveVersion() },
    { label: 'Version history…', onClick: () => setVersions(true) },
    ...(role === 'owner' ? [
      { type: 'divider' },
      { label: 'Duplicate presentation', onClick: () => void duplicateDeck() },
      { label: 'Remix this presentation…', onClick: () => setRemix(true) },
      { type: 'divider' },
      { label: 'Delete presentation', danger: true, onClick: () => { if (confirm(`Delete "${doc.title}"? This can't be undone.`)) void deleteDeck() } },
    ] as MenuItem[] : []),
  ]

  // Present mode belongs to the paid plans, like export (the Starter plan has no export formats)
  const canPresent = !ent || ent.features.livePreview

  /** `slideIds`: only these slides ("This slide", "1-3, 5", or the slides the assistant prepared); absent = the whole deck */
  async function resolveConflict(how: 'reload' | 'overwrite') {
    try { notify(await autosave.resolve(how)) } catch (e) { fail(e instanceof ApiError ? e.message : 'Could not reach the server. Nothing was lost: try again.') }
  }

  /** one copy per click: a second click while it runs does nothing, and a lost answer is asked again with the same id (the server hands back the copy it made) */
  async function duplicateDeck() {
    if (fileBusy.current) return
    fileBusy.current = true
    notify('Making a copy…', { key: 'duplicate', sticky: true })
    try {
      await autosave.requireSaved() // the copy has what the person sees
      const r = await untilAnswered(() => api.duplicatePresentation(id, dupKey.for(id)))
      dupKey.done()
      navigate(`/edit/${r.id}`)
      notify('Copy created.', { key: 'duplicate', tone: 'success' })
    } catch (e) {
      dismiss('duplicate')
      if (isGateError(e)) upgrade.show(e.message, e.code)
      else fail(e instanceof ApiError || e instanceof NotSavedError ? e.message : 'Could not copy the presentation. Please try again.')
    } finally { fileBusy.current = false }
  }
  /** said when it fails (it used to fail silently); deleting twice is harmless: a deck already deleted is gone either way */
  async function deleteDeck() {
    if (fileBusy.current) return
    fileBusy.current = true
    try {
      await untilAnswered(() => api.deletePresentation(id), undefined, 30_000)
      navigate('/')
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) navigate('/') // already deleted (in another tab, or the first try did it)
      else fail(e instanceof ApiError ? `The presentation was not deleted: ${e.message}` : 'The presentation was not deleted. Please try again.')
    } finally { fileBusy.current = false }
  }

  /** One deck, many customers. A plan without it is offered the upgrade, unless the deck still has a list from before (its links can always be ended and the list deleted). */
  async function openCustomers() {
    setExportMenu(false); setShareOpen(false)
    if (ent && ent.features.customersPerList <= 0) {
      const had = await api.getCustomers(id).then((r) => r.list, () => null)
      if (!had) return upgrade.show('Making a version of a deck for every customer in a list is available on Gold and Premium.', 'UPGRADE_REQUIRED')
    }
    setCustomersOpen(true)
  }
  function replaceWords(phrase: string, name: string): number {
    const count = () => { const d = useDoc.getState().doc!; return wordsToGap(d, phrase, name).found }
    const before = count()
    apply(`Words to {${name}}`, (d) => C.wordsToGapInDeck(d, phrase, name))
    return before - count() // (a locked object keeps its words)
  }

  async function doExport(format: ExportFormat, slideIds?: string[]) {
    setExportMenu(false)
    const d0 = useDoc.getState().doc
    // the slides chosen must still be there (the assistant's button may be pressed after slides were deleted): never a silently smaller file
    if (slideIds && d0 && slideIds.some((sid) => !d0.slides.some((s) => s.id === sid))) { fail('One of those slides is no longer in the presentation. Choose the slides again.'); return }
    const part = slideIds && d0 && slideIds.length < d0.slides.length ? ` (${describeSlides(slideIds.map((sid) => d0.slides.findIndex((s) => s.id === sid) + 1), d0.slides.length)})` : ''
    // the export button says "Exporting…" while it runs; how far it got is a message that stays until it is done
    const progress = (t: string) => { setExporting(t); notify(t, { key: 'export', sticky: true }) }
    progress(`Preparing ${format.toUpperCase()}${part}…`)
    try {
      await autosave.requireSaved() // export what the person sees, never an older copy
      // the SERVER decides whether the plan allows it (and builds the PPTX); no answer (a dropped connection) is asked again for a short while: an export charges nothing
      const r = await untilAnswered(() => api.requestExport(id, format, slideIds), () => progress(`Preparing ${format.toUpperCase()}${part}… waiting for the connection`), 30_000)
      if (r.mode === 'file') download(r.blob, r.filename)
      else {
        const d = useDoc.getState().doc
        if (!d) throw new Error('no document')
        await exportClient(d, r.format as ClientFormat, (done, total) => progress(`Preparing ${format.toUpperCase()}${part}… slide ${done} of ${total}`), (outcome) => void api.reportExport(r.eventId, outcome), slideIds)
      }
      notify(`${format.toUpperCase()}${part} downloaded.`, { key: 'export', tone: 'success' })
    } catch (e) {
      dismiss('export')
      const failed = (t: string) => notify(t, { key: 'export', tone: 'error' })
      if (isGateError(e)) upgrade.show(e.message, e.code)
      else if (e instanceof NotSavedError || e instanceof ExportError || (e instanceof ApiError && (e.code === 'SLIDES_GONE' || e.code === 'EXPORT_FAILED' && e.status < 500 || e.category === 'network' || e.category === 'limit'))) failed(e.message)
      else if (e instanceof ApiError) failed(`The ${format.toUpperCase()} could not be made on our side. Please try again${e.requestId ? ` (reference ${e.requestId.slice(0, 8)})` : ''}.`)
      else failed(`The ${format.toUpperCase()} could not be made in this browser. Please try again; if it keeps failing, try fewer slides at once.`)
    } finally {
      setExporting(null)
    }
  }
  const st = autosave.text

  return (
    <div className="h-screen flex flex-col bg-[#eeeeee]" style={sheetH ? ({ '--sheet-h': `${sheetH}px` } as CSSProperties) : undefined}>
      <div data-testid="top-bar" data-tucked={tuck ? (shown ? 'peek' : 'hidden') : undefined} className={tuck ? 'relative shrink-0 h-2 z-40 bg-white border-b border-border' : 'contents'}
        onMouseEnter={tuck ? () => setPeek(true) : undefined} onMouseLeave={tuck ? () => setPeek(false) : undefined}
        onFocus={tuck ? () => setPeek(true) : undefined} onBlur={tuck ? (e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPeek(false) } : undefined}>
      {tuck && !shown && <span aria-hidden data-testid="top-bar-tab" className="absolute left-1/2 top-full z-10 -mt-px grid h-4 w-12 -translate-x-1/2 place-items-center rounded-b-lg border border-t-0 border-border bg-white text-slate-500 shadow-sm"><ChevronDown size={14} /></span>}
      <header className={`h-14 bg-white border-b border-border flex items-center gap-2 sm:gap-3 px-3 sm:px-4 max-[359px]:gap-1 max-[359px]:px-2 shrink-0${tuck ? ` absolute inset-x-0 top-0 shadow-lg transition-transform duration-150 motion-reduce:transition-none ${shown ? 'translate-y-0' : '-translate-y-full'}` : ''}`}>
        <Link to="/" aria-label="Home" className="font-bold text-lg w-8 h-9 pointer-coarse:w-10 pointer-coarse:h-10 grid place-items-center shrink-0"><Home aria-hidden size={20} /></Link>
        <input aria-label="Presentation title" readOnly={viewer} defaultValue={doc.title} key={doc.title} maxLength={200} onBlur={(e) => e.target.value.trim() !== doc.title && apply('Rename', (d) => C.setTitle(d, e.target.value))} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} style={{ width: `${Math.min(Math.max(doc.title.length, 14) + 4, 44)}ch` }} className="font-semibold min-w-[56px] max-w-[45vw] h-9 pointer-coarse:h-11 px-3 rounded-lg bg-slate-100 border border-transparent hover:border-slate-300 focus:bg-white focus:border-primary focus:outline focus:outline-2 focus:outline-primary/30 truncate" />
        <span role="status" aria-live="polite" data-testid="save-status" title={autosave.message ?? undefined} className={`hidden sm:inline text-xs shrink-0 ${TONE[st.tone]}`}>{st.text}</span>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => { if (!canPresent) return upgrade.show(PRESENT_LOCKED); void autosave.saveNow(); navigate(`/present/${id}`) }} className="h-9 pointer-coarse:h-11 px-3 rounded-lg text-sm border border-border hover:bg-slate-50 whitespace-nowrap inline-flex items-center gap-1.5"><Play aria-hidden size={16} /><span className="max-sm:sr-only">Present</span></button>
          <PeerAvatars />
          {role === 'owner' && <button onClick={() => setShareOpen(true)} className="h-9 pointer-coarse:h-11 px-3 rounded-lg text-sm font-semibold border border-border hover:bg-slate-50 whitespace-nowrap inline-flex items-center gap-1.5"><Users aria-hidden size={16} /><span className="max-sm:sr-only">Share</span></button>}
          {viewer && <span data-testid="view-only" title="You were invited to view this presentation: you can look at it, present it and comment. Ask its owner for edit access." className="text-xs rounded-full bg-slate-100 text-slate-700 px-2.5 py-1 font-semibold whitespace-nowrap">View only</span>}
          {role === 'editor' && <span title="You were invited to edit this presentation. The AI uses the owner's credits; only the owner can export or share." className="hidden sm:inline text-xs rounded-full bg-amber-100 text-amber-900 px-2.5 py-1 whitespace-nowrap">Collaborating</span>}
          {role === 'owner' && <div className="relative" data-export-menu>
            <button onClick={() => setExportMenu(!exportMenu)} aria-haspopup="dialog" aria-expanded={!!exportMenu} disabled={!!exporting} className="h-9 pointer-coarse:h-11 px-4 rounded-lg text-sm font-semibold bg-foreground text-white disabled:opacity-60">{exporting ? 'Exporting…' : 'Export'}</button>
            {exportMenu && (
              <ExportMenu key={exportMenu.scope} total={doc.slides.length} current={Math.max(1, doc.slides.findIndex((s) => s.id === slide.id) + 1)} initial={exportMenu.scope} allowed={ent ? ent.features.exportFormats : null}
                customersIncluded={!ent || ent.features.customersPerList > 0} onCustomers={() => void openCustomers()}
                onExport={(f, numbers) => void doExport(f, numbers ? numbers.map((n) => doc.slides[n - 1]!.id) : undefined)} />
            )}
          </div>}
          <span className="max-sm:hidden"><AccountButton /></span>
        </div>
      </header>
      </div>
      {writing > 0 && (
        <div role="status" className="px-4 py-2 text-sm bg-primary/10 text-primary font-medium flex items-center gap-2"><Sparkles aria-hidden size={16} className="animate-pulse" />Writing your presentation: {doc.slides.length - writing} of {doc.slides.length} slides ready. Finished slides can be edited now.</div>
      )}
      {/* below lg an open panel is a sheet over the lower screen: the ribbon steps aside so the slide keeps its size (it is back when the panel closes) */}
      <div className={sheetOpen ? 'contents max-lg:hidden' : 'contents'}>
      {!viewer && <TopToolbar doc={doc} slide={slide} presentationId={id} requireAdvanced={requireAdvanced} onHistory={() => setVersions(true)} />}
      {!viewer && ribbon === 'animations' && <AnimationsRibbon doc={doc} slide={slide} />}
      {!viewer && ribbon === 'transitions' && <TransitionsRibbon doc={doc} slide={slide} />}
      </div>

      {orphanDraft && !viewer && (
        <div role="alert" data-testid="draft-recovery" className="px-4 py-2 text-sm flex items-center gap-3 bg-amber-50 text-amber-900">
          <span className="flex-1">Unsaved changes from an earlier session were found ({new Date(orphanDraft.savedAt).toLocaleString()}). They were made on an older version of this presentation.</span>
          <button onClick={() => void keepOrphan(true)} className="font-semibold underline">Restore them (the current version is kept in history)</button>
          <button onClick={() => void keepOrphan(false)} className="font-semibold underline">Discard</button>
        </div>
      )}
      {/* the connection itself (offline / server down) is announced by the app-wide banner; this bar is about THIS deck's changes */}
      {(autosave.status === 'conflict' || autosave.status === 'error' || autosave.status === 'auth' || ((autosave.status === 'retrying' || autosave.status === 'offline') && autosave.local === 'failed')) && autosave.message && (
        <div role="alert" data-testid="save-alert" className={`px-4 py-2 text-sm flex items-center gap-3 ${autosave.status === 'conflict' || autosave.status === 'error' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900'}`}>
          <span className="flex-1">{autosave.message}</span>
          {autosave.status === 'conflict' && (
            <>
              <button onClick={() => void resolveConflict('reload')} className="font-semibold underline">Load the latest (yours is kept in history)</button>
              <button onClick={() => void resolveConflict('overwrite')} className="font-semibold underline">Keep mine (theirs is kept in history)</button>
            </>
          )}
          {autosave.status === 'error' && <button onClick={() => void autosave.saveNow()} className="font-semibold underline">Try again</button>}
        </div>
      )}

      {liveEnded && (
        <div role="alert" className="px-4 py-2 text-sm bg-red-50 text-red-800 flex items-center gap-3">
          <span className="flex-1">Your access to this presentation has ended. Your last changes are saved.</span>
          <Link to="/" className="font-semibold underline">Back to my presentations</Link>
        </div>
      )}
      <div ref={rowRef} className="flex-1 flex max-md:flex-col min-h-0 relative">
        {/* on a phone the slide strip is under the slide; an open sheet covers that part of the screen, so the strip steps aside too */}
        <div className={sheetOpen ? 'contents max-md:hidden' : 'contents'}><SlideRail doc={doc} watermark={watermark} /></div>
        <main ref={mainRef} className={`flex-1 min-w-0 flex flex-col relative ${drawer ? 'max-lg:mb-[var(--sheet-h,55vh)] max-lg:short:mb-0 max-lg:short:mr-[46%]' : ''}`}>
          {/* the bottom padding is the floating dock's room (`sm:pb-24` too: `sm:p-6` would undo a plain pb-24); with a sheet open below lg the dock is hidden, except on a phone held sideways */}
          <div data-stage-scroll className={`flex-1 overflow-y-auto flex flex-col ${sideways ? 'p-3 pb-[68px]' : sheetOpen ? 'p-3 sm:p-6 lg:pb-24' : 'p-3 pb-24 sm:p-6 sm:pb-24'}`}>
            {/* the slide sits in the middle of the room it has (sized by EditorCanvas to fit both ways), the notes toggle under it */}
            <div className="w-full max-w-[1600px] mx-auto my-auto">
              <EditorCanvas slide={slide} theme={doc.theme} aspect={doc.aspectRatio} watermark={watermark} requireAdvanced={requireAdvanced} />
              {/* everything under the slide is as wide as the slide and lines up with its edges (EditorCanvas publishes the width as --stage-w) */}
              <div className="mx-auto" style={{ maxWidth: 'var(--stage-w, 100%)' }}>
              {slide.locked && <p className="mt-2 text-xs text-slate-500 flex items-center gap-1.5"><Lock aria-hidden size={14} className="shrink-0" />This slide is locked — unlock it from the More menu to edit.</p>}
              {slide.validation.issues.length > 0 && (
                <ul className="mt-3 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">{slide.validation.issues.map((x, i) => <li key={i} className="flex items-start gap-1.5">{x.severity === 'error' ? <Ban aria-hidden size={14} className="mt-0.5 shrink-0" /> : <AlertTriangle aria-hidden size={14} className="mt-0.5 shrink-0" />}{x.message}</li>)}</ul>
              )}
              {!phone && <div className="mt-4">
                <button onClick={() => toggleNotes()} aria-expanded={notesOpen} className="text-sm font-medium text-slate-600 inline-flex items-center gap-1 pointer-coarse:min-h-10">{notesOpen ? <ChevronDown aria-hidden size={16} /> : <ChevronRight aria-hidden size={16} />} Speaker notes</button>
                {notesOpen && (
                  <textarea aria-label="Speaker notes" readOnly={viewer} value={slide.speakerNotes} maxLength={5000} rows={4} placeholder="What you'll say on this slide…" onChange={(e) => apply('Speaker notes', (d) => C.setSpeakerNotes(d, slide.id, e.target.value), { mergeKey: `notes:${slide.id}` })} className="mt-2 w-full bg-white border border-border rounded-xl p-3 text-sm" />
                )}
              </div>}
              </div>
            </div>
          </div>
          {/* the dock's host spans the stage, so the dock can tell how much room the stage has (index.css: .dock-host) */}
          <div className={`dock-host pointer-events-none absolute inset-x-0 ${sideways ? 'bottom-2' : 'bottom-3 sm:bottom-4'} z-20 flex justify-center ${sheetOpen ? 'max-lg:hidden max-lg:short:flex' : ''}`}>
          <div role="toolbar" aria-label="Editor toolbar" data-floating-dock className="pointer-events-auto max-w-[calc(100%-1rem)] overflow-x-auto flex items-center gap-0.5 sm:gap-1 bg-white border border-border rounded-2xl shadow-lg px-1.5 sm:px-2 py-1.5">
            {!viewer && <button className={tb} aria-haspopup="menu" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.top - 330, kind: 'insert' }) }}><Plus aria-hidden size={16} /><span className="dock-label">Insert</span></button>}
            {!viewer && <button className={`${tb} ${drawer === 'style' ? 'bg-slate-100' : ''}`} aria-pressed={drawer === 'style'} onClick={() => setDrawer('style')}><Palette aria-hidden size={16} /><span className="dock-label">Style</span></button>}
            {!viewer && <button className={`${tb} ${drawer === 'ai' ? 'bg-slate-100' : ''}`} aria-pressed={drawer === 'ai'} onClick={() => setDrawer('ai')}><Sparkles aria-hidden size={16} /><span className="dock-label">Edit with AI</span></button>}
            {!viewer && <QuickEditsButton className={tb} locked={!!slide.locked} />}
            <button className={`${tb} relative ${drawer === 'comments' ? 'bg-slate-100' : ''}`} aria-pressed={drawer === 'comments'} aria-label={`Comments${openCount(cThreads) ? `, ${openCount(cThreads)} open` : ''}${unreadCount(cThreads, cSeen) ? ', unread' : ''}`} onClick={() => setDrawer('comments')}><MessageSquare aria-hidden size={16} /><span className="dock-label dock-label-later">Comments</span>{openCount(cThreads) > 0 && <span data-testid="comments-count" className="ml-1 text-[11px] font-bold bg-primary text-white rounded-full px-1.5">{openCount(cThreads)}</span>}{unreadCount(cThreads, cSeen) > 0 && drawer !== 'comments' && <i data-testid="comments-unread" aria-hidden className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />}</button>
            <button className={tb} aria-label="More" aria-haspopup="menu" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.top - 300, kind: 'more' }) }}><MoreVertical aria-hidden size={18} /></button>
          </div>
          </div>
        </main>
        {drawer === 'comments' && <CommentsPanel doc={doc} slideId={slide.id} deckId={id} role={role} onClose={() => setDrawer('comments')} />}
        {!viewer && drawer === 'animations' && <AnimationPane doc={doc} slide={slide} onClose={() => setDrawer('animations')} />}
        {drawer === 'selection' && <SelectionPane slide={slide} onClose={() => setDrawer('selection')} />}
        {!viewer && drawer === 'morph' && <MorphPanel doc={doc} slide={slide} onClose={() => setDrawer('morph')} />}
        {!viewer && drawer === 'style' && <StyleDrawer doc={doc} slide={slide} onClose={() => setDrawer('style')} />}
        {!viewer && drawer === 'ai' && !aiAvailable && (
          <aside aria-label="AI assistant" className="w-[360px] max-lg:fixed max-lg:z-40 max-lg:inset-x-0 max-lg:bottom-0 max-lg:top-auto max-lg:h-[var(--sheet-h,55vh)] max-lg:w-auto max-lg:short:inset-x-auto max-lg:short:right-0 max-lg:short:top-12 max-lg:short:bottom-0 max-lg:short:h-auto max-lg:short:w-[46%] max-lg:short:rounded-none max-lg:short:border-l max-lg:shadow-2xl max-lg:rounded-t-2xl max-lg:border-t max-lg:max-w-full shrink-0 bg-white border-l border-border p-5 text-sm">
            <h2 className="font-semibold mb-2">AI is paused</h2>
            <p className="text-slate-600">{maintenance ? "We're doing some quick maintenance, so the AI assistant is paused for a short while. Your work is safe — please try again soon." : 'The AI assistant is switched off right now. You can keep editing by hand.'}</p>
          </aside>
        )}
        {!viewer && drawer === 'ai' && aiAvailable && <AiPanel doc={doc} slide={slide} presentationId={id} onRewrite={(brief, picturesOnly) => setRewrite({ brief, ...(picturesOnly ? { picturesOnly } : {}) })} onClose={() => setDrawer('ai')} onBeforeSend={() => autosave.requireSaved()} onUiAction={(a) => {
          // the person pressed the button the assistant prepared: the same paths as the header's own buttons (plan and role checked again there)
          if (a.kind === 'present') { if (!canPresent) return upgrade.show(PRESENT_LOCKED); void autosave.saveNow(); navigate(`/present/${id}?slide=${a.fromSlide}`) }
          else if (a.kind === 'export') void doExport(a.format, a.slideIds)
          else if (role === 'owner') { setShareEmail(a.email); setShareRole(a.role === 'viewer' ? 'viewer' : 'editor'); setShareOpen(true) }
        }} />}
      </div>

      {customersOpen && role === 'owner' && <Suspense fallback={null}><CustomersDialog deckId={id} doc={doc} saved={autosave.requireSaved} onReplaceWords={replaceWords} onClose={() => setCustomersOpen(false)} /></Suspense>}
      {shareOpen && role === 'owner' && <ShareDialog deckId={id} onCustomers={() => void openCustomers()} {...(shareEmail ? { initialEmail: shareEmail } : {})} initialRole={shareRole} onClose={() => { setShareOpen(false); setShareEmail(undefined) }} />}
      {rewrite && load === 'ready' && (
        <DeckRewriteDialog
          presentationId={id} slideCount={doc.slides.length} autoBrief={rewrite.brief} picturesOnly={rewrite.picturesOnly} resumeJobId={rewrite.resumeJobId}
          onClose={() => { setRewrite(null); if (searchParams.has('new')) setSearchParams({}, { replace: true }) }}
          onDone={(d, r, kept) => {
            useDoc.getState().load(d, r)
            setActiveSlide(d.slides[0]!.id)
            setRewrite(null); setSearchParams({}, { replace: true })
            // which slides kept their own picture (no DIFFERENT match was found) is said, never left for the person to discover
            const keptText = kept.length ? ` ${kept.length === 1 ? `Slide ${kept[0]}` : `Slides ${kept.slice(0, -1).join(', ')} and ${kept.at(-1)}`} kept ${kept.length === 1 ? 'its' : 'their'} own picture: no different match was found.` : ''
            notify(rewrite?.picturesOnly ? `New pictures are in.${keptText} The previous version is saved in Version history.` : 'Your presentation is ready. The previous version is saved in Version history.')
          }}
        />
      )}
      {tableEditId && <TableDialog slideId={slide.id} elementId={tableEditId} onClose={() => editTable(null)} />}
      {chartEditId && <ChartDialog slideId={slide.id} elementId={chartEditId} onClose={() => editChart(null)} />}
      {cropId && <CropDialog slideId={slide.id} elementId={cropId} onClose={() => openCrop(null)} />}
      {bgRemoval && (() => {
        const provider = backgroundRemovalProvider()
        const el = doc.slides.find((s) => s.id === bgRemoval.slideId)?.elements.find((e) => e.id === bgRemoval.elementId)
        return BackgroundRemovalDialog && provider && el?.type === 'image' && el.src ? <Suspense fallback={null}><BackgroundRemovalDialog key={`${bgRemoval.slideId}:${bgRemoval.elementId}`} presentationId={id} slideId={bgRemoval.slideId} elementId={bgRemoval.elementId} src={el.src} alt={el.alt ?? ''} provider={provider} onClose={closeBgRemoval} /></Suspense> : null
      })()}
      {imageDialog && <ImageDialog key={imageDialog.elementId ?? 'new'} doc={doc} slide={slide} presentationId={id} request={imageDialog} onClose={closeImageDialog} />}
      {remix && <RemixDialog presentationId={id} title={doc.title} slideCount={doc.slides.length} aspect={doc.aspectRatio} handEdited={doc.slides.filter((x) => x.manual).length} beforeStart={() => autosave.requireSaved()} onClose={() => setRemix(false)} />}
      {menu && <ContextMenu x={menu.x} y={Math.max(8, menu.y)} items={menu.kind === 'insert' ? insertItems : moreItems} onClose={() => setMenu(null)} />}
      {versions && <VersionsDialog id={id} revision={revision} onClose={() => setVersions(false)} onRestored={(d, r) => { useDoc.getState().load(d, r); setActiveSlide(d.slides[0]!.id) }} />}
    </div>
  )
}
