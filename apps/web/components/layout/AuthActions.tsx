'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, CreditCard, LayoutGrid, LogOut } from '@prompttoppt/ui/icons'
import { SigningOut, useSignOut } from '@prompttoppt/ui/sign-out'
import { Button } from '@/components/ui/Button'
import { API_URL, EDITOR_URL } from '@/lib/env'

/**
 * Who is signed in, for the header. The right buttons show from the FIRST paint: a script in app/layout.tsx reads the API's readable "signed in" marker and sets
 * <html data-auth> before anything is drawn (globals.css shows .auth-in or .auth-out). The session request below then fills in the email and corrects the header
 * if the session is gone (the API clears the marker in that same answer). If the request fails the visitor is treated as signed out.
 */
export type Viewer = { email: string } | null | undefined // undefined = still asking
let asked: Promise<Viewer> | null = null
// the auth system's session endpoint answers 200 with an empty result when nobody is signed in (so a signed-out visitor gets no red error in the console)
const askOnce = (): Promise<Viewer> => (asked ??= fetch(`${API_URL}/api/auth/get-session`, { credentials: 'include' })
  .then(async (r) => (r.ok ? ((await r.json().catch(() => null)) as { user?: { email?: string } } | null)?.user?.email : undefined))
  .then((email) => (email ? { email } : null))
  .catch(() => null))

export function useViewer(): Viewer {
  const [v, setV] = useState<Viewer>(undefined)
  useEffect(() => { let on = true; void askOnce().then((x) => { if (on) setV(x) }); return () => { on = false } }, [])
  return v
}

/** Ends the session (the login cookie belongs to the API), then loads the home page signed out; "Signing out…" covers the page meanwhile. */
const endSession = () => fetch(`${API_URL}/api/auth/sign-out`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
const toHome = () => window.location.assign('/')
const useWebSignOut = () => useSignOut(endSession, toHome)

/** keeps <html data-auth> in step with the real session once it has answered */
function useAuthState(v: Viewer) {
  useEffect(() => { if (v !== undefined) document.documentElement.dataset.auth = v ? 'in' : 'out' }, [v])
}

/** The signed-in person's menu: who they are, My decks, billing, sign out. The header has no separate My decks button. (email null = the session has not answered yet) */
function AccountMenu({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const { busy, signOut } = useWebSignOut()
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  const item = 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start font-heading font-bold text-sm text-foreground hover:bg-[#f1f5f9]'
  return (
    <div ref={box} className="relative hidden sm:block">
      {busy && <SigningOut />}
      <button type="button" data-testid="account-menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 h-11 ps-1.5 pe-2.5 rounded-full !border-2 !border-solid !border-foreground !bg-white hover:!bg-[#f8f9fc] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        {/* the e-mail is the person's data: translate="no" keeps it out of the website translator (lib/site-translate.ts) and out of browser translators */}
        <span className="sr-only">Account menu{email ? ', signed in as ' : ''}</span>{email && <span className="sr-only" translate="no">{email}</span>}
        <span aria-hidden translate="no" title={email ?? undefined} className="w-8 h-8 rounded-full bg-foreground text-white grid place-items-center text-sm font-extrabold uppercase">{email ? email[0] : ''}</span>
        <ChevronDown aria-hidden size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" aria-label="Account" className="absolute end-0 top-full mt-2 w-64 rounded-2xl border-2 border-foreground bg-white p-2 shadow-[4px_5px_0_0_#181b25]">
          <div className="px-3 py-2 border-b border-[#e2e8f0] mb-1">
            <p className="font-heading font-bold text-[11px] uppercase tracking-wide text-[#64748b]">Signed in as</p>
            <p data-testid="signed-in-email" translate="no" className="font-heading font-extrabold text-sm text-foreground break-all">{email ?? '…'}</p>
          </div>
          <Link role="menuitem" href={EDITOR_URL} onClick={() => setOpen(false)} className={item}><LayoutGrid aria-hidden size={16} />My decks</Link>
          <Link role="menuitem" href={`${EDITOR_URL}/billing`} onClick={() => setOpen(false)} className={item}><CreditCard aria-hidden size={16} />Plan & billing</Link>
          <button role="menuitem" type="button" onClick={() => void signOut()} disabled={busy} className={item}><LogOut aria-hidden size={16} />Sign out</button>
        </div>
      )}
    </div>
  )
}

/** the desktop header: "Log In" + "Create Free Deck", or the account menu (My decks, plan & billing, sign out) */
export function DesktopAuth() {
  const v = useViewer()
  useAuthState(v)
  // both are in the page from the first paint; <html data-auth> shows one (no blank wait for the session request)
  return (
    <>
      <span className="auth-out contents">
        <Button href="/login" variant="white" size="md" className="hidden sm:inline-flex sm:group-data-[fit=small]/fit:hidden !normal-case !tracking-normal !text-sm">Log In</Button>
        <Button href="/signup" variant="accent" size="md" arrow className="hidden sm:inline-flex sm:group-data-[fit=small]/fit:hidden !normal-case !tracking-normal !text-sm">Create Free Deck</Button>
      </span>
      <span className="auth-in contents"><AccountMenu email={v?.email ?? null} /></span>
    </>
  )
}

/** the same actions at the bottom of the phone / tablet menu (components/layout/MobileNav.tsx) */
export function MobileAuth({ onNavigate }: { onNavigate: () => void }) {
  const v = useViewer()
  useAuthState(v)
  const { busy, signOut } = useWebSignOut()
  return (
    <>
      {busy && <SigningOut />}
      <div className="auth-in flex flex-col gap-3 pt-3">
        <p className="text-sm text-slate-600 truncate" data-testid="signed-in-email-mobile">Signed in as <b translate="no" className="text-foreground">{v?.email ?? '…'}</b></p>
        <Link href={EDITOR_URL} onClick={onNavigate} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-foreground bg-accent text-white font-heading font-bold text-sm"><LayoutGrid aria-hidden size={16} />My decks</Link>
        <div className="flex gap-3">
          <Link href={`${EDITOR_URL}/billing`} onClick={onNavigate} className="flex-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-foreground bg-white font-heading font-bold text-sm text-foreground"><CreditCard aria-hidden size={16} />Plan & billing</Link>
          <button type="button" onClick={() => void signOut()} disabled={busy} className="flex-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-foreground bg-white font-heading font-bold text-sm text-foreground"><LogOut aria-hidden size={16} />Sign out</button>
        </div>
      </div>
      <div className="auth-out flex gap-3 pt-3">
        <Button href="/login" variant="white" size="md" block onClick={onNavigate} className="flex-1 !normal-case !tracking-normal !text-sm">Log In</Button>
        <Button href="/signup" variant="accent" size="md" block onClick={onNavigate} className="flex-1 !normal-case !tracking-normal !text-sm">Create Free Deck</Button>
      </div>
    </>
  )
}
