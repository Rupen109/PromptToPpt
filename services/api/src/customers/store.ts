import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { personalise, type GapMapping } from '@prompttoppt/deck-edit'
import type { Presentation } from '@prompttoppt/validation'
import { db } from '../db/index.ts'
import { customerList, customerRow, shareLink, shareView } from '../db/schema.ts'
import type { CustomerVersion } from '../export/export-deck.ts'
import { linkView, until, type ExpiryDays } from '../decks/share.ts'
import { hashSharePassword } from '../security/passwords.ts'

/**
 * One deck, many customers: the list attached to a deck, and each customer's version of it. The caller has already checked that the deck is this person's own
 * (decks/read.ts `ownDeck`) and that their plan has the feature (billing/entitlements.ts `assertCustomerList`).
 */
export type List = typeof customerList.$inferSelect
export type Row = typeof customerRow.$inferSelect
export interface ListInput { title: string; columns: string[]; rows: string[][]; mapping: GapMapping; nameColumn: string }

const same = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
const nameOf = (list: Pick<List, 'columns' | 'nameColumn'>, values: readonly string[]) => (values[list.columns.indexOf(list.nameColumn)] ?? '').trim()

export const listOfDeck = async (deckId: string): Promise<List | undefined> => (await db.select().from(customerList).where(eq(customerList.presentationId, deckId)))[0]
export const rowOf = async (listId: string, rowId: string): Promise<Row | undefined> => (await db.select().from(customerRow).where(and(eq(customerRow.listId, listId), eq(customerRow.id, rowId))))[0]

/** The list with its customers, their live links and how often each was opened. */
export async function viewOfList(deckId: string) {
  const list = await listOfDeck(deckId)
  if (!list) return null
  const rows = await db.select().from(customerRow).where(eq(customerRow.listId, list.id)).orderBy(asc(customerRow.position))
  const links = await db.select({ link: shareLink, views: sql<number>`count(${shareView.id})::int`, last: sql<Date | null>`max(${shareView.lastSeenAt})` }).from(shareLink)
    .innerJoin(customerRow, eq(customerRow.id, shareLink.customerRowId)).leftJoin(shareView, eq(shareView.linkId, shareLink.id))
    .where(and(eq(customerRow.listId, list.id), isNull(shareLink.revokedAt))).groupBy(shareLink.id)
  const byRow = new Map(links.map((l) => [l.link.customerRowId!, l]))
  return {
    title: list.title, columns: list.columns, mapping: list.mapping, nameColumn: list.nameColumn,
    rows: rows.map((r) => { const l = byRow.get(r.id); return { id: r.id, values: r.values, link: l ? { ...linkView(l.link), url: linkView(l.link).url!, views: l.views, lastViewedAt: l.last ? new Date(l.last).toISOString() : null } : null } }),
  }
}

/**
 * Saves the deck's list, in place of the one it had. A customer who is in both (the same name, once in each) stays the same customer, so a link already sent to them keeps
 * working and shows the corrected words. A name that is in a list twice cannot be told apart: those links end, rather than one customer reading the other's offer.
 */
