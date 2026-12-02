import { create } from 'zustand'
import type { RequestOutcome } from '@prompttoppt/api-client'
import { API_URL } from './env'

/**
 * IS SLIDESDONE REACHABLE, AND HOW WELL: one state for the whole editor, learned from what really happens instead of from `navigator.onLine` alone
 * (which says "online" on a Wi-Fi with no internet).
 *
 * Fed by every API request's outcome (lib/api.ts → `reportOutcome`) and by the browser's online/offline events. Only while something is wrong does
 * it probe, with backoff (2 s, 4 s, 8 s … 30 s), and not while the tab is hidden; when all is well it sends nothing.
 *
 *   online       answers come back normally
 *   unstable     answers come back, but slowly or some fail (some things may take longer)
 *   offline      the browser has no network at all
 *   unreachable  the browser has a network but nothing of SlidesDone answers (the internet is down, or the whole service is): said neutrally
 *   server_down  the editor's own site answers but the API does not, or a proxy answers for it (502/503/504): the problem is ours, not the person's
 *
 * Telling "your internet is down" from "our whole server is down" would need a third-party site to ask, and the editor promises not to call
 * third parties; when neither of ours answers the words do not blame either.
 */
export type NetState = 'online' | 'unstable' | 'offline' | 'unreachable' | 'server_down'

interface Conn {
  state: NetState
  /** a probe is running and retrying */
  reconnecting: boolean
  /** when the connection came back; cleared again after a few seconds (the "back online" note shows while it is set) */
  restoredAt: number | null
  /** when the current trouble started */
  since: number | null
}

export const useConnectivity = create<Conn>(() => ({ state: 'online', reconnecting: false, restoredAt: null, since: null }))

const BAD: NetState[] = ['offline', 'unreachable', 'server_down']
/** how long "back online" stays up */
export const RESTORED_MS = 4000
let restoredTimer: ReturnType<typeof setTimeout> | null = null
const isBad = (s: NetState) => BAD.includes(s)

/** recent answers, newest last: slow = took more than a quarter of the time it was allowed (and over 4 s) */
const recent: { slow: boolean; failed: boolean }[] = []
const remember = (x: { slow: boolean; failed: boolean }) => { recent.push(x); if (recent.length > 8) recent.shift() }

function set(next: NetState) {
  const cur = useConnectivity.getState()
  if (cur.state === next) return
  if (isBad(next)) {
    useConnectivity.setState({ state: next, since: cur.since ?? Date.now(), restoredAt: null })
    startProbing()
  } else {
    useConnectivity.setState({ state: next, since: next === 'online' ? null : cur.since, ...(isBad(cur.state) ? { restoredAt: Date.now(), reconnecting: false } : {}) })
    if (isBad(cur.state)) { if (restoredTimer) clearTimeout(restoredTimer); restoredTimer = setTimeout(() => useConnectivity.setState({ restoredAt: null }), RESTORED_MS) }
    if (!isBad(next)) stopProbing()
  }
}

/** an answer came back from the API: we are connected; slow or failing answers make it "unstable" */
function answered(o: RequestOutcome) {
  const slow = o.ms > Math.max(4000, o.limitMs / 4)
  remember({ slow, failed: false })
  const cur = useConnectivity.getState().state
  const bad = recent.slice(-5).filter((r) => r.slow || r.failed).length
  if (isBad(cur)) { set(bad >= 3 ? 'unstable' : 'online'); return }
  if (bad >= 3) set('unstable')
  else if (cur === 'unstable' && recent.slice(-3).every((r) => !r.slow && !r.failed)) set('online')
}

/** what the editor's API client reports for every request */
export function reportOutcome(o: RequestOutcome) {
  if (o.kind === 'answer') {
    // a 502/503/504 that is not our API's own answer comes from the proxy in front of it: the API is down
    if (!o.fromApi && (o.status === 502 || o.status === 503 || o.status === 504)) { remember({ slow: false, failed: true }); set('server_down'); return }
    answered(o)
    return
  }
  remember({ slow: o.kind === 'timeout', failed: true })
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { set('offline'); return }
  // one request without an answer is not yet an outage (a long AI call can be cut by a flaky moment): probe to find out
  const cur = useConnectivity.getState().state
  if (!isBad(cur)) { if (cur === 'online') set('unstable'); void probeNow() }
}

// ─── probing (only while something is wrong) ─────────────────────────────────

let timer: ReturnType<typeof setTimeout> | null = null
let attempt = 0
let probing = false

async function reach(url: string, init: RequestInit = {}): Promise<Response | null> {
  try {
    return await fetch(url, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(6000), ...init })
  } catch {
    return null
  }
}

/** asks the API's /health; if it gives no answer, asks the editor's own site to tell "the API is down" from "nothing of ours answers" */
export async function probeNow(): Promise<NetState> {
  if (probing) return useConnectivity.getState().state
  probing = true
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { set('offline'); return 'offline' }
    const health = await reach(`${API_URL.replace(/\/$/, '')}/health`)
    if (health?.ok) { attempt = 0; set(recent.slice(-5).filter((r) => r.slow || r.failed).length >= 3 ? 'unstable' : 'online'); return useConnectivity.getState().state }
    if (health && [502, 503, 504].includes(health.status)) { set('server_down'); return 'server_down' }
    const site = await reach(`${location.origin}/favicon.svg`, { method: 'HEAD' })
    const s: NetState = site && site.status < 500 ? 'server_down' : navigator.onLine === false ? 'offline' : 'unreachable'
    set(s)
    return s
  } finally {
    probing = false
  }
}

function schedule() {
  if (timer) clearTimeout(timer)
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') { timer = null; return } // resumes when the tab is shown again
  const wait = Math.min(30_000, 2000 * 2 ** attempt) + Math.round(Math.random() * 500)
  attempt++
  useConnectivity.setState({ reconnecting: true })
  timer = setTimeout(async () => {
    timer = null
    const s = await probeNow()
    if (isBad(s)) schedule()
  }, wait)
}
function startProbing() { if (!timer) { attempt = 0; schedule() } }
function stopProbing() { if (timer) clearTimeout(timer); timer = null; attempt = 0; useConnectivity.setState({ reconnecting: false }) }

let started = false
/** listens to the browser's own signals (called once, at start-up) */
export function startConnectivity() {
  if (started || typeof window === 'undefined') return
  started = true
  if (navigator.onLine === false) set('offline')
  window.addEventListener('offline', () => set('offline'))
  window.addEventListener('online', () => { attempt = 0; void probeNow() })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && isBad(useConnectivity.getState().state)) { attempt = 0; schedule() } })
}

/** for tests: back to the first state */
export function resetConnectivity() {
  stopProbing(); recent.length = 0
  if (restoredTimer) clearTimeout(restoredTimer); restoredTimer = null
  useConnectivity.setState({ state: 'online', reconnecting: false, restoredAt: null, since: null })
}
