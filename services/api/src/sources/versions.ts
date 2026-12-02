import { and, asc, desc, eq, inArray, isNull, lt, or, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { db } from '../db/index.ts'
import { sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { chunkText, type Extracted } from './extract.ts'
import { tableRows, type SourceType } from './store.ts'

/**
 * SOURCE VERSIONS. A replaced file, or a web page fetched again, is a NEW row of the same family; a row is never changed after it is made, so the version a deck was built from is always
 * still there, with its own text, tables and date. Nothing is ever silently replaced: a deck keeps citing the version it used until the person moves it to a newer one, and a page fetched
 * again with the same content is not a new version at all.
 */

import { contentHashOf, norm } from './hash.ts'
export { contentHashOf }

// ─── the comparison of two snapshots (pure) ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface Para { locator: string; text: string }
export interface SnapshotTable { locator: string; title: string; header: string[]; rows: string[][] }
export interface TableChange { title: string; locator: string; rowsAdded: number; rowsRemoved: number; cellsChanged: number; examples: { row: string; column: string; before: string; after: string }[] }
export interface SnapshotDiff {
  added: Para[]
  removed: Para[]
  modified: { before: Para; after: Para }[]
  tablesAdded: { title: string; locator: string }[]
  tablesRemoved: { title: string; locator: string }[]
  tablesChanged: TableChange[]
  summary: { added: number; modified: number; removed: number; tablesAdded: number; tablesRemoved: number; tablesChanged: number }
  /** true when nothing differs */
  same: boolean
}

const MAX_PARAS = 2500
const SHOW = 400
const tokens = (s: string) => new Set(norm(s).match(/[\p{L}\p{N}]+/gu) ?? [])
const jaccard = (a: Set<string>, b: Set<string>) => { if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n) }

/** the paragraphs of a snapshot: one per line of the kept text (a piece is split at line breaks), short fragments dropped */
export function paragraphsOf(parts: { locator: string | null; text: string }[]): Para[] {
  const out: Para[] = []
  for (const p of parts) for (const line of p.text.split(/\n+/)) { const t = line.trim(); if (t.length >= 20) out.push({ locator: p.locator ?? 'text', text: t }) }
  return out.slice(0, MAX_PARAS)
}

/**
 * What changed between an OLDER and a NEWER snapshot. A paragraph that reads the same (after spacing and case) is unchanged; one in the newer snapshot with no equal in the older is
 * `modified` when it is similar enough (60% of its words) to a paragraph that has no equal in the newer one, else `added`; what is left of the older snapshot is `removed`. Tables are
 * matched by title (else by header) and compared cell by cell on their first column.
 */
export function diffSnapshots(older: { parts: { locator: string | null; text: string }[]; tables: SnapshotTable[] }, newer: { parts: { locator: string | null; text: string }[]; tables: SnapshotTable[] }): SnapshotDiff {
  const a = paragraphsOf(older.parts), b = paragraphsOf(newer.parts)
  const aKeys = new Map<string, number[]>()
  a.forEach((p, i) => aKeys.set(norm(p.text), [...(aKeys.get(norm(p.text)) ?? []), i]))
  const aUsed = new Set<number>(), bLeft: number[] = []
  b.forEach((p, j) => { const hit = (aKeys.get(norm(p.text)) ?? []).find((i) => !aUsed.has(i)); if (hit !== undefined) aUsed.add(hit); else bLeft.push(j) })
  const aLeft = a.map((_, i) => i).filter((i) => !aUsed.has(i))
  const aTok = new Map(aLeft.map((i) => [i, tokens(a[i]!.text)]))
  const modified: SnapshotDiff['modified'] = [], added: Para[] = []
  const taken = new Set<number>()
  for (const j of bLeft) {
    const tj = tokens(b[j]!.text)
    let best = -1, bestScore = 0.6
    for (const i of aLeft) { if (taken.has(i)) continue; const sc = jaccard(aTok.get(i)!, tj); if (sc >= bestScore) { bestScore = sc; best = i } }
    if (best >= 0) { taken.add(best); modified.push({ before: cut(a[best]!), after: cut(b[j]!) }) } else added.push(cut(b[j]!))
  }
  const removed = aLeft.filter((i) => !taken.has(i)).map((i) => cut(a[i]!))

  const keyOf = (t: SnapshotTable) => norm(t.title) || t.header.map(norm).join('|')
  const headOf = (t: SnapshotTable) => t.header.map(norm).join('|')
  const oldT = new Map(older.tables.map((t) => [keyOf(t), t])), newT = new Map(newer.tables.map((t) => [keyOf(t), t]))
  // a table whose NAME changed (a file saved under another name) is still the same table when its columns are the same
  for (const [nk, nt] of [...newT]) {
    if (oldT.has(nk)) continue
    const twin = [...oldT].find(([ok, ot]) => !newT.has(ok) && headOf(ot) === headOf(nt))
    if (twin) { oldT.delete(twin[0]); oldT.set(nk, twin[1]) }
  }
  const tablesAdded = [...newT].filter(([k]) => !oldT.has(k)).map(([, t]) => ({ title: t.title, locator: t.locator }))
  const tablesRemoved = [...oldT].filter(([k]) => !newT.has(k)).map(([, t]) => ({ title: t.title, locator: t.locator }))
  const tablesChanged: TableChange[] = []
  for (const [k, nt] of newT) {
    const ot = oldT.get(k)
    if (!ot) continue
    const oldRows = new Map(ot.rows.map((r) => [norm(r[0] ?? ''), r])), newRows = new Map(nt.rows.map((r) => [norm(r[0] ?? ''), r]))
    const rowsAdded = [...newRows.keys()].filter((r) => !oldRows.has(r)).length, rowsRemoved = [...oldRows.keys()].filter((r) => !newRows.has(r)).length
    let cellsChanged = 0
    const examples: TableChange['examples'] = []
    for (const [r, row] of newRows) {
      const before = oldRows.get(r)
      if (!before) continue
      row.forEach((cell, c) => { const was = before[c] ?? ''; if (norm(was) !== norm(cell)) { cellsChanged++; if (examples.length < 5) examples.push({ row: row[0] ?? '', column: nt.header[c] ?? `column ${c + 1}`, before: was, after: cell }) } })
    }
    if (rowsAdded || rowsRemoved || cellsChanged || ot.header.map(norm).join('|') !== nt.header.map(norm).join('|')) tablesChanged.push({ title: nt.title, locator: nt.locator, rowsAdded, rowsRemoved, cellsChanged, examples })
  }
  const summary = { added: added.length, modified: modified.length, removed: removed.length, tablesAdded: tablesAdded.length, tablesRemoved: tablesRemoved.length, tablesChanged: tablesChanged.length }
  return { added, removed, modified, tablesAdded, tablesRemoved, tablesChanged, summary, same: Object.values(summary).every((n) => n === 0) }
}
const cut = (p: Para): Para => ({ locator: p.locator, text: p.text.length > SHOW ? `${p.text.slice(0, SHOW)}…` : p.text })

/** one line a person (and the assistant) can read: what a newer version changed */
export function describeChange(s: SnapshotDiff['summary']): string {
  const parts = [s.added && `${s.added} added`, s.modified && `${s.modified} changed`, s.removed && `${s.removed} removed`].filter(Boolean) as string[]
  const tbl = [s.tablesAdded && `${s.tablesAdded} table${s.tablesAdded === 1 ? '' : 's'} added`, s.tablesChanged && `${s.tablesChanged} table${s.tablesChanged === 1 ? '' : 's'} changed`, s.tablesRemoved && `${s.tablesRemoved} table${s.tablesRemoved === 1 ? '' : 's'} removed`].filter(Boolean) as string[]
  const all = [parts.length ? `paragraphs: ${parts.join(', ')}` : '', ...tbl].filter(Boolean)
  return all.length ? all.join('; ') : 'no difference in the text or the tables'
}

// ─── the database side ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

type Row = typeof sourceDocument.$inferSelect

/** every version of the family the source belongs to, oldest first (the person's own rows only) */
export async function familyOf(userId: string, id: string): Promise<Row[]> {
  const [one] = await db.select().from(sourceDocument).where(and(eq(sourceDocument.id, id), eq(sourceDocument.userId, userId)))
  if (!one) return []
  const root = one.rootId ?? one.id
  return db.select().from(sourceDocument).where(and(eq(sourceDocument.userId, userId), or(eq(sourceDocument.rootId, root), eq(sourceDocument.id, root))!)).orderBy(asc(sourceDocument.version))
}

/** the kept text and tables of one version, as the comparison reads them */
export async function snapshotOf(userId: string, id: string) {
  const [own] = await db.select({ id: sourceDocument.id }).from(sourceDocument).where(and(eq(sourceDocument.id, id), eq(sourceDocument.userId, userId)))
  if (!own) return null
  const chunks = await db.select().from(sourceChunk).where(eq(sourceChunk.sourceId, id)).orderBy(asc(sourceChunk.ordinal))
  const tables = await db.select().from(sourceTable).where(eq(sourceTable.sourceId, id)).orderBy(asc(sourceTable.ordinal))
  return { parts: chunks.map((c) => ({ locator: c.locator, text: c.text })), tables: tables.map((t): SnapshotTable => ({ locator: t.locator, title: t.title, header: t.header, rows: t.rows })) }
}

/** the difference between two versions of one family (older → newer); null when either is not the person's */
export async function diffVersions(userId: string, olderId: string, newerId: string): Promise<SnapshotDiff | null> {
  const [a, b] = await Promise.all([snapshotOf(userId, olderId), snapshotOf(userId, newerId)])
  return a && b ? diffSnapshots(a, b) : null
}

/**
 * Stores `ex` as the next version of the family `base` belongs to. The previous versions are not touched. Returns null when the content is the same as the newest version's (nothing is
 * stored: the person is told "no change").
 */
export async function saveVersion(userId: string, base: Row, type: SourceType, ex: Extracted, url?: string, how?: { readMode?: 'static' | 'browser'; limitations?: string[] }): Promise<{ id: string; version: number; summary: SnapshotDiff['summary'] } | { unchanged: true; id: string; version: number }> {
  const family = await familyOf(userId, base.id)
  const latest = family.at(-1) ?? base
  const hash = contentHashOf(ex)
  if (latest.contentHash && latest.contentHash === hash) return { unchanged: true, id: latest.id, version: latest.version }
  const chunks = chunkText(ex.parts)
  if (chunks.length === 0) throw new Error('No readable text found')
  const id = nanoid()
  const before = await snapshotOf(userId, latest.id)
  const diff = diffSnapshots(before ?? { parts: [], tables: [] }, { parts: chunks.map((c) => ({ locator: c.locator, text: c.text })), tables: (ex.tables ?? []).map((t): SnapshotTable => ({ locator: t.locator, title: t.title, header: t.header, rows: t.rows })) })
  const version = latest.version + 1
  await db.transaction(async (tx) => {
    await tx.insert(sourceDocument).values({
      id, userId, type, title: base.title, url: url ?? base.url ?? null, tablesVersion: 1, version, rootId: base.rootId ?? base.id, previousId: latest.id, contentHash: hash, retrievedAt: new Date(), changeSummary: diff.summary, readMode: how?.readMode ?? 'static', ...(how?.limitations?.length ? { limitations: how.limitations.slice(0, 12) } : {}),
      ...(ex.coverage ? { pagesTotal: ex.coverage.total, pagesRead: ex.coverage.read, truncated: ex.coverage.truncated } : {}),
    })
    await tx.insert(sourceChunk).values(chunks.map((ch, i) => ({ id: nanoid(), sourceId: id, ordinal: i, locator: ch.locator, text: ch.text })))
    if (ex.tables?.length) await tx.insert(sourceTable).values(tableRows(id, ex.tables, how?.readMode === 'browser' ? 'render' : 'file'))
  })
  return { id, version, summary: diff.summary }
}

/** the newest version of each family the given sources belong to (id → newest row), for those that have a newer one */
export async function newerVersions(userId: string, ids: string[]): Promise<Map<string, Row>> {
  if (!ids.length) return new Map()
  const mine = await db.select().from(sourceDocument).where(and(eq(sourceDocument.userId, userId), inArray(sourceDocument.id, ids)))
  const roots = [...new Set(mine.map((m) => m.rootId ?? m.id))]
  if (!roots.length) return new Map()
  const all = await db.select().from(sourceDocument).where(and(eq(sourceDocument.userId, userId), or(inArray(sourceDocument.rootId, roots), inArray(sourceDocument.id, roots))!)).orderBy(desc(sourceDocument.version))
  const out = new Map<string, Row>()
  for (const m of mine) {
    const root = m.rootId ?? m.id
    const newest = all.find((a) => (a.rootId ?? a.id) === root)
    if (newest && newest.version > m.version) out.set(m.id, newest)
  }
  return out
}

/** marks sources as used now (at most once an hour per source, so reading is not a write every time) */
export async function touchAccessed(userId: string, ids: string[]): Promise<void> {
  if (!ids.length) return
  await db.update(sourceDocument).set({ lastAccessedAt: sql`now()` }).where(and(eq(sourceDocument.userId, userId), inArray(sourceDocument.id, ids), or(isNull(sourceDocument.lastAccessedAt), lt(sourceDocument.lastAccessedAt, sql`now() - interval '1 hour'`))!))
}

/** the version of each source and its newer version if any: what the assistant is told (assistant/context.ts) */
export interface VersionInfo { version: number; newer?: { version: number; retrievedAt: string; change: string } | undefined; browser?: boolean | undefined; limitations?: string[] | undefined }
export async function versionInfo(userId: string, ids: string[]): Promise<Map<string, VersionInfo>> {
  if (!ids.length) return new Map()
  const rows = await db.select({ id: sourceDocument.id, version: sourceDocument.version, readMode: sourceDocument.readMode, limitations: sourceDocument.limitations }).from(sourceDocument).where(and(eq(sourceDocument.userId, userId), inArray(sourceDocument.id, ids)))
  const newer = await newerVersions(userId, rows.map((r) => r.id))
  return new Map(rows.map((r) => {
    const n = newer.get(r.id)
    return [r.id, { version: r.version, ...(r.readMode === 'browser' ? { browser: true } : {}), ...(r.limitations?.length ? { limitations: r.limitations } : {}), ...(n ? { newer: { version: n.version, retrievedAt: (n.retrievedAt ?? n.createdAt).toISOString(), change: n.changeSummary ? describeChange(n.changeSummary) : '' } } : {}) }]
  }))
}
