/** two addresses are the same page when they differ only in case, a #fragment or a trailing slash ("https://A.com/x/#top" = "https://a.com/x"); the query string matters */
export function sameUrl(u: string): string {
  try { const x = new URL(u); x.hash = ''; return `${x.origin}${x.pathname.replace(/\/+$/, '')}${x.search}`.toLowerCase() } catch { return u.trim().toLowerCase() }
}
