import { and, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '../db/index.ts'
import { sourceChunk, sourceDocument, sourceTable } from '../db/schema.ts'
import { signUp } from '../test-utils.ts'
import type { Extracted } from './extract.ts'
import { saveSource } from './store.ts'
import { contentHashOf, describeChange, diffSnapshots, diffVersions, familyOf, newerVersions, saveVersion, snapshotOf, touchAccessed } from './versions.ts'

const T = (title: string, rows: string[][], header = ['Plan', 'Price (₹)']) => ({ locator: 'table 1', title, header, rows })
const page = (lines: string[], tables: ReturnType<typeof T>[] = []): Extracted => ({ title: 'Pricing page', parts: [{ locator: 'part 1', text: lines.join('\n') }], tables })

const OLD = page(['Simple pricing for every team that wants to present better.', 'The Pro plan costs 300 rupees a month and includes export to PowerPoint.', 'The Gold plan costs 700 rupees a month with brand kits and animations.', 'Cancel any time from your account settings page.'], [T('Plans', [['Pro', '300'], ['Gold', '700'], ['Free', '0']])])
const NEW = page(['Simple pricing for every team that wants to present better.', 'The Pro plan costs 350 rupees a month and includes export to PowerPoint.', 'The Gold plan costs 700 rupees a month with brand kits and animations.', 'A new Premium plan is available for large organisations with many users.'], [T('Plans', [['Pro', '350'], ['Gold', '700'], ['Premium', '1300']]), T('Add-ons', [['Extra credits', '100']], ['Item', 'Price'])])

describe('comparing two snapshots of a page', () => {
  it('finds added, modified and removed paragraphs and what changed in the tables, cell by cell', () => {
    const d = diffSnapshots({ parts: OLD.parts, tables: OLD.tables! }, { parts: NEW.parts, tables: NEW.tables! })
    expect(d.same).toBe(false)
    expect(d.modified).toHaveLength(1)
    expect(d.modified[0]!.before.text).toContain('300 rupees'); expect(d.modified[0]!.after.text).toContain('350 rupees')
    expect(d.added.map((p) => p.text)).toEqual(['A new Premium plan is available for large organisations with many users.'])
    expect(d.removed.map((p) => p.text)).toEqual(['Cancel any time from your account settings page.'])
    expect(d.tablesAdded).toEqual([{ title: 'Add-ons', locator: 'table 1' }])
    expect(d.tablesChanged).toHaveLength(1)
    expect(d.tablesChanged[0]).toMatchObject({ title: 'Plans', rowsAdded: 1, rowsRemoved: 1, cellsChanged: 1, examples: [{ row: 'Pro', column: 'Price (₹)', before: '300', after: '350' }] })
    expect(describeChange(d.summary)).toBe('paragraphs: 1 added, 1 changed, 1 removed; 1 table added; 1 table changed')
  })
  it('the same content (spacing and case aside) is no difference and the same fingerprint', () => {
    const again = page(OLD.parts[0]!.text.toUpperCase().split('\n').map((l) => `  ${l}  `), OLD.tables!)
    expect(diffSnapshots({ parts: OLD.parts, tables: OLD.tables! }, { parts: again.parts, tables: again.tables! }).same).toBe(true)
    expect(contentHashOf(again)).toBe(contentHashOf(OLD))
    expect(contentHashOf(NEW)).not.toBe(contentHashOf(OLD))
    expect(describeChange(diffSnapshots({ parts: OLD.parts, tables: [] }, { parts: OLD.parts, tables: [] }).summary)).toBe('no difference in the text or the tables')
  })
})

describe('versions of a source in the database', () => {
  it('a changed page is a NEW version; the original keeps its text, tables and date; the same content is not a new version; only the owner sees the family', async () => {
    const u = await signUp('ver1'); const other = await signUp('ver2')
    const v1 = await saveSource(u.id, 'url', OLD, 'https://shop.example.com/pricing')
    const [row1] = await db.select().from(sourceDocument).where(eq(sourceDocument.id, v1.id))
    expect(row1).toMatchObject({ version: 1, rootId: v1.id, previousId: null }); expect(row1!.contentHash).toBeTruthy(); expect(row1!.retrievedAt).toBeInstanceOf(Date)

    const same = await saveVersion(u.id, row1!, 'url', OLD, 'https://shop.example.com/pricing')
    expect(same).toEqual({ unchanged: true, id: v1.id, version: 1 })

    const made = await saveVersion(u.id, row1!, 'url', NEW, 'https://shop.example.com/pricing')
    if ('unchanged' in made) throw new Error('expected a new version')
    expect(made.version).toBe(2)
    expect(made.summary).toMatchObject({ added: 1, modified: 1, removed: 1, tablesAdded: 1, tablesChanged: 1 })
    const family = await familyOf(u.id, v1.id)
    expect(family.map((f) => [f.version, f.rootId, f.previousId])).toEqual([[1, v1.id, null], [2, v1.id, v1.id]])
    expect((await familyOf(u.id, made.id)).map((f) => f.version)).toEqual([1, 2]) // (from either version)

    // the original is exactly as it was
    const old = await snapshotOf(u.id, v1.id)
    expect(old!.parts[0]!.text).toContain('300 rupees'); expect(old!.tables[0]!.rows).toEqual([['Pro', '300'], ['Gold', '700'], ['Free', '0']])
    expect((await db.select().from(sourceChunk).where(eq(sourceChunk.sourceId, v1.id))).length).toBeGreaterThan(0)
    expect((await snapshotOf(u.id, made.id))!.tables).toHaveLength(2)
    // history can be compared in either direction of time, and it is the person's own
    const d = await diffVersions(u.id, v1.id, made.id)
    expect(d!.summary.modified).toBe(1)
    expect(await diffVersions(other.id, v1.id, made.id)).toBeNull()
    expect(await familyOf(other.id, v1.id)).toEqual([])

    // a third fetch with the second content is again no change
    const [row2] = await db.select().from(sourceDocument).where(eq(sourceDocument.id, made.id))
    expect(await saveVersion(u.id, row2!, 'url', NEW)).toMatchObject({ unchanged: true, version: 2 })
    // the deck that cites version 1 learns that a newer one exists
    const newer = await newerVersions(u.id, [v1.id, made.id])
    expect([...newer.keys()]).toEqual([v1.id]); expect(newer.get(v1.id)!.id).toBe(made.id)
    expect((await db.select().from(sourceTable).where(and(eq(sourceTable.sourceId, v1.id)))).length).toBe(1) // (version 1 still has its one table)
  })
  it('"last used" is written at most once an hour per source', async () => {
    const u = await signUp('ver3')
    const s = await saveSource(u.id, 'url', OLD)
    expect((await db.select().from(sourceDocument).where(eq(sourceDocument.id, s.id)))[0]!.lastAccessedAt).toBeNull()
    await touchAccessed(u.id, [s.id])
    const first = (await db.select().from(sourceDocument).where(eq(sourceDocument.id, s.id)))[0]!.lastAccessedAt!
    expect(first).toBeInstanceOf(Date)
    await new Promise((r) => setTimeout(r, 30))
    await touchAccessed(u.id, [s.id])
    await touchAccessed('someone-else', [s.id]) // (another person's call never writes to it)
    expect((await db.select().from(sourceDocument).where(eq(sourceDocument.id, s.id)))[0]!.lastAccessedAt!.getTime()).toBe(first.getTime())
  })
})
