import { decode } from './rss.ts'
import { hostOk, type NewsSource, VIDEO_THUMB_HOST } from './sources.ts'
import type { Getter } from './fetch.ts'

const meta = (html: string, names: string[]): string | null => {
  for (const m of html.matchAll(/<meta\s[^>]*>/gi)) {
    const key = /(?:property|name)=["']([^"']+)["']/i.exec(m[0])?.[1]?.toLowerCase()
    if (!key || !names.includes(key)) continue
    const v = /content=["']([^"']+)["']/i.exec(m[0])?.[1]
    if (v) return decode(v)
  }
  return null
}

export const youtubeId = (url: string): string | null => {
  try {
    const u = new URL(url)
    const h = u.hostname.replace(/^www\./, '')
    let id: string | null = null
    if (h === 'youtu.be') id = u.pathname.slice(1)
    else if (h === 'youtube.com' || h === 'youtube-nocookie.com' || h === 'm.youtube.com') id = u.pathname.startsWith('/embed/') ? u.pathname.split('/')[2] ?? null : u.searchParams.get('v')
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null
  } catch { return null }
}

export interface Preview { image: string | null; imageCredit: string | null; video: string | null }

/**
 * The preview of a story, the way any link preview gets it: the picture and video the story page itself names in its <head>. The picture is only accepted from the
 * publisher's own picture hosts and is LINKED, never copied; the video is only accepted from YouTube and is a link too. Anything missing is simply left out.
 */
export async function previewOf(item: { url: string; imageUrl: string | null }, source: NewsSource, get: Getter): Promise<Preview> {
  let image = item.imageUrl && hostOk(item.imageUrl, source.imageHosts) ? item.imageUrl : null
  let video: string | null = null
  if (hostOk(item.url, source.articleHosts)) {
    try {
      const head = await get(item.url, { timeoutMs: 10_000, maxBytes: 250_000, accept: 'text/html' })
      if (!image) { const og = meta(head, ['og:image', 'og:image:secure_url', 'twitter:image']); if (og && hostOk(og, source.imageHosts)) image = og }
      const v = meta(head, ['og:video', 'og:video:url', 'og:video:secure_url', 'twitter:player'])
      const id = v ? youtubeId(v) : null
      if (id) video = `https://www.youtube.com/watch?v=${id}`
    } catch { /* a page that will not open just has no preview */ }
  }
  if (image) return { image, imageCredit: `Image: ${source.name}`, video }
  const id = video ? youtubeId(video) : null
  return id ? { image: `https://${VIDEO_THUMB_HOST}/vi/${id}/hqdefault.jpg`, imageCredit: 'Video thumbnail: YouTube', video } : { image: null, imageCredit: null, video }
}
