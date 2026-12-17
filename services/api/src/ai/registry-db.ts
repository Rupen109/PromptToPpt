import { eq } from 'drizzle-orm'
import { ModelRegistry, type AccessTier, type ModelDefinition, type RoutingConfig } from '@prompttoppt/ai'
import { db } from '../db/index.ts'
import { modelCatalog } from '../db/schema.ts'
import { env } from '../env.ts'
import { AUDIO_INPUT_USD } from './catalog-seed.ts'
import { activeOrder, loadSources, type SourceId } from './sources.ts'

const num = (v: string | null) => (v === null ? undefined : Number(v))

export type CatalogRow = typeof modelCatalog.$inferSelect

export function toDefinition(r: CatalogRow): ModelDefinition {
  const audio = r.kind === 'text' ? AUDIO_INPUT_USD[r.modelId.split('/').pop()!] : undefined
  return {
    id: r.id, displayName: r.displayName, vendor: r.vendor, description: r.description, accessTier: r.accessTier as AccessTier,
    ...(r.minThinkingBudget !== null ? { minThinkingBudget: r.minThinkingBudget } : {}),
    provider: r.provider, model: r.modelId, tier: r.kind === 'image' ? 'image' : r.routeFast !== null ? 'fast' : 'quality',
    capabilities: { text: r.kind === 'text', vision: true, structuredOutput: true, toolUse: false, imageGeneration: r.kind === 'image', contextWindow: r.contextWindow },
    pricing: {
      inputPerMTokUsd: Number(r.inputPerMTokUsd), outputPerMTokUsd: Number(r.outputPerMTokUsd),
      ...(r.cachedInputPerMTokUsd !== null ? { cachedInputPerMTokUsd: num(r.cachedInputPerMTokUsd)! } : {}),
      ...(r.perImageUsd !== null ? { perImageUsd: num(r.perImageUsd)! } : {}),
      ...(audio !== undefined ? { audioInputPerMTokUsd: audio } : {}),
      sourceUrl: r.pricingSourceUrl, verifiedOn: r.pricingVerifiedOn, ...(r.pricingNote ? { note: r.pricingNote } : {}),
    },
  }
}

/** Rows this deployment may serve: enabled, allowed in this environment, and on a provider we actually have credentials for. */
/**
 * The enabled models this deployment can serve. On a FREE Gemini key only the models Google's free tier allows are kept; that limit is about the Gemini key, so it never
 * applies to the BACKUP provider's rows (OpenRouter is paid per call): without them a free-key deployment would silently have no backup at all.
 */
export async function listCatalog(providers: Set<string>, backup?: string): Promise<CatalogRow[]> {
  const rows = await db.select().from(modelCatalog).where(eq(modelCatalog.enabled, true)).orderBy(modelCatalog.sortOrder)
  return servableRows(rows, { appEnv: env.APP_ENV, providers, tier: env.AI_KEY_TIER, backup })
}
/** the filter itself (pure, tested): this environment, a configured provider, and on a free key only free models, except the backup provider's rows */
export function servableRows<R extends Pick<CatalogRow, 'environments' | 'provider' | 'freeTier'>>(rows: R[], o: { appEnv: string; providers: Set<string>; tier: 'paid' | 'free'; backup?: string | undefined }): R[] {
  return rows.filter((r) => (r.environments as string[]).includes(o.appEnv) && o.providers.has(r.provider) && (o.tier === 'paid' || r.freeTier || (!!o.backup && r.provider === o.backup)))
}

/** A model's name without its provider: "google/gemini-3.6-flash" (OpenRouter) and "gemini-3.6-flash" (Gemini direct) are the same model. */
export const modelStem = (r: Pick<CatalogRow, 'modelId'>) => r.modelId.split('/').pop()!

/**
 * The registry from the MAIN provider's rows; rows on the `backup` provider become the backups of the main models they match (same model name and kind). A backup row
 * with no main twin is never used: the backup serves the SAME models through another door, never different ones.
 */
export function buildRegistry(rows: CatalogRow[], backup?: string, keyTier: 'paid' | 'free' = 'paid'): ModelRegistry {
  const main = backup ? rows.filter((r) => r.provider !== backup) : rows
  const byRoute = (key: 'routeFast' | 'routeQuality') =>
    main.filter((r) => r[key] !== null && r.kind === 'text').sort((a, b) => a[key]! - b[key]!).map((r) => r.id)
  const fast = byRoute('routeFast'), quality = byRoute('routeQuality')
  // A free-tier key: Google turns free traffic away first when a model is busy ("high demand", seen on QA 2026-11-24) and allows only ~20 calls a day on each Flash
  // model (~500 on Flash-Lite). So each route ends with the other route's models: a busy or used-up model never stops a deck while another free model can answer.
  const routing: RoutingConfig = keyTier === 'free'
    ? { chains: { fast: [...fast, ...quality.filter((id) => !fast.includes(id))], quality: [...quality, ...fast.filter((id) => !quality.includes(id))] } }
    : { chains: { fast, quality } }
  const backups = new Map<string, ModelDefinition>()
  if (backup) {
    const spare = rows.filter((r) => r.provider === backup)
    for (const m of main) {
      const twin = spare.find((b) => modelStem(b) === modelStem(m) && b.kind === m.kind)
      // the twin bills the person in the main model's credit class (same model); its own price is what the provider charges us
      if (twin) backups.set(m.id, { ...toDefinition(twin), accessTier: m.accessTier as AccessTier })
    }
  }
  return new ModelRegistry(main.map(toDefinition), routing, backups)
}

