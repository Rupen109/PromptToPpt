/** The items from number `from` (counting from one) that fit in `budget` characters, always at least one, and the number the next part starts at. */
export function part<T>(all: readonly T[], from: number, budget: number): { items: T[]; next?: number } {
  const items: T[] = []
  let size = 0
  for (const x of all.slice(from - 1)) {
    size += JSON.stringify(x).length
    if (items.length && size > budget) break
    items.push(x)
  }
  const next = from + items.length
  return items.length && next <= all.length ? { items, next } : { items }
}
