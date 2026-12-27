import { Lock, Mail } from '@prompttoppt/ui/icons'
import { useState, type FormEvent } from 'react'
import { ApiError, type ShareAsks } from '@prompttoppt/api-client'
import { WEB_URL } from '@/lib/env'

/** The door of a shared link: what the owner asks for (an email address, a password or both) before the presentation opens. */
export function ShareGate({ asks, onGive }: { asks: ShareAsks; onGive: (given: { password?: string; email?: string }) => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<{ text: string; at: 'email' | 'password' } | null>(null)
  const [busy, setBusy] = useState(false)
  async function open(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError(null)
    try { await onGive({ ...(asks.email ? { email: email.trim() } : {}), ...(asks.password ? { password } : {}) }) }
    catch (err) { setError({ text: err instanceof ApiError ? err.message : 'We could not open it. Check your connection and try again.', at: err instanceof ApiError && err.code === 'EMAIL_INVALID' ? 'email' : asks.password ? 'password' : 'email' }) }
    finally { setBusy(false) }
  }
  const Icon = asks.password ? Lock : Mail
  const field = (at: 'email' | 'password') => ({ className: 'mt-1 w-full rounded-lg px-4 py-3 text-black text-base', required: true, 'aria-invalid': error?.at === at, ...(error?.at === at ? { 'aria-describedby': 'gate-error' } : {}) })
  return (
    <main className="min-h-screen grid place-items-center bg-[#111] text-white p-6">
      <form onSubmit={open} noValidate className="w-full max-w-sm">
        <div className="mb-3 flex justify-center" aria-hidden><Icon size={32} /></div>
        <h1 className="text-xl font-semibold mb-1 text-center">{asks.password ? 'This presentation is password-protected' : 'Enter your email to open this presentation'}</h1>
        <p className="text-white/70 text-sm mb-5 text-center">{asks.password ? `Enter ${asks.email ? 'your email address and ' : ''}the password the owner gave you.` : 'The owner asks everyone who opens it.'}</p>
        {asks.email && <label className="block text-sm font-medium">Email address<input type="email" inputMode="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} placeholder="name@company.com" {...field('email')} /></label>}
        {asks.password && <label className={`block text-sm font-medium ${asks.email ? 'mt-3' : ''}`}>Password<input type="password" autoComplete="off" autoFocus={!asks.email} value={password} onChange={(e) => setPassword(e.target.value)} maxLength={200} {...field('password')} /></label>}
        {error && <p id="gate-error" role="alert" className="text-red-300 text-sm mt-2">{error.text}</p>}
        <button disabled={busy || (asks.email && !email.trim()) || (asks.password && !password)} className="mt-4 w-full rounded-lg bg-white text-black font-semibold py-3 disabled:opacity-50">{busy ? 'Opening…' : 'Open presentation'}</button>
        {asks.email && <p className="mt-4 text-xs leading-relaxed text-white/70" data-testid="gate-notice">The owner of this presentation will see your email address, when you opened it and which slides you looked at. SlidesDone keeps it for them and does not send you marketing email. <a href={`${WEB_URL}/privacy#share`} target="_blank" rel="noopener noreferrer" className="underline">Privacy notice</a></p>}
      </form>
    </main>
  )
}
