/** Is `token` a plausible typo of `word`? (the same rule as scripts/osa.mjs, which builds the guard list: keep them the same) */
export const radius = (len: number) => (len <= 3 ? 0 : len >= 9 ? 2 : 1)

/** optimal string alignment distance: one insert, delete, substitute or swap of two neighbours each cost 1 */
export function osa(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0]![j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i]![j] = Math.min(d[i]![j]!, d[i - 2]![j - 2]! + 1)
  }
  return d[a.length]![b.length]!
}
const sameLetters = (a: string, b: string) => [...a].sort().join('') === [...b].sort().join('')

export function near(token: string, word: string): boolean {
  if (token === word) return false
  const len = word.length
  if (len === 4) return token.length === 4 && osa(token, word) === 1 && sameLetters(token, word) // a short word: only two letters swapped
  const r = radius(len)
  if (r === 0) return false
  const d = osa(token, word)
  if (d === 0 || d > r) return false
  if (len === 5 && token.length === 5 && !sameLetters(token, word)) return false // a five-letter word: no substitution (take / make)
  return true
}
