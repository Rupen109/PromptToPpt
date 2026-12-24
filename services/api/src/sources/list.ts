import { CSV_MAX_BYTES, readCsv } from './csv.ts'
import { SourceError } from './errors.ts'
import { XLSX_MAX_BYTES, readWorkbook } from './xlsx.ts'
import { isEncryptedOffice, isOle, isZip, zipNames } from './zip.ts'

/**
 * A spreadsheet read as a LIST: one header row, then one row per customer, with every cell as the person sees it in Excel. (Reading a sheet as a source, extract.ts, is a
 * different job: it cuts sheets into passages and tables and shortens long cells.)
 */
export interface ListSheet { name: string; columns: string[]; rows: string[][]; /** rows in the file beyond the ones read */ more: number }
export const LIST_LIMITS = { rows: 1000, columns: 60, cellChars: 1000, sheets: 20 } as const

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, LIST_LIMITS.cellChars)
const filled = (r: readonly string[]) => r.filter((c) => c !== '').length
const letter = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : letter(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)))

/**
 * Finds the header row and the rows below it. A sheet often starts with a title and an empty row, so the header is the first row that fills most of the sheet's width.
 * Columns keep unique names (a second "Name" becomes "Name (2)", one without a name is called by its letter), because a gap is matched to a column by name.
 */
export function listOf(name: string, raw: readonly (readonly string[])[], more = 0): ListSheet | null {
  const all = raw.map((r) => Array.from(r, (c) => oneLine(c ?? ''))).filter((r) => filled(r) > 0)
  const width = Math.max(0, ...all.slice(0, 50).map(filled))
  const at = all.findIndex((r) => filled(r) >= Math.max(1, width * 0.6))
  if (at < 0 || at === all.length - 1) return null
  const head = all[at]!, body = all.slice(at + 1)
  const cols = Array.from({ length: Math.min(LIST_LIMITS.columns, Math.max(head.length, ...body.map((r) => r.length))) }, (_, i) => i).filter((i) => head[i] || body.some((r) => r[i]))
  const taken = new Set<string>()
  const columns = cols.map((i) => {
    const base = (head[i] || `Column ${letter(i)}`).slice(0, 80)
    let n = base
    for (let k = 2; taken.has(n.toLowerCase()); k++) n = `${base} (${k})`
    taken.add(n.toLowerCase())
    return n
  })
  const kept = body.slice(0, LIST_LIMITS.rows)
  return { name, columns, rows: kept.map((r) => cols.map((i) => r[i] ?? '')), more: more + body.length - kept.length }
}

const NOT_A_LIST = 'Upload your list as an Excel file (.xlsx) or a CSV file.'
/** The lists in an uploaded file: one per visible sheet that has a header and at least one row under it. */
export function readLists(bytes: Uint8Array, filename: string): ListSheet[] {
  if (bytes.length === 0) throw new SourceError('That file is empty. Check you chose the right file and try again.')
  if (isEncryptedOffice(bytes)) throw new SourceError('That file is password-protected. Remove the password in Excel, save it, and upload it again.')
  if (isOle(bytes)) throw new SourceError('Old .xls files are not supported. Open it in Excel and save it as .xlsx or CSV.')
  const maxRows = LIST_LIMITS.rows + 50 // (room for a title and empty rows above the header)
  let lists: (ListSheet | null)[]
  if (isZip(bytes)) {
    if (bytes.length > XLSX_MAX_BYTES) throw new SourceError(`That workbook is larger than ${Math.round(XLSX_MAX_BYTES / 1024 / 1024)} MB`)
    if (!zipNames(bytes).includes('xl/workbook.xml')) throw new SourceError(NOT_A_LIST)
    lists = readWorkbook(bytes, { show: 'as seen', maxRows }).sheets.map((s) => listOf(s.name, s.rows.map((r) => r.cells), s.omittedRows))
  } else {
    if (!/\.(csv|tsv|txt)$/i.test(filename)) throw new SourceError(NOT_A_LIST)
    if (bytes.length > CSV_MAX_BYTES) throw new SourceError(`That file is larger than ${Math.round(CSV_MAX_BYTES / 1024 / 1024)} MB`)
    const { rows, more } = readCsv(bytes, maxRows)
    lists = [listOf(filename.replace(/\.\w+$/, '').slice(0, 60) || 'List', rows, more ? 1 : 0)]
  }
  const found = lists.filter((l): l is ListSheet => l !== null).slice(0, LIST_LIMITS.sheets)
  if (found.length === 0) throw new SourceError('No list was found in that file. It needs one row of column names, then one row for each customer.')
  return found
}
