import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { THUMB_SIZE, designById } from '@prompttoppt/theme'
import ThumbSlide from '@/components/templates/ThumbSlide'

/**
 * The cover of a template drawn alone, at the size of its cover picture: the page `pnpm templates:thumbs` photographs to make apps/web/public/template-thumbs/<id>.webp.
 * Only for that script: it is not linked anywhere, kept out of search results, and does not exist in a production build (unless THUMBS_ROUTE=1).
 */
export const metadata: Metadata = { robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function TemplateThumbPage({ params }: { params: Promise<{ id: string }> }) {
  if (process.env.NODE_ENV === 'production' && process.env.THUMBS_ROUTE !== '1') notFound()
  const { id } = await params
  if (!designById(id)) notFound()
  return <div data-thumb-stage style={{ width: THUMB_SIZE.width, height: THUMB_SIZE.height, overflow: 'hidden', background: '#fff' }}><ThumbSlide designId={id} index={0} /></div>
}
