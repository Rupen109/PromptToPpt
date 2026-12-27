import type { AIGateway, RunInput } from '@prompttoppt/ai'
import type { AssistantDeps } from './pipeline.ts'
import { readBudget, readingSchema, type Reading } from './reading.ts'
import { checkAnswerSchema } from './check.ts'
import { elementOpsAnswer, elementOpsSalvage, intentSalvage, intentSchema } from './understand.ts'

/**
 * How long one assistant model call may take before the gateway moves on to the next model in its chain. A person is waiting in the chat, so the
 * general 60 s is too long: one stuck call once held a chat for a minute. Set from the ledger (60 days, successful calls): understanding p99.9 = 27 s,
 * writing p99.9 = 24 s; so these only ever stop calls that are already outliers, and the answer comes from the next model instead.
 * The reading step (assistant/reading.ts) is optional: one model gets 8 s and the whole step at most 12 s, then the message is understood without it.
 */
export const ASSIST_TIMEOUT_MS = { /** the check step (check.ts): past this the answer is delivered unchecked */ check: 10_000, read: 8_000, readTotal: 12_000, understand: 25_000, write: 30_000, /** the read step's memory notes are still collected when it answers late (never delaying the plan) */ readLate: 25_000, readGrace: 3_000 } as const

/** a promise's value if it settles within `ms`, else null (never throws) */
export const within = <T>(p: Promise<T> | null, ms: number): Promise<T | null> => (p ? Promise.race([p.catch(() => null), new Promise<null>((res) => setTimeout(() => res(null), ms))]) : Promise.resolve(null))

export interface ModelDepsOptions {
  gateway: Pick<AIGateway, 'run'>
  /** the person's message (a long one gets the room and the time its restatement needs) */
  instruction: string
  /** the model the person picked, for the quality writing calls */
  writeModel?: string | undefined
  /** who and what the usage ledger files the calls under */
  ctx?: NonNullable<RunInput<unknown>['ctx']>
  signal: AbortSignal
  /** the reading as it was asked for: it may answer after its cap, and its memory notes are then still collected */
  onReadStarted?: ((reading: Promise<Reading>) => void) | undefined
  /** a writing call is about to be made with this prompt */
  onWrite?: ((prompt: string) => void) | undefined
  /** the check step runs (flag assistant_check; check.ts) */
  check?: boolean | undefined
}

/**
 * Edit with AI's model calls: which route, answer shape, room and time each step has. The ONE place they are set, used by the chat route and by the recorded-prompt
 * check, so what is checked is what people get.
 */
export function assistantModelDeps(o: ModelDepsOptions): Required<Pick<AssistantDeps, 'read' | 'understand' | 'understandOps' | 'write'>> & Pick<AssistantDeps, 'verify'> {
  const { gateway, ctx = {}, signal } = o
  const understanding = { route: 'fast', requestType: 'assist_understand', ctx, thinkingBudget: 0, timeoutMs: ASSIST_TIMEOUT_MS.understand, signal } as const
  return {
    // the reading only helps the PLAN: past its cap the message is understood on its own. The same call keeps going a little longer for its MEMORY notes, collected once
    // the answer is ready (docs/ASSISTANT_MEMORY.md): on a slow key a third of the readings came after the cap, and "this deck is for CFOs" was then never remembered
    read: (p) => {
      const budget = readBudget(o.instruction.length)
      const asked = gateway.run({ route: 'fast', requestType: 'assist_read', ...p, schema: readingSchema, ctx, maxOutputTokens: budget.tokens, thinkingBudget: 0, timeoutMs: ASSIST_TIMEOUT_MS.read + budget.extraMs, signal: AbortSignal.any([AbortSignal.timeout(ASSIST_TIMEOUT_MS.readLate + budget.extraMs), signal]) })
      asked.catch(() => {})
      o.onReadStarted?.(asked)
      return within(asked, ASSIST_TIMEOUT_MS.readTotal + budget.extraMs).then((r) => { if (!r) throw new Error('reading past its cap'); return r })
    },
    // (a long message, read into many parts, needs a longer answer)
    understand: (p, u) => gateway.run({ ...understanding, ...p, schema: intentSchema, salvage: intentSalvage, maxOutputTokens: Math.min(6000, 900 + 250 * (u?.parts ?? 0)) }),
    understandOps: (p) => gateway.run({ ...understanding, ...p, schema: elementOpsAnswer, salvage: elementOpsSalvage, maxOutputTokens: 1200 }),
    // the check step: the cheapest model, no thinking, a short answer; a failed or slow check is no check (the answer is delivered as it was)
    ...(o.check ? { verify: (p: { system: string; prompt: string }) => within(gateway.run({ route: 'fast', requestType: 'assist_check', ...p, schema: checkAnswerSchema, ctx, maxOutputTokens: 700, thinkingBudget: 0, timeoutMs: ASSIST_TIMEOUT_MS.check, signal }), ASSIST_TIMEOUT_MS.check + 2_000) } : {}),
    write: (p, schema, route) => { o.onWrite?.(p.prompt); return gateway.run({ route, ...(route === 'quality' && o.writeModel ? { model: o.writeModel } : {}), requestType: 'assist_write', ...p, schema, ctx, maxOutputTokens: 8000, timeoutMs: ASSIST_TIMEOUT_MS.write, signal }) },
  }
}
