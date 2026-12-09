'use client'

import { useState } from 'react'
import { CirclePlay } from '@prompttoppt/ui/icons'

/**
 * A story's video, played on our own page. It starts as a picture with a play button (nothing from YouTube is loaded, no cookie is set, until it is clicked), then loads
 * YouTube's privacy-friendly player (youtube-nocookie.com) in place. The poster is the story's own picture when there is one, else YouTube's thumbnail of the video.
 */
export function VideoEmbed({ id, title, poster }: { id: string; title: string; poster: string | null }) {
  const [playing, setPlaying] = useState(false)
  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
        title={`Video: ${title}`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="w-full aspect-video rounded-3xl border-2 border-foreground shadow-[4px_5px_0_0_#181b25] bg-black"
      />
    )
  }
  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`Play the video: ${title}`} className="group relative block w-full aspect-video overflow-hidden rounded-3xl border-2 border-foreground shadow-[4px_5px_0_0_#181b25] bg-[#0f172a] cursor-pointer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" width={1600} height={900} decoding="async" referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover" />
      <span className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/35 transition-colors">
        <span className="flex items-center gap-2 rounded-full border-2 border-foreground bg-white px-5 py-3 font-heading font-bold text-sm text-foreground shadow-[3px_3px_0_0_#181b25]"><CirclePlay aria-hidden size={20} />Play video</span>
      </span>
    </button>
  )
}
