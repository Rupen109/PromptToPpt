import { House } from '@prompttoppt/ui/icons'
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useUser } from '@/lib/session'
import { useAttention } from './attention'
import { CurrencyProvider, CurrencyToggle } from './currency'

type Count = 'support' | 'reviews'
type Item = readonly [to: string, label: string, count?: Count]

/** The owner's menu: Home first, then one group per job. Old addresses (tokens, errors, grants…) redirect into these pages (main.tsx). */
const NAV: readonly (readonly [group: string, items: readonly Item[]])[] = [
  ['', [['/admin', 'Home']]],
  ['Money', [['/admin/sales', 'Sales & payments'], ['/admin/subscriptions', 'Plans & subscriptions'], ['/admin/margin', 'Cost & margin']]],
  ['Customers', [['/admin/signups', 'Sign-ups'], ['/admin/support', 'Support', 'support'], ['/admin/reviews', 'Reviews', 'reviews']]],
  ['Product', [['/admin/presentations', 'Presentations'], ['/admin/prompts', 'Prompts'], ['/admin/assist-review', 'Edit with AI review'], ['/admin/images', 'Images'], ['/admin/exports', 'Exports'], ['/admin/posts', 'Blog, news & guides']]],
  ['System', [['/admin/ai-usage', 'AI usage'], ['/admin/health', 'Health'], ['/admin/ai-sources', 'AI sources'], ['/admin/flags', 'Feature flags'], ['/admin/audit', 'Audit log']]],
]
const ALL_PATHS: string[] = NAV.flatMap(([, items]) => items.map(([to]) => to))
/** pages that show amounts kept in US$ (AI cost): only these get the ₹ / $ switch */
const MONEY_PAGES = new Set(['/admin', '/admin/sales', '/admin/margin', '/admin/ai-usage', '/admin/health', '/admin/ai-sources', '/admin/images'])

export default function AdminLayout() {
  const user = useUser()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const counts = useAttention()
  const admin = user.role === 'admin'
  useEffect(() => { if (admin) counts.refresh() }, [admin, pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!admin) {
    return (
      <div className="min-h-screen grid place-items-center text-center p-6">
        <div>
          <h1 className="font-bold text-xl mb-2">Not authorised</h1>
          <p className="text-slate-600">The owner dashboard is only available to administrators.</p>
          <a href="/" className="text-primary font-semibold mt-4 inline-block">Back to home</a>
        </div>
      </div>
    )
  }
  const current = ALL_PATHS.find((p) => pathname === p || (p !== '/admin' && pathname.startsWith(`${p}/`))) ?? '/admin'
  const badge = (c?: Count) => {
    const n = c ? counts[c] : null
    return n ? <span className="ml-auto min-w-5 rounded-full bg-amber-500 px-1.5 text-center text-xs font-bold text-white">{n}<span className="sr-only"> waiting</span></span> : null
  }
  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-[#f7f7f8]">
      {/* phone / tablet: sections as a jump menu instead of a fixed sidebar */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-border flex items-center gap-2 px-3 h-14">
        <a href="/" aria-label="Back to the app" className="w-8 grid place-items-center"><House aria-hidden size={20} /></a>
        <label className="sr-only" htmlFor="admin-section">Dashboard section</label>
        <select id="admin-section" value={current} onChange={(e) => navigate(e.target.value)} className="flex-1 min-w-0 border border-border rounded-lg h-10 px-3 text-sm bg-white">
          {NAV.map(([group, items]) => {
            const options = items.map(([to, label, c]) => <option key={to} value={to}>{label}{c && counts[c] ? ` (${counts[c]})` : ''}</option>)
            return group ? <optgroup key={group} label={group}>{options}</optgroup> : options
          })}
        </select>
      </div>
      <aside className="hidden lg:block w-[220px] shrink-0 bg-white border-r border-border p-3 sticky top-0 h-screen overflow-y-auto">
        <a href="/" className="block px-2 py-3 font-heading font-extrabold">SlidesDone <span className="text-xs font-semibold text-slate-500">Owner</span></a>
        <nav aria-label="Owner dashboard" className="space-y-1 mt-2">
          {NAV.map(([group, items]) => (
            <div key={group || 'home'}>
              {group && <div className="pt-4 pb-1 px-3 text-[11px] font-bold tracking-wide text-slate-500 uppercase">{group}</div>}
              {items.map(([to, label, c]) => (
                <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => `flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${isActive ? 'bg-foreground text-white' : 'hover:bg-slate-100'}`}>{label}{badge(c)}</NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1200px]">
        <CurrencyProvider>
          {MONEY_PAGES.has(current) && <div className="relative z-10 flex justify-end mb-2 lg:-mb-9"><CurrencyToggle /></div>}
          <Outlet />
        </CurrencyProvider>
      </main>
    </div>
  )
}
