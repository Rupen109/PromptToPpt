'use client'

import { useState, type InputHTMLAttributes } from 'react'

const FIELD = 'w-full border-2 border-foreground rounded-md pl-4 pr-12 py-3 bg-white font-sans text-base focus:outline-none focus:ring-2 focus:ring-primary'

/** the lucide "eye" / "eye-off" shapes, drawn inline (the website has no icon library of its own) */
const Icon = ({ off }: { off: boolean }) => (
  <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <>
        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <line x1="2" x2="22" y1="2" y2="22" />
      </>
    ) : (
      <>
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
)

/** a password box with an eye button that shows or hides what was typed (the type switches between "password" and "text"; the value is never touched) */
export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <input {...props} type={shown ? 'text' : 'password'} className={FIELD} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? 'Hide password' : 'Show password'}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 w-12 flex items-center justify-center text-slate-600 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-r-md"
      >
        <Icon off={shown} />
      </button>
    </div>
  )
}
