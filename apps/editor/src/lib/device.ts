import { useSyncExternalStore } from 'react'

/**
 * A phone: narrow (below Tailwind's `sm`) or held sideways (the `short:` variant, max-height 520px).
 * Things a phone never needs (speaker notes while editing) are left out there; the CSS uses the same two variants (`max-sm:` and `short:`).
 */
export const PHONE_QUERY = '(max-width: 639px), (max-height: 520px)'

export const isPhone = (): boolean => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches

function subscribe(onChange: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  const m = window.matchMedia(PHONE_QUERY)
  m.addEventListener('change', onChange)
  return () => m.removeEventListener('change', onChange)
}

/** true on a phone; follows the screen when it is turned or resized */
export const usePhone = (): boolean => useSyncExternalStore(subscribe, isPhone, () => false)

/** true while the media query matches (e.g. '(max-width: 767px)' = below `md`, where the slide strip runs along the bottom) */
export function useMedia(query: string): boolean {
  const sub = (onChange: () => void) => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
    const m = window.matchMedia(query); m.addEventListener('change', onChange); return () => m.removeEventListener('change', onChange)
  }
  return useSyncExternalStore(sub, () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches, () => false)
}