export async function saveList(deckId: string, input: ListInput): Promise<{ /** links that stopped working because their customer is no longer in the list */ endedLinks: number }> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`customers:${deckId}`}))`) // two saves at once: one after the other
    const [was] = await tx.select().from(customerList).where(eq(customerList.presentationId, deckId))
    const old = was ? await tx.select().from(customerRow).where(eq(customerRow.listId, was.id)) : []
    const once = (names: string[]) => { const n = new Map<string, number>(); for (const x of names) n.set(x, (n.get(x) ?? 0) + 1); return (x: string) => x !== '' && n.get(x) === 1 }
    const oldNames = old.map((r) => same(nameOf(was!, r.values))), newNames = input.rows.map((v) => same(nameOf(input, v)))
    const oldOnce = once(oldNames), newOnce = once(newNames)
    const known = new Map(old.flatMap((r, i) => (oldOnce(oldNames[i]!) ? [[oldNames[i]!, r.id] as const] : [])))

    const set = { title: input.title, columns: input.columns, mapping: input.mapping, nameColumn: input.nameColumn, updatedAt: new Date() }
    const listId = was?.id ?? nanoid()
    if (was) await tx.update(customerList).set(set).where(eq(customerList.id, listId))
    else await tx.insert(customerList).values({ id: listId, presentationId: deckId, ...set })

    const rows = input.rows.map((values, position) => ({ id: (newOnce(newNames[position]!) && known.get(newNames[position]!)) || nanoid(), listId, position, values }))
    const stay = new Set(rows.map((r) => r.id))
    const gone = old.filter((r) => !stay.has(r.id)).map((r) => r.id)
    let endedLinks = 0
    if (gone.length) {
      endedLinks = (await tx.select({ id: shareLink.id }).from(shareLink).where(and(inArray(shareLink.customerRowId, gone), isNull(shareLink.revokedAt)))).length
      await tx.delete(customerRow).where(inArray(customerRow.id, gone))
    }
    if (rows.length) await tx.insert(customerRow).values(rows).onConflictDoUpdate({ target: customerRow.id, set: { position: sql`excluded.position`, values: sql`excluded.values` } })
    return { endedLinks }
  })
}

/** Which column fills which gap, and which one names the customer. */
export async function saveChoices(listId: string, o: { mapping?: GapMapping | undefined; nameColumn?: string | undefined }) {
  await db.update(customerList).set({ ...(o.mapping ? { mapping: o.mapping } : {}), ...(o.nameColumn ? { nameColumn: o.nameColumn } : {}), updatedAt: new Date() }).where(eq(customerList.id, listId))
}
/** One customer's cells, corrected in the editor. Their link stays, whatever changed. */
export async function saveRow(listId: string, rowId: string, values: string[]): Promise<boolean> {
  return (await db.update(customerRow).set({ values }).where(and(eq(customerRow.listId, listId), eq(customerRow.id, rowId))).returning({ id: customerRow.id })).length > 0
}
export async function deleteRow(listId: string, rowId: string): Promise<boolean> {
  return (await db.delete(customerRow).where(and(eq(customerRow.listId, listId), eq(customerRow.id, rowId))).returning({ id: customerRow.id })).length > 0
}
/** The list, its customers, their links and the views of those links: gone for good. */
export async function deleteList(deckId: string): Promise<boolean> {
  return (await db.delete(customerList).where(eq(customerList.presentationId, deckId)).returning({ id: customerList.id })).length > 0
}

/** A link for every customer who has none. Links that are there stay as they are (they may have been sent already). */
export async function makeLinks(deckId: string, userId: string, list: List, o: { password?: string | undefined; expiresInDays?: ExpiryDays | null | undefined }): Promise<number> {
  const rows = await db.select({ id: customerRow.id }).from(customerRow).where(eq(customerRow.listId, list.id))
  if (rows.length === 0) return 0
  const passwordHash = o.password ? hashSharePassword(o.password) : null // (one password for all of them: it is hashed once)
  const expiresAt = o.expiresInDays ? until(o.expiresInDays) : null
  const made = await db.insert(shareLink).values(rows.map((r) => ({ id: nanoid(), presentationId: deckId, createdBy: userId, token: nanoid(32), customerRowId: r.id, passwordHash, expiresAt }))).onConflictDoNothing().returning({ id: shareLink.id })
  return made.length
}
/** Ends the links of the whole list, or of one customer. */
export async function endLinks(listId: string, rowId?: string): Promise<number> {
  const rows = db.select({ id: customerRow.id }).from(customerRow).where(and(eq(customerRow.listId, listId), ...(rowId ? [eq(customerRow.id, rowId)] : [])))
  return (await db.update(shareLink).set({ revokedAt: new Date() }).where(and(inArray(shareLink.customerRowId, rows), isNull(shareLink.revokedAt))).returning({ id: shareLink.id })).length
}

/** The deck as one customer sees it; null when that customer is no longer in the list. */
export async function forCustomer(doc: Presentation, rowId: string): Promise<Presentation | null> {
  const [found] = await db.select({ row: customerRow, list: customerList }).from(customerRow).innerJoin(customerList, eq(customerList.id, customerRow.listId)).where(eq(customerRow.id, rowId))
  return found ? personalise(doc, found.list.columns, found.row.values, found.list.mapping).doc : null
}
/** How one customer's PowerPoint file is made: "Offer for Acme.pptx" when the title has a gap, else "Offer - Acme.pptx". */
export const versionFor = (list: List, row: Row, title: string): CustomerVersion => ({
  fill: (doc) => personalise(doc, list.columns, row.values, list.mapping).doc,
  fileName: (filled) => (filled !== title ? filled : [filled.slice(0, 40), nameOf(list, row.values)].filter(Boolean).join(' - ')),
})
