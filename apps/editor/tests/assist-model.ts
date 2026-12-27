import type { ModelSide } from './assist-run'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { AI_STUDIO, AIGateway, GEMINI_MODELS, GeminiProvider, KeyRingProvider, ModelRegistry, ProviderLimiter, RecordedProvider, limitsFromMap, type AnswerStore, type RecordedAnswer } from '../../../packages/ai/src/index.ts'
import { FREE_KEY_ORDER } from '../../../services/api/src/env.ts'
import { assistantModelDeps } from '../../../services/api/src/assistant/model-deps.ts'

/** Real answers of the free Gemini keys, asked once (RECORD=1) and kept in recorded-answers/, or replayed without a key: see assist-recorded.test.ts. */
const here = dirname(fileURLToPath(import.meta.url))
const DIR = join(here, 'recorded-answers')
export const RECORD = process.env['RECORD'] === '1'
// the models of the live routes: Flash-Lite understands, Flash writes. No fallback from one to the other: a weaker model's answer must not stand for the one people get
const model = (id: string, tier: 'fast' | 'quality') => ({ ...GEMINI_MODELS.find((m) => m.tier === tier)!, model: id, tier })
const registry = new ModelRegistry([model('gemini-3.1-flash-lite', 'fast'), model('gemini-3.6-flash', 'quality'), model('gemini-3.8-flash', 'quality')], { chains: { fast: ['gemini-3.1-flash-lite'], quality: ['gemini-3.6-flash', 'gemini-3.8-flash'] } })

/** the free keys, by their names in services/api/.env; no other key is ever read here */
function freeKeys() {
  const file = parseEnv(readFileSync(join(here, '../../../services/api/.env'), 'utf8'))
  const keys = FREE_KEY_ORDER.flatMap((name) => (file[name] ? [{ name, provider: new GeminiProvider(file[name], AI_STUDIO) }] : []))
  if (!keys.length) throw new Error(`RECORD=1 needs one of ${FREE_KEY_ORDER.join(', ')} in services/api/.env`)
  return keys
}
const keys = RECORD ? freeKeys() : []
const live = keys.length ? new KeyRingProvider(keys) : undefined
const limiter = keys.length ? new ProviderLimiter({ limits: limitsFromMap({ 'gemini:gemini-3.1-flash-lite': { rpm: 10 * keys.length }, 'gemini:gemini-3.6-flash': { rpm: 5 * keys.length }, 'gemini:gemini-3.8-flash': { rpm: 5 * keys.length } }) }) : undefined

/** one file per scenario, answers in the order they were asked */
export function storeOf(id: string): AnswerStore & { used: Set<string>; save(): void } {
  const file = join(DIR, `${id}.json`), all: RecordedAnswer[] = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as RecordedAnswer[] : [], used = new Set<string>()
  return {
    used,
    get: (key) => { const a = all.find((x) => x.key === key); if (a) used.add(key); return a },
    put: (a) => { all.push(a); used.add(a.key) },
    // (answers to instructions that are no longer sent are dropped, so a file never grows with the past)
    save: () => { if (!used.size) return; mkdirSync(DIR, { recursive: true }); writeFileSync(file, `${JSON.stringify(all.filter((a) => used.has(a.key)), null, 1)}\n`) },
  }
}

/** the model's side for one conversation, and the calls that failed */
export function modelSide(store: AnswerStore) {
  const missing: string[] = []
  const gateway = new AIGateway({
    providers: { gemini: new RecordedProvider(store, live) }, registry, ...(limiter ? { limiter } : {}), retriesPerModel: RECORD ? 1 : 0, rateLimitPatienceMs: 60_000,
    recordUsage: async (u) => { if (u.status !== 'success') missing.push(`${u.model}: ${u.errorCode ?? ''} ${u.errorDetail ?? ''}`) },
  })
  const side: ModelSide = (say) => assistantModelDeps({ gateway, instruction: say, signal: new AbortController().signal, check: process.env['CHECK'] === '1' })
  return { side, missing }
}
