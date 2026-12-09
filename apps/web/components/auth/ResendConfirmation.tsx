'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { verifyCallback } from './VerifyEmailResult'

/** the server asks for at least 50 seconds between two mails to one mailbox (security/auth-guard.ts); the button waits a little longer so it never trips that rule */
const WAIT_SECONDS = 60

/**
 * "Did not get the email?": spam hint plus a button that sends the confirmation mail again.
 * It starts locked, because a mail was sent a moment ago (sign-up, or the log-in attempt that found the address unconfirmed), and locks again after every send.
 * The server enforces the real limits (3 an hour per mailbox, a gap between mails); this only mirrors them so people are not left guessing.
 */
export function ResendConfirmation({ email, next }: { email: string; next?: string | undefined }) {
  const [wait, setWait] = useState(WAIT_SECONDS)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  async function resend() {
    setBusy(true)
    setNote(null)
    try {
      const { error } = await api.auth.sendVerificationEmail({ email, callbackURL: verifyCallback(next) })
      if (error) {
        setNote({ ok: false, text: error.status === 429 ? error.message || 'Too many requests. Please wait a while and try again.' : 'We could not send it. Please try again in a moment.' })
        if (error.status === 429) setWait(WAIT_SECONDS)
      } else {
        setNote({ ok: true, text: `Sent again to ${email}. The link works for 30 minutes.` })
        setWait(WAIT_SECONDS)
      }
    } catch {
      setNote({ ok: false, text: 'We could not reach the service. Check your connection and try again.' })
    }
    setBusy(false)
  }

  return (
    <div className="mt-5">
      <p className="text-sm text-slate-600">Nothing yet? Check your spam or junk folder: a new service&apos;s first emails sometimes land there. Mark it as not junk and the link will work.</p>
      <button
        type="button"
        onClick={resend}
        disabled={busy || wait > 0}
        className="mt-3 w-full border-2 border-foreground rounded-md px-4 py-3 bg-white font-bold hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {busy ? 'Sending…' : wait > 0 ? `Send it again in ${wait}s` : 'Send the email again'}
      </button>
      {note && (
        <p role={note.ok ? 'status' : 'alert'} className={`mt-3 text-sm font-semibold [overflow-wrap:anywhere] ${note.ok ? 'text-green-700' : 'text-red-700'}`}>
          {note.text}
        </p>
      )}
    </div>
  )
}
