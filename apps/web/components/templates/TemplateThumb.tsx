'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { THUMB_PX, THUMB_VERSIONS } from '@/lib/template-thumbs'

// the template engine and the slide renderer are large: they are fetched only once a live thumbnail is about to be seen, never with the page
const ThumbSlide = dynamic(() => import('./ThumbSlide'), { ssr: false })

/**
 * A template's cover in a card. Normally a small picture made ahead of time (public/template-thumbs, made by `pnpm templates:thumbs`; the list says which templates have one): it is in
 * the page as an ordinary image, needs no script, and does not pull in the template engine (about 600 KB compressed) just to show a few cards. A template without a picture yet (new, not
 * made yet) falls back to drawing its cover live, so nothing is ever blank; thumbs.test.ts fails until the picture is made.
 */
export function TemplateThumb({ designId, index = 0, className = '' }: { designId: string; index?: number; className?: string }) {
  const version = index === 0 ? THUMB_VERSIONS[designId] : undefined
  if (version) {
    return (
      <div className={`aspect-video overflow-hidden bg-slate-100 ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/template-thumbs/${designId}.webp?v=${version}`} width={THUMB_PX.width} height={THUMB_PX.height} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
      </div>
    )
  }
  return <LiveThumb designId={designId} index={index} className={className} />
}

/** A live slide thumbnail that only renders once it nears the viewport (so 120 designs don't load every font up front). */
function LiveThumb({ designId, index, className }: { designId: string; index: number; className: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); io.disconnect() } }, { rootMargin: '300px' })
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  return (
    <div ref={ref} className={`aspect-video overflow-hidden bg-slate-100 ${className}`}>
      {seen && <ThumbSlide designId={designId} index={index} />}
    </div>
  )
}
