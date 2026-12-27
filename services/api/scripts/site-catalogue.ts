/**
 * Step 2 of `pnpm i18n:sync`: the website's sentences (apps/web/i18n/sentences.json) in every language it offers, as the files the website ships (apps/web/public/i18n/<lang>.json).
 * A language the website is not released in yet (SITE_LANGUAGE_CODES) can be filled too: name it, and its file waits in apps/web/i18n/unreleased.
 *   pnpm --filter @prompttoppt/api site:catalogue [languages…]
 * Only what is missing is translated, and what was already translated is kept word for word, so a run after a small change is a few calls. It can be stopped, or run out of quota, and
 * run again. Sentences no page shows any more are dropped.
 *
 * It uses the FREE Gemini keys and nothing else (never the paid key, whatever the dashboard says): nothing here can cost money. The sentences are our own copy from the repository,
 * so they are sent together, which also shows the model the words around a short label. (Visitors' sentences never are: routes/i18n.ts.)
 */
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { AI_STUDIO, GeminiProvider, KeyRingProvider } from '@prompttoppt/ai'
import { SITE_LANGUAGE_CODES, deckLanguage } from '@prompttoppt/validation/languages'
import { eq } from 'drizzle-orm'
import { db } from '../src/db/index.ts'
import { uiTranslation } from '../src/db/schema.ts'
import { env } from '../src/env.ts'
import { TRANSLATE_RULES, keepsTheFacts, translateOutput } from '../src/i18n/rules.ts'

const WEB = new URL('../../../apps/web/', import.meta.url)
const LANGS: string[] = SITE_LANGUAGE_CODES.filter((l) => l !== 'en')
const MODELS = (process.env['SITE_CATALOGUE_MODELS'] ?? 'gemini-3.1-flash-lite,gemini-2.5-flash-lite,gemini-2.5-flash').split(',')
const BATCH = 40, PARALLEL = 5

if (!env.AI_SOURCE_KEYS.free.length) { console.error('No free Gemini key is set (services/api/.env).'); process.exit(1) }
const ring = new KeyRingProvider(env.AI_SOURCE_KEYS.free.map((k) => ({ name: k.name, provider: new GeminiProvider(k.key, AI_STUDIO) })), { onRest: (key, model, ms, why) => console.warn(`  key ${key}: ${why} for ${model} (${Math.round(ms / 60_000)} min)`) })
const sentences = JSON.parse(readFileSync(new URL('i18n/sentences.json', WEB), 'utf8')) as string[]
const file = (l: string) => new URL(LANGS.includes(l) ? `public/i18n/${l}.json` : `i18n/unreleased/${l}.json`, WEB)
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : LANGS
const out = new Map<string, Map<string, string>>()
const jobs: { lang: string; batch: string[]; tries: number }[] = []

for (const lang of wanted) {
  const have = new Map(existsSync(file(lang)) ? Object.entries(JSON.parse(readFileSync(file(lang), 'utf8')) as Record<string, string>) : [])
  // what this computer's own service already translated is used too
  const table = new Map((await db.select({ s: uiTranslation.source, t: uiTranslation.text }).from(uiTranslation).where(eq(uiTranslation.lang, lang))).map((r) => [r.s, r.t]))
  const words = new Map<string, string>()
  const missing: string[] = []
  for (const s of sentences) { const t = have.get(s) ?? table.get(s); if (t && keepsTheFacts(s, t)) words.set(s, t); else missing.push(s) }
  out.set(lang, words)
  for (let i = 0; i < missing.length; i += BATCH) jobs.push({ lang, batch: missing.slice(i, i + BATCH), tries: 0 })
  console.log(`${lang}: ${words.size} ready, ${missing.length} to translate`)
}
const save = (lang: string) => { const w = out.get(lang)!; writeFileSync(file(lang), JSON.stringify(Object.fromEntries(sentences.flatMap((s) => (w.has(s) ? [[s, w.get(s)!]] : []))), null, 0) + '\n') }

let stop = false, refused = 0
async function run({ lang, batch, tries }: (typeof jobs)[number]): Promise<void> {
  for (const model of MODELS) {
    try {
      const r = await ring.generateText({
        model, system: TRANSLATE_RULES, json: true, thinkingBudget: 0, maxOutputTokens: 16_000, signal: AbortSignal.timeout(60_000),
        prompt: `<params>${JSON.stringify({ language: deckLanguage(lang)!.name })}</params>\n<strings>${JSON.stringify(batch)}</strings>`,
      })
      const parsed = translateOutput.safeParse(JSON.parse(r.text))
      if (!parsed.success || parsed.data.t.length !== batch.length) throw new Error('not one translation per sentence')
      const again: string[] = []
      batch.forEach((s, i) => { const t = parsed.data.t[i]!.trim(); if (keepsTheFacts(s, t)) out.get(lang)!.set(s, t); else again.push(s) })
      save(lang)
      if (again.length && tries < 2) jobs.push({ lang, batch: again, tries: tries + 1 })
      else refused += again.length
      return
    } catch (e) {
      const status = (e as { status?: number }).status
      if (status === 429 || status === 404 || status === 503) continue // this model has nothing left on any key (or is busy): the next one
      if (tries < 2) { const half = Math.ceil(batch.length / 2); jobs.push({ lang, batch: batch.slice(0, half), tries: tries + 1 }); if (batch.length > 1) jobs.push({ lang, batch: batch.slice(half), tries: tries + 1 }) }
      else { refused += batch.length; console.warn(`  ${lang}: ${(e as Error).message.slice(0, 120)}`) }
      return
    }
  }
  jobs.push({ lang, batch, tries }); stop = true // every model refused
}
await Promise.all(Array.from({ length: PARALLEL }, async () => { for (let j = jobs.shift(); j && !stop; j = jobs.shift()) await run(j) }))

for (const lang of wanted) save(lang)
const versions = Object.fromEntries(LANGS.filter((l) => existsSync(file(l))).map((l) => [l, createHash('sha256').update(readFileSync(file(l))).digest('hex').slice(0, 10)]))
writeFileSync(new URL('lib/site-catalogue.generated.json', WEB), JSON.stringify(versions, null, 2) + '\n')
for (const lang of wanted) console.log(`${lang}: ${out.get(lang)!.size} of ${sentences.length}`)
if (refused) console.log(`${refused} answers did not keep to the rules and were left out (the service translates those sentences when a page shows them).`)
if (stop) console.log('The free keys have no quota left for now: run this again later, it goes on from here.')
process.exit(0)
