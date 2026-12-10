import dates from './page-dates.generated.json'

/**
 * When a page's content last really changed (from git, written before every build by scripts/gen-page-dates.mjs). Used for the sitemap's lastmod and the
 * dateModified of the page's structured data, so the dates are true. A dynamic page (a template, a collection) takes the date of its route and data.
 * No date is given when it is not known (a build without git history), never a made-up one.
 */
const D = dates as Record<string, string>
export function pageDate(path: string): Date | undefined {
  const exact = D[path] ?? D[path.replace(/\/[^/]+$/, '/*')]
  return exact ? new Date(exact) : undefined
}
/** `{ dateModified }` to spread into a page's JSON-LD (nothing when the date is unknown) */
export const modified = (path: string): { dateModified?: string } => { const d = pageDate(path); return d ? { dateModified: d.toISOString() } : {} }

/**
 * A template page's date: when the code that draws templates last changed, or the day this template joined the catalogue if that is later (`added`; the original
 * catalogue has none). A new round of templates therefore dates only its own pages. `added` is a calendar day, read as the start of that day in UTC.
 */
export function templateDate(id: string, added: string): Date | undefined {
  const shared = pageDate(`/templates/${id}`)
  const own = added ? new Date(`${added}T00:00:00Z`) : undefined
  return own && (!shared || own > shared) ? own : shared
}
/** `{ dateModified }` for a template page's JSON-LD */
export const templateModified = (id: string, added: string): { dateModified?: string } => { const d = templateDate(id, added); return d ? { dateModified: d.toISOString() } : {} }
