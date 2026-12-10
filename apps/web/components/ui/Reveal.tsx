'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/**
 * Scroll-reveal: fades and lifts its children in the first time they scroll into view. Written once, used by Card and
 * SectionHeader (so every section animates the same way). `index` staggers siblings (80 ms apart).
 * Content is VISIBLE as the server sends it (no JavaScript, reduced motion, search engines, and the first paint all see it). Only once the page is running does an element that is
 * still BELOW the screen get hidden, so it can fade in when it arrives; one that is already on screen is simply left alone. (Until 2026-12-10 everything was hidden from the first paint
 * until the page's scripts had run, so a pricing page's heading appeared 1.3 s late on a slow phone; see app/globals.css.)
 */
export function Reveal({ as = 'div', index = 0, delay, className, style, children }: { as?: 'div' | 'li' | 'article' | 'section' | 'header'; index?: number; delay?: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || visible) return
    if (typeof IntersectionObserver === 'undefined') {
      const raf = requestAnimationFrame(() => setVisible(true)) // very old browsers: just show it
      return () => cancelAnimationFrame(raf)
    }
    // already on screen (or above it): leave it showing; only what is still below the screen waits hidden for its turn
    if (el.getBoundingClientRect().top < window.innerHeight) { setVisible(true); return }
    setArmed(true)
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { setVisible(true); io.disconnect() } }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [visible])
  const Tag = as as 'div' // the tags we allow are all plain block elements
  return (
    <Tag ref={ref} className={className} data-reveal="" {...(visible ? { 'data-visible': '' } : {})} {...(armed ? { 'data-armed': '' } : {})} style={{ ...style, ['--reveal-delay' as string]: `${delay ?? Math.min(index, 6) * 80}ms` }}>
      {children}
    </Tag>
  )
}
