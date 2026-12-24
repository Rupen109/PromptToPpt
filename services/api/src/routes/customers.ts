import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import { assertCustomerList, assertExport, assertLivePreview, getEntitlements } from '../billing/entitlements.ts'
import { deleteList, deleteRow, endLinks, listOfDeck, makeLinks, rowOf, saveChoices, saveList, saveRow, versionFor, viewOfList, type List } from '../customers/store.ts'
import { ownDeck } from '../decks/read.ts'
import { assertAdvancedSharing, EXPIRY_CHOICES, type ExpiryDays } from '../decks/share.ts'
import { db } from '../db/index.ts'
import { presentation } from '../db/schema.ts'
import { exportPptx } from '../export/export-deck.ts'
import { refuseIfOff } from '../flags/flags.ts'
import { audit, ipOf } from '../lib/audit.ts'
import { zValidator } from '../lib/validate.ts'
import { byUser, rateLimit } from '../middleware/rate-limit.ts'
import { requireAuth, type AppEnv } from '../middleware/session.ts'
import { busyAnswer, uploadGate } from '../middleware/upload-gate.ts'
import { SourceError } from '../sources/errors.ts'
import { LIST_LIMITS } from '../sources/list.ts'
import { BusyError, parseListUpload } from '../sources/parse-pool.ts'
import { SOURCE_MAX_BYTES } from '@prompttoppt/validation/source-limits'

/**
 * One deck, many customers (docs/CUSTOMER_LISTS.md). Owner only: the list holds people's names, so collaborators never see it, and somebody else's deck answers "not found".
 * Reading a file stores nothing; the list is kept only when the person saves it.
 */
export const customers = new Hono<AppEnv>()
customers.use('/:id/customers', requireAuth)
customers.use('/:id/customers/*', requireAuth)

const fail = (c: any, status: 400 | 404 | 413 | 422, code: string, message: string) => c.json({ success: false, error: { code, message } }, status)
const notFound = (c: any) => fail(c, 404, 'NOT_FOUND', 'Not found')
const noList = (c: any) => fail(c, 404, 'NO_LIST', 'This presentation has no customer list. Upload it again.')
const deckOf = async (c: any) => (await db.select().from(presentation).where(ownDeck(c.req.param('id'), c.get('session')!.user.id)))[0]

const cell = z.string().max(LIST_LIMITS.cellChars, `A cell can hold up to ${LIST_LIMITS.cellChars} characters`)
const columnName = z.string().trim().min(1).max(90)
const mapping = z.record(z.string().min(1).max(60), columnName.nullable()).refine((m) => Object.keys(m).length <= 300)
const listBody = z.object({
  title: z.string().trim().min(1).max(200),
  columns: z.array(columnName).min(1).max(LIST_LIMITS.columns).refine((c) => new Set(c).size === c.length, 'Every column needs its own name'),
  rows: z.array(z.array(cell).max(LIST_LIMITS.columns)).min(1, 'The list has no customers in it').max(LIST_LIMITS.rows, `A list can hold up to ${LIST_LIMITS.rows} customers`),
  mapping: mapping.default({}),
  nameColumn: columnName,
}).refine((b) => b.columns.includes(b.nameColumn), 'Choose the column that holds the customer’s name')
/** a row always has one cell per column */
const squared = (values: string[], columns: number) => Array.from({ length: columns }, (_, i) => (values[i] ?? '').trim())

const save = rateLimit({ windowMs: 60_000, max: 60, key: byUser('customers') })
const shown = async (c: any, deckId: string, more: Record<string, unknown> = {}, status: 200 | 201 = 200) => {
  const ent = await getEntitlements(c.get('session')!.user.id)
  return c.json({ success: true, data: { list: await viewOfList(deckId), limit: ent.features.customersPerList ?? 0, ...more } }, status)
}

customers.get('/:id/customers', async (c) => {
  const deck = await deckOf(c)
  return deck ? shown(c, deck.id) : notFound(c)
})

