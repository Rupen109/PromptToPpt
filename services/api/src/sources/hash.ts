import { createHash } from 'node:crypto'
import type { Extracted } from './extract.ts'

export const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

/** a fingerprint of what the source says: its text and its tables, normalised (so spacing and case alone never make a "new version") */
export function contentHashOf(ex: Pick<Extracted, 'parts' | 'tables'>): string {
  const h = createHash('sha256')
  for (const p of ex.parts) h.update(norm(p.text)).update('\u0001')
  for (const t of ex.tables ?? []) h.update(t.header.map(norm).join('|')).update('\u0003').update(t.rows.map((r) => r.map(norm).join('|')).join('\n')).update('\u0001')
  return h.digest('hex')
}

