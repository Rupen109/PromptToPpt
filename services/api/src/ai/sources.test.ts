import { and, eq, inArray } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../app.ts'
import { db } from '../db/index.ts'
import { aiSource, auditLog, user } from '../db/schema.ts'
import { aiSourceKeysFor, env } from '../env.ts'
import { api, json, signUp } from '../test-utils.ts'
import { CATALOG_SEED } from './catalog-seed.ts'
import { buildSourceRegistry, invalidateCatalog, type CatalogRow } from './registry-db.ts'
import { SOURCE_IDS, activeOrder, defaultSources, invalidateSources, mergeSources, refuse, sourcesBody, type SourceId, type SourceState } from './sources.ts'

const all = { gemini_free: true, gemini_paid: true, openrouter: true }
const state = (over: Partial<Record<SourceId, boolean>> = {}, order: SourceId[] = ['gemini_free', 'gemini_paid', 'openrouter']): SourceState[] =>
  order.map((id, position) => ({ id, position, enabled: over[id] ?? true, configured: true, updatedBy: null, updatedAt: null }))
const body = (order: SourceId[], enabled: Partial<Record<SourceId, boolean>> = {}, ack?: boolean) => sourcesBody.parse({ order, enabled: { gemini_free: false, gemini_paid: true, openrouter: false, ...enabled }, ...(ack === undefined ? {} : { acknowledgeFreeTier: ack }) })

describe('which keys the server has (names and booleans only, from env.ts)', () => {
  it('free keys in the owner\'s order, the paid key, OpenRouter: side by side, whatever IS_QA says', () => {
    const k = aiSourceKeysFor({ IS_QA: true, GEMINI_API_KEY_LOCAL: 'l', GEMINI_API_KEY_QA: 'q', GEMINI_API_KEY_PAID: 'p', GEMINI_API_KEY: 'g', OPENROUTER_API_KEY: 'o' })
    expect(k.free.map((x) => x.name)).toEqual(['LOCAL', 'QA'])
    expect(k.paid).toBe('p')
    expect(k.openrouter).toBe('o')
  })
  it('live site (IS_QA false): the plain GEMINI_API_KEY is the paid key; free keys added later are still found', () => {
    const k = aiSourceKeysFor({ IS_QA: false, GEMINI_API_KEY: 'plain', GEMINI_API_KEY_QA: 'q' })
    expect(k.paid).toBe('plain')
    expect(k.free.map((x) => x.name)).toEqual(['QA'])
  })
  it('testing (IS_QA true): the plain key is the free one, never taken for the paid key (local tests must not spend credit)', () => {
    const k = aiSourceKeysFor({ IS_QA: true, GEMINI_API_KEY: 'plain' })
    expect(k.free.map((x) => x.name)).toEqual(['GEMINI_API_KEY'])
    expect(k.paid).toBeUndefined()
    expect(aiSourceKeysFor({ IS_QA: true }).openrouter).toBeUndefined()
  })
})

describe('the order and the switches', () => {
  it('starts as the environment implies: testing on the free keys, the live site on the paid key', () => {
    const d = defaultSources()
    expect(d.map((x) => x.id).sort()).toEqual([...SOURCE_IDS].sort())
  })
  it('missing rows take their default place after the stored ones; positions are renumbered 0..n', () => {
    const rows = [{ id: 'openrouter', position: 0, enabled: true, updatedBy: 'u', updatedAt: new Date('2026-12-01') }, { id: 'unknown', position: 1, enabled: true, updatedBy: null, updatedAt: new Date() }]
    const out = mergeSources(rows, all, [{ id: 'gemini_paid', enabled: true }, { id: 'openrouter', enabled: false }, { id: 'gemini_free', enabled: false }])
    expect(out.map((s) => s.id)).toEqual(['openrouter', 'gemini_paid', 'gemini_free'])
    expect(out.map((s) => s.position)).toEqual([0, 1, 2])
    expect(out[0]).toMatchObject({ enabled: true, updatedBy: 'u' })
    expect(out[1]).toMatchObject({ enabled: true, updatedBy: null })
  })
  it('only a source that is on AND has a key answers', () => {
    const s = state({ gemini_paid: false }).map((x) => (x.id === 'openrouter' ? { ...x, configured: false } : x))
    expect(activeOrder(s)).toEqual(['gemini_free'])
  })
})

