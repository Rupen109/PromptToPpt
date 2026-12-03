import { ASSIST_LIMITS } from '@prompttoppt/validation'

/**
 * The assistant requests running on this server, each with ONE abort signal that every model call of the request carries (pass C, docs/EDIT_WITH_AI_AUDIT.md):
 *  - Stop: the person's Stop button aborts it (only the person who sent it: the key is their account + the request id they chose);
 *  - the deadline: ASSIST_LIMITS.deadlineMs after it started, it is aborted the same way.
 * A request is stopped only BEFORE it is committed: once the route has its answer and starts to finish it (charge, store, reply), Stop answers "finished" and the
 * answer is delivered as it is. So "Stopped" is only ever said when nothing was applied, and a change is never half made.
 * Like the progress stream (progress.ts) this lives in the server's memory: a request is always stopped on the instance that runs it (one instance today; a Stop that
 * lands on another instance gets "unknown" and the person is told it could not be stopped).
 */
export type StopReason = 'person' | 'deadline'
type State = 'running' | 'stopped' | 'committed'
interface Run { controller: AbortController; state: State; reason?: StopReason; timer: ReturnType<typeof setTimeout>; started: number }

const runs = new Map<string, Run>()
const keyOf = (userId: string, requestId: string) => `${userId}:${requestId}`
/** a finished request is remembered this long, so a Stop that arrives just after it answered is told "finished" (not "unknown") */
const KEEP_MS = 2 * 60_000
const ended = new Map<string, number>()

export interface RunHandle {
  readonly signal: AbortSignal
  /** why it was stopped (once it was) */
  readonly stopped: StopReason | undefined
  /** the point of no return: true = finish and deliver the answer; false = it was stopped first (answer "stopped", apply nothing) */
  commit(): boolean
  end(): void
}

/** the deadline of every request (tests shorten it to see a request stopped by it) */
export const runConfig: { deadlineMs: number } = { deadlineMs: ASSIST_LIMITS.deadlineMs }

export function startRun(userId: string, requestId: string, deadlineMs: number = runConfig.deadlineMs): RunHandle {
  const key = keyOf(userId, requestId)
  const old = runs.get(key)
  if (old) { clearTimeout(old.timer); runs.delete(key) }
  const controller = new AbortController()
  const run: Run = { controller, state: 'running', started: Date.now(), timer: setTimeout(() => stop(run, 'deadline'), deadlineMs) }
  run.timer.unref?.()
  runs.set(key, run)
  return {
    signal: controller.signal,
    get stopped() { return run.state === 'stopped' ? run.reason : undefined },
    commit() { if (run.state === 'stopped') return false; run.state = 'committed'; clearTimeout(run.timer); return true },
    end() {
      clearTimeout(run.timer)
      if (runs.get(key) === run) { runs.delete(key); ended.set(key, Date.now()); prune() }
    },
  }
}

function stop(run: Run, reason: StopReason): boolean {
  if (run.state !== 'running') return false
  run.state = 'stopped'; run.reason = reason
  clearTimeout(run.timer)
  run.controller.abort(new StopError(reason))
  return true
}

/**
 * The person's Stop. `stopping`: it is being stopped (its own answer says "Stopped" once it has); `finished`: it had already finished (its answer is on the way, or
 * was sent); `unknown`: not running here (never sent, or on another server).
 */
export function stopRun(userId: string, requestId: string): 'stopping' | 'finished' | 'unknown' {
  const key = keyOf(userId, requestId)
  const run = runs.get(key)
  if (run) return stop(run, 'person') || run.state === 'stopped' ? 'stopping' : 'finished'
  return ended.has(key) ? 'finished' : 'unknown'
}

function prune() {
  const now = Date.now()
  for (const [k, at] of ended) if (now - at > KEEP_MS) ended.delete(k)
}

/** the reason a request's signal was aborted with: a model call that ends because of it rethrows the provider's own error, so the route reads the run's state instead */
export class StopError extends Error {
  constructor(readonly reason: StopReason) { super(reason === 'deadline' ? 'The request took too long' : 'Stopped by the person'); this.name = 'StopError' }
}

/** ends the request's run however it answered (the route's last step): when it started and whether it was stopped, for the request's log line */
export function endRun(userId: string, requestId: string): { started: number; stopped: StopReason | undefined } | null {
  const key = keyOf(userId, requestId)
  const run = runs.get(key)
  if (!run) return null
  clearTimeout(run.timer)
  runs.delete(key); ended.set(key, Date.now()); prune()
  return { started: run.started, stopped: run.state === 'stopped' ? run.reason : undefined }
}
