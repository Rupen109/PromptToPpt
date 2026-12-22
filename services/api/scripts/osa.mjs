// the one distance rule (also in src/assistant/message/distance.ts: keep them the same): is `token` a plausible typo of `word`?
export const radius = (len) => (len <= 3 ? 0 : len >= 9 ? 2 : 1)
function osa(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
  }
  return d[a.length][b.length]
}
const sameLetters = (a, b) => [...a].sort().join('') === [...b].sort().join('')
export function near(token, word) {
  if (token === word) return false
  const len = word.length
  if (len === 4) return token.length === 4 && osa(token, word) === 1 && sameLetters(token, word) // a short word: only two letters swapped
  const r = radius(len)
  if (r === 0) return false
  const d = osa(token, word)
  if (d === 0 || d > r) return false
  // a five-letter word: no substitution (take / make): swapped, missing or extra letter only
  if (len === 5 && token.length === 5 && !sameLetters(token, word)) return false
  return true
}
