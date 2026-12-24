'use client'

import { APP_MAY } from '@prompttoppt/api-client'
import { Check } from '@prompttoppt/ui/icons'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'

const card = 'w-full max-w-md bg-white border-4 border-foreground rounded-3xl shadow-[8px_8px_0px_0px_var(--color-text-primary)] p-8'

export function ConnectProblem() {
  return (
    <div className={card} role="alert">
      <h1 className="font-heading font-extrabold text-3xl mb-2">This link does not work</h1>
      <p className="text-slate-600">The request to connect is not complete, or it is too old. Go back to the app and connect SlidesDone again.</p>
      <Link href="/" className="inline-block mt-6 font-bold text-primary hover:underline">Go to SlidesDone</Link>
    </div>
  )
}

interface Props { request: string; clientId: string; scopes: string[]; goesTo: string; vouchedBy: string | null; switchUrl: string }

/** "Claude wants to connect to your account": who asks, what it may do, where the answer goes, and two buttons. */
export function AllowApp({ request, clientId, scopes, goesTo, vouchedBy, switchUrl }: Props) {
  const [app, setApp] = useState<{ name: string; email: string } | 'loading' | 'problem'>('loading')
  const [busy, setBusy] = useState<'yes' | 'no' | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let left = false
    void Promise.all([api.me(), api.connectingApp(clientId)]).then(([me, client]) => {
      if (left) return
      if (!me) window.location.replace(switchUrl) // logged out in the meantime
      else setApp({ name: client.name, email: me.email })
    }, () => { if (!left) setApp('problem') })
    return () => { left = true }
  }, [clientId, switchUrl])

  async function answer(accept: boolean) {
    setBusy(accept ? 'yes' : 'no')
    setError(null)
    try {
      window.location.assign(await api.answerConnectingApp(request, accept))
    } catch {
      setError('That did not work: the request may be too old. Go back to the app and connect SlidesDone again.')
      setBusy(null)
    }
  }

  const unknown = scopes.filter((s) => !APP_MAY[s])
  if (app === 'problem' || unknown.length > 0) return <ConnectProblem />
  if (app === 'loading') return <div className={card} role="status"><p className="text-slate-600">Loading…</p></div>

  return (
    <div className={card}>
      <h1 className="font-heading font-extrabold text-3xl mb-2 [overflow-wrap:anywhere]">Connect {app.name}?</h1>
      <p className="text-slate-600">
        <strong className="[overflow-wrap:anywhere]">{app.name}</strong>{vouchedBy ? <> (from <strong className="[overflow-wrap:anywhere]">{vouchedBy}</strong>)</> : null} wants to use your SlidesDone account. It will be able to:
      </p>
      <ul className="my-5 space-y-2.5">
        {scopes.map((s) => <li key={s} className="flex gap-2.5"><Check aria-hidden size={20} className="mt-0.5 shrink-0 text-green-700" /><span>{APP_MAY[s]}</span></li>)}
      </ul>
      <p className="text-sm text-slate-600 mb-5">You will go back to <strong className="[overflow-wrap:anywhere]">{goesTo}</strong>. Only continue if you started this yourself.</p>
      {error && <p role="alert" className="mb-4 text-sm font-bold text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}
      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <Button type="button" variant="primary" size="lg" block loading={busy === 'yes'} disabled={busy !== null} onClick={() => void answer(true)}>Allow</Button>
        <Button type="button" variant="white" size="lg" block loading={busy === 'no'} disabled={busy !== null} onClick={() => void answer(false)}>Cancel</Button>
      </div>
      <p className="mt-6 text-sm text-slate-600 [overflow-wrap:anywhere]">Logged in as <strong>{app.email}</strong>. <Link href={switchUrl} className="font-bold text-primary hover:underline">Use another account</Link></p>
    </div>
  )
}