/** Reads an Excel or CSV file and answers with the lists found in it. Nothing is stored. */
const FILE_MAX = SOURCE_MAX_BYTES.xlsx
customers.post('/:id/customers/read', rateLimit({ windowMs: 60_000, max: 20, key: byUser('customers-read') }), uploadGate, bodyLimit({ maxSize: FILE_MAX + 64 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', `That file is too large (up to ${FILE_MAX / 1024 / 1024} MB)`) }), async (c) => {
  if (!(await deckOf(c))) return notFound(c)
  assertCustomerList(await getEntitlements(c.get('session')!.user.id))
  const file = (await c.req.parseBody())['file']
  if (!(file instanceof File)) return fail(c, 400, 'NO_FILE', 'Attach a file as "file"')
  try {
    return c.json({ success: true, data: { title: file.name.replace(/\.\w+$/, '').slice(0, 200) || 'Customers', sheets: await parseListUpload(new Uint8Array(await file.arrayBuffer()), file.name) } })
  } catch (e) {
    if (e instanceof BusyError) return busyAnswer(c)
    return fail(c, 422, 'PARSE_FAILED', e instanceof SourceError ? e.message : 'Could not read that file. Save it as .xlsx or CSV and try again.')
  }
})

customers.put('/:id/customers', save, bodyLimit({ maxSize: 4 * 1024 * 1024, onError: (c) => fail(c, 413, 'TOO_LARGE', 'That list is too large. Remove the columns this deck does not use and try again.') }), zValidator('json', listBody), async (c) => {
  const deck = await deckOf(c)
  if (!deck) return notFound(c)
  const body = c.req.valid('json')
  assertCustomerList(await getEntitlements(deck.userId), body.rows.length)
  const { endedLinks } = await saveList(deck.id, { ...body, rows: body.rows.map((r) => squared(r, body.columns.length)) })
  void audit(deck.userId, 'customers.saved', { presentationId: deck.id, customers: body.rows.length, endedLinks }, ipOf(c.req.raw.headers))
  return shown(c, deck.id, { endedLinks })
})

customers.patch('/:id/customers', save, zValidator('json', z.object({ mapping: mapping.optional(), nameColumn: columnName.optional() })), async (c) => {
  const found = await listFor(c)
  if (!found) return noList(c)
  const body = c.req.valid('json')
  if (body.nameColumn && !found.list.columns.includes(body.nameColumn)) return fail(c, 422, 'NO_COLUMN', 'That column is not in the list.')
  await saveChoices(found.list.id, body)
  return shown(c, found.deck.id)
})

customers.delete('/:id/customers', save, async (c) => {
  const deck = await deckOf(c)
  if (!deck) return notFound(c)
  if (await deleteList(deck.id)) void audit(deck.userId, 'customers.deleted', { presentationId: deck.id }, ipOf(c.req.raw.headers))
  return shown(c, deck.id)
})

customers.patch('/:id/customers/rows/:rowId', save, zValidator('json', z.object({ values: z.array(cell).max(LIST_LIMITS.columns) })), async (c) => {
  const found = await listFor(c)
  if (!found) return noList(c)
  return (await saveRow(found.list.id, c.req.param('rowId'), squared(c.req.valid('json').values, found.list.columns.length))) ? shown(c, found.deck.id) : notFound(c)
})
customers.delete('/:id/customers/rows/:rowId', save, async (c) => {
  const found = await listFor(c)
  if (!found) return noList(c)
  return (await deleteRow(found.list.id, c.req.param('rowId'))) ? shown(c, found.deck.id) : notFound(c)
})

/** One customer's PowerPoint file. The editor asks for them one after another and puts them in one download, so no request is long and a stopped download loses nothing. */
customers.post('/:id/customers/rows/:rowId/pptx', rateLimit({ windowMs: 60_000, max: 120, key: byUser('customers-pptx') }), async (c) => {
  const found = await listFor(c)
  if (!found) return noList(c)
  const { deck, list } = found
  const off = await refuseIfOff('exports', c, deck.userId)
  if (off) return off
  const ent = await getEntitlements(deck.userId)
  assertCustomerList(ent)
  assertExport(ent, 'pptx')
  const row = await rowOf(list.id, c.req.param('rowId'))
  if (!row) return notFound(c)
  const r = await exportPptx(deck, deck.userId, undefined, versionFor(list, row, deck.title))
  return r.ok ? c.body(r.file, 200, r.headers) : c.json({ success: false, error: { code: r.code, message: r.message } }, r.status)
})

const linksBody = z.object({ password: z.string().min(6, 'The password needs 6 to 72 characters').max(72, 'The password needs 6 to 72 characters').optional(), expiresInDays: z.number().refine((n): n is ExpiryDays => (EXPIRY_CHOICES as readonly number[]).includes(n)).nullable().optional() })
/** A link of their own for every customer who has none yet. */
customers.post('/:id/customers/links', rateLimit({ windowMs: 60_000, max: 20, key: byUser('share') }), zValidator('json', linksBody), async (c) => {
  const found = await listFor(c)
  if (!found) return noList(c)
  const { deck, list } = found
  const ent = await getEntitlements(deck.userId)
  assertCustomerList(ent)
  assertLivePreview(ent)
  const body = c.req.valid('json')
  if (body.password || body.expiresInDays) await assertAdvancedSharing(deck.userId)
  const made = await makeLinks(deck.id, deck.userId, list, body)
  void audit(deck.userId, 'customers.links_created', { presentationId: deck.id, links: made, protected: !!body.password, expires: !!body.expiresInDays }, ipOf(c.req.raw.headers))
  return shown(c, deck.id, { made }, 201)
})
/** Ends every customer's link, or one (`?row=`). */
customers.delete('/:id/customers/links', save, async (c) => {
  const found = await listFor(c)
  if (!found) return noList(c)
  const ended = await endLinks(found.list.id, c.req.query('row'))
  void audit(found.deck.userId, 'customers.links_ended', { presentationId: found.deck.id, links: ended }, ipOf(c.req.raw.headers))
  return shown(c, found.deck.id, { ended })
})

async function listFor(c: any): Promise<{ deck: typeof presentation.$inferSelect; list: List } | null> {
  const deck = await deckOf(c)
  const list = deck ? await listOfDeck(deck.id) : undefined
  return deck && list ? { deck, list } : null
}
