import { createHash } from 'node:crypto'
import { gateway } from '../ai/gateway.ts'
import { db } from '../db/index.ts'
import { uiTranslation } from '../db/schema.ts'
import { env } from '../env.ts'
import { TRANSLATE_RULES, addsAddress, translateOutput } from './rules.ts'

/**
 * Translating the website's sentences BEHIND the request: nobody's page ever waits for the model. A request puts its unknown sentences here and answers at once with what the table
 * has; the page asks again a moment later (apps/web lib/site-translate.ts). A sentence several visitors need at the same time is translated once.
 *
 * In memory on purpose: the work is small and repeatable. What a restart loses is simply asked for again by the next page that shows it.
 */
export const hashOf = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 24)

/** model calls side by side, for the whole server: the free keys (local and QA) have small per-minute limits */
const PARALLEL = env.AI_KEY_TIER === 'paid' ? 30 : 8
/** more waiting than this and new sentences are not taken (they are asked for again later) */
export const MAX_WAITING = 3000
/** after this many failures in a row nothing new is taken for a while: a service that is down or out of quota is not hammered (one odd sentence failing stops nobody else's) */
const FAILURES = 3
const REST_MS = 30_000

interface Job { key: string; lang: string; language: string; source: string }
const waiting: Job[] = []
/** waiting or being translated now */
const taken = new Set<string>()
let working = 0
let failures = 0
let restUntil = 0
let idle: (() => void)[] = []

/** Takes a sentence to be translated. True when it is on its way (now, or already asked for by someone else); false when it is not taken and there is no use in asking soon. */
export function queueTranslation(lang: string, language: string, source: string): boolean {
  const key = `${lang}:${hashOf(source)}`
  if (taken.has(key)) return true
  if (Date.now() < restUntil || waiting.length >= MAX_WAITING) return false
  taken.add(key)
  waiting.push({ key, lang, language, source })
  if (working < PARALLEL) void work()
  return true
}

async function work(): Promise<void> {
  working++
  try {
    for (let job = waiting.shift(); job; job = waiting.shift()) {
      const ok = await translateAndKeep(job)
      taken.delete(job.key)
      failures = ok ? 0 : failures + 1
      if (failures >= FAILURES) { restUntil = Date.now() + REST_MS; for (const j of waiting.splice(0)) taken.delete(j.key) }
    }
  } finally {
    working--
    if (!working) { idle.forEach((f) => f()); idle = [] }
  }
}

/** One sentence, one model call (see routes/i18n.ts for why), kept for everyone. False when the service or the table was not available: the ledger has the failure. */
async function translateAndKeep({ lang, language, source }: Job): Promise<boolean> {
  try {
    const out = await gateway.run({
      route: 'fast', requestType: 'free_translate', system: TRANSLATE_RULES,
      prompt: `<params>${JSON.stringify({ language })}</params>\n<strings>${JSON.stringify([source])}</strings>`,
      schema: translateOutput, ctx: {}, maxOutputTokens: 4000, thinkingBudget: 0,
    })
    const t = out.t.length === 1 ? out.t[0]!.trim() : ''
    // nothing, or an address the source does not have: kept as written (a wrong answer is never shown to everyone)
    await db.insert(uiTranslation).values({ lang, hash: hashOf(source), source, text: !t || addsAddress(source, t) ? source : t }).onConflictDoNothing()
    return true
  } catch {
    return false
  }
}

/** resolves when nothing is waiting or being translated (tests) */
export const translationsIdle = (): Promise<void> => (working ? new Promise((r) => idle.push(r)) : Promise.resolve())
/** tests: forget an earlier failure */
export const resetTranslationRest = (): void => { restUntil = 0; failures = 0 }