/** Gemini's own rows: the catalogue files them under "vertex" (AI Studio serves the same ids) or "gemini" */
const isGeminiRow = (r: Pick<CatalogRow, 'provider'>) => r.provider === 'vertex' || r.provider === 'gemini'

/**
 * The registry for the owner's source order (env.AI_PROVIDER=gemini). Each Gemini model has up to three DOORS, in the owner's order:
 *  - gemini_free: only the models Google's free tier allows; costs us nothing, so its price is recorded as 0
 *  - gemini_paid: every model at its catalogue price
 *  - openrouter: the model's twin row (same model name) at OpenRouter's price
 * The first door is the model's main entry (it keeps the catalogue id, so plans and picks still find it); the rest are its backups, tried only after every model's first door.
 * A model with no door on an active source is not offered at all (3.1 Pro while only the free keys are on).
 */
export function buildSourceRegistry(rows: CatalogRow[], order: SourceId[]): { registry: ModelRegistry; rows: CatalogRow[] } {
  const gemini = rows.filter(isGeminiRow)
  const spare = rows.filter((r) => r.provider === 'openrouter')
  const doors = new Map<string, ModelDefinition[]>()
  for (const r of gemini) {
    const list: ModelDefinition[] = []
    for (const source of order) {
      if (source === 'gemini_free' && r.kind === 'text' && r.freeTier) {
        const d = toDefinition(r)
        list.push({ ...d, provider: 'gemini_free', pricing: { ...d.pricing, inputPerMTokUsd: 0, outputPerMTokUsd: 0, cachedInputPerMTokUsd: 0, ...(d.pricing.audioInputPerMTokUsd !== undefined ? { audioInputPerMTokUsd: 0 } : {}), note: 'Free-tier key: Google does not charge for these calls.' } })
      } else if (source === 'gemini_paid') {
        list.push({ ...toDefinition(r), provider: 'gemini_paid' })
      } else if (source === 'openrouter') {
        const twin = spare.find((b) => modelStem(b) === modelStem(r) && b.kind === r.kind)
        // the twin bills the person in the main model's credit class (same model); its own price is what OpenRouter charges us
        if (twin) list.push({ ...toDefinition(twin), id: r.id, accessTier: r.accessTier as AccessTier })
      }
    }
    if (list.length) doors.set(r.id, list)
  }
  const served = gemini.filter((r) => doors.has(r.id))
  const byRoute = (key: 'routeFast' | 'routeQuality') => served.filter((r) => r[key] !== null && r.kind === 'text').sort((a, b) => a[key]! - b[key]!).map((r) => r.id)
  const fast = byRoute('routeFast'), quality = byRoute('routeQuality')
  // Google turns free traffic away first when a model is busy and allows only ~20 calls a day on each Flash model, so while the free keys come first each route also ends with the other route's models
  const freeFirst = order[0] === 'gemini_free'
  const routing: RoutingConfig = freeFirst
    ? { chains: { fast: [...fast, ...quality.filter((id) => !fast.includes(id))], quality: [...quality, ...fast.filter((id) => !quality.includes(id))] } }
    : { chains: { fast, quality } }
  const backups = new Map<string, ModelDefinition[]>(served.map((r) => [r.id, doors.get(r.id)!.slice(1)]))
  const main = served.map((r) => doors.get(r.id)![0]!)
  return { registry: new ModelRegistry(main, routing, backups), rows: served }
}

let cache: { at: number; registry: ModelRegistry; rows: CatalogRow[]; key: string } | null = null
const TTL_MS = 30_000

/**
 * Cached for 30 s so a catalogue edit (price/tier/enabled) goes live without a deploy, but we don't hit the DB per AI call (the owner's source order has its own 10 s cache and
 * rebuilds this at once when it changes). `rows` are the models people see and plans choose from: the MAIN provider's only (backup rows live inside the registry, never shown, never picked).
 */
export async function loadCatalog(providers: Set<string>, backup?: string) {
  if (env.AI_PROVIDER === 'gemini') {
    const order = activeOrder(await loadSources())
    const key = order.join('>')
    if (cache && cache.key === key && Date.now() - cache.at < TTL_MS) return cache
    const all = (await db.select().from(modelCatalog).where(eq(modelCatalog.enabled, true)).orderBy(modelCatalog.sortOrder)).filter((r) => (r.environments as string[]).includes(env.APP_ENV))
    const built = buildSourceRegistry(all, order)
    cache = { at: Date.now(), ...built, key }
    return cache
  }
  if (cache && Date.now() - cache.at < TTL_MS) return cache
  const all = await listCatalog(providers, backup)
  cache = { at: Date.now(), rows: backup ? all.filter((r) => r.provider !== backup) : all, registry: buildRegistry(all, backup, env.AI_KEY_TIER), key: '' }
  return cache
}
export const invalidateCatalog = () => {
  cache = null
}
