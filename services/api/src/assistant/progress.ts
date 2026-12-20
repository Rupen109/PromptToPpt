/**
 * What an AI assistant request is doing right now, for the person waiting: "Reading your request", "Rewriting 12 slides (1 of 2 groups done)", "Saving".
 * The request itself is unchanged (one POST that answers when done); its stages are kept here per person + request id, and a short Server-Sent Events
 * stream (routes/presentations.ts) passes them to the editor while it waits. Nothing here is needed for the answer: if the stream is not open (or lands on
 * another API instance), the chat simply shows "Working on it…" as before.
 */
export interface Stage { text: string; done?: number; total?: number; at: number }
type Listener = (s: Stage | null) => void
interface Channel { stages: Stage[]; listeners: Set<Listener>; ended: boolean; timer: ReturnType<typeof setTimeout> }

const channels = new Map<string, Channel>()
/** a channel lives this long after its last stage (the stream may open a moment after the request starts, or never) */
const KEEP_MS = 2 * 60_000
const MAX_CHANNELS = 5000
const keyOf = (userId: string, requestId: string) => `${userId}:${requestId}`

function channel(key: string): Channel {
  let ch = channels.get(key)
  if (!ch) {
    if (channels.size >= MAX_CHANNELS) { const oldest = channels.keys().next().value; if (oldest) drop(oldest) }
    ch = { stages: [], listeners: new Set(), ended: false, timer: setTimeout(() => drop(key), KEEP_MS) }
    ch.timer.unref?.()
    channels.set(key, ch)
  }
  return ch
}
function drop(key: string) { const ch = channels.get(key); if (!ch) return; clearTimeout(ch.timer); for (const l of ch.listeners) l(null); channels.delete(key) }

/** the reporter one request uses: `stage` says what it is doing now, `end` that it is finished */
export function progressFor(userId: string, requestId: string) {
  const key = keyOf(userId, requestId)
  return {
    stage(text: string, done?: number, total?: number) {
      const ch = channel(key)
      const s: Stage = { text, ...(done !== undefined ? { done } : {}), ...(total !== undefined ? { total } : {}), at: Date.now() }
      ch.stages.push(s); if (ch.stages.length > 50) ch.stages.shift()
      clearTimeout(ch.timer); ch.timer = setTimeout(() => drop(key), KEEP_MS); ch.timer.unref?.()
      for (const l of ch.listeners) l(s)
    },
    end() { const ch = channels.get(key); if (!ch) return; ch.ended = true; for (const l of ch.listeners) l(null) },
  }
}

/** the stages a request went through so far (empty when it reported none, or on another instance) */
export const stagesOf = (userId: string, requestId: string): Stage[] => [...(channels.get(keyOf(userId, requestId))?.stages ?? [])]

/**
 * The first word of every stage text, in the past: a stage is said while it runs ("Rewriting 3 slides") and kept on the finished answer as what was done ("Rewrote 3
 * slides"). Every stage text starts with one of these (progress.test.ts checks the texts the code reports); one that does not is kept as it is.
 */
const PAST: Record<string, string> = { Reading: 'Read', Rewriting: 'Rewrote', Writing: 'Wrote', Choosing: 'Chose', Finding: 'Found', Listing: 'Listed', Adding: 'Added', Building: 'Built', Working: 'Worked', Checking: 'Checked', Planning: 'Planned', Making: 'Made', Changing: 'Changed', Saving: 'Saved', Retrying: 'Retried', Searching: 'Searched', Looking: 'Looked' }
export const pastOf = (text: string): string => { const [w, ...rest] = text.split(' '); const p = PAST[w ?? '']; return p ? [p, ...rest].join(' ') : text }
export const KNOWN_STAGE_WORDS = Object.keys(PAST)

/**
 * What the request did, in order, each once, in the past ("Read your request", "Rewrote 3 slides"): kept on the finished answer (no times: the owner, 2026-12-03).
 * "Working on: <the task>" is said while a task starts; when the task then reports its own, more exact step ("Rewrote 1 slide") only that one is kept.
 */
export const keptSteps = (stages: Stage[]): string[] => {
  const steps = [...new Set(stages.map((s) => pastOf(s.text)))]
  return steps.filter((t, i) => !(t.startsWith('Worked on') && i + 1 < steps.length && !steps[i + 1]!.startsWith('Worked on'))).slice(0, 12)
}

/**
 * The timing of one request, for its log line: the total and how long each stage took (the "before" and "after" of every speed change, docs/EDIT_WITH_AI_AUDIT.md
 * pass D). A stage is named by its FIRST WORD only ("Reading", "Working", "Rewriting"): stage texts can carry the person's own words, which are never logged.
 */
export function timing(stages: Stage[], startedAt: number, endedAt: number): { totalMs: number; stages: { stage: string; ms: number }[] } {
  const firsts = stages.filter((s, i) => i === 0 || stages[i - 1]!.text !== s.text) // (a stage repeated with new counts is one stage)
  return { totalMs: endedAt - startedAt, stages: firsts.map((s, i) => ({ stage: s.text.split(' ')[0]!.replace(/[^A-Za-z]/g, '').slice(0, 20), ms: (firsts[i + 1]?.at ?? endedAt) - s.at })) }
}

/** follow one request's stages: the ones so far, then each new one; `null` when it is finished. Returns the way to stop following. */
export function followProgress(userId: string, requestId: string, onStage: Listener): () => void {
  const ch = channel(keyOf(userId, requestId))
  for (const s of ch.stages) onStage(s)
  if (ch.ended) { onStage(null); return () => {} }
  ch.listeners.add(onStage)
  return () => ch.listeners.delete(onStage)
}

export type ProgressReporter = ReturnType<typeof progressFor>
