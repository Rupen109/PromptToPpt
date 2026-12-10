import { DESIGNS, designById } from '@prompttoppt/theme'
import { slidesFor } from '@/components/templates/slides-for'

/**
 * A template's whole sample deck, already composed (slides + the design's theme), made once at build time: the data the live preview on /templates/<id> draws.
 * Composing it needs the template catalogue and layout engine (about 2 MB of script), so it happens here on the server and the browser only fetches this
 * file, and only when the visitor is about to use the preview (components/templates/TemplatePreview.tsx).
 */
export const dynamicParams = false
export const generateStaticParams = () => DESIGNS.map((d) => ({ id: d.id }))

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const d = designById(id)
  if (!d) return new Response('Not found', { status: 404 })
  return Response.json({ theme: d.theme, slides: slidesFor(d.id, 'preview') }, {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400', 'X-Robots-Tag': 'noindex' },
  })
}
