'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

type Turnstile = { render: (el: HTMLElement, options: { sitekey: string }) => string; reset: (id?: string) => void; remove: (id: string) => void }
declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

const SCRIPT_ID = 'cf-turnstile-script'
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

export type TurnstileHandle = { reset: () => void }

/**
 * Cloudflare's bot check, drawn on purpose (render=explicit) instead of letting its script scan the page once when it first loads:
 *  - the scan misses a box that appears after the script is already there (the person came from "Log in" to "Sign up" through a link, not a page load), so no check was shown and sign-up said "complete the security check";
 *  - a check token works for ONE request, so after any failed attempt `reset()` asks for a fresh one.
 * The hidden field `cf-turnstile-response` is put into the form by the widget itself; the form reads it on submit.
 */
export const TurnstileBox = forwardRef<TurnstileHandle, { siteKey: string }>(function TurnstileBox({ siteKey }, ref) {
  const box = useRef<HTMLDivElement>(null)
  const widget = useRef<string | undefined>(undefined)
  useImperativeHandle(ref, () => ({ reset: () => { if (widget.current) window.turnstile?.reset(widget.current) } }), [])

  useEffect(() => {
    let cancelled = false
    const mount = () => {
      if (cancelled || widget.current || !box.current || !window.turnstile) return
      widget.current = window.turnstile.render(box.current, { sitekey: siteKey })
    }
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null
    if (window.turnstile) mount()
    else {
      if (!script) {
        script = document.createElement('script')
        script.id = SCRIPT_ID
        script.src = SCRIPT_SRC
        script.async = true
        document.head.appendChild(script)
      }
      script.addEventListener('load', mount)
    }
    return () => {
      cancelled = true
      script?.removeEventListener('load', mount)
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = undefined
    }
  }, [siteKey])

  return <div ref={box} />
})
