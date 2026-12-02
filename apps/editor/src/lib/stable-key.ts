/**
 * ONE ID PER ACTION, for requests the server makes idempotent by an id (a picture, a rewrite, a remix, a new deck). The same inputs keep the same id,
 * so pressing "Try again" after an answer was lost (a dropped connection, a timeout, a refresh) gets the first result back instead of running, and
 * charging, a second time. Different inputs, or an action that finished, get a new id. The server decides what a repeated id means: the stored
 * result, "still in progress", or (after a refunded failure) a new attempt.
 *
 * `persist` keeps the id in sessionStorage, for actions that can be interrupted by a refresh of this tab (creating a deck).
 */
export function stableKey(persist?: string) {
  const read = (): { sig: string; key: string } | null => {
    if (!persist) return null
    try { return JSON.parse(sessionStorage.getItem(persist) ?? 'null') } catch { return null }
  }
  const write = (v: { sig: string; key: string } | null) => {
    if (!persist) return
    try { if (v) sessionStorage.setItem(persist, JSON.stringify(v)); else sessionStorage.removeItem(persist) } catch { /* storage blocked: the id lives in memory only */ }
  }
  let cur = read()
  return {
    /** the id for these inputs (`sig`: anything that identifies them, e.g. the request body as JSON) */
    for(sig: string): string {
      if (!cur || cur.sig !== sig) { cur = { sig, key: crypto.randomUUID() }; write(cur) }
      return cur.key
    },
    /** the action finished (or the person moved on): the next one gets a new id */
    done(): void { cur = null; write(null) },
  }
}

/** a request that got no answer (no connection, timed out) or is still being worked on: the same id is asked again */
export const askAgain = (e: unknown): boolean => {
  const x = e as { status?: number; code?: string; category?: string } | null
  return !!x && (x.category === 'network' || x.code === 'IN_PROGRESS')
}

/** resends `run` (same id) while it gets no answer or is still in progress, with growing waits, for up to `forMs`; then throws the last error */
export async function untilAnswered<T>(run: () => Promise<T>, onWait?: () => void, forMs = 2 * 60_000): Promise<T> {
  const until = Date.now() + forMs
  for (let n = 0; ; n++) {
    try { return await run() } catch (e) {
      if (!askAgain(e) || Date.now() > until) throw e
      onWait?.()
      await new Promise((r) => setTimeout(r, Math.min(15_000, 2000 * 1.6 ** n)))
    }
  }
}
