import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { db } from '../../db/index.ts'
import { assistantMemory, generationJob, user } from '../../db/schema.ts'
import type { Reading } from '../reading.ts'
import type { DeckBrief, MemoryContext } from './blocks.ts'
import { MAX_NOTES, NOTE_CHARS, memoryLines, planNotes, type MemoryNote, type NoteKind } from './notes.ts'

/**
 * The memory in the database (docs/ASSISTANT_MEMORY.md). Each person has their own notes, also on a shared deck. Every rule about WHAT is kept lives in notes.ts;
 * this file only loads, saves and serves the Memory panel.
 */

const clip = (t: unknown, n: number) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, n) : '')

/** the deck's brief: the prompt and the analysis of the job that made it (none for a blank or imported deck) */
export async function loadBrief(presentationId: string): Promise<DeckBrief | null> {
  const [job] = await db.select({ prompt: generationJob.prompt, options: generationJob.options }).from(generationJob)
    .where(eq(generationJob.presentationId, presentationId)).orderBy(desc(generationJob.createdAt)).limit(1)
  if (!job?.prompt) return null
  const a = ((job.options ?? {}) as { analysis?: Record<string, unknown> }).analysis ?? {}
  return {
    prompt: clip(job.prompt, 300),
    ...(clip(a['objective'], 200) ? { objective: clip(a['objective'], 200) } : {}),
    ...(clip(a['audience'], 160) ? { audience: clip(a['audience'], 160) } : {}),
    ...(clip(a['tone'], 60) ? { tone: clip(a['tone'], 60) } : {}),
    ...(clip(a['language'], 12) ? { language: clip(a['language'], 12) } : {}),
    facts: (Array.isArray(a['facts']) ? a['facts'] : []).map((f) => clip(f, 160)).filter(Boolean).slice(0, 8),
  }
}

/** the switch for personal memory */
export async function personalMemoryOn(userId: string): Promise<boolean> {
  const [u] = await db.select({ on: user.aiMemory }).from(user).where(eq(user.id, userId))
  return u?.on ?? true
}

const toNote = (r: typeof assistantMemory.$inferSelect): MemoryNote => ({ id: r.id, kind: r.kind as NoteKind, text: r.text, scope: r.presentationId ? 'deck' : 'all', lastUsedAt: r.lastUsedAt.getTime() })

/** this deck's notes and (when the switch is on) the personal ones, most recently used first */
export async function loadNotes(userId: string, presentationId: string, personalOn: boolean): Promise<MemoryNote[]> {
  const rows = await db.select().from(assistantMemory)
    .where(and(eq(assistantMemory.userId, userId), personalOn ? or(eq(assistantMemory.presentationId, presentationId), isNull(assistantMemory.presentationId)) : eq(assistantMemory.presentationId, presentationId)))
    .orderBy(desc(assistantMemory.lastUsedAt)).limit(MAX_NOTES * 2)
  return rows.map(toNote)
}

/** everything the assistant remembers for one request */
export async function loadMemory(userId: string, presentationId: string): Promise<MemoryContext> {
  const personalOn = await personalMemoryOn(userId)
  const [brief, notes] = await Promise.all([loadBrief(presentationId), loadNotes(userId, presentationId, personalOn)])
  return { brief, notes, personalOn }
}

/**
 * After an answer was DELIVERED: keep what the read step proposed, by the rules of notes.ts, and return what the answer says about it ("I'll remember…", "Forgotten…").
 * A stopped or failed request never calls this. Never throws: memory must not fail an answer that already happened.
 */
export async function rememberFromMessage(userId: string, presentationId: string, memory: MemoryContext, reading: Reading | null, message: string): Promise<string[]> {
  if (!reading || (!reading.remember.length && !reading.forget.length)) return []
  try {
    const known = new Set(memory.notes.map((n) => n.id))
    const forget = reading.forget.filter((id) => known.has(id))
    const planned = planNotes(memory.notes.map((n) => ({ ...n })), reading.remember.map((r) => ({ text: r.text, kind: r.kind, scope: r.scope, replaces: r.replaces && known.has(r.replaces) ? r.replaces : undefined })), forget, message, memory.personalOn, () => nanoid())
    const before = new Map(memory.notes.map((n) => [n.id, n]))
    const removedIds = planned.removed.map((n) => n.id).filter((id) => before.has(id))
    const added = planned.keep.filter((n) => !before.has(n.id))
    const touched = planned.keep.filter((n) => before.has(n.id) && n.lastUsedAt !== before.get(n.id)!.lastUsedAt)
    await db.transaction(async (tx) => {
      if (removedIds.length) await tx.delete(assistantMemory).where(and(eq(assistantMemory.userId, userId), inArray(assistantMemory.id, removedIds)))
      if (added.length) await tx.insert(assistantMemory).values(added.map((n) => ({ id: n.id, userId, presentationId: n.scope === 'all' ? null : presentationId, kind: n.kind, text: n.text.slice(0, NOTE_CHARS), source: 'chat' as const })))
      for (const n of touched) await tx.update(assistantMemory).set({ lastUsedAt: new Date() }).where(and(eq(assistantMemory.userId, userId), eq(assistantMemory.id, n.id)))
    })
    return memoryLines(planned, planned.removed.filter((n) => forget.includes(n.id)))
  } catch {
    return []
  }
}

// ─── the Memory panel ───────────────────────────────────────────────────────

export interface PanelView { brief: DeckBrief | null; deck: MemoryNote[]; personal: MemoryNote[]; personalOn: boolean }

export async function panelView(userId: string, presentationId: string): Promise<PanelView> {
  const personalOn = await personalMemoryOn(userId)
  const [brief, rows] = await Promise.all([
    loadBrief(presentationId),
    db.select().from(assistantMemory).where(and(eq(assistantMemory.userId, userId), or(eq(assistantMemory.presentationId, presentationId), isNull(assistantMemory.presentationId)))).orderBy(desc(assistantMemory.updatedAt)),
  ])
  const notes = rows.map(toNote)
  return { brief, deck: notes.filter((n) => n.scope === 'deck'), personal: notes.filter((n) => n.scope === 'all'), personalOn }
}

/** the person edits a note's words (their own words: kept as typed, within the length) */
export async function editNote(userId: string, id: string, text: string): Promise<boolean> {
  const t = text.replace(/\s+/g, ' ').trim().slice(0, NOTE_CHARS)
  if (!t) return deleteNote(userId, id)
  const r = await db.update(assistantMemory).set({ text: t, source: 'panel', updatedAt: new Date() }).where(and(eq(assistantMemory.userId, userId), eq(assistantMemory.id, id))).returning({ id: assistantMemory.id })
  return r.length > 0
}

export async function deleteNote(userId: string, id: string): Promise<boolean> {
  const r = await db.delete(assistantMemory).where(and(eq(assistantMemory.userId, userId), eq(assistantMemory.id, id))).returning({ id: assistantMemory.id })
  return r.length > 0
}

/** "Forget all": this deck's notes, or every personal note */
export async function forgetAll(userId: string, presentationId: string | null): Promise<number> {
  const r = await db.delete(assistantMemory).where(and(eq(assistantMemory.userId, userId), presentationId ? eq(assistantMemory.presentationId, presentationId) : isNull(assistantMemory.presentationId))).returning({ id: assistantMemory.id })
  return r.length
}

export async function setPersonalMemory(userId: string, on: boolean): Promise<void> {
  await db.update(user).set({ aiMemory: on }).where(eq(user.id, userId))
}
