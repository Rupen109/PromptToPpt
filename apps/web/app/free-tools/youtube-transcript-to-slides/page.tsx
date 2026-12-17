import { permanentRedirect } from 'next/navigation'

/**
 * The YouTube tool moved to /free-tools/youtube-to-ppt (2026-12-17) when it learned to take a link: the address now says what people search for ("YouTube to PPT",
 * KEYWORDS.md §3). This old address is a permanent (308) move, so links and search results carry over.
 */
export default function OldYoutubeTool(): never {
  permanentRedirect('/free-tools/youtube-to-ppt')
}
