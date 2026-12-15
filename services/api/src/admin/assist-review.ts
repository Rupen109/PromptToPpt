import { and, asc, gte, lt } from 'drizzle-orm'
import { db } from '../db/index.ts'
import { aiChatMessage } from '../db/schema.ts'
import { rangeOf, type RangeQuery } from './range.ts'

/**
 * THE WEEKLY EDIT WITH AI REVIEW (docs/EDIT_WITH_AI_NEXT_FEATURES.md §3): real requests that were not fully met, from the chats already stored, turned into catalogue examples,
 * QA cases and the next features. Each answer is paired with the message before it (same deck, same person) and classed by code. PRIVACY: only the words of the message and
 * of the answer leave here; never a person, an e-mail address or a deck.
 */
export type Outcome = 'done' | 'partial' | 'nothing' | 'refused' | 'asked' | 'failed' | 'info'
export const UNMET: Outcome[] = ['partial', 'refused', 'asked', 'failed', 'nothing']
const MAX_MESSAGES = 20_000

type Body = { reply?: string; text?: string; applied?: string[]; notes?: string[]; options?: unknown[]; askAbout?: string; original?: { reply?: string; applied?: string[]; notes?: string[] } }

/** the class of one answer, from what it says (the English original when it was shown translated) */
export function classify(role: string, b: Body): Outcome {
  if (role === 'error') return 'failed'
  const reply = (b.original?.reply ?? b.reply ?? '').trim()
  if ((b.options && b.options.length) || b.askAbout || /\?\s*$/.test(reply)) return 'asked'
  if (/^Partly done/i.test(reply)) return 'partial'
  if (/^(I couldn'?t|I can'?t|I could not|I cannot)/i.test(reply)) return 'refused'
  if (/^Nothing needed changing/i.test(reply)) return 'nothing'
  if (/^Done\b|^Sorry about that|^On it|^Got it/i.test(reply) || (b.original?.applied ?? b.applied ?? []).length) return 'done'
  return 'info'
}

/** the same request in other words groups together: lower case, numbers as #, quotes and spaces folded */
export const groupKey = (t: string) => t.toLowerCase().replace(/["“”'`]/g, '').replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 160)

export interface Pair { at: string; message: string; answer: string; note: string; outcome: Outcome }

/** every answer of the period with the message it answered (oldest first) */
export async function pairs(q: RangeQuery): Promise<Pair[]> {
  const { from, to } = rangeOf(q)
  const rows = await db.select({ deck: aiChatMessage.presentationId, user: aiChatMessage.userId, role: aiChatMessage.role, body: aiChatMessage.body, at: aiChatMessage.createdAt })
    .from(aiChatMessage).where(and(gte(aiChatMessage.createdAt, from), lt(aiChatMessage.createdAt, to)))
    .orderBy(asc(aiChatMessage.presentationId), asc(aiChatMessage.userId), asc(aiChatMessage.createdAt)).limit(MAX_MESSAGES)
  const out: Pair[] = []
  let last: { key: string; text: string } | null = null
  for (const r of rows) {
    const key = `${r.deck}:${r.user}`
    const b = r.body as Body
    if (r.role === 'user') { last = { key, text: String(b.text ?? '').slice(0, 600) }; continue }
    if (!last || last.key !== key) continue // (an answer whose message is outside the period)
    const reply = String(b.original?.reply ?? b.reply ?? b.text ?? '')
    const notes = (b.original?.notes ?? b.notes ?? []) as string[]
    out.push({ at: r.at.toISOString(), message: last.text, answer: reply.split('\n')[0]!.slice(0, 300), note: String(notes[0] ?? '').slice(0, 300), outcome: classify(r.role, b) })
    last = null
  }
  return out
}

export async function review(q: RangeQuery) {
  const all = await pairs(q)
  const totals = Object.fromEntries((['done', 'partial', 'nothing', 'refused', 'asked', 'failed', 'info'] as Outcome[]).map((o) => [o, all.filter((p) => p.outcome === o).length])) as Record<Outcome, number>
  const perDay = new Map<string, Record<string, number>>()
  for (const p of all) { const d = p.at.slice(0, 10); const row = perDay.get(d) ?? {}; row[p.outcome] = (row[p.outcome] ?? 0) + 1; perDay.set(d, row) }
  const unmet = all.filter((p) => UNMET.includes(p.outcome))
  const groups = new Map<string, { key: string; count: number; outcomes: Record<string, number>; examples: Pair[] }>()
  for (const p of unmet) {
    const k = groupKey(p.message)
    const g = groups.get(k) ?? { key: k, count: 0, outcomes: {}, examples: [] }
    g.count++; g.outcomes[p.outcome] = (g.outcomes[p.outcome] ?? 0) + 1
    if (g.examples.length < 2) g.examples.push(p)
    groups.set(k, g)
  }
  return {
    answers: all.length, totals,
    perDay: [...perDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([t, byOutcome]) => ({ t, ...byOutcome })),
    topUnmet: [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 40),
    recentUnmet: unmet.slice(-50).reverse(),
  }
}

/** the unmet requests as a CSV for QA (message, answer, first note, class, date) */
export async function reviewCsv(q: RangeQuery): Promise<string> {
  const cell = (s: string) => `"${s.replace(/"/g, '""').replace(/[\r\n]+/g, ' ')}"`
  const rows = (await pairs(q)).filter((p) => UNMET.includes(p.outcome))
  return ['date,outcome,message,answer,note', ...rows.map((p) => [p.at.slice(0, 10), p.outcome, cell(p.message), cell(p.answer), cell(p.note)].join(','))].join('\n')
}