describe('what a save may do', () => {
  const states = state({ gemini_free: false, openrouter: false }, ['gemini_paid', 'openrouter', 'gemini_free'])
  it('the body must list every source once, with its switch, and nothing else', () => {
    expect(() => body(['gemini_free', 'gemini_free', 'openrouter'])).toThrow()
    expect(() => body(['gemini_free', 'gemini_paid'])).toThrow()
    expect(sourcesBody.safeParse({ order: ['gemini_free', 'gemini_paid', 'openrouter'], enabled: all, apiKey: 'x' }).success).toBe(false) // no key can ride along
    expect(sourcesBody.safeParse({ order: ['gemini_free', 'gemini_paid', 'evil'], enabled: all }).success).toBe(false)
  })
  it('a source without a key on this server cannot be switched on', () => {
    expect(refuse(body(['gemini_paid', 'openrouter', 'gemini_free'], { openrouter: true }), states, { ...all, openrouter: false }, false)?.code).toBe('NOT_CONFIGURED')
  })
  it('one source with a key must stay on', () => {
    expect(refuse(body(['gemini_paid', 'openrouter', 'gemini_free'], { gemini_paid: false }), states, all, false)?.code).toBe('NEEDS_ONE')
    expect(refuse(body(['gemini_paid', 'openrouter', 'gemini_free'], { gemini_paid: false, openrouter: true }), states, { ...all, openrouter: false }, false)?.code).toBe('NOT_CONFIGURED')
  })
  it('free keys on the live site need the owner\'s confirmation; elsewhere they do not', () => {
    const b = body(['gemini_paid', 'openrouter', 'gemini_free'], { gemini_free: true })
    expect(refuse(b, states, all, true)?.code).toBe('NEEDS_ACKNOWLEDGEMENT')
    expect(refuse(body(['gemini_paid', 'openrouter', 'gemini_free'], { gemini_free: true }, true), states, all, true)).toBeNull()
    expect(refuse(b, states, all, false)).toBeNull()
    // already on: reordering does not ask again
    expect(refuse(body(['gemini_free', 'gemini_paid', 'openrouter'], { gemini_free: true }), state({ openrouter: false }), all, true)).toBeNull()
  })
})

