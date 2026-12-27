/** a CSV that Excel opens in any language (the mark at the start says UTF-8); a cell that would be read as a formula is kept as text */
export function csvOf(rows: readonly (readonly string[])[]): string {
  const cell = (s: string) => { const t = /^(=|@|[+-](?!\d))/.test(s) ? `'${s}` : s; return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`
}
