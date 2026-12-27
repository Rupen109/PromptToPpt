import { z } from 'zod'
import { namedColour } from './resolve.ts'

/**
 * How the model's answer is READ before it is checked (2026-12-16). The model often means a valid value and writes it another way: "Rectangle" for rect, "centre" for center,
 * "red" for a colour code, "ascending" for asc. Each of those once rejected the WHOLE answer and cost a second model call (133 such rejections in a week of local QA; on the live
 * paid model one request failed twice in a row). Here each field reads the usual spellings and synonyms of ITS OWN values, and nothing else: a value that still means nothing
 * is rejected exactly as before (the repair pass, then the salvage reading, see understand.ts).
 */

/** "Round Rect", "round-rect", "roundRect" all read as the same word */
const flat = (s: string) => s.toLowerCase().replace(/[\s_\-]+/g, '')

/** one of `values`, written in any case or spacing, or one of its synonyms (written the same loose way) */
export function looseEnum<const T extends readonly [string, ...string[]]>(values: T, synonyms: Record<string, T[number]> = {}) {
  const byFlat = new Map<string, T[number]>(values.map((v) => [flat(v), v]))
  for (const [k, v] of Object.entries(synonyms)) byFlat.set(flat(k), v)
  return z.preprocess((v) => (typeof v === 'string' ? (byFlat.get(flat(v.trim())) ?? v) : v), z.enum(values))
}


/** a colour code: "#abc" and "abcdef" written out in full, a colour name ("teal", "light mustard") as its code */
export const looseHex = z.preprocess((v) => {
  if (typeof v !== 'string') return v
  const t = v.trim()
  if (/^#?[0-9a-f]{6}$/i.test(t)) return `#${t.replace('#', '')}`
  if (/^#[0-9a-f]{3}$/i.test(t)) return `#${[...t.slice(1)].map((c) => c + c).join('')}`
  return namedColour(t) ?? v
}, z.string().regex(/^#[0-9a-fA-F]{6}$/))

/** words the model was asked for, written as a list or an object instead ("goal": {"what": "…"}): their text, joined */
export const looseText = (schema: z.ZodString) => z.preprocess((v) => (typeof v === 'string' || v === undefined || v === null ? v : Array.isArray(v) ? v.filter((x) => typeof x === 'string').join('; ') : typeof v === 'object' ? Object.values(v as Record<string, unknown>).filter((x) => typeof x === 'string').join('; ') : String(v)), schema)

/** an optional number below its least is the same as not given (a "count" of 1 for "several shapes" means none was said) */
export const atLeastOrNone = (min: number, max: number) => z.preprocess((v) => (typeof v === 'number' && v < min ? undefined : v), z.number().int().min(min).max(max).optional())

/** a list clipped to its most (more than one step does is the next step, never a failed answer) */
export const clipped = <S extends z.ZodTypeAny>(item: S, most: number) => z.array(item).transform((xs) => xs.slice(0, most))
