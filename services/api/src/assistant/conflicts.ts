import { z } from 'zod'
import type { Question } from './resolve.ts'

/**
 * SOURCES THAT DISAGREE (docs/EDIT_WITH_AI_AUDIT.md, pass F part 3). When a prose writer (slide text, new slides, speaker notes, words in place, a deck transform) is given two
 * or more sources and they give DIFFERENT values for a fact it needs ("revenue 2024: ₹4.2 cr" in one, "₹3.9 cr" in another), it must not quietly pick one. The writer reports
 * the disagreement; CODE checks it (each value is really written in the source it is said to come from, and the values really differ, from at least two sources); a checked
 * disagreement stops the answer before anything is applied or charged, and the person is asked which value to use (or to show both, each with where it comes from).
 * Their choice is part of their next message, so the same disagreement is not asked about again. Charts and tables have their own check (capabilities/visual.ts).
 */
export const conflictsSchema = z.array(z.object({
  what: z.string().min(1).max(120),
  values: z.array(z.object({ value: z.string().min(1).max(80), source: z.string().min(1).max(80) })).min(2).max(4),
})).max(5)
export type Conflict = z.infer<typeof conflictsSchema>[number]

export const CONFLICT_RULES = `
SOURCES THAT DISAGREE: if two <source> blocks give DIFFERENT values for the same fact you need (a figure, a date, a name, a count), do not choose one yourself: list it in "conflicts": [{"what":"<the fact, in a few words>","values":[{"value":"<the value exactly as that source writes it>","source":"<that source's id>"}, ...]}] (one entry per fact). Leave "conflicts" out when the sources agree, when only one source mentions the fact, or when the request already says which value to use.`

/** the writer's answer schema with the optional `conflicts` report beside it (the capability reads its own fields as before) */
export const withConflicts = <T>(schema: z.ZodType<T>) => z.intersection(schema, z.object({ conflicts: conflictsSchema.optional().catch(undefined) }))

const norm = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s,]+/g, ' ').trim()
/** the digits and decimal point of a value ("₹4.2 cr" and "4.20" differ only in wording when the digits are the same) */
const digits = (s: string) => (s.match(/\d+(?:[.,]\d+)*/g) ?? []).map((d) => d.replace(/,/g, '')).map((d) => (d.includes('.') ? String(Number(d)) : d)).join(' ')

/**
 * Only what is TRUE is kept: each value must be written in the source it names; the values must really differ (not the same figure written two ways); at least two
 * different sources must be involved; and a disagreement the person's own message already settles (it names one of the values) is dropped.
 */
export function checkedConflicts(found: Conflict[] | undefined, material: { id: string; title: string; text: string }[], instruction: string): (Conflict & { titles: Record<string, string> })[] {
  const said = norm(instruction)
  const out: (Conflict & { titles: Record<string, string> })[] = []
  for (const c of found ?? []) {
    const vals = c.values.filter((v) => { const m = material.find((x) => x.id === v.source); return !!m && norm(m.text).includes(norm(v.value)) })
    const distinct = new Map<string, (typeof vals)[number]>()
    for (const v of vals) { const k = digits(v.value) || norm(v.value); if (!distinct.has(k)) distinct.set(k, v) }
    const kept = [...distinct.values()]
    if (kept.length < 2 || new Set(kept.map((v) => v.source)).size < 2) continue
    if (kept.some((v) => said.includes(norm(v.value)))) continue
    if (out.some((o) => norm(o.what) === norm(c.what))) continue
    out.push({ what: c.what, values: kept, titles: Object.fromEntries(kept.map((v) => [v.source, material.find((m) => m.id === v.source)!.title])) })
  }
  return out
}

/** the question: nothing is changed yet; each answer is the person's own request with their choice added, so the writer follows it and the check above lets it through */
export function conflictQuestion(cs: ReturnType<typeof checkedConflicts>, instruction: string): Question {
  const c = cs[0]!
  const where = (v: Conflict['values'][number]) => `"${c.titles[v.source] ?? v.source}"`
  const more = cs.length > 1 ? ` I found ${cs.length - 1} more like it (${cs.slice(1, 4).map((x) => x.what).join('; ')}).` : ''
  const base = instruction.trim().slice(0, 600)
  return {
    text: `Your sources disagree on ${c.what}: ${c.values.map((v) => `${v.value} in ${where(v)}`).join(', but ')}.${more} Which should I use? Nothing was changed yet.`,
    options: [
      ...c.values.map((v) => ({ label: `Use ${v.value}`.slice(0, 120), reply: `${base} (where the sources disagree on ${c.what}, use ${v.value} from ${where(v)})` })),
      { label: 'Show both, with where each comes from', reply: `${base} (where the sources disagree on ${c.what}, give both values, ${c.values.map((v) => `${v.value} from ${where(v)}`).join(' and ')}, and say where each comes from)` },
    ],
  }
}