describe('the models each order serves', () => {
  const now = new Date()
  const rows = CATALOG_SEED.filter((r) => (r.environments as string[]).includes('development') || (r.environments as string[]).includes('production')).map((r) => ({ ...r, updatedAt: now, cachedInputPerMTokUsd: r.cachedInputPerMTokUsd ?? null, perImageUsd: r.perImageUsd ?? null, pricingNote: r.pricingNote ?? null, minThinkingBudget: r.minThinkingBudget ?? null, routeFast: r.routeFast ?? null, routeQuality: r.routeQuality ?? null, freeTier: r.freeTier ?? false, enabled: r.enabled ?? true, description: r.description ?? '', kind: r.kind ?? 'text' })) as unknown as CatalogRow[]
  const qualityIds = (order: SourceId[]) => buildSourceRegistry(rows, order).registry.chain('quality').map((m) => `${m.provider}:${m.model}`)

  it('free first: the free models answer first, the paid key then the backup follow, same models', () => {
    const chain = qualityIds(['gemini_free', 'gemini_paid', 'openrouter'])
    expect(chain[0]).toMatch(/^gemini_free:/)
    expect(chain.findIndex((x) => x.startsWith('gemini_paid:'))).toBeGreaterThan(chain.findLastIndex((x) => x.startsWith('gemini_free:')))
    expect(chain.findIndex((x) => x.startsWith('openrouter:'))).toBeGreaterThan(chain.findLastIndex((x) => x.startsWith('gemini_paid:')))
  })
  it('paid first: only the paid key and the backup, never a free key', () => {
    const chain = qualityIds(['gemini_paid', 'openrouter'])
    expect(chain.some((x) => x.startsWith('gemini_free:'))).toBe(false)
    expect(chain[0]).toMatch(/^gemini_paid:/)
  })
  it('OpenRouter first is possible too, and a model keeps its catalogue id whichever door is first', () => {
    const { registry } = buildSourceRegistry(rows, ['openrouter', 'gemini_paid'])
    const m = registry.chain('quality')[0]!
    expect(m.provider).toBe('openrouter')
    expect(registry.get(m.id!)?.id).toBe(m.id)
    expect(m.id).toMatch(/^vertex:/)
  })
  it('models the free tier does not serve (Pro, pictures) are not offered while only free keys are on, and are back with the paid key', () => {
    const free = buildSourceRegistry(rows, ['gemini_free'])
    expect(free.rows.every((r) => r.freeTier && r.kind === 'text')).toBe(true)
    const paid = buildSourceRegistry(rows, ['gemini_free', 'gemini_paid'])
    expect(paid.rows.some((r) => r.id.includes('pro-preview'))).toBe(true)
    expect(paid.rows.some((r) => r.kind === 'image')).toBe(true)
  })
  it('the free door costs nothing; the paid door has the catalogue price', () => {
    const { registry } = buildSourceRegistry(rows, ['gemini_free', 'gemini_paid'])
    const chain = registry.chain('quality')
    const free = chain.find((m) => m.provider === 'gemini_free')!, paid = chain.find((m) => m.provider === 'gemini_paid')!
    expect(free.pricing.inputPerMTokUsd).toBe(0)
    expect(paid.pricing.inputPerMTokUsd).toBeGreaterThan(0)
  })
  it('nothing is on: nothing is served', () => {
    expect(buildSourceRegistry(rows, []).rows).toEqual([])
  })
})

