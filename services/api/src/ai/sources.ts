import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../db/index.ts'
import { aiSource } from '../db/schema.ts'
import { env } from '../env.ts'

/**
 * The doors Gemini can be reached through, and the order the owner wants them tried in (owner dashboard → AI sources). The first enabled one answers; when it refuses
 * (daily quota, credit, outage) or is too busy, the same call goes to the next. Only the CHOICE is stored (table ai_source); the keys live in the server's secrets
 * (env.ts aiSourceKeysFor) and never leave it.
 */
export const SOURCE_IDS = ['gemini_free', 'gemini_paid', 'openrouter'] as const
export type SourceId = (typeof SOURCE_IDS)[number]
export const isSourceId = (v: string): v is SourceId => (SOURCE_IDS as readonly string[]).includes(v)

/** the words the dashboard shows (no secret here) */
export const SOURCE_INFO: Record<SourceId, { label: string; detail: string }> = {
  gemini_free: { label: 'Gemini free keys', detail: 'Google AI Studio keys with no billing: no cost, small daily limits, only some models. Google may use what is sent through them to improve its products.' },
  gemini_paid: { label: 'Gemini paid key (Google AI Studio)', detail: 'The prepaid AI Studio key: every model, high limits, paid per call. Google does not train on paid-tier data.' },
  openrouter: { label: 'OpenRouter', detail: 'The same Gemini models through OpenRouter, paid from its own credit. The usual backup when Google refuses.' },
}

/** which sources this server HAS keys for (booleans and a count, never a key) */
export function configuredSources(): Record<SourceId, boolean> {
  return { gemini_free: env.AI_SOURCE_KEYS.free.length > 0, gemini_paid: !!env.AI_SOURCE_KEYS.paid, openrouter: !!env.AI_SOURCE_KEYS.openrouter }
}
export const freeKeyCount = () => env.AI_SOURCE_KEYS.free.length

/** the starting choice, before the owner has set anything: testing starts on the free keys, the live site on the paid key with OpenRouter behind it */
export function defaultSources(): { id: SourceId; enabled: boolean }[] {
  return env.IS_QA
    ? [{ id: 'gemini_free', enabled: true }, { id: 'gemini_paid', enabled: false }, { id: 'openrouter', enabled: env.AI_BACKUP_PROVIDER === 'openrouter' }]
    : [{ id: 'gemini_paid', enabled: true }, { id: 'openrouter', enabled: env.AI_BACKUP_PROVIDER === 'openrouter' }, { id: 'gemini_free', enabled: false }]
}

export interface SourceState { id: SourceId; position: number; enabled: boolean; configured: boolean; updatedBy: string | null; updatedAt: string | null }

type Row = { id: string; position: number; enabled: boolean; updatedBy: string | null; updatedAt: Date }
/** the rows made whole and in order: a missing source takes its default place after the others (pure, tested) */
export function mergeSources(rows: Row[], configured: Record<SourceId, boolean>, defaults = defaultSources()): SourceState[] {
  const byId = new Map(rows.filter((r) => isSourceId(r.id)).map((r) => [r.id as SourceId, r]))
  const out: SourceState[] = []
  for (const id of SOURCE_IDS) {
    const r = byId.get(id)
    const d = defaults.findIndex((x) => x.id === id)
    out.push({ id, position: r ? r.position : 100 + d, enabled: r ? r.enabled : defaults[d]!.enabled, configured: configured[id], updatedBy: r?.updatedBy ?? null, updatedAt: r?.updatedAt.toISOString() ?? null })
  }
  return out.sort((a, b) => a.position - b.position || SOURCE_IDS.indexOf(a.id) - SOURCE_IDS.indexOf(b.id)).map((s, i) => ({ ...s, position: i }))
}
/** the sources that answer, in order: switched on AND with a key on this server */
export const activeOrder = (states: SourceState[]): SourceId[] => states.filter((s) => s.enabled && s.configured).map((s) => s.id)

let cache: { at: number; states: SourceState[] } | null = null
const TTL_MS = 10_000
/** read through a short cache (a change reaches every call within seconds, even with several servers) */
export async function loadSources(): Promise<SourceState[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.states
  const rows = await db.select().from(aiSource)
  const states = mergeSources(rows, configuredSources())
  cache = { at: Date.now(), states }
  return states
}
export const invalidateSources = () => { cache = null }

export const sourcesBody = z.object({
  /** every source once, first = tried first */
  order: z.array(z.enum(SOURCE_IDS)).length(SOURCE_IDS.length).refine((o) => new Set(o).size === o.length, 'List every source exactly once'),
  enabled: z.object({ gemini_free: z.boolean(), gemini_paid: z.boolean(), openrouter: z.boolean() }).strict(),
  /** the owner has read that Google may use what goes through free keys: needed to switch them ON on the live site */
  acknowledgeFreeTier: z.boolean().optional(),
}).strict()
export type SourcesBody = z.infer<typeof sourcesBody>

export type SaveRefusal = { code: 'NOT_CONFIGURED' | 'NEEDS_ONE' | 'NEEDS_ACKNOWLEDGEMENT'; message: string }
/** is this choice allowed? (pure, tested): a source without a key cannot be switched on, one must stay on, and free keys on the live site need the owner's confirmation */
export function refuse(body: SourcesBody, before: SourceState[], configured: Record<SourceId, boolean>, prod: boolean): SaveRefusal | null {
  const was = new Map(before.map((s) => [s.id, s.enabled]))
  for (const id of SOURCE_IDS) {
    if (body.enabled[id] && !configured[id] && !was.get(id)) return { code: 'NOT_CONFIGURED', message: `${SOURCE_INFO[id].label} has no key on this server, so it cannot be switched on. Add its key to the server's secrets first.` }
  }
  if (!SOURCE_IDS.some((id) => body.enabled[id] && configured[id])) return { code: 'NEEDS_ONE', message: 'At least one source with a key must stay on, or every AI request would fail.' }
  if (prod && body.enabled.gemini_free && !was.get('gemini_free') && !body.acknowledgeFreeTier) {
    return { code: 'NEEDS_ACKNOWLEDGEMENT', message: 'Free keys on the live site: Google may use what customers send through them to improve its products. Confirm to switch them on.' }
  }
  return null
}

/** writes the choice (all rows at once) and drops the cache, so the next AI call already follows it */
export async function saveSources(body: SourcesBody, actorId: string): Promise<void> {
  const now = new Date()
  await db.transaction(async (tx) => {
    for (const [position, id] of body.order.entries()) {
      const values = { position, enabled: body.enabled[id], updatedBy: actorId, updatedAt: now }
      await tx.insert(aiSource).values({ id, ...values }).onConflictDoUpdate({ target: aiSource.id, set: values })
    }
  })
  invalidateSources()
}

/** the row of one source (tests) */
export const sourceRow = async (id: SourceId) => (await db.select().from(aiSource).where(eq(aiSource.id, id)))[0]
