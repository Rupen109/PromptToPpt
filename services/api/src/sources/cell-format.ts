/**
 * An Excel number as the person sees it in the cell: 1200000 shown as "₹12,00,000", 45000 shown as "15 Mar 2023". Used where a cell's words go onto a slide (a customer list);
 * reading a sheet for its figures keeps the plain number (xlsx.ts). Covers the formats people really use (thousands, decimals, currency, percent, dates); a format it does not
 * know gives null and the caller shows the plain value.
 */
const BUILTIN: Record<number, string> = { 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 5: '$#,##0', 6: '$#,##0', 7: '$#,##0.00', 8: '$#,##0.00', 9: '0%', 10: '0.00%', 14: 'd mmm yyyy', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 37: '#,##0', 38: '#,##0', 39: '#,##0.00', 40: '#,##0.00', 41: '#,##0', 42: '$#,##0', 43: '#,##0.00', 44: '$#,##0.00' }
/** (14, the plain "short date", depends on the reader's country: 3/4 is March or April. It is written with the month's name, so nobody can misread it.) */
export const builtinFormat = (id: number): string | undefined => BUILTIN[id]

/** the digits with separators: groups of 3, or 3 then 2s (lakh and crore) when the format is written that way */
function grouped(digits: string, indian: boolean): string {
  if (!indian || digits.length <= 3) return digits.replace(/\B(?=(\d{3})+$)/g, ',')
  return `${digits.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',')},${digits.slice(-3)}`
}

/** splits a format into its sections (positive; negative; zero), leaving semicolons inside quotes alone */
const sections = (code: string) => code.match(/(?:"[^"]*"|\\.|[^;"\\])+|(?<=;)(?=;|$)/g) ?? []

export function formatNumber(n: number, code: string): string | null {
  const parts = sections(code)
  let section = parts[0] ?? '', sign = n < 0 ? '-' : '', value = Math.abs(n)
  const conditions = parts.map((p) => /\[(<=|>=|<|>|=)(-?[\d.]+)\]/.exec(p))
  if (conditions.some(Boolean)) {
    const meets = (c: RegExpExecArray | null) => { if (!c) return true; const v = Number(c[2]); return c[1] === '<' ? n < v : c[1] === '>' ? n > v : c[1] === '<=' ? n <= v : c[1] === '>=' ? n >= v : n === v }
    section = parts[conditions.findIndex(meets)] ?? section
  } else if (n < 0 && parts[1]) { section = parts[1]; sign = '' } // the negative section carries its own minus or brackets
  else if (n === 0 && parts[2]) section = parts[2]

  // the words around the figure: quoted text, escaped characters, a currency sign in [$₹-4009]; colours, spacing (_x) and padding (*x) are not text
  const shown = section.replace(/\[\$([^\]-]*)(?:-[^\]]*)?\]/g, (_, s: string) => (s ? `"${s}"` : '')).replace(/\[[^\]]*\]/g, '')
  const lit: string[] = []
  const bare = shown.replace(/"([^"]*)"|\\(.)|_.|\*./g, (_, q?: string, e?: string) => { const t = q ?? e ?? ''; if (!t) return ''; lit.push(t); return String.fromCharCode(0xe000 + lit.length - 1) })
  const back = (s: string) => s.replace(/[\ue000-\uf8ff]/g, (c) => lit[c.charCodeAt(0) - 0xe000] ?? '')
  // `##\,##\,##0`: separators written as escaped commas between digits (how Indian grouping is usually made) are separators, not words
  const joined = bare.replace(/(?<=[#0?])[\ue000-\uf8ff](?=[#0?])/g, (c) => (lit[c.charCodeAt(0) - 0xe000] === ',' ? ',' : c))
  const m = /[#0?][#0?,]*(?:\.[#0?]+,*)?|\.[#0?]+,*/.exec(joined)
  if (!m) return n === 0 || conditions.some(Boolean) || parts.length > 1 ? back(joined).trim() || null : null
  if (/[a-z@/]/i.test(joined.replace(m[0], '').replace(/[\ue000-\uf8ff]/g, ''))) return null // scientific, fractions, anything else with letters
  const scaled = /,*$/.exec(m[0])![0].length // commas at the end: "#,##0," shows thousands, two of them millions
  const [whole = '', decimals = ''] = m[0].slice(0, m[0].length - scaled).split('.')
  const percent = joined.includes('%')
  if (percent) value *= 100
  value /= 1000 ** scaled
  const least = (decimals.match(/0/g) ?? []).length
  let [int = '0', frac = ''] = value.toFixed(Math.min(decimals.length, 10)).split('.')
  while (frac.length > least && frac.endsWith('0')) frac = frac.slice(0, -1)
  int = int.padStart((whole.match(/0/g) ?? []).length, '0')
  if (whole.includes(',')) int = grouped(int, /,[#0?]{2},/.test(whole))
  if (!/[1-9]/.test(int + frac)) sign = '' // -0.001 shown with no decimals is 0, not -0
  return `${sign}${back(joined.slice(0, m.index))}${int}${frac ? `.${frac}` : ''}${back(joined.slice(m.index + m[0].length))}`.trim()
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** A calendar date in the cell's own format; null when the format has a time in it (or nothing we know). */
export function formatDate(d: Date, code: string): string | null {
  const c = (sections(code)[0] ?? '').replace(/\[[^\]]*\]/g, '').replace(/_.|\*./g, '')
  if (/[hs]/i.test(c.replace(/"[^"]*"|\\./g, '')) || !/[dmy]/i.test(c)) return null
  const two = (n: number) => String(n).padStart(2, '0')
  const out = c.replace(/"([^"]*)"|\\(.)|y+|m+|d+/gi, (t, q?: string, e?: string) => {
    if (q !== undefined || e !== undefined) return q ?? e ?? ''
    const k = t[0]!.toLowerCase(), n = t.length
    if (k === 'y') return n <= 2 ? two(d.getUTCFullYear() % 100) : String(d.getUTCFullYear())
    if (k === 'm') return n === 1 ? String(d.getUTCMonth() + 1) : n === 2 ? two(d.getUTCMonth() + 1) : n === 3 ? MONTHS[d.getUTCMonth()]!.slice(0, 3) : MONTHS[d.getUTCMonth()]!
    return n === 1 ? String(d.getUTCDate()) : n === 2 ? two(d.getUTCDate()) : n === 3 ? DAYS[d.getUTCDay()]!.slice(0, 3) : DAYS[d.getUTCDay()]!
  })
  return out.replace(/;?@$/, '').trim() || null
}