// ─── the owner's page, through the real API (this suite starts as AI_PROVIDER=mock, so the server is made to look like a gemini one for these calls) ──────────────────
describe('owner dashboard: AI sources', () => {
  const saved = { provider: env.AI_PROVIDER, keys: env.AI_SOURCE_KEYS, app: env.APP_ENV }
  const made: string[] = []
  const mutable = env as unknown as Record<string, unknown>
  const asGemini = (keys: Partial<typeof env.AI_SOURCE_KEYS> = {}) => { mutable['AI_PROVIDER'] = 'gemini'; mutable['AI_SOURCE_KEYS'] = { free: [{ name: 'QA', key: 'SECRET-FREE-KEY-1' }, { name: 'QA2', key: 'SECRET-FREE-KEY-2' }], paid: 'SECRET-PAID-KEY', openrouter: 'SECRET-OPENROUTER-KEY', ...keys }; invalidateSources(); invalidateCatalog() }
  let admin: Awaited<ReturnType<typeof signUp>>
  beforeAll(async () => {
    admin = await signUp('src')
    made.push(admin.id)
    await db.update(user).set({ role: 'admin' }).where(eq(user.id, admin.id))
  })
  afterAll(async () => {
    mutable['AI_PROVIDER'] = saved.provider; mutable['AI_SOURCE_KEYS'] = saved.keys; mutable['APP_ENV'] = saved.app
    await db.delete(aiSource).where(inArray(aiSource.id, [...SOURCE_IDS]))
    invalidateSources(); invalidateCatalog()
  })
  beforeEach(async () => { await db.delete(aiSource).where(inArray(aiSource.id, [...SOURCE_IDS])); invalidateSources(); invalidateCatalog() })
  const put = (b: unknown) => api(admin.cookie, 'PUT', '/admin/ai-sources', b)
  const order = (o: SourceId[], enabled: Partial<Record<SourceId, boolean>> = {}, extra: object = {}) => ({ order: o, enabled: { gemini_free: false, gemini_paid: true, openrouter: false, ...enabled }, ...extra })

  it('401 anonymous, 403 for a normal user, on reading and on changing', async () => {
    const u = await signUp('src')
    for (const [m, b] of [['GET', undefined], ['PUT', order(['gemini_paid', 'openrouter', 'gemini_free'])]] as const) {
      expect((await app.request('/api/v1/admin/ai-sources', { method: m })).status).toBe(401)
      expect((await api(u.cookie, m, '/admin/ai-sources', b)).status).toBe(403)
    }
  })

  it('shows what exists and how each source did, and not one key, key name or fragment', async () => {
    asGemini()
    const res = await api(admin.cookie, 'GET', '/admin/ai-sources')
    const raw = await res.text()
    const d = JSON.parse(raw).data
    expect(d.switchable).toBe(true)
    expect(d.sources.map((s: { id: string }) => s.id).sort()).toEqual([...SOURCE_IDS].sort())
    expect(d.sources.find((s: { id: string }) => s.id === 'gemini_free')).toMatchObject({ configured: true, keyCount: 2 })
    for (const s of d.sources) expect(s.last24h).toHaveProperty('calls')
    for (const secret of ['SECRET-FREE-KEY-1', 'SECRET-FREE-KEY-2', 'SECRET-PAID-KEY', 'SECRET-OPENROUTER-KEY']) expect(raw).not.toContain(secret)
    expect(raw).not.toMatch(/"name":"QA/)
  })

  it('saves the order and the switches, tells the next AI call at once, and writes who changed what to the audit log', async () => {
    asGemini()
    const res = await put(order(['openrouter', 'gemini_paid', 'gemini_free'], { openrouter: true }))
    expect(res.status).toBe(200)
    const d = (await json(res)).data
    expect(d.sources.map((s: { id: string }) => s.id)).toEqual(['openrouter', 'gemini_paid', 'gemini_free'])
    expect(d.answeringFirst).toBe('openrouter')
    expect(d.sources[0]).toMatchObject({ enabled: true, updatedBy: (await db.select({ e: user.email }).from(user).where(eq(user.id, admin.id)))[0]!.e })
    const logged = (await db.select().from(auditLog).where(and(eq(auditLog.action, 'ai-sources.update'), eq(auditLog.actorUserId, admin.id)))).at(-1)!
    expect(logged.actorUserId).toBe(admin.id)
    expect(JSON.stringify(logged.meta)).not.toContain('SECRET')
    expect(logged.meta).toMatchObject({ after: { order: ['openrouter', 'gemini_paid', 'gemini_free'] } })
  })

  it('refuses a source with no key, the last one being switched off, junk, and a key in the body', async () => {
    asGemini({ openrouter: undefined })
    expect((await put(order(['gemini_paid', 'openrouter', 'gemini_free'], { openrouter: true }))).status).toBe(400)
    expect((await put(order(['gemini_paid', 'openrouter', 'gemini_free'], { gemini_paid: false }))).status).toBe(400)
    expect((await put({ order: ['gemini_paid'], enabled: {} })).status).toBe(400)
    expect((await put(order(['gemini_paid', 'openrouter', 'gemini_free'], {}, { apiKey: 'sk-abc' }))).status).toBe(400)
    expect((await put(order(['gemini_paid', 'openrouter', 'bogus' as SourceId]))).status).toBe(400)
  })

  it('on the live site, switching free keys on needs the owner\'s confirmation', async () => {
    asGemini()
    mutable['APP_ENV'] = 'production'
    try {
      const want = order(['gemini_paid', 'gemini_free', 'openrouter'], { gemini_free: true })
      const no = await put(want)
      expect(no.status).toBe(409)
      expect((await json(no)).error.code).toBe('NEEDS_ACKNOWLEDGEMENT')
      expect((await put({ ...want, acknowledgeFreeTier: true })).status).toBe(200)
    } finally { mutable['APP_ENV'] = saved.app }
  })

  it('a server that runs one provider (tests, load tests) has nothing to switch', async () => {
    mutable['AI_PROVIDER'] = 'mock'
    const d = (await json(await api(admin.cookie, 'GET', '/admin/ai-sources'))).data
    expect(d.switchable).toBe(false)
    expect((await put(order(['gemini_paid', 'openrouter', 'gemini_free']))).status).toBe(409)
  })
})
